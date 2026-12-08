// Render the real Scripting pipeline with fictional calendar and weather data.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),cp=require('node:child_process');
const {createCanvas,Image}=require('@napi-rs/canvas');
const {fixture,compile,flatten,raw}=require('../tests/scripting-rolling.cjs');
const source='scripting/scripts/Calendar Timeline Scripting/original-engine.js';
const before=cp.execFileSync('git',['show','ec8a92c:'+source],{encoding:'utf8'});
async function main(){
 const {d,host,options}=await fixture();
 const now=new Date(2026,11,7,20,55),day=new Date(2026,11,8),end=new Date(2026,11,9);
 const tasks=['Conferir cobertura da academia','Revisar relatório de inspeção','Validar entregas de campo','Checar documentação da obra','Revisar planejamento semanal','Atualizar anotações'];
 const items=tasks.map((title,i)=>({kind:'reminder',identifier:'r'+i,title,start:day,end,sourceIsAllDay:true,color:i===0?'#A4FC00':'#0A84FF'}));
 items.push({kind:'event',identifier:'call',title:'Reunião de acompanhamento',start:new Date(2026,11,8,11),end:new Date(2026,11,8,11,45),color:'#F7899A'});
 const daily=Object.fromEntries(Array.from({length:16},(_,i)=>{const date=new Date(2026,11,i+1);return [date.toISOString().slice(0,10),{minimum:19+i%4,maximum:26+i%5,symbol:i%2?'d1':'d2'}]}));
 const weather={daily,hours:Array.from({length:49},(_,i)=>{const rain=i>=19&&i<=21;const warm=22+6*Math.sin((i-8)/5);return {timestamp:+now+i*3600000,temperature:warm,cloudiness:rain?92:i%7<3?65:12,symbol:rain?'d5':i%7<3?'d2':'d0',rainChance:rain?90:0,rainMM:rain?2.5:0,rainRate:rain?2.5:0};})};
 const opts=options(now,items,{hourlyWeather:weather,astronomy:{latitude:-17.9,longitude:-51.7}});
 const a=await compile(before)(host,opts),b=await compile(raw)(host,opts);
 for(const key of ['windowStart','windowEnd','focusDate','touchSplit','header','renderedChartRects'])assert.deepEqual(a[key],b[key],key);
 const ops=flatten(b.image),old=flatten(a.image);
 const slides=ops.filter(o=>o.type==='text'&&o.ink?.overflowRight&&!o.text.startsWith('+'));
 assert(slides.length>=4&&slides.every(o=>o.state.font.name==='SFProText-Medium'&&!o.ink.outline));
 assert(slides.some(o=>o.text.includes('REUNIÃO DE ACOMPANHAMENTO')));
 assert(ops.some(o=>o.type==='header'&&o.title.state.font.name==='AvenirNextCondensed-Medium'));
 assert(ops.some(o=>o.type==='fillRect'&&o.state.fill.hex.toUpperCase()==='171B21'));
 const {isRainDropStack}=require('./scripting-rain-drops.cjs');
 const layerCount=v=>v.filter(isRainDropStack).length;
 assert(layerCount(ops)>0&&ops.filter(isRainDropStack).every(o=>o.state.fill.alpha===.58));
 assert.equal(layerCount(ops),layerCount(old));
 if(process.env.CT_PREVIEW){
   function paint(g){
     const cv=createCanvas(Math.ceil(g.size.width),Math.ceil(g.size.height)),c=cv.getContext('2d');
     const bridge=new Proxy(c,{set(o,k,v){if(k==='font'&&typeof v==='object'){const w=/Black|Heavy/.test(v.name)?'800 ':/Bold/.test(v.name)?'600 ':'400 ';o.font=w+v.size+'px '+(/Mono/.test(v.name)?'Consolas':'Segoe UI');}else o[k]=v;return true},get(o,k){if(k==='drawImage')return (src,...args)=>{if(src?.native?.bytes){const img=new Image();img.src=Buffer.from(src.native.bytes);return o.drawImage(img,...args)}return o.drawImage(src?.image??src,...args)};const v=o[k];return typeof v==='function'?v.bind(o):v}});
     for(const part of d.segments(g)){
       if(part.type==='canvas')d.replay(bridge,part.ops,g.size.width,g.size.height,g.size.width,g.size.height,()=>null);
       else c.drawImage(paint(part.image),part.rect.x,part.rect.y,part.rect.width,part.rect.height);
     }
     if(g.outerClip){c.globalCompositeOperation='destination-in';c.beginPath();for(const [k,...args] of g.outerClip)c[k](...args);c.fillStyle='white';c.fill();}return cv;
   }
   const sheet=createCanvas(1160,1190),ctx=sheet.getContext('2d');ctx.fillStyle='#0C1016';ctx.fillRect(0,0,1160,1190);
   ctx.fillStyle='#E8EFF9';ctx.font='600 32px Segoe UI';ctx.fillText('Calendar Timeline',34,49);
   ctx.fillStyle='#A3ACBA';ctx.font='20px Segoe UI';ctx.fillText('SIMULAÇÃO  •  HORÁRIOS E COMPROMISSOS FICTÍCIOS',34,82);
   ctx.fillText('ANTES',34,124);ctx.fillText('NOVO LAYOUT',34,668);
   for(const [model,y] of [[a,140],[b,687]]){ctx.save();ctx.beginPath();ctx.roundRect(34,y,1092,480,64);ctx.clip();ctx.drawImage(paint(model.image),34,y,1092,480);ctx.restore();}
   fs.writeFileSync(process.env.CT_PREVIEW,sheet.toBuffer('image/png'));
 }
 console.log('PASS: palette and typography, chart overflow, untouched timeline geometry and touch split.');
}
main().catch(e=>{console.error(e);process.exitCode=1});
