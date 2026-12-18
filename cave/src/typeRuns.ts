// Measure the actual wrapping and font runs. The source text stays in the DOM
// for selection, screen readers, focus and hit testing. No cloned controls.
type Fragment = { text: string; rect: DOMRect; style: CSSStyleDeclaration };
export type Ink = {
  box: DOMRect; pixels: ImageData; image: HTMLCanvasElement; columns: number[]; dark: boolean;
  tone: string; size: number; sunset: boolean; displaced?: ImageData;
};
export const scale = 2;
const gutter = 3;
export function fragments(node: Text): Fragment[] {
  const el = node.parentElement!;
  const type = getComputedStyle(el);
  if (type.visibility !== 'visible' || type.clipPath === 'inset(50%)' || type.display === 'none') return [];
  const range = document.createRange();
  const text = node.data;
  const start = text.length-text.trimStart().length, end = text.trimEnd().length;
  const runs: Fragment[] = [];
  const append = (from:number, to:number) => {
    if (to <= from) return;
    range.setStart(node,from);
    range.setEnd(node,to);
    const rect = range.getBoundingClientRect();
    if (rect.width < .5 || rect.height < 2) return;
    const value = text.slice(from,to).replace(/\s+/g,' ');
    runs.push({text:type.textTransform === 'uppercase' ? value.toUpperCase() : value, rect, style:type});
  };
  if (end <= start) return runs;
  range.setStart(node,start);
  range.setEnd(node,end);
  if (range.getClientRects().length <= 1) append(start,end);
  else {
    // Locate hard or soft wraps, including unbroken email addresses and
    // hyphenated words. No assumptions about where a mobile line will end.
    let first = start, y = -Infinity;
    for (let i=start; i<end; i++) {
      if (/\s/.test(text[i])) continue;
      range.setStart(node,i);
      range.setEnd(node,i+1);
      const top = range.getBoundingClientRect().top;
      if (Math.abs(top-y)>1) {
        append(first,text.slice(0,i).trimEnd().length);
        first=i;
        y=top;
      }
    }
    append(first,end);
  }
  return runs;
}

// One short, pre-lit raster per text run. Capture only when animating. Idle
// text goes back to the browser's own subpixel rendering and native selection.
export function paintRun({text,rect,style}: Fragment, sunset: boolean): Ink | undefined {
  const image = document.createElement('canvas');
  const box = new DOMRect(rect.left-gutter,rect.top-gutter,rect.width+gutter*2,rect.height+gutter*2);
  if (box.width>1200 || box.height>170) return;
  const w = image.width = Math.ceil(box.width*scale);
  const h = image.height = Math.ceil(box.height*scale);
  const ctx = image.getContext('2d',{willReadFrequently:true});
  if (!ctx) return;
  // Match the weight lost when the supersampled texture is reduced to a
  // single device pixel. Keep the pixel display face at its original weight.
  const weight = Number(style.fontWeight);
  const lift = style.fontFamily.includes('Press') ? 0 : Math.max(0, Math.min(67,(22-parseFloat(style.fontSize))*10));
  ctx.font = [style.fontStyle,Math.min(800,weight+lift),style.fontSize,style.fontFamily].join(' ');
  if (!document.fonts.check(ctx.font,text)) return;
  ctx.fontKerning = 'normal';
  if (style.letterSpacing !== 'normal') ctx.letterSpacing = style.letterSpacing;
  const metrics = ctx.measureText(text);
  const size = parseFloat(style.fontSize);
  if (!(metrics.width>0 && metrics.fontBoundingBoxAscent>0)) return;
  const xRatio = rect.width/metrics.width;
  if (xRatio<.78 || xRatio>1.3) return;
  const tone = style.color;
  const [r,g,b] = tone.match(/[\d.]+/g)?.map(Number) ?? [];
  const dark = r+g+b < 300;
  const warm = r>b+22 || sunset;
  const crest = warm ? '#fff5cf' : '#f1ffff';
  const low = warm ? '#f2b54f' : '#9adbef';
  ctx.scale(scale,scale);
  ctx.translate(gutter,gutter);
  ctx.scale(xRatio,1);
  const base = metrics.fontBoundingBoxAscent;
  // The water on the gold buttons is backlit and stays dark for contrast.
  const glaze = ctx.createLinearGradient(0,base-size*.88,0,base+size*.09);
  glaze.addColorStop(0,dark?'#344254':crest);
  glaze.addColorStop(.28,tone);
  glaze.addColorStop(.49,dark?'#131621':tone);
  glaze.addColorStop(.64,dark?'#080e18':low);
  glaze.addColorStop(.79,dark?'#222b34':crest);
  glaze.addColorStop(1,dark?'#293044':crest);
  ctx.fillStyle = glaze;
  ctx.fillText(text,0,base);
  const pixels = ctx.getImageData(0,0,w,h);
  const rgba = pixels.data, columns = new Array<number>(Math.ceil(box.width));
  // Edge normals at 2x give small strokes a lit upper lip and a darker,
  // refracting underside. Keep the native alpha intact for fine counters.
  const stride = w*4;
  for (let i=stride+7; i<rgba.length-stride-4; i+=4) {
    if (!rgba[i]) continue;
    const slope=(rgba[i+stride]-rgba[i-stride])*.82+(rgba[i+4]-rgba[i-4])*.36;
    const glint=Math.max(0,slope)*.24, shadow=Math.max(0,-slope)*.36;
    if (dark) {
      const highlight=glint*.42-shadow*.25;
      rgba[i-3]+=highlight*.55;
      rgba[i-2]+=highlight*.82;
      rgba[i-1]+=highlight;
    } else {
      rgba[i-3]+=glint-shadow*(warm ? .45 : 1);
      rgba[i-2]+=glint-shadow*(warm ? .77 : .56);
      rgba[i-1]+=glint-shadow*(warm ? 1 : .19);
    }
  }
  ctx.putImageData(pixels,0,0);
  // Keep the real first contact point per column, including the gaps around
  // punctuation. Water never reveals a whole rectangle or a word in advance.
  for (let x=0; x<columns.length; x++) {
    columns[x] = -1;
    for (let y=0; y<h; y++) {
      const a = (y*w+x*scale)*4+3;
      if (Math.max(rgba[a],rgba[a+4]||0)>55) {
        columns[x]=y/scale;
        break;
      }
    }
  }
  if (columns.every(y=>y<0)) return;
  return {box,pixels,image,columns,dark,tone,size,sunset};
}

export function paint(nodes: Text[]) {
  const list = nodes.flatMap(fragments);
  if (!list.length) return;
  const ink: Ink[] = [];
  const sunset = !!nodes[0]?.parentElement?.closest('.contact');
  for (const row of list) {
    const line = paintRun(row,sunset);
    if (!line) return;
    ink.push(line);
  }
  return ink;
}
