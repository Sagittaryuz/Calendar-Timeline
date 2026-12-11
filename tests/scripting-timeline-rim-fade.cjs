const assert=require('node:assert/strict'), fs=require('node:fs'),vm=require('node:vm'),cp=require('node:child_process');
const {createCanvas}=require('@napi-rs/canvas');
const {fixture,compile,flatten,raw}=require('./scripting-rolling.cjs');
const file='scripting/scripts/Calendar Timeline Scripting/drawing.js';
const extract=s=>s.slice(s.indexOf('function replayTitleGlass('),s.indexOf('export function intersect'));
const paintGlass=s=>vm.runInNewContext(extract(s)+';replayTitleGlass');
process.env.TZ='America/Sao_Paulo';
(async()=>{
  const {host,options}=await fixture();
  const before=paintGlass(cp.execFileSync('git',['show','f323ae5:'+file],{encoding:'utf8'}));
  const after=paintGlass(fs.readFileSync(file,'utf8'));
  for(const widgetFamily of ['medium','large']){
    const m=await compile(raw)(host,options(new Date(2026,11,10,8,16),[],{widgetFamily}));
    const layers=flatten(m.image).filter(o=>o.type==='titleGlass');
    const lower=layers.find(o=>o.role==='timeline'),upper=layers.find(o=>o.role!=='timeline');
    const canvas=()=>createCanvas(m.image.size.width,m.image.size.height);
    const source=canvas(), src=source.getContext('2d');src.fillStyle='#0044ff';src.fillRect(0,0,source.width,source.height);
    const paint=(fn,g,backdrop)=>{
      const c=canvas(),n=c.getContext('2d');n.fillStyle='#ffc800';n.fillRect(0,0,c.width,c.height);
      const ctx=new Proxy(n,{get(o,k){if(k==='drawImage')return (v,...a)=>o.drawImage(v.image,...a);
        const v=o[k];return typeof v==='function'?v.bind(o):v;},set(o,k,v){o[k]=v;return true;}});
      fn(ctx,{...g,backdrop,canvasWidth:c.width,canvasHeight:c.height});
      return {pixel:(x,y)=>Array.from(n.getImageData(Math.floor(x),Math.floor(y),1,1).data),
        all:()=>Buffer.from(n.getImageData(0,0,c.width,c.height).data)};
    };
    const old=paint(before,lower,source),next=paint(after,lower,source),plain=paint(after,lower,null);
    const {x,y,width:w,height:h}=lower.rect, feather=Math.min(w*.045,h*.10);
    const edges=[n=>[x+n,y+h/2],n=>[x+w-1-n,y+h/2],n=>[x+w/2,y+n],n=>[x+w/2,y+h-1-n]];
    for(const edge of edges){
      const ink=(p,n)=>Math.abs(p.pixel(...edge(n))[2]-plain.pixel(...edge(n))[2]);
      const range=Array.from({length:Math.floor(feather)+3},(_,i)=>ink(next,i+5));
      assert(ink(next,6)>30,'Keeps appreciable refraction beside the contour');
      assert(ink(next,Math.ceil(feather)+2)===0,'No refraction in the center');
      assert(ink(old,Math.floor(feather)-2)>30 && ink(next,Math.floor(feather)-2)<5,'Old cut is reproduced and fades out in the fix');
      assert(range.every((v,i)=>!i||Math.abs(v-range[i-1])<=14),'No abrupt channel jump through the taper');
    }
    assert.deepEqual(next.pixel(x+w/2,y+h/2),plain.pixel(x+w/2,y+h/2));
    const top=paint(after,upper,source),topPrior=paint(before,upper,source);
    assert.deepEqual(top.pixel(upper.rect.x+upper.rect.width/2,upper.rect.y+upper.rect.height/2),topPrior.pixel(upper.rect.x+upper.rect.width/2,upper.rect.y+upper.rect.height/2),'Weekday center keeps the approved background');
    assert.deepEqual(paint(before,lower,null).pixel(x+w/2,y+h/2),plain.pixel(x+w/2,y+h/2),'Lower center remains unchanged');
  }
  console.log('PASS: smooth refraction on all four edges; frame centers match baseline.');
})().catch(e=>{console.error(e);process.exitCode=1});
