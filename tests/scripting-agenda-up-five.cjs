const assert=require('node:assert/strict'),cp=require('node:child_process');
const {fixture,compile,raw,flatten}=require('./scripting-rolling.cjs');
const file='scripting/scripts/Calendar Timeline Scripting/original-engine.js';
const probe=source=>compile(source.replace('return {temporal:', 'return {selectedItems,temporal:'));
const previous=probe(cp.execFileSync('git',['show',`ad42e36:${file}`],{encoding:'utf8'}));
const current=probe(raw);
(async()=>{
 const {host,options}=await fixture(),now=new Date(2026,11,17,12);
 const day=new Date(2026,11,17),end=new Date(2026,11,18);
 const items=Array.from({length:6},(_,i)=>({kind:i===1?'reminder':'event',identifier:'sample-'+i,title:'Evento '+i,
  color:'#89C971',start:new Date(2026,11,17,13+i),end:new Date(2026,11,17,14+i),isAllDay:false}));
 items.push({kind:'event',identifier:'birthday',title:'Aniversario',color:'#CF9BE2',isBirthday:true,isAllDay:true,start:day,end});
 for(const [width,height] of [[329,155],[364,170],[402,186],[744,348]]){
  const settings=options(now,items,{displaySize:{family:width>500?'systemExtraLarge':'systemMedium',width,height}});
  const old=await previous(host,settings),updated=await current(host,settings);
  assert.equal(updated.touchSplit.charts.length,old.touchSplit.charts.length);
  for(let i=0;i<old.touchSplit.charts.length;i++){
   const a=old.touchSplit.charts[i],b=updated.touchSplit.charts[i];
   assert(Math.abs((a.y-b.y)-5)<1e-7,'Every chart and reminder moves up exactly five canvas units');
   assert(Math.abs(a.height-b.height)<1e-7,'The row height stays unchanged');
  }
  const oldBadges=old.selectedItems.filter(item=>item.isOverflow&&item.badgeRect);
  const newBadges=updated.selectedItems.filter(item=>item.isOverflow&&item.badgeRect);
  assert(oldBadges.length>0&&newBadges.length===oldBadges.length,'Overflow badges are present in both scenes');
  for(let i=0;i<oldBadges.length;i++)assert(Math.abs(oldBadges[i].badgeRect.y-newBadges[i].badgeRect.y-5)<1e-7,
   'Overflow badges move with the rest of the agenda');
  const oldOps=flatten(old.image),newOps=flatten(updated.image);
  const before=oldOps.filter(op=>op.type==='birthdayTitle'),after=newOps.filter(op=>op.type==='birthdayTitle');
  assert.equal(after.length,before.length);
  for(let i=0;i<before.length;i++)assert(Math.abs(before[i].rect.y-after[i].rect.y-5)<1e-7,'Birthday title moves by the same amount');
 }
 console.log('PASS: all agenda rows translate five units without resizing on iPhone and iPad sizes.');
})().catch(e=>{console.error(e);process.exitCode=1});
