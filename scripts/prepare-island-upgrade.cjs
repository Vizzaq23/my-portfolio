const fs = require('node:fs/promises');
const path = require('node:path');
const sharp = require('sharp');
const crypto = require('node:crypto');
const root = path.join(__dirname, '../public/worlds/archipelago');
async function main() {
  const planPath = path.join(__dirname, '../docs/magicpixel-island-upgrade.json');
  const plan = JSON.parse(await fs.readFile(planPath, 'utf8'));
  await fs.mkdir(path.join(root, 'originals'), {recursive:true});
  const files = [];
  for (const {id,tool} of plan.requests) {
    const ship = tool === 'generate_pixel_art';
    const sourceFolder = !ship && plan.biomeReceipts?.some(r=>r.id===id) ? 'biomes' : 'upgraded';
    const source = path.join(root, sourceFolder, id+'.png');
    const bytes = await fs.readFile(source);
    const meta = await sharp(bytes).metadata();
    if (meta.width !== 256 || meta.height !== 256 || !meta.hasAlpha) throw new Error('Invalid sprite '+id);
    const dest = path.join(root, ship ? 'ships' : '', id+'.png');
    if (!ship) {
      try { await fs.copyFile(dest, path.join(root, 'originals', id+'.png'), fs.constants.COPYFILE_EXCL); }
      catch(e) { if(e.code !== 'EEXIST') throw e; }
      await fs.writeFile(dest, bytes);
    } else {
      // Keep provider bytes intact; remove empty margins for consistent fleet sizing.
      let image = sharp(bytes).trim();
      if(id === 'moby-dick') image = image.flop();
      await image.png().toFile(dest);
    }
    files.push({id,source:'public/worlds/archipelago/'+sourceFolder+'/'+id+'.png',sha256:crypto.createHash('sha256').update(bytes).digest('hex'),width:meta.width,height:meta.height});
  }
  const chart = JSON.parse(await fs.readFile(path.join(root,'chart.json'),'utf8'));
  const shapes = {};
  for(const {id,box:[,,w,h]} of chart) {
    const rgba=await sharp(path.join(root,id+'.png')).resize(w,h,{fit:'fill',kernel:'nearest'}).ensureAlpha().raw().toBuffer();
    const upper=[],lower=[];
    for(let x=0;x<w;x+=3) {
      let first=h,last=-1;
      for(let y=0;y<h;y++) if(rgba[(y*w+x)*4+3]>96) {first=Math.min(first,y);last=y;}
      if(last>=0){upper.push([x,first]);lower.push([x,last+1]);}
    }
    shapes[id]=[...upper,...lower.reverse()].map(([x,y])=>(100*x/w).toFixed(1)+'% '+(100*y/h).toFixed(1)+'%').join(',');
  }
  await fs.writeFile(path.join(root,'hit-shapes.json'),JSON.stringify(shapes)+'\n');
  plan.files=files;
  plan.cardArt={source:'https://en.onepiece-cardgame.com/cardlist/?series=569101',ids:['OP01-001','OP01-003','OP01-016'],rights:'Official Bandai / One Piece card artwork; not generated or claimed as original.'};
  await fs.writeFile(planPath,JSON.stringify(plan,null,2)+'\n');
  console.log('Prepared',files.length,'sprites; refreshed 10 alpha silhouettes.');
}
main().catch(e=>{console.error(e);process.exitCode=1;});
