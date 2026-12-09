const assert=require('node:assert/strict');
const cp=require('node:child_process');
const {fixture,compile,flatten,raw}=require('./scripting-rolling.cjs');
process.env.TZ='America/Sao_Paulo';
const compileScene=s=>compile(s.replace('return {temporal:', 'return {selected:selectedItems,temporal:'));
const render=compileScene(raw);
const at=(day,h=0,m=0)=>new Date(2026,11,day,h,m);
const mk=(title,kind,start,end,color,other={})=>({kind,identifier:title,title,start,end,color,...other});
const long="TITLE FROM TODAY WITH ENOUGH WORDS TO CROSS MIDNIGHT AND NOT BE CUT BY THE NEXT CHART";
(async()=>{
 const {host,options}=await fixture();
 const now=at(8,21);
 const shownLong=long.slice(0,39).trimEnd()+"\u2026";
 const today=mk(long,'reminder',at(8),at(9),'#AABB00',{sourceIsAllDay:true});
 const early=mk("EARLIER TODAY",'event',at(8,21,15),at(8,21,55),'#4444FF');
 const late=mk("LATER TODAY",'event',at(8,22),at(8,23),'#00AAFF');
 const next=mk("TOMORROW WORK",'event',at(9,0),at(9,2),'#8844FF');
 const birthday=mk("TOMORROW BIRTHDAY",'event',at(9),at(10),'#FF66FF',{isAllDay:true,isBirthday:true});
 for(const items of [[today,next,birthday],[next,late,today,early,birthday]]){
   const m=await render(host,options(now,items)),ops=flatten(m.image);
   const ink=t=>ops.findIndex(x=>x.text===t&&x.ink);
   const prior=ops[ink(shownLong)],tomorrow=ops[ink(next.title)];
   assert(prior&&tomorrow);
   assert(!Object.hasOwn(prior.ink,'overflowLimitX'));
   assert(prior.rect.x<m.temporal.midnightX);
   assert(ink(shownLong)>ink(next.title),'Today is painted above tomorrow titles and bodies');
   const birthdayOp=ops.findIndex(x=>x.type==='birthdayTitle'&&x.text.includes('TOMORROW'));
   assert(birthdayOp>=0&&ink(shownLong)>birthdayOp,'Tomorrow birthday text does not paint over today');
   for(const r of m.selected.filter(x=>!x.isOverflow))assert.equal(+r.end,+items.find(i=>i.identifier===r.identifier||r.isBirthdayGroup&&i.isBirthday).end);
   if(items.includes(early))assert(ink(early.title)>ink(late.title),'Earlier chart ink is on top even if a later chart overlaps it');
 }
 const old=compileScene(cp.execFileSync('git',['show','1d8d551:scripting/scripts/Calendar Timeline Scripting/original-engine.js'],{encoding:'utf8'}));
 const agenda=[today,next,birthday],prior=await old(host,options(now,agenda)),nextModel=await render(host,options(now,agenda));
 assert.equal(prior.touchSplit.y,nextModel.touchSplit.y,'Chart touch split stays at the same height');
 assert.equal(prior.touchSplit.charts.length,nextModel.touchSplit.charts.length,'Chart touch targets remain available');
 console.log('PASS: titles of today paint above tomorrow, earlier title wins ties in space, and chart touch targets remain available');
})().catch(e=>{console.error(e);process.exitCode=1});
