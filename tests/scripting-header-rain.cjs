const assert=require('node:assert/strict');
const {fixture,compile,raw}=require('./scripting-rolling.cjs');
const cp=require('node:child_process');
process.env.TZ='America/Sao_Paulo';
const at=(day,h)=>new Date(2026,11,day,h);
const sample=(day,h,rainMM,extra={})=>({timestamp:+at(day,h+1),rainStartTimestamp:+at(day,h),
  rainMM,rainChance:0,temperature:23,...extra});
const daily=Object.fromEntries(Array.from({length:7},(_,i)=>['2026-12-'+(13+i),{minimum:19,maximum:31,symbol:'d400',...(i===0?{dailyRainChance:62}:i===4?{dailyRainChance:0}:{})}]));
const hours=[
  sample(13,0,.2,{rainChance:12}),sample(13,4,.3,{rainChance:17}),sample(13,5,1,{rainChance:25}),sample(13,10,3,{rainChance:45}),sample(13,15,10,{rainChance:68}),sample(13,20,100,{rainChance:88}),
  sample(14,4,.3),sample(14,23,10,{rainStartTimestamp:undefined}),
  sample(15,0,.3),sample(16,22,10),sample(17,10,0,{rainChance:100}),sample(18,5,null,{rainChance:100})
];
const shades=['353C48','596575','2B698B','248FBD','48BFEE','8DDFFF'];
const dashes=h=>h.rain.ops.filter(o=>o.type==='fillRect'&&shades.includes(o.state.fill.hex));
const rainLabels=h=>h.rain.ops.filter(o=>o.type==='text'&&/^(\d+%|—)$/.test(o.text)).map(o=>o.text);
(async()=>{
  const {host,options,d}=await fixture(),render=compile(raw.replace("return {temporal:","return {testRainCap:timelineRainGlyphCap(),getDaily:loadDailyRainProbabilities,temporal:"));
  const data={daily:{time:['2026-12-13','2026-12-14','2026-12-15','2026-12-16']}};
  for(let i=0;i<31;i++)data.daily[i===0?'rain_sum':'rain_sum_member'+String(i).padStart(2,'0')]=[i<22?0.1:0.05,0,i<24?0.1:null,3];
  let calls=0, fail=false;
  global.UUID={string:()=>'test-daily'};
  host.Request=class{constructor(url){this.url=new URL(url);calls++}
    async loadJSON(){assert.equal(this.url.host,'ensemble-api.open-meteo.com');assert.equal(this.url.searchParams.get('daily'),'rain_sum');assert.equal(this.url.searchParams.get('timezone'),'America/Sao_Paulo');assert.equal(this.url.searchParams.get('latitude'),'-17.88');assert.equal(this.timeoutInterval,4);if(fail)throw Error('offline');return data;}};
  const files=new Map(),fm={documentsDirectory:()=>'/weather',joinPath:(a,b)=>a+'/'+b,fileExists:k=>files.has(k),readString:k=>files.get(k),
    writeString:(k,v)=>files.set(k,v),remove:k=>files.delete(k),move:(a,b)=>{files.set(b,files.get(a));files.delete(a)}};
  const probe=await render(host,options(at(13,16)));
  const old=compile(cp.execFileSync('git',['show','b58347b:scripting/scripts/Calendar Timeline Scripting/original-engine.js'],{encoding:'utf8'}));
  const compareOptions=options(at(14,14),[],{displaySize:{width:364,height:170,family:'systemMedium'},hourlyWeather:{daily,hours}});
  const before=await old(host,compareOptions),after=await render(host,compareOptions);
  const outsideHeader=model=>JSON.parse(JSON.stringify(model.image.ops.filter(o=>!['header','weekdayDividers'].includes(o.type)),
    (key,value)=>{
      if(key==='weekHoursMask')return undefined;
      if(['fillPath','strokePath'].includes(value?.type)&&value.path?.length>0&&value.path.length%6===0&&
        value.path.every((v,i)=>v[0]===['moveTo','bezierCurveTo','bezierCurveTo','bezierCurveTo','bezierCurveTo','closePath'][i%6]))
        return {...value,state:{...value.state,fill:null}};
      return value;
    }));
  assert.deepEqual(outsideHeader(after),outsideHeader(before),
    'weather timeline, drops, frame and other content remain unchanged');
  assert.deepEqual(after.temporal,before.temporal);assert.deepEqual(after.touchSplit,before.touchSplit);
  const location={latitude:-17.88,longitude:-51.72};
  const estimated=await probe.getDaily(location,fm);
  assert.deepEqual(estimated,{'2026-12-13':71,'2026-12-14':0,'2026-12-16':100});
  assert.deepEqual(await probe.getDaily(location,fm),estimated);
  assert.equal(calls,1,'One request supplies the week and recent repeats reuse local cache.');
  fail=true;
  for(const [k,v] of files){const row=JSON.parse(v);row.fetchedAt-=6*3600000;files.set(k,JSON.stringify(row));}
  assert.deepEqual(await probe.getDaily(location,fm),estimated,'An outage preserves a recent same-location forecast.');
  assert.deepEqual(await probe.getDaily({...location,longitude:-51.77},fm),{},'No reuse at a different grid location.');
  for(const width of [329,364,402,715]){
    const run=async hours=>{
      const m=await render(host,options(at(13,16),[],{widgetFamily:width===715?'extraLarge':'medium',
        displaySize:{width,height:Math.round(width*.467),family:width===715?'systemExtraLarge':'systemMedium'},hourlyWeather:{daily,hours,dailyRainChances:estimated}}));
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
      assert(Math.abs((p.block.top+p.rain.bottom)/2-mid)<1e-6);
      const titleBottom=Math.max(p.word.bounds.bottom,p.number.bounds.bottom,...title.map(([b,y])=>b.bottom+y));
      const fit=p.weather.fit;
      assert(fit.scale>0.7&&fit.scale<=1);
      assert(fit.top>titleBottom&&fit.bottom<p.rain.y);
      const weatherTop=p.weather.bounds.top,weatherBottom=p.weather.bounds.bottom;
      assert(weatherTop>=fit.top-1e-6&&weatherBottom<=fit.bottom+1e-6);
      assert(Math.abs((weatherTop+weatherBottom)/(2)-fit.y)<1e-6);
      assert(Math.abs(p.block.top-(title[0][0].top+title[0][1]))<1e-6);
      for(const line of lines){
        assert(Math.abs(p.block.top-line.y)<1e-6);
        assert(Math.abs(p.rain.bottom-(line.y+line.height))<1e-6);
      }
      assert(p.rain.bottom<h.frame.y+h.frame.height);
      const clearance=(wet.rimBottom-p.rain.bottom)*Math.round(width*.467)/510;
      assert(clearance>=1-1e-6);
      if(width!==715)assert(clearance>1&&clearance<=3+1e-6);
      assert.equal(h.rain.height,wet.cap.rowHeight);
      assert(h.rain.height<=8*1.55+1e-6);
      const ds=dashes(h);
      assert.equal(ds.length,4);
      for(const [j,dash] of ds.entries()){
        const dx=dash.rect.x-h.shared.weekFrameLeft-i*step;
        assert(dx>=step*.1-1e-6&&dx+dash.rect.width<step*.9);
        assert(Math.abs(dash.rect.y+dash.rect.height-h.rain.height)<1e-6);
        if(j)assert(Math.abs(dash.rect.x-ds[j-1].rect.x-step*.103)<1e-6);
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
    assert.deepEqual(dashes(headers[0]).map(o=>o.state.fill.hex),shades.slice(2));
    assert.deepEqual(rainLabels(headers[0]),['62%']);
    assert.deepEqual(rainLabels(headers[1]),['0%']);
    assert.deepEqual(rainLabels(headers[2]),['—']);
    assert.deepEqual(rainLabels(headers[3]),['100%']);

    const label=h=>h.rain.ops.find(o=>o.type==='text'&&/^(\d+%|—)$/.test(o.text));
    assert.equal(label(headers[0]).state.text.hex,shades[4]);
    assert.equal(label(headers[3]).state.text.hex,dashes(headers[0]).at(-1).state.fill.hex);
    assert.equal(label(headers[3]).state.text.alpha,1);
    assert.equal(label(headers[1]).state.text.hex,'596575');
    assert.equal(label(headers[2]).state.text.hex,'969EA9');
    assert.equal(label(headers[0]).state.text.alpha,1);

    const percentCanvas=createCanvas(2184,140),percentContext=percentCanvas.getContext('2d');
    for(const h of [headers[0],headers[1],headers[2],headers[3]]){
      const aligned=d.headerRainRowOps(percentContext,h.rain);
      assert.equal(aligned.length,5,'four blocks and daily value without a track');
      const [first,second,third,last,number]=aligned;
      assert(Math.abs((first.rect.x+last.rect.x+last.rect.width)/2-h.rain.centerX)<1e-6,'blocks centered');
      assert(second.rect.x+second.rect.width<number.rect.x&&number.rect.x+number.rect.width<third.rect.x);
      function lowerEdge(item){
        percentContext.clearRect(0,0,2184,140);
        percentContext.save();percentContext.translate(0,22);
        d.replay(percentContext,[item],1092,59,2184,118,()=>null);
        percentContext.restore();
        const r=item.rect,x=Math.floor(r.x*2),w=Math.ceil(r.width*2)+2;
        const pixels=percentContext.getImageData(x,0,w,140).data;
        let bottom=-1;
        for(let i=3;i<pixels.length;i+=4)if(pixels[i]>25)bottom=Math.floor(i/4/w);
        return bottom;
      }
      assert(lowerEdge(first)>=0,'block is painted');
    }

    assert.deepEqual(rainLabels(headers[4]),['0%']);
    assert.deepEqual(rainLabels(headers[5]),['—']);
    assert.deepEqual(dashes(headers[4]).map(o=>o.state.fill.hex),[shades[0],shades[5],shades[0],shades[0]]);
    assert(dashes(dry[1]).every(o=>o.state.fill.hex===shades[0]));
    assert.deepEqual(headers[0].shared.icons,dry[0].shared.icons);
    const boundary=await run([{timestamp:Date.UTC(2026,11,14,3),temperature:22,rainMM:0,rainChance:87}]);
    assert.deepEqual(dashes(boundary.headers[0]).map(o=>o.state.fill.hex),[shades[0],shades[0],shades[0],shades[5]]);

    // Rain evidence without an hourly chance must not disappear, including
    // when another hour in that slot has a valid zero chance.
    const missing=(day,h,mm=2)=>sample(day,h,mm,{headerRainChance:null});
    const observed=await run([sample(14,10,0,{headerRainChance:0}),missing(14,14),
      sample(14,15,0,{headerRainChance:0}),missing(14,23),missing(15,0)]);
    assert.deepEqual(dashes(observed.headers[1]).map(o=>o.state.fill.hex),
      [shades[0],shades[1],shades[2],shades[2]]);
    assert.deepEqual(dashes(observed.headers[2]).map(o=>o.state.fill.hex),
      [shades[2],shades[0],shades[0],shades[0]]);
    assert.deepEqual(rainLabels(observed.headers[1]),['0%']);
    const edge=await run([missing(14,15),sample(14,14,0,{headerRainChance:0})]);
    assert.deepEqual(dashes(edge.headers[1]).map(o=>o.state.fill.hex),
      [shades[0],shades[0],shades[2],shades[0]]);
    const explicitZero=await run([sample(14,14,2,{headerRainChance:0})]);
    assert.equal(dashes(explicitZero.headers[1])[2].state.fill.hex,shades[1]);
    const ranked=await run([missing(14,14),sample(14,12,0,{headerRainChance:85})]);
    assert.equal(dashes(ranked.headers[1])[2].state.fill.hex,shades[5]);
    const radar=await run([sample(14,14,0,{headerRainChance:null,rainIntervals:[{
      timestamp:+at(14,14),coveredMinutes:15,rainMM:0.3,rainRate:1.2,hasRain:true}]})]);
    assert.equal(dashes(radar.headers[1])[2].state.fill.hex,shades[2]);
    const dryRadar=await run([sample(14,14,2,{headerRainChance:null,rainIntervals:[0,15,30,45].map(m=>({
      timestamp:+at(14,14)+m*60000,coveredMinutes:15,rainMM:0,rainRate:0,hasRain:false}))})]);
    assert.equal(dashes(dryRadar.headers[1])[2].state.fill.hex,shades[0]);

    for(const [hour,slot] of [[0,0],[5,0],[6,1],[11,1],[12,2],[17,2],[18,3],[23,3]]){
      const point=await run([sample(14,hour,0,{headerRainChance:95})]);
      const values=dashes(point.headers[1]).map(o=>o.state.fill.hex);
      assert.equal(values[slot],shades[5],`hour ${hour} belongs to slot ${slot}`);
      assert.equal(values.filter(x=>x===shades[5]).length,1);
    }

  }
  console.log('PASS: weekly chance dashes, probability-only data, daily 0% and no data, midnight, bounds and unchanged icon bounds at 329/364/402/715 pt');
})().catch(e=>{console.error(e);process.exitCode=1});
