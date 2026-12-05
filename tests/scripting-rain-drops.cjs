
const assert=require('node:assert/strict');
const cp=require('node:child_process');
const fs=require('node:fs');
const {compile,fixture,flatten,raw}=require('./scripting-rolling.cjs');
const engine='scripting/scripts/Calendar Timeline Scripting/original-engine.js';
const color=o=>o.state?.fill?.hex?.toUpperCase()==='17BAEC'&&o.state.fill.alpha===1;
const isRainDropStack=o=>o.type==='fillPath'&&color(o)&&o.path.length>0&&o.path.length%6===0&&
  o.path.every((entry,i)=>entry[0]===['moveTo','bezierCurveTo','bezierCurveTo','bezierCurveTo','bezierCurveTo','closePath'][i%6]);
const isOldRainBar=o=>o.type==='fillRect'&&color(o)&&o.rect.width<=8;
const near=(a,b)=>Math.abs(a-b)<1e-6;
const stackHeight=o=>o.path.at(-4).at(-1)-o.path[0][2];

async function main(){
 const {d,host,options}=await fixture();
 const before=compile(cp.execFileSync('git',['show','d6d0d10:'+engine],{encoding:'utf8'})), after=compile(cp.execFileSync('git',['show','1463dbf:'+engine],{encoding:'utf8'}));
 const now=new Date(2026,11,4,13),h=3600000;
 const amount=[0,0.10,0.8,2,5,8,10,14,0,0.5,0,0,0,3,7,0];
 const hours=Array.from({length:25},(_,i)=>({
   timestamp:+now+i*h,temperature:23+i%4,rainMM:amount[i]??0,rainRate:amount[i]??0,
   rainChance:80,cloudiness:80,symbol:'d5'
 }));
 const input=options(now,[],{hourlyWeather:{hours,daily:{}}});
 const [old,next]=await Promise.all([before(host,input),after(host,input)]);
 for(const key of ['header','hourLegend','thermalBand','temporal','touchSplit'])
   assert.deepEqual(next[key],old[key],key+' unchanged');
 const oldOps=flatten(old.image);
 const prior=oldOps.filter(isOldRainBar);
 const ops=flatten(next.image), drops=ops.filter(isRainDropStack);
 const other=o=>!o.image&&!isOldRainBar(o)&&!isRainDropStack(o);
 assert.deepEqual(ops.filter(other),oldOps.filter(other),'Other drawn layers stay identical.');
 assert(prior.length>10);
 assert.equal(drops.length,prior.length,'The same radar/forecast intervals are drawn.');
 assert.equal(ops.filter(isOldRainBar).length,0,'There are no blue rectangles in the active rain layer.');
 for(let i=0;i<prior.length;i++){
   const box=prior[i].rect,path=drops[i].path;
   assert(near(stackHeight(drops[i]),box.height),'Stack height equals the old bar height');
   for(let j=0;j<path.length;j+=6){
     const [,x,y]=path[j], bottom=path[j+2].at(-1);
     assert(near(x,box.x+box.width/2),'Drop center uses the same time coordinate');
     assert(near(path[j+2].at(-2),x),'Rounded base stays on the centerline');
     assert(y>=box.y-1e-6&&bottom<=box.y+box.height+1e-6&&bottom>y);
     if(j===0)assert(near(y,box.y),'The first drop starts at the solar line');
     else assert(y>path[j-4].at(-1),'Drops are individually separated');
   }
 }
 const ranked=drops.map(o=>[stackHeight(o),o.path.length/6]).sort((a,b)=>a[0]-b[0]);
 assert.equal(ranked[0][1],1); assert(ranked.at(-1)[1]>=3);
 assert(ranked.every((x,i)=>i===0||x[1]>=ranked[i-1][1]));
 const dry=await after(host,options(now,[],{hourlyWeather:{hours:hours.map(x=>({...x,rainMM:0,rainRate:0})),daily:{}}}));
 assert(!flatten(dry.image).some(isRainDropStack),'Probability without volume does not draw drops');
 if(process.env.RAIN_STACK_PREVIEW){
   const {createCanvas}=require('@napi-rs/canvas');
   const stripeHeight=Math.ceil(Math.max(...prior.map(o=>o.rect.height))*0.82)+4;
   const can=createCanvas(1030,128+2*(stripeHeight+28)),c=can.getContext('2d');
   c.fillStyle='#0d1117';c.fillRect(0,0,can.width,can.height);
   c.fillStyle='#f0f4fa';c.font='bold 22px sans-serif';c.fillText('Calendar Timeline 0.3.60 · prévia sintética',24,34);
   c.font='16px sans-serif';c.fillText('Mesmo horário e escala; mais chuva, mais gotas na fileira.',24,61);
   for(const [i,list] of [prior,drops].entries()){
     const row=94+i*(stripeHeight+26);
     c.fillStyle='#d7deea';c.fillText(i?'Depois · gotas':'Antes · barras',24,row);
     c.save();c.beginPath();c.rect(24,row+12,982,stripeHeight);c.clip();c.fillStyle='#172332';c.fillRect(24,row+12,982,stripeHeight);
     c.translate(24,row+14);c.scale(1,0.82);c.translate(0,-prior[0].rect.y);
     d.replay(c,list,1092,500,1092,500,()=>null);
     c.restore();
   }
   fs.writeFileSync(process.env.RAIN_STACK_PREVIEW,can.toBuffer('image/png'));
 }
 console.log('PASS: '+drops.length+' colunas com o mesmo horário e altura; gotas separadas, zero precipitação para probabilidade isolada, agenda intacta.');
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1});
module.exports={isRainDropStack,stackHeight,isOldRainBar};

