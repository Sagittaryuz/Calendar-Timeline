const assert=require('node:assert/strict');
const {fixture,compile,raw,flatten}=require('./scripting-rolling.cjs');
const render=compile(raw);
(async()=>{
 const {host,options,d}=await fixture();const start=new Date(2026,11,17,8),day=new Date(2026,11,17),end=new Date(2026,11,18);
 const item=(id,title)=>({kind:'event',identifier:id,title,color:'#CF9BE2',isBirthday:true,isAllDay:true,start:day,end});
 const model=await render(host,options(start,[item('a','🎂 Ana'),item('b','Bruno')],{displaySize:{family:'systemMedium',width:364,height:170}}));
 const titles=flatten(model.image).filter(op=>op.type==='birthdayTitle');
 assert.equal(titles.length,1);assert.equal(titles[0].text,'🎂 Ana  •  🎂 Bruno');
 assert(titles[0].rect.width>0&&titles[0].rect.height>0,'The title remains inside the card');
 const canvas=require('@napi-rs/canvas').createCanvas(1092,510),ctx=canvas.getContext('2d');
 const original=ctx.fillRect.bind(ctx);let cakes=0;
 ctx.fillRect=(...args)=>{if(String(ctx.fillStyle).toUpperCase()==='#DD5B87')cakes++;original(...args);};
 const proxy=new Proxy(ctx,{set(target,key,value){target[key]=key==='font'&&typeof value==='object'?value.size+'px sans-serif':value;return true;},
  get(target,key){const value=target[key];return typeof value==='function'?value.bind(target):value;}});
 d.replay(proxy,titles,1092,510,1092,510,()=>null);
 assert.equal(cakes,2,'A visible vector cake is drawn beside each name even without an emoji font');
 console.log('PASS: grouped birthday names each carry one cake emoji in the timeline.');
})().catch(error=>{console.error(error);process.exitCode=1;});
