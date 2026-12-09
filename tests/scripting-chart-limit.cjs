const assert = require('node:assert/strict');
const {fixture,compile,flatten,raw} = require('./scripting-rolling.cjs');
const render = compile(raw.replace('return {temporal:',
  `return {selected:selectedItems,badgeEdges:selectedItems.filter(i=>i.isOverflow).map(i=>({civil:timeToX(i.overflowDayEnd)-timelineDayBoundaryGap(),visible:timelineVisibleContentBounds(i.badgeRect.y,i.badgeRect.height).right})),band:{solarY:CANVAS.timelineTop+solarLineY()+solarLineThickness()/2,top:CANVAS.timelineTop+timelineChartTop(),bottom:CANVAS.timelineTop+timelineChartBottom(),legendTop:CANVAS.timelineTop+dayChangeLegendCenterY()-bottomHourLegendTextHeight()/2,legendGap:scaleVertical(4),gap:scaleVertical(4),panelY:CANVAS.timelineTop},actual:selectedItems.filter(i=>!i.isOverflow&&!isBirthdayItem(i)).map(i=>({id:i.identifier,...timelineBarVerticalRect(i),height:timelineBarHeight(i),decor:i.isPendingDayCarryover?pendingDayCarryoverBorderOutset()+scaleVertical(SETTINGS.pendingDayCarryoverBorderWidth)/2:0})),temporal:`));
const at = (day,h=0,m=0) => new Date(2026,11,day,h,m);
const event = (id,start,end,extra={}) => ({
  kind:'event',identifier:id,title:id,start,end,color:'#2288EE',...extra
});
const charts = model => model.selected.filter(item => !item.isOverflow && !item.isBirthdayGroup);
const near = (a,b) => assert(Math.abs(a-b)<1e-6,`${a} ≈ ${b}`);
function assertFullHeight(model) {
  const rows = charts(model).map(item=>item.gridRow).sort();
  assert.deepEqual(rows,[0,1,2,3,4],'Five charts of one day fill five distinct lanes');
  assert(charts(model).every(item=>item.layoutRows===5),'No sixth lane');
  const {top,bottom,gap}=model.band;
  near(bottom,model.band.legendTop-model.band.legendGap);
  const rowHeight=(bottom-top)/5;
  assert(rowHeight-gap>42,'Bars are taller than the previous fixed maximum');
  for(let i=0;i<5;i++){
    const y=top+i*rowHeight+gap/2;
    assert(model.touchSplit.charts.some(rect=>Math.abs(rect.y-y)<1e-6 &&
      Math.abs(rect.height-(rowHeight-gap))<1e-6),`Lane ${i+1} uses its full height except the gutter`);
  }
  near(model.touchSplit.y,model.band.solarY);
}

(async()=>{
  const {host,options} = await fixture();
  const now=at(2,8);
  const stacked=Array.from({length:11},(_,i)=>event('overlap-'+i,at(2,9),at(2,10)));
  const spaced=Array.from({length:11},(_,i)=>event('spaced-'+i,at(2,9+i),at(2,9+i,15)));
  for(const input of [stacked,spaced]){
    for(const n of [0,1,4,5,6,8,11]){
      const agenda=input.slice(0,n).reverse(),saved=JSON.stringify(agenda);
      const model=await render(host,options(now,agenda));
      assert.equal(JSON.stringify(agenda),saved,'Agenda is not modified');
      assert.equal(charts(model).length,Math.min(n,5),'No sixth chart, even with shared rows');
      assert.equal(model.touchSplit.charts.length,charts(model).length,'Overflow adds no chart or touch row');
      if(n>=5) assertFullHeight(model);
      if(input===stacked && n>5){
        assert.equal(model.selected.find(item=>item.isOverflow)?.title,'+'+(n-5)+' E.');
        assert(flatten(model.image).some(op=>op.type==='text'&&op.text==='+'+(n-5)+' E.'));
      }
      if(input===spaced) assert.deepEqual(charts(model).map(item=>item.identifier),input.slice(0,Math.min(n,5)).map(item=>item.identifier));
    }
  }

  const today=spaced.slice(0,2);
  const tomorrow=Array.from({length:5},(_,i)=>event('future-'+i,at(3,i+1),at(3,i+1,15)));
  const birthday=event('birthday',at(2),at(3),{isAllDay:true,isBirthday:true});
  const across=await render(host,options(now,[...tomorrow,...today,birthday]));
  assert.deepEqual(charts(across).map(i=>i.identifier),[...today,...tomorrow].map(i=>i.identifier));
  assert.deepEqual(charts(across).slice(2).map(i=>i.gridRow).sort(),[0,1,2,3,4],'Tomorrow can use all five lanes, preferring free lanes around carryover');
  assert(across.selected.some(i=>i.isBirthdayGroup&&i.gridRow===i.layoutRows-1),'Today birthday gets the bottom row before tomorrow');
  assert.equal(across.selected.filter(i=>!i.isOverflow).length,8);
  const withRoom=await render(host,options(now,[...today,tomorrow[0],birthday]));
  assert(withRoom.selected.some(i=>i.isBirthdayGroup&&Number.isInteger(i.gridRow)),'A birthday uses a regular chart row when the window has space');
  assert(!across.selected.some(i=>i.isOverflow),'No badge when neither day exceeds five');
  const dayA=Array.from({length:7},(_,i)=>event('a-'+i,at(2,14),at(2,16)));
  const dayB=Array.from({length:8},(_,i)=>event('b-'+i,at(3,8),at(3,10)));
  const dense=await render(host,options(at(2,12),[...dayA,...dayB]));
  assert.equal(charts(dense).length,10);
  const badgeRects=dense.selected.filter(i=>i.isOverflow).map(i=>i.badgeRect);
  assert.equal(badgeRects.length,2,'One overlay per crowded date');
  assert.equal(dense.touchSplit.charts.length,10,'No extra rows or touch rectangles');
  const sparse=await render(host,options(at(2,12),[...dayA.slice(0,5),...dayB.slice(0,5)]));
  assert.deepEqual(dense.touchSplit.charts,sparse.touchSplit.charts,'Adding hidden entries does not move or shrink any chart');
  assert.equal(dense.band.top,sparse.band.top,'No overflow rail');
  assert(badgeRects.some(r=>r.x+r.width<=dense.temporal.midnightX),'Today badge stays on today side');
  assert(badgeRects.some(r=>r.x>=dense.temporal.midnightX),'Tomorrow badge stays on tomorrow side');
  for(const [index,badge] of dense.selected.filter(i=>i.isOverflow).entries()){
    assert.equal(badge.gridRow,4,'Overlay is on the last of the five rows');
    const r=badge.badgeRect,y=r.y+dense.band.panelY;
    assert(dense.touchSplit.charts.some(c=>
      Math.abs(y-c.y)<1e-6&&Math.abs(r.height-c.height)<1e-6),'Badge has exactly the chart height and vertical alignment');
    const edge=dense.badgeEdges[index];
    near(r.x+r.width,Math.min(edge.civil,edge.visible));
    const lastChart=dense.touchSplit.charts.filter(c=>Math.abs(y-c.y)<1e-6&&c.x<r.x).at(-1);
    assert(lastChart && lastChart.x+lastChart.width<r.x,'Short timed charts retain their time instead of stretching to the badge');
    const ops=flatten(dense.image);
    const count=ops.find(o=>o.type==='text'&&o.text===badge.title);
    const title=ops.find(o=>o.type==='text'&&o.text===(badge.title==='+2 E.'?'A-4':'B-4'));
    assert.equal(count.state.font.name,title.state.font.name,'Badge uses the chart title font and weight');
    assert(count.state.font.size<=title.state.font.size,'Badge title stays compact');
    assert(count.ink.singleLine,'Badge keeps the abbreviation on the same line');
    assert.equal(count.state.align,'center','Badge text is centred in its rectangle');
  }
  for(const [day,label] of [[2,'+2 E.'],[3,'+3 E.']]){
    assert.equal(charts(dense).filter(i=>i.start.getDate()===day).length,5);
    const badges=dense.selected.filter(i=>i.isOverflow&&i.overflowDayStart.getDate()===day);
    assert.deepEqual(badges.map(i=>i.title),[label]);
    assert(flatten(dense.image).some(op=>op.type==='text'&&op.text===label));
  }
  const carry=Array.from({length:5},(_,i)=>({
    kind:'reminder',identifier:'carry-'+i,title:'PENDÊNCIA '+i,
    start:at(2),end:at(3),sourceIsAllDay:true,color:'#E28C45'
  }));
  const pending=await render(host,options(at(2,15),carry));
  const rowHeight=(pending.band.bottom-pending.band.top)/5;
  assert.equal(pending.actual.length,5);
  for(const {centerY,height,decor} of pending.actual){
    assert.equal(decor,0,'Pending charts no longer get a carryover border');
    near(height+2*decor,rowHeight-pending.band.gap);
    assert(pending.band.panelY+centerY-height/2-decor>=pending.band.top);
    assert(pending.band.panelY+centerY+height/2+decor<=pending.band.bottom);
  }
  console.log('PASS: widget chart-limit scenarios; five full-height lanes, with spaced charts and independently ordered days, with priority and overflow preserved.');
})().catch(error=>{console.error(error);process.exitCode=1});
