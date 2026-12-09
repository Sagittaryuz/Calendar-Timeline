const assert=require('node:assert/strict');
const {fixture,compile,raw,flatten}=require('./scripting-rolling.cjs');
const render=compile(raw.replace('return {temporal:','return {selected:selectedItems,temporal:'));
const at=(day,h=0)=>new Date(2026,11,9+day,h);
const sg=new Intl.Segmenter('pt-BR',{granularity:'grapheme'});
const input=[
  {kind:'event',identifier:'short',title:'Reunião breve',start:at(0,13),end:at(0,15),color:'#CC0022'},
  {kind:'event',identifier:'exact',title:'A'.repeat(40),start:at(0,15),end:at(0,17),color:'#CC0022'},
  {kind:'reminder',identifier:'long',title:'L'.repeat(38)+'👩‍🔧'+'Á'.repeat(22),start:at(0),end:at(1),sourceIsAllDay:true,color:'#0066CC'},
  {kind:'event',identifier:'birthday',title:'Ana '+ 'da Silva '.repeat(8),start:at(0),end:at(1),isBirthday:true,isAllDay:true,color:'#FFFFFF'},
];
(async()=>{
 const {host,options}=await fixture();
 const original=JSON.stringify(input);
 const m=await render(host,options(at(0,12),input));
 const ops=flatten(m.image), titles=ops.filter(o=>o.type==='birthdayTitle'||o.ink?.overflowRight);
 assert(titles.some(o=>o.text==='REUNIÃO BREVE'));
 assert(titles.some(o=>o.text==='A'.repeat(40)));
 assert(titles.some(o=>o.text==='L'.repeat(38)+'👩‍🔧…'),'Keep the complete emoji before ellipsis');
 assert(titles.some(o=>o.type==='birthdayTitle'&&o.text.endsWith('…')));
 assert(titles.every(o=>Array.from(sg.segment(o.text)).length<=40));
 assert.equal(JSON.stringify(input),original);
 assert.equal(m.selected.find(i=>i.identifier==='long').title,input[2].title);
 console.log('PASS: chart ink limits to 40 graphemes including ellipsis; original names unchanged');
})().catch(e=>{console.error(e);process.exitCode=1});
