const sharp = require('sharp');
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '../public/worlds/archipelago/ocean-upgrade');
const crew = {
  'crew-strawhat': ['luffy', 'zoro', 'nami'],
  'crew-heart': ['law', 'bepo', 'shachi'],
  'crew-redhair': ['shanks', 'benn-beckman', 'lucky-roux'],
  'crew-whitebeard': ['whitebeard', 'marco', 'ace'],
  'crew-kuja': ['hancock', 'sandersonia', 'marigold'],
};
function bbox(data, width, height, left=0, top=0, right=width, bottom=height) {
  let x0=right,y0=bottom,x1=-1,y1=-1;
  for(let y=top;y<bottom;y++)for(let x=left;x<right;x++)if(data[(y*width+x)*4+3]>32){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);}
  if(x1<0)throw new Error('Empty sprite region');
  return {left:x0,top:y0,width:x1-x0+1,height:y1-y0+1};
}
(async()=>{
  const manifest={};
  for(const filename of fs.readdirSync(root).filter(f=>f.endsWith('-source.png'))){
    const name=filename.replace('-source.png',''),file=path.join(root,filename);
    const {data,info}=await sharp(file).ensureAlpha().raw().toBuffer({resolveWithObject:true});
    if(!crew[name]){
      const box=bbox(data,info.width,info.height);
      let sprite=sharp(file).extract(box);
      if(name==='polar-tang')sprite=sprite.flop();
      await sprite.toFile(path.join(root,name+'.png'));
      manifest[name]={source:filename,crop:box,flipped:name==='polar-tang'};continue;
    }
    // Remove full-height sheet guides, never character pixels. Retain raw export.
    for(let x=0;x<info.width;x++){
      let count=0;for(let y=0;y<info.height;y++)if(data[(y*info.width+x)*4+3]>32)count++;
      const atGutter=[info.width/3,info.width*2/3].some(edge=>Math.abs(edge-x)<3);
      const edgeInk=data[x*4+3]>32||data[((info.height-1)*info.width+x)*4+3]>32;
      if(count>info.height*.9||(atGutter&&edgeInk))for(let y=0;y<info.height;y++)data[(y*info.width+x)*4+3]=0;
    }
    const clean=await sharp(data,{raw:{width:info.width,height:info.height,channels:4}}).png().toBuffer();
    // Some MagicPixel sheets supply two poses. Locate a clear middle gutter,
    // rather than slicing through a single tall figure.
    const empty=[];
    for(let y=0;y<info.height;y++){
      let count=0;for(let x=0;x<info.width;x++)if(data[(y*info.width+x)*4+3]>32)count++;
      empty[y]=count===0;
    }
    let split=0,best=0;
    for(let y=Math.floor(info.height*.3);y<info.height*.7;y++)if(empty[y]){
      let end=y;while(end<info.height*.7&&empty[end])end++;
      if(end-y>=5&&end-y>best){split=Math.floor((y+end)/2);best=end-y;}y=end;
    }
    if(split){
      try { for(let i=0;i<3;i++)for(const [top,bottom] of [[0,split],[split,info.height]])bbox(data,info.width,info.height,Math.floor(i*info.width/3),top,Math.floor((i+1)*info.width/3),bottom); }
      catch { split=0; }
    }
    const rows=split?[[0,split],[split,info.height]]:[[0,info.height]];
    for(let i=0;i<3;i++){
      const edges=name==='crew-whitebeard'?[0,98,174,256]:[0,85,170,256];
      const boxes=rows.map(([top,bottom])=>bbox(data,info.width,info.height,edges[i],top,edges[i+1],bottom));
      const scale=Math.min(60/Math.max(...boxes.map(b=>b.width)),88/Math.max(...boxes.map(b=>b.height)));
      for(let pose=0;pose<2;pose++){
        const box=boxes[pose%boxes.length],w=Math.max(1,Math.round(box.width*scale)),h=Math.max(1,Math.round(box.height*scale));
        const sprite=await sharp(clean).extract(box).resize(w,h,{kernel:'nearest'}).toBuffer();
        await sharp({create:{width:64,height:96,channels:4,background:{r:0,g:0,b:0,alpha:0}}}).composite([{input:sprite,left:Math.floor((64-w)/2),top:96-h}]).png().toFile(path.join(root,crew[name][i]+'-'+pose+'.png'));
      }
      manifest[crew[name][i]]={source:filename,poses:boxes.length,crops:boxes};
    }
  }
  fs.writeFileSync(path.join(root,'crops.json'),JSON.stringify(manifest,null,2)+'\n');
  console.log(JSON.stringify(manifest));
})().catch(error=>{console.error(error);process.exitCode=1;});
