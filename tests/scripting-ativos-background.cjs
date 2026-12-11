// Synthetic Canvas verification; this does not emulate WidgetKit or iPhone fonts.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const c=require('@napi-rs/canvas');
const {fixture,compile,raw}=require('./scripting-rolling.cjs');
const file='scripting/scripts/Calendar Timeline Scripting/original-engine.js';
process.env.TZ='America/Sao_Paulo';
(async()=>{
 const {d,host,options}=await fixture();
 const source=fs.readFileSync('scripting/scripts/Calendar Timeline Scripting/shared-background.js','utf8');
 const image=await c.loadImage(Buffer.from(source.match(/iVBORw0KGgo[A-Za-z0-9+/=]+/)[0],'base64'));
 const channelSource=fs.readFileSync('scripting/scripts/Calendar Timeline Scripting/chromatic-background.js','utf8');
 const channels=channelSource.match(/iVBORw0KGgo[A-Za-z0-9+/=]+/g).map(b=>c.loadImage(Buffer.from(b,'base64')));
 const [red,cyan]=await Promise.all(channels);
 const pixels=im=>{const cv=c.createCanvas(im.width,im.height),ctx=cv.getContext('2d');ctx.drawImage(im,0,0);return ctx.getImageData(0,0,im.width,im.height).data};
 const sourcePixels=pixels(image),redPixels=pixels(red),cyanPixels=pixels(cyan);
 for(let i=0;i<sourcePixels.length;i+=4){assert(sourcePixels[i]===sourcePixels[i+1]&&sourcePixels[i]===sourcePixels[i+2]);const v=Math.min(255,sourcePixels[i]*3);
  assert.deepEqual([redPixels[i],redPixels[i+1],redPixels[i+2]],[v,0,0]);
  assert.deepEqual([cyanPixels[i],cyanPixels[i+1],cyanPixels[i+2]],[0,v,v]);
 }
 host.loadWidgetBackdrop=()=>({native:image,size:{width:image.width,height:image.height},chromatic:{red,cyan}});
 const {encodePNG}=await import('../scripting/scripts/Calendar%20Timeline%20Scripting/rect-raster.js');
 host.DrawContext=class extends d.DrawContext{makeRaster=crop=>{const native=new c.Image();native.src=Buffer.from(encodePNG(crop));return {native,size:{width:crop.width,height:crop.height}}}};
 const prior=compile(cp.execFileSync('git',['show','7f4198b:'+file],{encoding:'utf8'})),next=compile(raw);
 let oldText=cp.execFileSync('git',['show','7f4198b:scripting/scripts/Calendar Timeline Scripting/drawing.js'],{encoding:'utf8'});
 for(const f of ['diagonal-canvas.js','rect-raster.js'])oldText=oldText.replace('./'+f,require('node:url').pathToFileURL(path.resolve('scripting/scripts/Calendar Timeline Scripting',f)).href);
 const oldDrawing=await import('data:text/javascript;base64,'+Buffer.from(oldText).toString('base64'));
 function paint(im,adapter=d){
  const target=c.createCanvas(Math.ceil(im.size.width),Math.ceil(im.size.height)),ctx=target.getContext('2d');
  const bridge=new Proxy(ctx,{get(o,k){if(k==='drawImage')return (v,...a)=>o.drawImage(v.image??v,...a);const v=o[k];return typeof v==='function'?v.bind(o):v;},set(o,k,v){o[k]=k==='font'&&typeof v==='object'?`${v.size}px Arial`:v;return true;}});
  for(const part of adapter.segments(im)){if(part.type==='canvas')adapter.replay(bridge,part.ops,im.size.width,im.size.height,im.size.width,im.size.height,()=>null);else ctx.drawImage(paint(part.image,adapter),part.rect.x,part.rect.y,part.rect.width,part.rect.height)}
  if(im.outerClip){ctx.save();ctx.globalCompositeOperation='destination-in';ctx.beginPath();for(const [method,...args] of im.outerClip)ctx[method](...args);ctx.fillStyle='white';ctx.fill();ctx.restore()}
  return target;
 }
 const sheets=[];
 for(const displaySize of [{width:329,height:155,family:'systemMedium'},{width:364,height:170,family:'systemMedium'},{width:715,height:332,family:'systemExtraLarge'}])for(const hour of [8,20]){
  const now=new Date(2026,11,10,hour),midnight=new Date(2026,11,10);
  const items=[{kind:'event',identifier:'synthetic',title:'REUNIÃO',start:new Date(2026,11,10,10),end:new Date(2026,11,10,12),color:'#4466EE',isAllDay:false}];
  const hourlyWeather={hours:Array.from({length:49},(_,i)=>({timestamp:+midnight+i*3600000,temperature:25+6*Math.sin(i/5),rainChance:0,rainMM:0})),daily:{}};
  const o=options(now,items,{astronomy:{latitude:-17.85,longitude:-51.74},hourlyWeather,displaySize,widgetFamily:displaySize.family==='systemExtraLarge'?'extraLarge':'medium'});
  const before=await prior(host,o),after=await next(host,o);
  const a=after.image.ops,b=before.image.ops;
  assert(!a.some(op=>op.type==='weekdayShade'),'No black layer or fade behind the days');
  assert(!b.some(op=>op.type==='weekdayShade'),'The previously approved continuous background is the baseline');
  const bg=a.find(op=>op.type==='image'&&op.image?.native===image);assert(bg,'Shared image must be painted across the canvas');
  assert.deepEqual({...bg.rect},{x:0,y:0,width:after.width,height:after.height});
  const lower=ops=>ops.find(op=>op.image?.outerClip);
  const lowerOps=lower(a).image.ops,lensIndex=lowerOps.findIndex(op=>op.type==='titleGlass'&&op.role==='timeline');
  const lensOp=lowerOps[lensIndex];assert(lensOp.atmosphere.length>0,'Solar raster is available to the lens in weather scenes');
  assert(lensOp.atmosphere.every(layer=>lowerOps.slice(0,lensIndex).some(op=>op.type==='image'&&op.image?.native===layer.native)),'Only layers before the lens are sampled');
  const stripLensMetadata=op=>op.type==='titleGlass'?Object.fromEntries(Object.entries(op).filter(([k])=>k!=='chromatic'&&k!=='atmosphere')):op;
  const cleanLower=ops=>{const op=lower(ops);return {...op,image:{...op.image,ops:op.image.ops.map(stripLensMetadata)}}};
  assert.deepEqual(cleanLower(a),cleanLower(b),'The lower layer and clip are unchanged apart from lens inputs');
  assert.deepEqual(after.touchSplit,before.touchSplit);
  const headerGlass=ops=>ops.find(op=>op.type==='titleGlass');
  assert.deepEqual(stripLensMetadata(headerGlass(a)),headerGlass(b),'Upper frame geometry and backdrop reference remain unchanged');
  assert.deepEqual(a.filter(op=>op.type==='header'||op.type==='weekdayDividers'),b.filter(op=>op.type==='header'||op.type==='weekdayDividers'),'Text and divider colors, geometry and content remain unchanged');
  const firstGlass=a.findIndex(op=>op.type==='titleGlass');
  assert.deepEqual(a.slice(0,firstGlass).map(op=>op.type),['fillRect','image'],'Only the image lies behind the lens and weekday content');
  const oldCanvas=paint(before.image,oldDrawing),newCanvas=paint(after.image);
  const frame=lower(a).image.ops.find(op=>op.type==='titleGlass'&&op.role==='timeline').rect;
  const oldPixels=oldCanvas.getContext('2d'),newPixels=newCanvas.getContext('2d');
  for(let y=Math.ceil(frame.y+60);y<frame.y+frame.height-60;y+=19)
   for(let x=Math.ceil(frame.x+60);x<frame.x+frame.width-60;x+=29)
    assert.deepEqual([...newPixels.getImageData(x,y,1,1).data],[...oldPixels.getImageData(x,y,1,1).data],'Composited lower interior must remain pixel-identical');
  sheets.push({oldCanvas,newCanvas,label:`${displaySize.family} ${displaySize.width}x${displaySize.height}, ${hour}h`});
 }
 if(process.env.ATIVOS_PREVIEW){
  const w=1092,h=510,scale=.62,sheet=c.createCanvas(Math.ceil(w*scale*2+50),Math.ceil(sheets.length*(h*scale+35)));
  const ctx=sheet.getContext('2d');ctx.fillStyle='#323232';ctx.fillRect(0,0,sheet.width,sheet.height);ctx.fillStyle='white';ctx.font='17px Arial';
  sheets.forEach((s,i)=>{const y=i*(h*scale+35);ctx.fillText(s.label+' — anterior / proposta',12,y+20);ctx.drawImage(s.oldCanvas,10,y+26,w*scale,h*scale);ctx.drawImage(s.newCanvas,30+w*scale,y+26,w*scale,h*scale)});
  fs.writeFileSync(process.env.ATIVOS_PREVIEW,sheet.toBuffer('image/png'));
 }
 console.log('PASS: continuous shared PNG behind days, unchanged geometry, lower interior and touch geometry; 3 sizes, day/night (synthetic Canvas).');
})().catch(e=>{console.error(e);process.exitCode=1});
