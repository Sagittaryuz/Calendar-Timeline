const assert = require('node:assert/strict');
const {fixture,compile,flatten,raw} = require('./scripting-rolling.cjs');
const render = compile(raw.replace('return {temporal:',
  'return {selected:selectedItems,temporal:'));
const at = (day,h=0,m=0) => new Date(2026,11,day,h,m);
const event = (id,start,end,extra={}) => ({
  kind:'event',identifier:id,title:id,start,end,color:'#2288EE',...extra
});
const charts = model => model.selected.filter(item => !item.isOverflow && !item.isBirthdayGroup);

(async()=>{
  const {host,options} = await fixture();
  const now=at(2,8);
  const stacked=Array.from({length:8},(_,i)=>event('overlap-'+i,at(2,9),at(2,10)));
  const spaced=Array.from({length:8},(_,i)=>event('spaced-'+i,at(2,9+i),at(2,9+i,15)));
  for(const input of [stacked,spaced]){
    for(const n of [0,1,4,5,6,8]){
      const agenda=input.slice(0,n).reverse(),saved=JSON.stringify(agenda);
      const model=await render(host,options(now,agenda));
      assert.equal(JSON.stringify(agenda),saved,'Agenda is not modified');
      assert.equal(charts(model).length,Math.min(n,5),'No sixth chart, even with shared rows');
      assert.equal(model.touchSplit.charts.length,charts(model).length+model.selected.filter(i=>i.isOverflow).length);
      if(input===stacked && n>5){
        assert.equal(model.selected.find(item=>item.isOverflow)?.title,'+'+(n-5));
        assert(flatten(model.image).some(op=>op.type==='text'&&op.text==='+'+(n-5)));
      }
      if(input===spaced) assert.deepEqual(charts(model).map(item=>item.identifier),input.slice(0,Math.min(n,5)).map(item=>item.identifier));
    }
  }

  const today=spaced.slice(0,2);
  const tomorrow=Array.from({length:5},(_,i)=>event('future-'+i,at(3,i+1),at(3,i+1,15)));
  const birthday=event('birthday',at(2),at(3),{isAllDay:true,isBirthday:true});
  const across=await render(host,options(now,[...tomorrow,...today,birthday]));
  assert.deepEqual(charts(across).map(i=>i.identifier),[...today,...tomorrow.slice(0,3)].map(i=>i.identifier));
  assert(across.selected.some(i=>i.isBirthdayGroup),'The separate birthday strip is preserved');
  assert.equal(across.selected.find(i=>i.isOverflow)?.title,'+2');
  console.log('PASS: 13 widget chart-limit scenarios; cap across shared rows and midnight, with priority and overflow preserved.');
})().catch(error=>{console.error(error);process.exitCode=1});
