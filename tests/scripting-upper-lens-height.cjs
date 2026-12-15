const assert=require('node:assert/strict'),cp=require('node:child_process');
const {fixture,compile,raw}=require('./scripting-rolling.cjs');
process.env.TZ='America/Sao_Paulo';
const path='scripting/scripts/Calendar Timeline Scripting/original-engine.js';
const previous=compile(cp.execFileSync('git',['show','baf4c49:'+path],{encoding:'utf8'}));
const current=compile(raw.replace('return {temporal:','return {lowerGeometry:timelineGlassGeometry(),temporal:'));
(async()=>{
 const {host,options}=await fixture(),report=[];
 for(const width of [329,364,402,715]){
  const height=Math.round(width*.467),family=width===715?'systemExtraLarge':'systemMedium';
  for(const day of [13,14,19])for(const hour of [0,6,13,18,23]){
   const now=new Date(2026,11,day,hour),base=new Date(2026,11,day,14);
   const hours=[{timestamp:+base+3600000,rainStartTimestamp:+base,temperature:24,rainMM:3,rainChance:0,headerRainChance:null}];
   const o=options(now,[],{displaySize:{width,height,family},hourlyWeather:{hours,daily:{}}});
   const a=await previous(host,o),b=await current(host,o);
   const old=a.image.ops.find(x=>x.type==='titleGlass'),next=b.image.ops.find(x=>x.type==='titleGlass');
   assert.equal(Boolean(next),Boolean(old),'lens visibility unchanged');
   if(!old)continue;
   const p=510/height,up=(old.rect.y-next.rect.y)/p,down=(next.rect.y+next.rect.height-old.rect.y-old.rect.height)/p;
   assert(Math.abs(up-down)<1e-8&&up>0&&up<=2+1e-8);
   assert(next.rect.y/p>=1-1e-8);
   assert((b.lowerGeometry.top-next.rect.y-next.rect.height)/p>=1-1e-8,'one point above lower content');
   assert.equal(next.rect.x,old.rect.x);assert.equal(next.rect.width,old.rect.width);
   assert.deepEqual(b.image.ops.filter(x=>x.type!=='titleGlass'),a.image.ops.filter(x=>x.type!=='titleGlass'),'content, rain, boundary and lower panel unchanged');
   assert.deepEqual(b.temporal,a.temporal);assert.deepEqual(b.touchSplit,a.touchSplit);
   if(day===14&&hour===13)report.push({width,height,topBefore:old.rect.y/p,topAfter:next.rect.y/p,bottomBefore:(old.rect.y+old.rect.height)/p,bottomAfter:(next.rect.y+next.rect.height)/p,deltaEach:up});
  }
 }
 console.log(JSON.stringify(report));
})().catch(e=>{console.error(e);process.exitCode=1});
