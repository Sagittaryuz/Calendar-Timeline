
const assert=require('node:assert/strict');
const {createCanvas}=require('@napi-rs/canvas');
const {fixture,compile,raw,flatten}=require('./scripting-rolling.cjs');
const sg=new Intl.Segmenter('pt-BR',{granularity:'grapheme'});
const count=t=>[...sg.segment(t)].length;
const at=(h,m=0)=>new Date(2026,11,14,h,m);
const sampleTitle='AÇÃO '+('W'.repeat(13))+'👩🏽‍🔧 CAFÉ '+('A'.repeat(40));
const render=compile(raw.replace('return {temporal:', 'return {selected:selectedItems,temporal:').replace('const titleObstacles=loadError?', 'items=items.map(i=>({...i,gridRow:0})); const titleObstacles=loadError?'));
const probe=compile(raw.replace('return {temporal:', 'return {limit:timelineTitleCollisionLimit,temporal:'));
function capture(d,op){
 const native=createCanvas(1100,1200).getContext('2d'),paints=[],scales=[],clips=[];
 const ctx=new Proxy(native,{get(t,k){
  if(k==='fillText')return(...q)=>{paints.push({text:q[0],x:q[1],font:t.font,m:t.measureText(q[0])});return t.fillText(...q)};
  if(k==='scale')return(...q)=>{scales.push(q);return t.scale(...q)};
  if(k==='rect')return(...q)=>{clips.push(q);return t.rect(...q)};
  const v=t[k];return typeof v==='function'?v.bind(t):v;
 },set(t,k,v){t[k]=k==='font'&&typeof v==='object'?v.size+'px Arial':v;return true}});
 d.replay(ctx,[op],1100,1200,1100,1200,()=>null);
 assert(scales.every(([x,y])=>x===1&&y===1),'do not squeeze glyphs');
 return {paints,clips};
}
(async()=>{
 const {d,host,options}=await fixture();let integrated=0;
 for(const w of [329,364,402,715]){
  const opts={displaySize:{width:w,height:Math.round(w*.467),family:w===715?'systemExtraLarge':'systemMedium'},widgetFamily:w===715?'extraLarge':'medium'};
  const kind=(k,id,title,h,m,endH,endM)=>({kind:k,identifier:id,title,color:'#45977A',start:at(h,m),end:at(endH,endM),sourceIsAllDay:false});
  const a=kind('event','left',sampleTitle,13,0,13,20);
  const r=kind('reminder','right','REUNIÃO',15,0,16,0);
  const m=await render(host,options(at(12),[a,r],opts));
  assert.equal(a.title,sampleTitle);
  const titles=flatten(m.image).filter(x=>x.ink?.overflowRight);
  const title=titles.find(x=>x.text===sampleTitle), rem=titles.find(x=>x.ink.markerColor&&x.text.includes('REUNI'));
  assert(title&&rem,'rendered source titles remain intact in the model');
  assert(title.ink.collisionLimitX<rem.rect.x,'event ends with a gap before next reminder marker');
  const actual=capture(d,title).paints.at(-1);
  assert(actual.text.endsWith('\u2026')&&count(actual.text)<=29);
  assert(actual.x+actual.m.actualBoundingBoxRight<title.ink.collisionLimitX);
  const regular={...title,rect:{...title.rect,x:5,width:40},point:{...title.point,x:5},text:'I'.repeat(42),ink:{...title.ink,collisionLimitX:undefined}};
  const expected = w===715 ? 'I'.repeat(42) : 'I'.repeat(29)+'\u2026';
  assert.equal(capture(d,regular).paints.at(-1).text,expected,'Only the medium widget limits wide titles to 30 characters');
  const remBlocked={...rem,text:sampleTitle,ink:{...rem.ink,collisionLimitX:rem.rect.x+140}};
  const remPaint=capture(d,remBlocked).paints.at(-1);
  assert(remPaint.text.endsWith('\u2026')&&count(remPaint.text)<=29&&remPaint.x+remPaint.m.actualBoundingBoxRight<remBlocked.ink.collisionLimitX);
  const x=regular.rect.x;
  const wide={...regular,text:'W'.repeat(180),ink:{...regular.ink,collisionLimitX:x+600}};
  assert.equal(count(capture(d,wide).paints.at(-1).text),w===715?29:30,'cap includes the ellipsis');
  const unicode={...regular,text:'A👩🏽‍🔧'+'W'.repeat(90),ink:{...regular.ink,collisionLimitX:x+140}};
  assert([...sg.segment(capture(d,unicode).paints.at(-1).text)].some(p=>p.segment==='👩🏽‍🔧'));
  const birthday={...regular,type:'birthdayTitle',text:sampleTitle,ink:{...regular.ink,outsideColor:'#FFFFFF',surfaceRightX:65,collisionLimitX:x+145}};
  assert(capture(d,birthday).paints.every(p=>p.text.endsWith('\u2026')&&count(p.text)<=29));
  const {limit}=await probe(host,options(at(12),[],opts));
  const mine={},others=[{item:mine,x:50,y:9,height:10},{item:{},x:60,y:20,height:10},{item:{},x:80,y:10,height:10},{item:{},x:120,y:15,height:10}];
  assert(limit(others,mine,12,10,10)<80&&limit(others,mine,12,10,10)>60);
  assert.equal(limit(others.slice(0,2),mine,12,10,10),undefined,'skip own bar and other row');
  integrated++;
 }
 console.log('PASS: title clearance, fixed font, marker+birthday, Unicode, 30-character medium cap and legacy collision limit on '+integrated+' widget sizes');
})().catch(e=>{console.error(e);process.exitCode=1});
