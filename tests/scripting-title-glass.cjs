// Production lens: physical iOS is not simulated; compare engine and Canvas locally.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const canvas=require('@napi-rs/canvas'),{fixture,compile,raw}=require('./scripting-rolling.cjs');
process.env.TZ='America/Sao_Paulo';
const engine='scripting/scripts/Calendar Timeline Scripting/original-engine.js';
const baseline=process.env.GLASS_BASELINE??'028ab12';
const flatten=(image)=>image.ops.flatMap(o=>o.image?.ops?[o,...flatten(o.image)]:[o]);
(async()=>{
  const {host,d,options}=await fixture();
  const render=compile(raw.replace('return {temporal:','return {glassWindow:titleWindowGeometry(),temporal:'));
  const prior=compile(cp.execFileSync('git',['show',baseline+':'+engine],{encoding:'utf8'}));
  const prevRelease=compile(cp.execFileSync('git',['show','f1f9b25:'+engine],{encoding:'utf8'}));
  const dividerBaseline=compile(cp.execFileSync('git',['show','8999555:'+engine],{encoding:'utf8'}));
  const bgSource=fs.readFileSync(path.join(__dirname,'../scripting/scripts/Calendar Timeline Scripting/shared-background.js'),'utf8');
  const png=bgSource.match(/iVBORw0KGgo[A-Za-z0-9+/=]+/)[0];
  const bg=await canvas.loadImage(Buffer.from(png,'base64'));
  const field={native:bg,size:{width:bg.width,height:bg.height}};
  function paint(target,model,gradient=true){
    const rawCtx=target.getContext('2d');
    const ctx=new Proxy(rawCtx,{get(o,k){if(k==='drawImage')return (src,...a)=>o.drawImage(src.image,...a);
      if(k==='createLinearGradient'&&!gradient)return undefined;
      const v=o[k];return typeof v==='function'?v.bind(o):v;
    },set(o,k,v){o[k]=k==='font'&&typeof v==='object'?
      'bold '+v.size+'px Arial':v;return true;}});
    const {width,height}=model.image.size;
    const headerOps=model.image.ops.filter(o=>o.type!=='image'||o.rect.y===0);
    const segs=d.segments({size:model.image.size,ops:headerOps});
    for(const seg of segs){if(seg.type==='canvas')d.replay(ctx,seg.ops,width,height,width,height,()=>null);}
    return rawCtx;
  }
  const times=[7,12].flatMap(day=>[[0,0],[6,0],[13,0],[18,0],[23,59]].map(([h,m])=>new Date(2026,11,day,h,m)));
  for(const now of times){
    const localHost={...host,loadWidgetBackdrop:()=>field},o=options(now);
    o.hourlyWeather.daily=Object.fromEntries(Array.from({length:7},(_,i)=>['2026-12-'+String(6+i).padStart(2,'0'),{minimum:20,maximum:30,symbol:'d0'}]));
    const a=await render(localHost,o),b=await prior(localHost,o),previous=await prevRelease(localHost,o);
    const dividers=a.image.ops.filter(op=>op.type==='fillRect'&&op.state.fill.css()==='rgba(255,255,255,0.26)');
    assert.equal(dividers.length,6,'Exactly one divider per gap and none at the outer edges');
    const withoutDividers=a.image.ops.filter(op=>!dividers.includes(op));
    assert.deepEqual(withoutDividers,(await dividerBaseline(localHost,o)).image.ops,'Only divider paint operations may change');
    for(const [i,op] of dividers.entries()){
      const left=a.header[i],right=a.header[i+1];
      assert(Math.abs(op.rect.x+op.rect.width/2-(left.x+left.width+right.x)/2)<1e-7);
      assert(op.rect.y>left.y&&op.rect.y+op.rect.height<left.y+left.height);
      assert(a.image.ops.indexOf(op)>a.image.ops.findIndex(o=>o.type==='weekdayShade'));
      const lensIndex=a.image.ops.findIndex(o=>o.type==='titleGlass');
      assert(lensIndex<0||a.image.ops.indexOf(op)<lensIndex);
    }
    const unchanged=withoutDividers.filter(op=>op.type!=='weekdayShade');
    assert.deepEqual(unchanged,previous.image.ops,'All existing paint operations, including lens and lower timeline, must match 0.3.108');
    const lens=a.image.ops.find(op=>op.type==='titleGlass'),g=a.glassWindow;
    if(!g){assert(!lens);assert(now.getDay()===6&&now.getHours()===23);continue;}
    assert(lens,now.toISOString());assert.equal(lens.backdrop,b.image.ops[0].image.native);
    assert.equal(a.windowEnd-a.windowStart,86400000);
    assert.deepEqual(a.header,b.header);assert.deepEqual(a.temporal,b.temporal);
    const shade=a.image.ops.find(op=>op.type==='weekdayShade');
    assert(shade);assert.equal(shade.rect.x,0);assert.equal(shade.rect.width,a.image.size.width);
    assert(shade.rect.height>=lens.rect.y+lens.rect.height);
    assert(a.image.ops.indexOf(shade)<a.image.ops.indexOf(lens));
    const i=a.image.ops.indexOf(lens),glyphs=a.image.ops.filter(op=>op.type==='header');
    assert(glyphs.length===7&&glyphs.every(op=>a.image.ops.indexOf(op)>i));
    assert.deepEqual(glyphs,b.image.ops.filter(op=>op.type==='header'),'Lens must not alter or refract title/weather glyphs');
    assert.equal(lens.rect.width,Math.min(g.width,g.clipRight-g.x));
    const right=lens.rect.x+lens.rect.width;
    assert(right<=g.clipRight+1e-7);
    assert(lens.path.every(([, ...p])=>p.every(Number.isFinite)));
    if(now.getDay()===6&&now.getHours()>0){
      assert.equal(right,g.clipRight);
      assert(lens.path.some(([verb,x,y])=>verb==='lineTo'&&x===right&&y===lens.rect.y+lens.rect.height),'Saturday edge is a flat cut');
    }
    const base=canvas.createCanvas(a.image.size.width,a.image.size.height);
    const ac=paint(base,a),bc=paint(canvas.createCanvas(base.width,base.height),b);
    const y=Math.round(lens.rect.y+lens.rect.height*.5);
    const withoutShade={...a,image:{...a.image,ops:a.image.ops.filter(op=>op!==shade)}};
    const unshaded=paint(canvas.createCanvas(base.width,base.height),withoutShade);
    const safeX=Math.round(lens.rect.x+lens.rect.width*.5);
    if(lens.rect.width>16)assert.deepEqual([...ac.getImageData(safeX,y,1,1).data],[...unshaded.getImageData(safeX,y,1,1).data],'Lens center retains its original refraction and color');
    const cutoff=Math.ceil(shade.rect.height)+1;
    assert.deepEqual([...ac.getImageData(0,cutoff,base.width,1).data],[...unshaded.getImageData(0,cutoff,base.width,1).data],'Shade must not reach the timeline');
    if(now.getDay()===1&&now.getHours()===13){
      const x=Math.round(lens.rect.x+lens.rect.width*.5);
      const shadeX=Math.round(base.width*.75),peek=(ctx,yp)=>[...ctx.getImageData(shadeX,yp,1,1).data].slice(0,3).reduce((l,n)=>l+n,0);
      const strongY=Math.round(shade.rect.height*.45),fadeY=Math.round(shade.rect.height*.95);
      assert(peek(unshaded,strongY)-peek(ac,strongY)>20,'Header backdrop must darken visibly');
      assert(peek(unshaded,fadeY)-peek(ac,fadeY)<peek(unshaded,strongY)-peek(ac,strongY),'Blend weakens smoothly near the timeline');
      const fallback=paint(canvas.createCanvas(base.width,base.height),a,false);
      assert(peek(unshaded,strongY)-peek(fallback,strongY)>20,'No-gradient fallback also darkens the header');
      assert.notDeepEqual([...ac.getImageData(x,y,1,1).data],[...bc.getImageData(x,y,1,1).data],'Canvas lens differs from flat blue block');
      if(process.env.GLASS_PREVIEW){
        const crop=canvas.createCanvas(base.width,Math.ceil(lens.rect.y+lens.rect.height+15));
        crop.getContext('2d').drawImage(base,0,0);
        fs.writeFileSync(process.env.GLASS_PREVIEW,crop.toBuffer('image/png'));
      }
      const offline=await render(host,o);
      assert.equal(flatten(offline.image).find(op=>op.type==='titleGlass').backdrop,undefined);
      paint(canvas.createCanvas(base.width,base.height),offline,false);
    }
  }
  console.log(JSON.stringify({version:'0.3.110',dividers:'six fixed gaps behind the lens',shade:'top-only gradient and banded fallback',scenes:times.length,geometry:'preserved',glyphs:'unchanged after lens',endOfWeek:'flat clip without wrap',fallback:'no image/no gradient',device:'not tested'}));
})().catch(e=>{console.error(e);process.exitCode=1;});
