// Diagnostic stripes are synthetic, not shipped in the widget or derived from a screenshot.
const fs=require('node:fs'),assert=require('node:assert/strict'),cp=require('node:child_process'),vm=require('node:vm');
const {createCanvas}=require('@napi-rs/canvas');
const {fixture,compile,flatten,raw}=require('./scripting-rolling.cjs');
const file='scripting/scripts/Calendar Timeline Scripting/drawing.js';
const extract=s=>vm.runInNewContext(s.slice(s.indexOf('function replayTitleGlass('),s.indexOf('export function intersect'))+';replayTitleGlass');
(async()=>{
 const {host,options}=await fixture(),m=await compile(raw)(host,options(new Date(2026,11,10,12)));
 const frames=flatten(m.image).filter(o=>o.type==='titleGlass');assert.equal(frames.length,2);
 const prior=extract(cp.execFileSync('git',['show','99e82c6:'+file],{encoding:'utf8'})),next=extract(fs.readFileSync(file,'utf8'));
 const older=extract(cp.execFileSync('git',['show','7f4198b:'+file],{encoding:'utf8'}));
 const traceText=fs.readFileSync('scripting/scripts/Calendar Timeline Scripting/lens-trace.js','utf8');
 const opticalTrace=await require('@napi-rs/canvas').loadImage(Buffer.from(traceText.match(/iVBORw0KGgo[A-Za-z0-9+/=]+/)[0],'base64'));
 const output=createCanvas(m.width*2,frames.length*(m.height+35)),out=output.getContext('2d');out.fillStyle='#444';out.fillRect(0,0,output.width,output.height);
 let maxCalls=0;
 for(const [index,op] of frames.entries()){
  const source=createCanvas(m.width,m.height),s=source.getContext('2d');
  s.fillStyle='#162b3d';s.fillRect(0,0,m.width/2,m.height);s.fillStyle='#48302a';s.fillRect(m.width/2,0,m.width/2,m.height);
  const y=Math.round(op.rect.y+op.rect.height*.5),g=s.createLinearGradient(op.rect.x,0,op.rect.x+op.rect.width,0);
  g.addColorStop(0,'#28e160');g.addColorStop(1,'#f8e43c');s.fillStyle=g;s.fillRect(0,y-3,m.width,6);
  const pixels=s.getImageData(0,0,m.width,m.height),makeChannel=red=>{const c=createCanvas(m.width,m.height),x=c.getContext('2d'),data=x.createImageData(m.width,m.height);for(let i=0;i<data.data.length;i+=4){data.data[i]=red?pixels.data[i]:0;data.data[i+1]=red?0:pixels.data[i+1];data.data[i+2]=red?0:pixels.data[i+2];data.data[i+3]=255}x.putImageData(data,0,0);return c};
  const channels={red:makeChannel(true),cyan:makeChannel(false)};
  const paint=(fn,withChannels,withAtmosphere=false,noScreen=false,withTrace=false)=>{const c=createCanvas(m.width,m.height),ctx=c.getContext('2d');ctx.drawImage(source,0,0);let calls=0,transforms=[];
   const bridge=new Proxy(ctx,{get(o,k){if(k==='globalCompositeOperation'&&noScreen)return 'source-over';if(k==='drawImage')return (v,...args)=>{calls++;transforms.push({image:v.image,args});o.drawImage(v.image,...args)};const v=o[k];return typeof v==='function'?v.bind(o):v},set(o,k,v){if(k==='globalCompositeOperation'&&noScreen)return true;o[k]=v;return true}});
   fn(bridge,{...op,backdrop:source,opticalTrace:withTrace?opticalTrace:undefined,chromatic:withChannels?channels:undefined,atmosphere:withAtmosphere?[{native:source,rect:{x:0,y:0,width:m.width,height:m.height}}]:[],canvasWidth:m.width,canvasHeight:m.height});return {c,ctx,calls,transforms};};
  const a=paint(older,false),b=paint(next,true),plain=paint(next,false);maxCalls=Math.max(maxCalls,b.calls);
  const {x,width:w,height:h}=op.rect,pixel=(p,xx,yy)=>[...p.ctx.getImageData(Math.floor(xx),Math.floor(yy),1,1).data];
  assert.deepEqual(pixel(a,x+w/2,y),pixel(b,x+w/2,y),'Stripe center must match baseline');
  let difference=0,chromaticDifference=0;
  for(let yy=Math.max(0,y-20);yy<Math.min(m.height,y+20);yy++)for(let xx=Math.max(0,Math.floor(x));xx<Math.min(m.width,Math.ceil(x+w));xx++){
    if(xx>x+Math.min(w*.045,h*.10)+2&&xx<x+w-Math.min(w*.045,h*.10)-2)continue;
    const pa=pixel(a,xx,yy),pb=pixel(b,xx,yy),pc=pixel(plain,xx,yy);
    difference+=pa.some((v,i)=>v!==pb[i]);chromaticDifference+=pb.some((v,i)=>v!==pc[i]);
  }
  assert(difference>10,'Refracted content visibly changes at the ends');assert(chromaticDifference>0,'Displaced color channels affect actual source pixels');
  const reds=b.transforms.filter(t=>t.image===channels.red),cyans=b.transforms.filter(t=>t.image===channels.cyan);
  assert(reds.length>0&&reds.length===cyans.length);
  reds.forEach((t,i)=>{assert(t.args[2]>cyans[i].args[2]&&t.args[3]>cyans[i].args[3],'Opposing radial channel scales reverse direction across both axes and corners')});
  for(const sampleX of [Math.ceil(x+3),Math.floor(x+w-4)]){
   if(sampleX<0||sampleX>=m.width)continue;
   const thickness=p=>{let n=0;for(let yy=Math.max(0,y-20);yy<Math.min(m.height,y+20);yy++){const q=pixel(p,sampleX,yy);if(q[1]>85&&q[1]>q[2]*1.25)n++;}return n};
   assert(thickness(b)>thickness(a),'The actual stripe thickens at each refracted end');
  }
  assert(b.calls<=(op.role==='timeline'?22:17),'Draw count is bounded without an atmosphere layer');
  if(op.role==='timeline')assert(paint(next,true,true,false,true).calls<=38,'Draw count is bounded with one solar raster and trace');
  else assert(paint(next,true,false,false,true).calls<=22,'Upper trace draw count is bounded');
  const fallback=paint(next,true,true,true,true);
  assert(!fallback.transforms.some(t=>t.image===channels.red||t.image===channels.cyan),'Unsupported screen blend skips channel overlays');
  assert(fallback.transforms.some(t=>t.image===opticalTrace),'Optical trace remains available without screen blending');
  if(process.env.GLASS_BENCH&&op.role==='timeline'){
   const measure=(fn,trace)=>{const runs=[];for(let i=0;i<8;i++){const start=performance.now();paint(fn,true,true,false,trace);runs.push(performance.now()-start)}return runs.slice(2).sort((a,b)=>a-b)[3].toFixed(2)};
   console.log('Synthetic Canvas paint median ms baseline/proposal: '+measure(prior,false)+' / '+measure(next,true));
  }
  out.fillStyle='white';out.font='20px Arial';out.fillText((index?'inferior':'superior')+' — 0.3.138 / proposta',8,index*(m.height+35)+22);
  out.drawImage(a.c,0,index*(m.height+35)+30);out.drawImage(b.c,m.width,index*(m.height+35)+30);
 }
 if(process.env.STRIPE_PREVIEW)fs.writeFileSync(process.env.STRIPE_PREVIEW,output.toBuffer('image/png'));
 console.log('PASS: synthetic green/yellow source stripe, end refraction, source-based channels and unchanged centers; maximum image draws '+maxCalls);
})().catch(e=>{console.error(e);process.exitCode=1});
