// Production lens: physical iOS is not simulated; compare engine and Canvas locally.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const canvas=require('@napi-rs/canvas'),{fixture,compile,raw}=require('./scripting-rolling.cjs');
process.env.TZ='America/Sao_Paulo';
const engine='scripting/scripts/Calendar Timeline Scripting/original-engine.js';
const baseline=process.env.GLASS_BASELINE??'028ab12';
const flatten=(image)=>image.ops.flatMap(o=>o.image?.ops?[o,...flatten(o.image)]:[o]);
(async()=>{
  const {host,d,options}=await fixture();
  // Both measurement and drawing receive the documented numeric system font.
  const fontCalls=[];
  let nativeFont;
  const spy=new Proxy({measureText(t){fontCalls.push(nativeFont);return {width:t.length*8}},
    fillText(){fontCalls.push(nativeFont)}},{get(o,k){return o[k]??(()=>{})},
    set(o,k,v){if(k==='font')nativeFont=v;o[k]=v;return true}});
  for(const name of ['SFProText-Medium','SFProText-Bold']){
    const chart=new d.DrawContext();
    chart.drawChartText('EVENTO',new d.Rect(0,0,120,32),new d.Font(name,22),{color:'#FFFFFF',overflowRight:true});
    d.replay(spy,chart.getImage().ops,150,45,150,45,()=>null);
  }
  assert(fontCalls.length>=4&&fontCalls.every(v=>v===22));
  assert.deepEqual(d.canvasFont(new d.Font('SFMono-Regular',22)),{name:'Menlo-Regular',size:22});
  const render=compile(raw.replace('return {temporal:','return {glassWindow:titleWindowGeometry(),temporal:'));
  const geometryBaseline=compile(cp.execFileSync('git',['show','c44bc76:'+engine],{encoding:'utf8'}));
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
    },set(o,k,v){o[k]=k==='font'?(typeof v==='number'?v+'px Arial':'bold '+v.size+'px Arial'):v;return true;}});
    const {width,height}=model.image.size;
    const headerOps=model.image.ops.filter(o=>o.type!=='image'||o.rect.y===0&&!o.image?.outerClip);
    const segs=d.segments({size:model.image.size,ops:headerOps});
    for(const seg of segs){if(seg.type==='canvas')d.replay(ctx,seg.ops,width,height,width,height,()=>null);}
    return rawCtx;
  }
  const times=[7,12].flatMap(day=>[[0,0],[6,0],[13,0],[18,0],[23,59]].map(([h,m])=>new Date(2026,11,day,h,m)));
  for(const now of times){
    const localHost={...host,loadWidgetBackdrop:()=>field},o=options(now);
    o.hourlyWeather.daily=Object.fromEntries(Array.from({length:7},(_,i)=>['2026-12-'+String(6+i).padStart(2,'0'),{minimum:20,maximum:30,symbol:'d0'}]));
    const a=await render(localHost,o),b=await prior(localHost,o),previous=await prevRelease(localHost,o);
    const divider=a.image.ops.find(op=>op.type==='weekdayDividers');
    assert(divider);
    const headerOnly=ops=>ops.filter(op=>op.role!=='timeline'&&(op.type==='header'||op.type==='titleGlass')).map(op=>op.type==='titleGlass'?{...op,path:undefined}:op);
    assert(!a.image.ops.some(op=>op.type==='timelineBackdropTrim'));
    const withoutDividers=headerOnly(a.image.ops);
    assert.deepEqual(withoutDividers,headerOnly((await dividerBaseline(localHost,o)).image.ops),'Header content remains unchanged outside the backdrop and dividers');
    const groups=a.image.ops.filter(op=>op.type==='header');
    assert.equal(groups.length,7);
    assert.deepEqual(divider.headers,groups);
    assert(a.image.ops.indexOf(divider)>a.image.ops.findIndex(o=>o.type==='weekdayShade'));
    const lensIndex=a.image.ops.findIndex(o=>o.type==='titleGlass'&&o.role!=='timeline');
    assert(lensIndex<0||a.image.ops.indexOf(divider)>lensIndex,'Glass must not cover a weekday divider');
    assert(groups.every(op=>a.image.ops.indexOf(divider)<a.image.ops.indexOf(op)));
    // Use deliberately different glyph widths so this tests optical, not grid, spacing.
    for(const expansion of [.9,1,1.1]){
      const ctx={save(){},restore(){},measureText(t){const width=[...t].reduce((n,c)=>n+('IM1'.includes(c)?11:18),0)*expansion;return {width,actualBoundingBoxLeft:0,actualBoundingBoxRight:width};}};
      const boxes=groups.map(g=>{const p=d.headerPlan(ctx,g),rs=[p.word.bounds,p.number.bounds,p.weather.bounds];return {left:Math.min(...rs.map(r=>r.left)),right:Math.max(...rs.map(r=>r.right))};});
      const dividers=d.weekdayDividerRects(ctx,divider);
      assert.equal(dividers.length,6);
      for(const [i,r] of dividers.entries()){
        assert(r.x>boxes[i].right&&r.x+r.width<boxes[i+1].left);
        assert(Math.abs(r.x+r.width/2-(boxes[i].right+boxes[i+1].left)/2)<1e-7);
        assert(r.y>divider.rect.y&&r.y+r.height<divider.rect.y+divider.rect.height);
      }
    }
    const unchanged=withoutDividers.filter(op=>op.type!=='weekdayShade');
    assert.deepEqual(unchanged,headerOnly(previous.image.ops),'Shade, dividers and lens corners may change, not header geometry');
    const lens=a.image.ops.find(op=>op.type==='titleGlass'&&op.role!=='timeline'),g=a.glassWindow;
    if(!g){assert(!lens);assert(now.getDay()===6&&now.getHours()===23);continue;}
    assert(lens,now.toISOString());assert.equal(lens.backdrop,b.image.ops[0].image.native);
    assert.equal(a.windowEnd-a.windowStart,86400000);
    assert.deepEqual(a.header,b.header);assert.deepEqual(a.temporal,(await geometryBaseline(localHost,o)).temporal);
    const shade=a.image.ops.find(op=>op.type==='weekdayShade');
    assert(shade);assert.equal(shade.rect.x,0);assert.equal(shade.rect.width,a.image.size.width);
    assert(shade.opaque && shade.rect.height>=lens.rect.y+lens.rect.height);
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
      const isolated=canvas.createCanvas(base.width,base.height).getContext('2d');
      isolated.fillStyle='#62594E';isolated.fillRect(0,0,base.width,base.height);
      d.replay(isolated,[shade],base.width,base.height,base.width,base.height,()=>null);
      for(const sy of [1,Math.floor(shade.rect.height*.45),shade.rect.height-1]){
        assert.deepEqual([...isolated.getImageData(25,sy,1,1).data],[0,0,0,255],'The weekday background stays solid black to the bottom of the cards');
      }
      assert.deepEqual([...isolated.getImageData(25,cutoff,1,1).data],[98,89,78,255],'The black strip stops before the lower atmosphere');
      assert.notDeepEqual([...ac.getImageData(x,y,1,1).data],[...bc.getImageData(x,y,1,1).data],'Canvas lens differs from flat blue block');
      if(process.env.GLASS_PREVIEW){
        const crop=canvas.createCanvas(base.width,Math.ceil(lens.rect.y+lens.rect.height+15));
        crop.getContext('2d').drawImage(base,0,0);
        fs.writeFileSync(process.env.GLASS_PREVIEW,crop.toBuffer('image/png'));
      }
      const offline=await render(host,o);
      assert.equal(flatten(offline.image).find(op=>op.type==='titleGlass'&&op.role!=='timeline').backdrop,undefined);
      paint(canvas.createCanvas(base.width,base.height),offline,false);
    }
  }
  console.log(JSON.stringify({version:'0.3.122',dividers:'six optical gaps visible over the lens',shade:'solid black above the astro band',scenes:times.length,geometry:'preserved',glyphs:'unchanged after lens',endOfWeek:'flat clip without wrap',fallback:'no image/no gradient',device:'not tested'}));
})().catch(e=>{console.error(e);process.exitCode=1;});
