const assert=require('node:assert/strict');
const {fixture,compile,raw,flatten}=require('./scripting-rolling.cjs');
const render=compile(raw);
(async()=>{
 const {host,options,d}=await fixture();const start=new Date(2026,11,17,8),day=new Date(2026,11,17),end=new Date(2026,11,18);
 const item=(id,title)=>({kind:'event',identifier:id,title,color:'#CF9BE2',isBirthday:true,isAllDay:true,start:day,end});
 const model=await render(host,options(start,[item('a','🎂 Ana'),item('b','Bruno')],{displaySize:{family:'systemMedium',width:364,height:170}}));
 const titles=flatten(model.image).filter(op=>op.ink?.birthdayLabel);
 assert.equal(titles.length,1);assert.equal(titles[0].text,'Ana  •  Bruno');
 assert(titles[0].rect.width>0&&titles[0].rect.height>0,'The title fits in the agenda row');
 assert(titles[0].ink.markerColor==='#EAA9E0'&&titles[0].ink.color==='#FFFFFF');
 assert.deepEqual(titles[0].ink.birthdayNames,['Ana','Bruno'],'Individual names drive one vector cake each');
 const weekly=flatten(model.image).find(op=>op.type==='mediumWeather'&&op.weekly);
 assert.equal(weekly.agenda.birthdays[0].count,2);
 assert.equal(weekly.agenda.birthdays[0].shape,'cake');
 console.log('PASS: grouped names without charts; the week shows the cake with both birthdays counted.');
})().catch(error=>{console.error(error);process.exitCode=1;});
