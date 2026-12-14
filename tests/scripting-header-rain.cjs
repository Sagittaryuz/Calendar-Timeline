const assert=require('node:assert/strict');
const {fixture,compile,raw}=require('./scripting-rolling.cjs');
process.env.TZ='America/Sao_Paulo';
const at=(day,h)=>new Date(2026,11,day,h);
const sample=(day,h,rainMM,extra={})=>({timestamp:+at(day,h+1),rainStartTimestamp:+at(day,h),
  rainMM,rainChance:0,temperature:23,...extra});
const daily=Object.fromEntries(Array.from({length:7},(_,i)=>['2026-12-'+(13+i),{minimum:19,maximum:31,symbol:'d400'}]));
const hours=[
  sample(13,0,.2),sample(13,4,.3),sample(13,5,1),sample(13,10,3),sample(13,15,10),sample(13,20,100),
  sample(14,4,.3),sample(14,23,10,{rainStartTimestamp:undefined}),
  sample(15,0,.3),sample(16,22,10),sample(17,10,0,{rainChance:100}),sample(18,5,null,{rainChance:100})
];
const drops=h=>h.rain.ops.filter(o=>o.type==='fillPath'&&o.state.fill.hex==='17BAEC');
const x=o=>o.path[0][1],height=o=>o.path[2].at(-1)-o.path[0][2];
(async()=>{
  const {host,options,d}=await fixture(),render=compile(raw.replace("return {temporal:","return {testRainCap:timelineRainGlyphCap(),temporal:"));
  for(const width of [329,364,402,715]){
    const run=async hours=>{
      const m=await render(host,options(at(13,16),[],{widgetFamily:width===715?'extraLarge':'medium',
        displaySize:{width,height:Math.round(width*.467),family:width===715?'systemExtraLarge':'systemMedium'},hourlyWeather:{daily,hours}}));
      const rim=m.image.ops.find(o=>o.type==='titleGlass').rect;
      return {...m.image.ops.find(o=>o.type==='weekdayDividers'),cap:m.testRainCap,rimBottom:rim.y+rim.height};
    };
    const wet=await run(hours),empty=await run([]),headers=wet.headers,dry=empty.headers;
    const {createCanvas}=require('@napi-rs/canvas'),native=createCanvas(1,1).getContext('2d');
    const ctx=new Proxy(native,{get(t,k){return typeof t[k]==='function'?t[k].bind(t):t[k]},
      set(t,k,v){t[k]=k==='font'?v.size+'px Arial':v;return true}});
    const lines=d.weekdayDividerRects(ctx,wet);
    assert.deepEqual(lines,d.weekdayDividerRects(ctx,empty));
    assert.equal(lines.length,6);
    const mid=lines[0].y+lines[0].height/2,step=lines[1].x-lines[0].x;
    for(const [i,h] of headers.entries()){
      const p=d.headerPlan(ctx,h);
      assert.deepEqual(p,d.headerPlan(ctx,dry[i]));
      assert.equal(p.rowTops.length,3);
      assert.equal(h.title.state.font.size,36);
      assert.deepEqual(h.weather.ops,dry[i].weather.ops);
      assert(!h.weather.ops.some(o=>o.type==='fillPath'&&o.state.fill.hex==='17BAEC'));
      const title=['word','number'].map(k=>[d.headerInkBounds(ctx,h[k]),p[k].y]);
      const first=Math.min(...title.map(([b,y])=>b.top+y));
      assert(Math.abs((first+p.rain.bottom)/2-mid)<1e-6);
      const titleBottom=Math.max(p.word.bounds.bottom,p.number.bounds.bottom,...title.map(([b,y])=>b.bottom+y));
      const fit=p.weather.fit;
      assert(fit.scale>0.7&&fit.scale<=1);
      assert(fit.top>titleBottom&&fit.bottom<p.rain.y);
      const weatherTop=p.weather.bounds.top,weatherBottom=p.weather.bounds.bottom;
      assert(weatherTop>=fit.top-1e-6&&weatherBottom<=fit.bottom+1e-6);
      assert(Math.abs((weatherTop-titleBottom)-(p.rain.y-weatherBottom))<1e-6);
      assert(Math.abs(p.block.top-first)<1e-6);
      for(const line of lines){
        assert(Math.abs(first-line.y)<1e-6);
        assert(Math.abs(p.rain.bottom-(line.y+line.height))<1e-6);
      }
      assert(p.rain.bottom<h.frame.y+h.frame.height);
      const clearance=(wet.rimBottom-p.rain.bottom)*Math.round(width*.467)/510;
      assert(clearance>=1-1e-6);
      if(width!==715)assert(Math.abs(clearance-1)<1e-6);
      assert.equal(h.rain.height,wet.cap.rowHeight);
      assert(h.rain.height<=8*1.55+1e-6);
      for(const drop of drops(h)){
        const dx=x(drop)-h.shared.weekFrameLeft-i*step;
        assert(dx>step*.1&&dx<step*.9);
        assert(drop.path[0][2]>=-1e-6&&height(drop)<=wet.cap.height+1e-6);
        assert(2*Math.abs(drop.path[1].at(-2)-x(drop))<=wet.cap.width+1e-6);
      }
    }
    // A native-style bridge can report a zero-origin text rectangle but draw with a different top anchor.
    const canvas=createCanvas(1092,140),probe=canvas.getContext('2d');
    const labels=new Set(headers[0].weather.ops.filter(o=>o.type==='text').map(o=>o.text));
    let tempPaints=0,fontSize=22;
    const uikit=new Proxy(probe,{get(t,k){
      if(k==='measureText')return value=>{
        const m=t.measureText(value);
        return {width:m.width,actualBoundingBoxLeft:m.actualBoundingBoxLeft,actualBoundingBoxRight:m.actualBoundingBoxRight,
          actualBoundingBoxAscent:0,actualBoundingBoxDescent:fontSize*0.60,fontBoundingBoxAscent:fontSize};
      };
      if(k==='fillText')return (value,x,y,...rest)=>{
        if(!labels.has(value))return t.fillText(value,x,y,...rest);
        tempPaints++;t.save();t.fillStyle='#FF00FE';t.fillText(value,x,y+2,...rest);t.restore();
      };
      const v=t[k];return typeof v==='function'?v.bind(t):v;
    },set(t,k,v){if(k==='font'){fontSize=v.size;t.font=v.size+'px Arial'}else t[k]=v;return true}});
    const uiHeader={...headers[0],shared:{...headers[0].shared}};
    const uiWeek={...wet,headers:[uiHeader,...headers.slice(1)]};
    d.weekdayDividerRects(uikit,uiWeek);
    const uiPlan=d.headerPlan(uikit,uiHeader);
    d.replay(uikit,[uiHeader],1092,510,1092,510,()=>null);
    assert.equal(tempPaints,2);
    const {data}=probe.getImageData(0,0,1092,140);
    const ys=[];
    for(let y=0;y<140;y++)for(let x=0;x<1092;x++){
      const i=(y*1092+x)*4;
      if(data[i]>240&&data[i+1]<12&&data[i+2]>240&&data[i+3]>95){ys.push(y);break;}
    }
    assert(ys.length>=6,'Both temperatures must paint visibly, not disappear through the row mask');
    assert(ys[0]>=Math.floor(uiPlan.weather.fit.top)&&ys.at(-1)<Math.ceil(uiPlan.weather.fit.bottom));
    const [all,pair,early,late]=headers.map(drops);
    assert.deepEqual(headers.map(h=>drops(h).length),[5,2,1,1,0,0,0]);
    for(let i=1;i<5;i++)assert(Math.abs(x(all[i])-x(all[i-1])-(x(all[1])-x(all[0])))<1e-6);
    assert(Math.abs(x(pair[0])-step-x(all[0]))<1e-6&&Math.abs(x(pair[1])-step-x(all[4]))<1e-6);
    assert(Math.abs(x(early[0])-2*step-x(all[0]))<1e-6);assert(Math.abs(x(late[0])-3*step-x(all[4]))<1e-6);
    assert.equal(height(all[0]),height(early[0]));
    assert(height(all[0])<height(all[1])&&height(all[1])<height(all[2])&&height(all[2])<height(all[3]));
    assert.equal(height(all[3]),height(all[4]));
    assert.deepEqual(headers[0].shared.icons,dry[0].shared.icons);
    // 02:00 UTC on Monday is 23:00 Sunday in SÃƒÂ£o Paulo.
    const boundary=await run([{timestamp:Date.UTC(2026,11,14,3),temperature:22,rainMM:1}]);
    assert.deepEqual(boundary.headers.map(h=>drops(h).length),[1,0,0,0,0,0,0]);
    assert.equal(x(drops(boundary.headers[0])[0]),x(all[4]));
    const rate=await run([sample(13,5,0,{rainRate:12}),sample(13,9,.2),sample(13,19,.3)]);
    assert(drops(rate.headers[0]).every((drop,i)=>Math.abs(x(drop)-x(all[i===0?1:3]))<1e-6));
    assert(height(drops(rate.headers[0])[0])<=rate.headers[0].rain.height);
  }
  console.log('PASS: fixed local header rain slots, midnight, peaks, cap, rate, probability only, no data and unchanged icon bounds at 329/364/402/715 pt');
})().catch(e=>{console.error(e);process.exitCode=1});
