const assert=require('node:assert/strict'),path=require('node:path'),c=require('@napi-rs/canvas');
const {fixture,compile,raw}=require('./scripting-rolling.cjs');
for(const weight of ['SemiBold','Black'])c.GlobalFonts.registerFromPath(
  path.join(__dirname,'fixtures/fonts/BarlowCondensed-'+weight+'.ttf'),'Test'+weight);

// Keep the real rasterizer. Only vary the vertical metrics reported to the renderer.
function raster(mode){
  const real=c.createCanvas(1092,130).getContext('2d');
  const ctx=new Proxy(real,{
    set(t,k,v){
      if(k==='font')t.font=v.size+'px '+(v.name.startsWith('AvenirNextCondensed')?
        (v.name.endsWith('Heavy')?'TestBlack':'TestSemiBold'):'Arial');
      else t[k]=v;
      return true;
    },
    get(t,k){
      if(k==='measureText'&&mode==='digits'&&t.textBaseline==='top'&&t.font.includes('Test'))return text=>{
        const m=t.measureText(text);
        // A taller date used to pull the word down with it.
        return /^\d{2}$/.test(text)?{...m,actualBoundingBoxAscent:m.actualBoundingBoxAscent+2}:m;
      };
      if(k==='measureText'&&mode==='zero')return text=>{
        const saved=t.textBaseline;
        t.textBaseline='top';const top=t.measureText(text);
        t.textBaseline='alphabetic';const m=t.measureText(text);t.textBaseline=saved;
        return {...m,actualBoundingBoxAscent:0,actualBoundingBoxDescent:m.actualBoundingBoxAscent+m.actualBoundingBoxDescent,
          fontBoundingBoxAscent:m.actualBoundingBoxAscent-top.actualBoundingBoxAscent};
      };
      if(k==='fillText')return (text,x,y)=>{
        t.save();
        if(/^[A-Z]{3}$/.test(text))t.fillStyle='#ff00ff';
        t.fillText(text,x,y);t.restore();
      };
      return typeof t[k]==='function'?t[k].bind(t):t[k];
    }
  });
  return {real,ctx};
}
(async()=>{
  const {host,options,d}=await fixture(),render=compile(raw);
  const now=new Date(2026,11,14,14,20);
  const daily=Object.fromEntries(Array.from({length:7},(_,i)=>['2026-12-'+(13+i),{minimum:17,maximum:32,symbol:'d400'}]));
  const hours=[{timestamp:+new Date(2026,11,14,9),rainMM:5,temperature:20}];
  for(const width of [329,364,402,715])for(const mode of ['top','digits','zero']){
    const {real,ctx}=raster(mode);
    const model=await render(host,options(now,[],{widgetFamily:width===715?'extraLarge':'medium',
      displaySize:{width,height:Math.round(width*.467),family:width===715?'systemExtraLarge':'systemMedium'},hourlyWeather:{daily,hours}}));
    const div=model.image.ops.find(o=>o.type==='weekdayDividers');
    const lines=d.weekdayDividerRects(ctx,div);
    d.replay(ctx,[div],1092,510,1092,510,()=>null);
    const pixels=()=>real.getImageData(0,0,1092,130).data;
    const rule=Math.floor(pixels().findIndex((a,i)=>i%4===3&&a>12)/(1092*4));
    assert(rule>=0);
    const offsets=[];
    for(const h of div.headers){
      const plan=d.headerPlan(ctx,h);
      real.clearRect(0,0,1092,130);
      d.replay(ctx,[h],1092,510,1092,510,()=>null);
      const rgba=pixels();
      let top=Infinity,bottom=-1;
      for(let i=0;i<rgba.length;i+=4)if(rgba[i]>240&&rgba[i+1]<10&&rgba[i+2]>240&&rgba[i+3]>64){
        const y=Math.floor(i/(1092*4));top=Math.min(top,y);bottom=Math.max(bottom,y);
      }
      offsets.push(top-rule);
      assert(bottom>=0&&bottom<plan.weather.fit.top);
      assert.equal(plan.word.y,plan.number.y);
      assert(plan.number.ink.bottom<plan.weather.fit.top);
      assert(plan.weather.fit.bottom<plan.rain.y);
      assert.equal(plan.rain.bottom,lines[0].y+lines[0].height);
    }
    console.log(width,mode,rule,offsets.join(','));
    assert(offsets.every(v=>Math.abs(v)<=1),'visible weekday top must match the painted divider');
  }
})().catch(e=>{console.error(e);process.exitCode=1});
