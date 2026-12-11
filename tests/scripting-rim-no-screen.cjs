// Low-contrast Ativos backdrop; screen blending is deliberately unavailable.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const {fixture,compile,flatten,raw}=require('./scripting-rolling.cjs');
const dir='scripting/scripts/Calendar Timeline Scripting/';
const load=async f=>{const s=fs.readFileSync(dir+f,'utf8');return Promise.all(s.match(/iVBORw0KGgo[A-Za-z0-9+/=]+/g).map(v=>loadImage(Buffer.from(v,'base64'))))};
(async()=>{
 const [backdrop]=await load('shared-background.js'),[red,cyan]=await load('chromatic-background.js');
 const text=fs.readFileSync(dir+'drawing.js','utf8'),draw=vm.runInNewContext(text.slice(text.indexOf('function replayTitleGlass('),text.indexOf('export function intersect'))+';replayTitleGlass');
 const {host,options}=await fixture();
 for(const family of ['medium','large'])for(const hour of [8,20]){
  const m=await compile(raw)(host,options(new Date(2026,11,10,hour),[],{widgetFamily:family}));
  for(const op of flatten(m.image).filter(o=>o.type==='titleGlass')){
   const paint=channels=>{const cv=createCanvas(m.width,m.height),raw=cv.getContext('2d');raw.drawImage(backdrop,0,0,m.width,m.height);
    const ctx=new Proxy(raw,{get(o,k){if(k==='globalCompositeOperation')return 'source-over';if(k==='drawImage')return(v,...a)=>o.drawImage(v.image,...a);const v=o[k];return typeof v==='function'?v.bind(o):v},set(o,k,v){if(k==='globalCompositeOperation')return true;o[k]=v;return true}});
    draw(ctx,{...op,backdrop,chromatic:channels?{red,cyan}:undefined,atmosphere:[],canvasWidth:m.width,canvasHeight:m.height});return raw;};
   const a=paint(false),b=paint(true),{x,y,width:w,height:h}=op.rect,band=Math.min(w*.045,h*.18),pixel=(c,x,y)=>c.getImageData(Math.floor(x),Math.floor(y),1,1).data;
   assert.deepEqual([...pixel(a,x+w/2,y+h/2)],[...pixel(b,x+w/2,y+h/2)],'Center remains unchanged');
   for(const [sx,sy,dx,dy] of [[x,y+h/2,1,0],[x+w-1,y+h/2,-1,0],[x+w/2,y,0,1],[x+w/2,y+h-1,0,-1]]){
    let max=0;for(let n=1;n<band;n++){const xx=sx+dx*n,yy=sy+dy*n;if(xx<0||yy<0||xx>=m.width||yy>=m.height)continue;const p=pixel(a,xx,yy),q=pixel(b,xx,yy);max=Math.max(max,...[0,1,2].map(i=>Math.abs(p[i]-q[i])))}
    assert(max>=3&&max<=35,'Source-derived color remains visible but subtle without screen');
   }
  }
 }
 console.log('PASS: low-contrast Ativos source, both lenses, four edges, center and fallback without screen.');
})().catch(e=>{console.error(e);process.exitCode=1});
