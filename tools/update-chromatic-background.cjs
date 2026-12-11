// Rebuild the two screen-blend masks from the approved Ativos PNG.
const fs=require('node:fs'),path=require('node:path'),{createCanvas,loadImage}=require('@napi-rs/canvas');
(async()=>{
 const dir=path.resolve(__dirname,'../scripting/scripts/Calendar Timeline Scripting');
 const text=fs.readFileSync(path.join(dir,'shared-background.js'),'utf8');
 const png=text.match(/iVBORw0KGgo[A-Za-z0-9+/=]+/)?.[0];if(!png)throw Error('Shared PNG missing');
 const image=await loadImage(Buffer.from(png,'base64')),base=createCanvas(image.width,image.height),ctx=base.getContext('2d');ctx.drawImage(image,0,0);
 const original=ctx.getImageData(0,0,image.width,image.height),exports=[];
 for(const [name,red] of [['redBackground',true],['cyanBackground',false]]){
  const target=createCanvas(image.width,image.height),t=target.getContext('2d'),data=t.createImageData(image.width,image.height);
  for(let i=0;i<data.data.length;i+=4){const value=Math.min(255,original.data[i]*3);data.data[i]=red?value:0;data.data[i+1]=red?0:value;data.data[i+2]=red?0:value;data.data[i+3]=255}
  t.putImageData(data,0,0);exports.push('export const '+name+'="'+target.toBuffer('image/png').toString('base64')+'"');
 }
 fs.writeFileSync(path.join(dir,'chromatic-background.js'),'// Derived from shared-background.js; channel intensity scaled 3x for screen blending.\n'+exports.join('\n')+'\n');
 console.log('Rebuilt channel masks from the shared background.');
})().catch(e=>{console.error(e);process.exitCode=1});
