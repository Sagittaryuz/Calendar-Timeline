const assert=require('node:assert/strict');
const {fixture,compile,flatten,raw}=require('./scripting-rolling.cjs');
(async()=>{
 const {d,host,options}=await fixture();
 const faces={'SFMono-Heavy':'Menlo-Bold','SFMono-Regular':'Menlo-Regular','SFProRounded-Black':'AvenirNext-Heavy','SFProRounded-Bold':'AvenirNext-Bold','SFProRounded-Regular':'AvenirNext-Regular','SFProText-Bold':null,'SFProText-Medium':null};
 const calls=[];let font;const ctx=new Proxy({measureText:text=>{calls.push({type:'measure',font,text});return {width:text.length*15}},save(){},restore(){},scale(){},fillText(text,x,y){calls.push({type:'draw',font,text,x,y})}},{set(o,k,v){if(k==='font')font=v;o[k]=v;return true},get(o,k){return o[k]??(()=>{})}});
 for(const [alias,face]of Object.entries(faces)){
  const draw=new d.DrawContext();draw.setFont(new d.Font(alias,29));draw.drawText('PESO 29',new d.Point(10,20));const op=draw.getImage().ops[0];d.headerTextBounds(ctx,op);d.replay(ctx,[op],1092,510,1092,510,()=>null);const pair=calls.slice(-2),expected=face===null?29:{name:face,size:29};assert.deepEqual(pair.map(p=>p.font),[expected,expected]);assert.equal(pair[1].text,'PESO 29');
 }
 const after=compile(raw);let headers=0;
 for(const day of [25,27,31]){
  const o=options(new Date(2026,9,day,20),[],{displaySize:{width:364,height:170,family:'systemMedium'}}),a=await after(host,o);
  const ops=flatten(a.image),titles=ops.filter(op=>op.type==='weekdayCapsule'),hours=ops.filter(op=>op.type==='hourRulerNumber');
  assert.equal(titles.length,7);assert(hours.length>=11);
  for(const item of [...titles,...hours]){
   assert.equal(item.font.name,'SFProText-Medium','Weekday and hour use the same system font');
   assert.equal(item.font.size,item.type==='weekdayCapsule'?30:27,
    'Weekdays use the approved larger type and the hour ruler keeps its size');
  }
  const hour=hours[0];calls.length=0;d.replay(ctx,[hour],1092,510,1092,510,()=>null);
  const measured=calls.filter(call=>call.type==='measure'&&call.text===hour.text);
  const drawn=calls.filter(call=>call.type==='draw'&&call.text===hour.text);
  assert(measured.length>=1&&drawn.length===1,'Hour is measured and drawn once');
  assert(measured.every(call=>call.font===27)&&drawn[0].font===27,'Hour measurement and drawing share the system face and size');
  assert(Number.isFinite(a.temporal.midnightX),'The lower timeline retains a measurable midnight position');
  headers+=titles.length;
 }
 const c=require('@napi-rs/canvas'),path=require('node:path');
 for(const [file,name]of [['BarlowCondensed-SemiBold.ttf','Semi'],['BarlowCondensed-Black.ttf','Heavy']])c.GlobalFonts.registerFromPath(path.join(__dirname,'fixtures/fonts',file),name);
 // Use checked-in font fixtures so the weight test also runs on Windows.
 c.GlobalFonts.registerFromPath(path.join(__dirname,'fixtures/fonts','BarlowCondensed-SemiBold.ttf'),'BodyRegular');
 c.GlobalFonts.registerFromPath(path.join(__dirname,'fixtures/fonts','BarlowCondensed-Black.ttf'),'BodyHeavy');
 const density=name=>{const cv=c.createCanvas(400,70),x=cv.getContext('2d');x.font='29px '+name;x.textBaseline='top';x.fillStyle='white';x.fillText('DOM 28 EVENTO',10,5);const pixels=x.getImageData(0,0,400,70).data;let ink=0;for(let i=3;i<pixels.length;i+=4)ink+=pixels[i]/255;return ink/x.measureText('DOM 28 EVENTO').width};
 const rasterDensity={headerDemi:density('Semi'),headerHeavy:density('Heavy'),bodyRegular:density('BodyRegular'),bodyHeavy:density('BodyHeavy')};assert(rasterDensity.headerHeavy>rasterDensity.headerDemi*1.1);assert(rasterDensity.bodyHeavy>rasterDensity.bodyRegular*1.2);
 console.log(JSON.stringify({bridgeFaces:faces,headers,rasterDensity,sameFaceForMeasureAndDraw:true,hourDraws:1,weekdaySize:30,hourSize:27,nativeIOS:'not executed; Canvas contract tested, UIKit/SwiftUI raster remains unverified'}));
})().catch(e=>{console.error(e);process.exitCode=1});
