const assert=require('node:assert/strict'),cp=require('node:child_process'),c=require('@napi-rs/canvas'),fs=require('node:fs'),path=require('node:path');const {fixture,compile,raw}=require('./scripting-rolling.cjs');const engine='scripting/scripts/Calendar Timeline Scripting/original-engine.js';
function mask(path,w=1092,h=510){const cv=c.createCanvas(w,h),x=cv.getContext('2d');x.beginPath();for(const [method,...args] of path)x[method](...args);x.fillStyle='white';x.fill();return x.getImageData(0,0,w,h).data}
function alpha(data,x,y){return data[(y*1092+x)*4+3]}
(async()=>{
  const {host,options}=await fixture();
  const before=compile(cp.execFileSync('git',['show','e7cea3b:'+engine],{encoding:'utf8'})),after=compile(raw);
  let scenes=0;
  for(const [width,height] of [[329,155],[364,170],[402,188],[715,332]])for(const day of [6,12]){
    const now=new Date(2026,11,day,day===6?0:21,0),big=width===715;
    const o=options(now,[{kind:'event',identifier:'test',title:'TEST',start:now,end:new Date(+now+3600000),color:'#DA3A57',isAllDay:false}],
      {displaySize:{width,height,family:big?'systemExtraLarge':'systemMedium'},widgetFamily:big?'extraLarge':'medium'});
    const h={...host,loadWidgetBackdrop:()=>({native:'shared',size:{width:474,height:474}})};
    const a=await before(h,o),b=await after(h,o);
    const lower=m=>m.image.ops.find(op=>op.image?.outerClip).image;
    const old=lower(a),next=lower(b),rim=old.ops.find(op=>op.role==='timeline');
    assert(!next.ops.some(op=>op.type==='titleGlass'),'lower glass removed');
    const {x,y,width:w,height:t}=rim.rect;
    assert.deepEqual(next.outerClip,[['moveTo',x,y],['lineTo',x+w,y],['lineTo',x+w,y+t],['lineTo',x,y+t],['closePath']]);
    const A=mask(old.outerClip),B=mask(next.outerClip);
    for(const u of [Math.ceil(x)+2,Math.floor(x+w)-2])for(const v of [Math.ceil(y)+2,Math.floor(y+t)-2]){
      assert(alpha(A,u,v)<5&&alpha(B,u,v)>250,'both ends now square');
    }
    assert.equal(alpha(B,Math.floor(x)-1,Math.round(y+5)),0);
    assert.equal(alpha(B,Math.ceil(x+w)+1,Math.round(y+5)),0);
    old.ops=old.ops.filter(op=>op!==rim);
    old.outerClip=next.outerClip;
    assert.deepEqual(b.image,a.image,'all other operations, upper glass and outer mask unchanged');
    assert.deepEqual(b.touchSplit,a.touchSplit);
    assert.deepEqual(b.hourLegend,a.hourLegend);
    scenes++;
  }
  console.log({scenes,lower:'rectangle without glass',upper:'unchanged'});
})().catch(e=>{console.error(e);process.exitCode=1});
