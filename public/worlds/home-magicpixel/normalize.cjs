// Normalize exported art to the documented material palettes without editing sources.
const fs = require('node:fs');
const path = require('node:path');
const sharp = require('sharp');
const sets = require('./palettes.json');
const jobs = {
  platform: { width:128,height:56,palette:[...sets.meadow,...sets.masonry,...sets.light] },
  castle: { width:160,height:152,palette:[...sets.masonry,...sets.light] },
  pipe: { width:80,height:80,palette:[...sets.meadow,...sets.light.slice(0,1)] },
  cloud: { width:192,height:64,palette:sets.light },
  landscape: { width:480,height:130,palette:[...sets.meadow,...sets.light] },
};
async function normalize(name,job) {
  const generated=path.join(__dirname,`${name}-source.png`);
  const input=fs.existsSync(generated)?generated:path.join(__dirname,'../hero-polish',`${name}.svg`);
  const {data,info}=await sharp(input).resize(job.width,job.height,{kernel:'nearest',fit:'fill'}).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  const colors=job.palette.map(h=>h.slice(1).match(/../g).map(x=>parseInt(x,16)));
  for(let i=0;i<data.length;i+=4) {
    if(data[i+3]<128){data[i+3]=0;continue;}
    let best=colors[0],distance=Infinity;
    for(const rgb of colors){const d=2*(data[i]-rgb[0])**2+4*(data[i+1]-rgb[1])**2+3*(data[i+2]-rgb[2])**2;if(d<distance){best=rgb;distance=d;}}
    data[i]=best[0];data[i+1]=best[1];data[i+2]=best[2];data[i+3]=255;
  }
  await sharp(data,{raw:{width:info.width,height:info.height,channels:4}}).png({palette:true}).toFile(path.join(__dirname,`${name}.png`));
  console.log(name,fs.existsSync(generated)?'MagicPixel source':'authored SVG source',`${info.width}x${info.height}`);
}
(async()=>{for(const [name,job] of Object.entries(jobs))await normalize(name,job);})();
