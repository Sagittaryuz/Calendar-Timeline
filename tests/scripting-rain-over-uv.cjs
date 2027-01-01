const assert=require('node:assert/strict');
const canvas=require('@napi-rs/canvas');
const fs=require('node:fs');
const path=require('node:path');
const {fixture}=require('./scripting-rolling.cjs');
(async()=>{
 const {d}=await fixture();
 const rect={x:30,y:30,width:180,height:150};
 const bars=[{x:87,y:105,width:12,height:75,color:'#15BEF3'},{x:125,y:145,width:8,height:35,color:'#15BEF3'}];
 const uvBars=[{x:93,bottom:180,y:40},{x:99.3,bottom:180,y:42},{x:145,bottom:180,y:70}];
 function paint(weekly,precip){
   const c=canvas.createCanvas(240,200),ctx=c.getContext('2d');
   ctx.fillStyle='#000000';ctx.fillRect(0,0,240,200);
   const graph={type:'mediumWeather',rect,weekly,curve:[],bars:precip?bars:[],uvBars,uvScaleTop:30,temperatureScale:{top:30,bottom:180,uvScaleMaximum:11},cloudBands:[],rainProbability:[],weatherMarks:[],lineMarks:[],agenda:null};
   const ops=[graph];if(!weekly&&precip)ops.push({type:'mediumTimelineRain',rect,bars});
   d.replay(ctx,ops,240,200,240,200,()=>null);return c;
 }
 const pixel=(c,x,y)=>Array.from(c.getContext('2d').getImageData(x,y,1,1).data);
 const near=(a,b)=>a.slice(0,3).every((v,i)=>Math.abs(v-b[i])<2);
 for(const weekly of [true,false]){
  const a=paint(weekly,false),b=paint(weekly,true);
  assert(near(pixel(b,93,130),[21,190,243]),'cyan wins against overlapping UV');
  assert(near(pixel(a,93,70),pixel(b,93,70)),'UV above precipitation retains its real height');
  assert(near(pixel(a,145,130),pixel(b,145,130)),'nonoverlapping UV unchanged');
  assert(!near(pixel(a,99,130),pixel(b,99,130)),'edge masks underlying UV');
 }
 if(process.env.CALENDAR_FORECAST_PREVIEW){const out=canvas.createCanvas(900,430),ctx=out.getContext('2d');ctx.fillStyle='#16181b';ctx.fillRect(0,0,out.width,out.height);ctx.fillStyle='white';ctx.font='bold 23px sans-serif';ctx.fillText('Sobreposicao: chuva na frente do UV',22,38);ctx.font='17px sans-serif';ctx.fillText('Dados simulados - mesmo eixo, alturas preservadas',22,65);ctx.fillText('Quadros semanais',22,100);ctx.fillText('Timeline',468,100);ctx.imageSmoothingEnabled=false;ctx.drawImage(paint(true,true),20,113,420,300);ctx.drawImage(paint(false,true),460,113,420,300);fs.writeFileSync(path.join(process.env.CALENDAR_FORECAST_PREVIEW,'chuva-sobre-UV-detalhe.png'),out.toBuffer('image/png'));}
 console.log('PASS: cyan rain foreground, UV mask at edges, unchanged UV geometry outside overlap in both views.');
})().catch(err=>{console.error(err);process.exitCode=1;});
