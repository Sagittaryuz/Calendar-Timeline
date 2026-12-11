// Checks Canvas simulation only; this is not native SwiftUI Liquid Glass.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),cp=require('node:child_process');
const {createCanvas}=require('@napi-rs/canvas');
const {fixture,compile,flatten,raw}=require('./scripting-rolling.cjs');
const file='scripting/scripts/Calendar Timeline Scripting/drawing.js';
const extract=s=>vm.runInNewContext(s.slice(s.indexOf('function replayTitleGlass('),s.indexOf('export function intersect'))+';replayTitleGlass');
(async()=>{
 const {host,options}=await fixture(),before=extract(cp.execFileSync('git',['show','7f4198b:'+file],{encoding:'utf8'})),after=extract(fs.readFileSync(file,'utf8'));
 const counts={upper:[],lower:[]};
 for(const widgetFamily of ['medium','large'])for(const hour of [8,20]){
  const m=await compile(raw)(host,options(new Date(2026,11,10,hour),[],{widgetFamily}));
  const glass=flatten(m.image).filter(o=>o.type==='titleGlass');assert.equal(glass.length,2);
  const source=createCanvas(m.width,m.height),s=source.getContext('2d');
  for(let x=0;x<m.width;x+=12){s.fillStyle=x%24?'#2c4f94':'#d79d6b';s.fillRect(x,0,12,m.height)}
  const paint=(fn,op,bg)=>{
   const c=createCanvas(m.width,m.height),raw=c.getContext('2d');raw.fillStyle='#25272a';raw.fillRect(0,0,m.width,m.height);
   let calls=0;const ctx=new Proxy(raw,{get(o,k){if(k==='drawImage')return (v,...args)=>{calls++;o.drawImage(v.image,...args)};const v=o[k];return typeof v==='function'?v.bind(o):v},set(o,k,v){o[k]=v;return true}});
   fn(ctx,{...op,backdrop:bg,canvasWidth:m.width,canvasHeight:m.height});return {ctx:raw,calls};
  };
  for(const op of glass){
   const {x,y,width:w,height:h}=op.rect,side=Math.min(w*.045,h*.10),lens=paint(after,op,source),plain=paint(after,op,null);
   assert(lens.calls<=(op.role==='timeline'?16:11)&&lens.calls>0,'Bounded draw count for either frame');
   const pix=(p,a,b)=>[...p.ctx.getImageData(Math.floor(a),Math.floor(b),1,1).data];
   const old=paint(before,op,source);
   counts[op.role==='timeline'?'lower':'upper'].push([old.calls,lens.calls]);
   assert.deepEqual(pix(lens,x+w/2,y+h/2),pix(old,x+w/2,y+h/2),'Frame center stays identical to the approved baseline');
   const edges=[[x+2,y+h/2],[x+w-3,y+h/2],[x+w/2,y+2],[x+w/2,y+h-3]];
   for(const [px,py] of edges)assert.notDeepEqual(pix(lens,px,py),pix(plain,px,py),'Backdrop sampled at each edge');
   const corner=Math.min(w*.24,h*.35,55);
   for(const [cx,cy] of [[x,y],[x+w-corner,y],[x,y+h-corner],[x+w-corner,y+h-corner]]){
    let found=false;
    for(let py=Math.max(0,Math.ceil(cy));py<Math.min(m.height,cy+corner)&&!found;py+=2)
     for(let px=Math.max(0,Math.ceil(cx));px<Math.min(m.width,cx+corner);px+=2)
      if(pix(lens,px,py).some((v,i)=>v!==pix(plain,px,py)[i])){found=true;break;}
    assert(found,'The sampled lens also reaches each curved corner');
   }
   const withoutImage=paint(before,op,null);
   const baseOutside=(a,b)=>assert.deepEqual(pix(lens,a,b),pix(withoutImage,a,b),'Outside the frame is unchanged');
   baseOutside(Math.max(0,x-3),y+h/2);baseOutside(Math.min(m.width-1,x+w+2),y+h/2);
   assert(side>0);
  }
 }
 console.log('PASS: both frame rims sample a bounded lens on four edges and corners; centers and exterior match baseline; image draw counts [before, after]: '+JSON.stringify(counts));
})().catch(e=>{console.error(e);process.exitCode=1});
