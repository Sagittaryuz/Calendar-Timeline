const assert=require('node:assert/strict');
const {createCanvas}=require('@napi-rs/canvas');
const {fixture}=require('./scripting-rolling.cjs');
(async()=>{
 const {d}=await fixture(),path=[['moveTo',30,15],['lineTo',170,15],['lineTo',180,25],['lineTo',180,95],['lineTo',170,105],['lineTo',30,105],['lineTo',20,95],['lineTo',20,25],['closePath']];
 const base={path,rect:{x:20,y:15,width:160,height:90},canvasWidth:200,canvasHeight:120,lightRim:true};
 const draw=type=>{const canvas=createCanvas(200,120),ctx=canvas.getContext('2d');
  d.replay(ctx,[{...base,type}],200,120,200,120,()=>null);return ctx;};
 const upper=draw('titleGlass'),lower=draw('timelineGlass');
 const px=(ctx,x,y)=>[...ctx.getImageData(x,y,1,1).data];
 assert.deepEqual(px(upper,100,60),px(lower,100,60),'The lens center stays transparent');
 assert(px(upper,100,15)[3]>px(lower,100,15)[3],'The upper rim gains contrast');
 assert(px(upper,15,60)[3]>px(lower,15,60)[3],'The upper lens has a stronger outer shadow');
 assert(px(upper,21,60)[3]>px(lower,21,60)[3],'The lateral reflection is emphasized');
 console.log('PASS: upper-lens rim, edge reflection, subtle shadow and clear center.');
})().catch(error=>{console.error(error);process.exitCode=1});
