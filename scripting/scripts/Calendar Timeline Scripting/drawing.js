// @ts-nocheck
// Scriptable drawing contract, recorded without changing the source geometry.
import { drawDiagonal } from './diagonal-canvas.js';
import { RectRaster } from './rect-raster.js';
import { replayContourRefraction } from './contour-refraction.js';
const BIRTHDAY_PINK='#EAA9E0';
export class Size { constructor(width,height) {Object.assign(this,{width,height});} }
export class Point { constructor(x,y) {Object.assign(this,{x,y});} }
export class Rect { constructor(x,y,width,height) {Object.assign(this,{x,y,width,height});} }
export class Color {
  constructor(hex,alpha=1) {
    const raw=hex.replace(/^#/,'');
    const rgba=/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)$/i.exec(raw);
    if(rgba){
      this.hex=rgba.slice(1,4).map(n=>Math.max(0,Math.min(255,Math.round(Number(n)))).toString(16).padStart(2,'0')).join('');
      this.alpha=alpha*(rgba[4]===undefined?1:Math.max(0,Math.min(1,Number(rgba[4]))));
    }else{this.hex=raw;this.alpha=alpha;}
  }
  static white(){return new Color('FFFFFF');}
  static black(){return new Color('000000');}
  css(){const h=this.hex;return `rgba(${parseInt(h.slice(0,2),16)},${parseInt(h.slice(2,4),16)},${parseInt(h.slice(4,6),16)},${this.alpha})`;}
}
// Canvas custom fonts resolve a PostScript face, not Scriptable's system-font factory.
// Use public iOS faces with an intrinsic weight; no undocumented fontWeight field.
const CANVAS_FONT_FACES=Object.freeze({
  'SFMono-Heavy':'Menlo-Bold','SFMono-Regular':'Menlo-Regular',
  'SFProRounded-Black':'AvenirNext-Heavy','SFProRounded-Bold':'AvenirNext-Bold',
  'SFProRounded-Regular':'AvenirNext-Regular',
});
export function canvasFont(font){
  // A numeric Canvas font selects the native system face at an exact size.
  // These aliases previously requested Helvetica Neue, not the iOS system face.
  if(font.name==='SFProText-Medium'||font.name==='SFProText-Bold')return font.size;
  return {name:CANVAS_FONT_FACES[font.name]??font.name,size:font.size};
}
export class Font {
  constructor(name,size){Object.assign(this,{name,size});}
  static blackMonospacedSystemFont(n){return new Font('SFMono-Heavy',n);}
  static blackRoundedSystemFont(n){return new Font('SFProRounded-Black',n);}
  static boldRoundedSystemFont(n){return new Font('SFProRounded-Bold',n);}
  static boldSystemFont(n){return new Font('SFProText-Bold',n);}
  static mediumSystemFont(n){return new Font('SFProText-Medium',n);}
  static regularMonospacedSystemFont(n){return new Font('SFMono-Regular',n);}
  static regularRoundedSystemFont(n){return new Font('SFProRounded-Regular',n);}
}
export class Path {
  constructor(){this.commands=[];}
  move(p){this.commands.push(['moveTo',p.x,p.y]);}
  addLine(p){this.commands.push(['lineTo',p.x,p.y]);}
  addCurve(p,c1,c2){this.commands.push(['bezierCurveTo',c1.x,c1.y,c2.x,c2.y,p.x,p.y]);}
  closeSubpath(){this.commands.push(['closePath']);}
}
export class DrawContext {
  constructor(){this.size=new Size(1,1);this.ops=[];this.state={fill:new Color('000000'),stroke:new Color('000000'),text:new Color('000000'),font:new Font('SFProText-Regular',12),width:1,align:'left'};}
  setFillColor(v){this.state.fill=v;}
  setStrokeColor(v){this.state.stroke=v;}
  setTextColor(v){this.state.text=v;}
  setFont(v){this.state.font=v;}
  setLineWidth(v){this.state.width=v;}
  setTextAlignedLeft(){this.state.align='left';}
  setTextAlignedRight(){this.state.align='right';}
  setTextAlignedCenter(){this.state.align='center';}
  addPath(p){this.path=p.commands.slice();}
  flushRects(){
    if(this.bitmap){
      const crop=this.bitmap.crop();this.bitmap=null;
      if(crop){const image=this.makeRaster(crop);this.ops.push({type:'image',image,rect:new Rect(crop.x,crop.y,crop.width,crop.height)});}
    }else if(this.rectRun?.length)for(const entry of this.rectRun)this.ops.push({type:'fillRect',rect:entry.rect,state:entry.state});
    this.rectRun=[];
  }
  op(type,data){this.flushRects();this.ops.push({type,...data,state:{...this.state}});}
  fillRect(rect){
    if(!this.makeRaster){this.op('fillRect',{rect});return;}
    if(this.bitmap){this.bitmap.fill(rect,this.state.fill);return;}
    (this.rectRun??=[]).push({rect,state:{...this.state}});
    if(this.rectRun.length>=128){
      this.bitmap=new RectRaster(this.size.width,this.size.height,this.onInvalidColor);
      for(const entry of this.rectRun)this.bitmap.fill(entry.rect,entry.state.fill);
      this.rectRun=[];
    }
  }
  strokeRect(rect){this.op('strokeRect',{rect});}
  fillEllipse(rect){this.op('fillEllipse',{rect});}
  strokeEllipse(rect){this.op('strokeEllipse',{rect});}
  fillPath(){this.op('fillPath',{path:this.path});this.path=[];}
  strokePath(){this.op('strokePath',{path:this.path});this.path=[];}
  drawAstroTemperature(text,point,radius,outline,font,inkColor){
    this.op('astroTemperature',{text,point,radius,outline,font,...(inkColor?{inkColor}:{})});
  }
  drawBirthdayIcon(point,size){this.op('birthdayIcon',{point,size});}
  drawChartText(text,rect,font,ink){
    this.setFont(font);this.setTextColor(new Color(ink.color));
    if(ink.overflowRight)this.setTextAlignedLeft();else this.setTextAlignedCenter();
    this.op('text',{text,rect,point:new Point(rect.x+(ink.overflowRight?0:rect.width/2),rect.y+rect.height/2),ink});
  }
  drawBirthdayTitle(text,rect,font,surfaceRightX=rect.x+rect.width,collisionLimitX,color='#334155'){
    this.op('birthdayTitle',{text,rect,point:new Point(rect.x,rect.y+rect.height/2),font,
      ink:{color,overflowRight:true,surfaceRightX,collisionLimitX,outsideColor:'#F1F4F8',overflowOutline:'#11151C'}});
  }
  drawTranslucentChart(rect,radius,bands,satin=false){this.op('translucentChart',{rect,radius,bands,satin});}
  drawRainbowFrame(rect,radius,border,role){this.op('rainbowFrame',{rect,radius,border,role});}
  drawText(text,point){this.op('text',{text:String(text),point});}
  drawTextInRect(text,rect,tracking=0){this.op('text',{text:String(text),point:new Point(rect.x,rect.y),rect,...(tracking?{tracking}:{})});}
  drawHourRulerNumber(text,rect,color,glow=false,font){this.op('hourRulerNumber',{text,rect,color,glow,font});}
  drawForecastTemperature(text,rect,color){this.op('forecastTemperature',{text,rect,color});}
  drawImageAtPoint(image,p){this.drawImageInRect(image,new Rect(p.x,p.y,image.size.width,image.size.height));}
  drawImageInRect(image,rect){this.flushRects();this.ops.push({type:'image',image,rect});}
  getImage(){this.flushRects();return {size:{...this.size},ops:this.ops.slice()};}
}

export function replay(ctx,ops,width,height,targetWidth,targetHeight,resolveSymbol){
  ctx.save();ctx.scale(targetWidth/width,targetHeight/height);
  // Cache only renderer-owned styles. Nested/custom painters invalidate it below.
  // Avoid crossing the native Canvas bridge for unused/unchanged attributes.
  let fill,stroke,lineWidth;
  const setFill=color=>{const value=color.css();if(fill!==value){ctx.fillStyle=value;fill=value;}};
  const setStroke=state=>{const value=state.stroke.css();if(stroke!==value){ctx.strokeStyle=value;stroke=value;}if(lineWidth!==state.width){ctx.lineWidth=state.width;lineWidth=state.width;}};
  for(const op of ops){
    const s=op.state,r=op.rect;
    if(op.type==='fillRect'||op.type==='fillEllipse'||op.type==='fillPath')setFill(s.fill);
    else if(op.type==='strokeRect'||op.type==='strokeEllipse'||op.type==='strokePath')setStroke(s);
    else if(op.type==='header'||op.type==='diagonal'||op.type==='capsules'){
      // These painters have their own style changes; never assume their exit state.
      fill=stroke=lineWidth=undefined;
    }
    if(op.weekMask)replayMaskedWeek(ctx,op,width,height);
    else if(op.type==='mediumBirthdaySurface'){
      ctx.save();ctx.beginPath();
      rainbowRoundedPath(ctx,r.x,r.y,r.width,r.height,Math.min(11,r.width/2,r.height/2));
      ctx.fillStyle=new Color(BIRTHDAY_PINK,op.opacity).css();ctx.fill();
      ctx.strokeStyle='rgba(234,169,224,0.25)';ctx.lineWidth=1;ctx.stroke();
      ctx.restore();
    }
    else if(op.type==='weekdayShade')replayWeekdayShade(ctx,r,op.transition,op.opaque);
    else if(op.type==='weekdayDividers')replayWeekdayDividers(ctx,op);
    else if(op.type==='weekdayCapsule')replayWeekdayCapsule(ctx,op);
    else if(op.type==='mediumPanelBase'){
      ctx.save();
      if(op.clip){
        ctx.beginPath();
        for(const [method,...args] of op.clip)ctx[method](...args);
        ctx.clip();
      }
      ctx.fillStyle='#000000';
      ctx.fillRect(r.x,r.y,r.width,r.height);
      ctx.restore();
    }
    else if(op.type==='weekendBand'){
      ctx.save();ctx.beginPath();
      for(const [method,...args] of op.path)ctx[method](...args);
      ctx.clip();
      ctx.fillStyle=op.color.css();ctx.fillRect(r.x,r.y,r.width,r.height);
      ctx.restore();
    }
    else if(op.type==='mediumDaylight')replayMediumDaylight(ctx,op.bands,originalColor,op.clip);
    else if(op.type==='mediumMoon')replayMediumMoon(ctx,op);
    else if(op.type==='mediumWeather')replayMediumWeather(ctx,op);
    else if(op.type==='mediumTimelineClouds'||op.type==='mediumTimelineRain'||op.type==='mediumTimelineWind'){
      ctx.save();
      ctx.beginPath();
      if(op.clip){
        for(const [method,...args] of op.clip)ctx[method](...args);
      }else ctx.rect(r.x,r.y,r.width,r.height);
      ctx.clip();
      if(op.type==='mediumTimelineClouds')replayMediumCloudBands(ctx,op.bands);
      else if(op.type==='mediumTimelineRain')replayMediumRainBars(ctx,op.bars);
      else {
        replayWindForeground(ctx,op);
        // The probability outline is above both wind traces; its fill stays
        // in the original background layer.
        replayMediumRainProbability(ctx,op,originalColor,null,'stroke');
      }
      ctx.restore();
    }
    else if(op.type==='mediumCurrentTemperature')replayCurrentTemperature(ctx,op);
    else if(op.type==='mediumTimelineTemperatures'){
      ctx.save();
      ctx.globalAlpha=1;
      replayMediumTemperatureLabels(ctx,op.lineMarks,op.left,op.right,22,originalColor,op.obstacles,undefined,op.minLabelTop);
      ctx.restore();
    }
    else if(op.type==='titleGlass'||op.type==='timelineGlass')replayTitleGlass(ctx,op);
    else if(op.type==='header')replayHeader(ctx,op,resolveSymbol);
    else if(op.type==='astroTemperature')replayAstroTemperature(ctx,op);
    else if(op.type==='hourRulerNumber'||op.type==='forecastTemperature')replayTimelineNumber(ctx,op);
    else if(op.type==='headerRainDigits')replayHeaderRainDigits(ctx,op);
    else if(op.ink)replayChartText(ctx,op,width);
    else if(op.type==='birthdayIcon')replayBirthdayCake(ctx,op);
    else if(op.type==='rainbowFrame')replayRainbowFrame(ctx,op);
    else if(op.type==='translucentChart'){
      const {x,y,width,height}=op.rect;
      ctx.save();ctx.beginPath();rainbowRoundedPath(ctx,x,y,width,height,Math.min(op.radius,width/2,height/2));
      if(op.bands.length===1){
        const fill=op.bands[0].fill;
        const satin=op.satin&&ctx.createLinearGradient?.(0,y,0,y+height);
        if(satin?.addColorStop) replaySatinChart(ctx,satin,fill,y,height);
        else{ctx.fillStyle=fill.css();ctx.fill();}
      }
      else{
        ctx.clip();
        const total=op.bands.reduce((n,band)=>n+band.count,0);
        let done=0;
        for(const band of op.bands){
          const left=x+width*done/total;done+=band.count;
          const right=x+width*done/total;
          ctx.fillStyle=band.fill.css();ctx.fillRect(left,y,right-left,height);
        }
      }
      ctx.restore();
    }
    else if(op.type==='fillRect'||op.type==='strokeRect')ctx[op.type](r.x,r.y,r.width,r.height);
    else if(op.type==='fillEllipse'||op.type==='strokeEllipse'){
      ctx.beginPath();ctx.ellipse(r.x+r.width/2,r.y+r.height/2,r.width/2,r.height/2,0,0,Math.PI*2,false);
      ctx[op.type==='fillEllipse'?'fill':'stroke']();
    } else if(op.type==='fillPath'||op.type==='strokePath'){
      ctx.beginPath();for(const [method,...args] of op.path)ctx[method](...args);
      ctx[op.type==='fillPath'?'fill':'stroke']();
    } else if(op.type==='text'){
      ctx.save();if(r){ctx.beginPath();ctx.rect(r.x,r.y,r.width,r.height);ctx.clip();}
      ctx.font=canvasFont(s.font);ctx.fillStyle=s.text.css();ctx.textBaseline='top';ctx.textAlign=s.align;
      const anchor=op.point.x+(r?(s.align==='center'?r.width/2:s.align==='right'?r.width:0):0);
      const y = op.point.y;
      if(op.tracking){
        const chars=Array.from(op.text),advances=chars.map(char=>ctx.measureText(char).width);
        const width=advances.reduce((a,b)=>a+b,0)+(chars.length-1)*op.tracking;
        let x=anchor-(s.align==='right'?width:s.align==='center'?width/2:0);
        ctx.textAlign='left';
        chars.forEach((char,i)=>{ctx.fillText(char,x,y);x+=advances[i]+op.tracking;});
      }else ctx.fillText(op.text,anchor,y);
      ctx.restore();
    } else if(op.type==='symbol'){
      const image=resolveSymbol(op.symbol,s.fill.css());
      if(image)ctx.drawImage({image},r.x,r.y,r.width,r.height);
    } else if(op.type==='raster')ctx.drawImage({image:op.image},r.x,r.y,r.width,r.height);
    else if(op.type==='diagonal'){
      const nativeContext=new Proxy(ctx,{set(target,prop,value){
        if(prop==='font'&&typeof value==='string'){
          const size=Number(value.match(/([\d.]+)px/)?.[1]??30);
          target.font={name:'HelveticaNeue-CondensedBlack',size};
        }else target[prop]=value;
        return true;
      },get(target,prop){const value=target[prop];return typeof value==='function'?value.bind(target):value;}});
      drawDiagonal(nativeContext,op.entries,op.options);
    }
    else if(op.type==='capsules'){
      for(const entry of op.entries){
        ctx.save();ctx.translate(entry.x,op.centerY);ctx.rotate(Math.PI/2);
        ctx.font=canvasFont({name:'SFProRounded-Black',size:op.fontSize});
        const metrics=ctx.measureText(entry.label),length=Math.max(op.height,Math.ceil(metrics.width+12)),half=op.width/2;
        ctx.beginPath();ctx.moveTo(-length/2+half,-half);ctx.lineTo(length/2-half,-half);
        ctx.arc(length/2-half,0,half,-Math.PI/2,Math.PI/2,false);ctx.lineTo(-length/2+half,half);
        ctx.arc(-length/2+half,0,half,Math.PI/2,Math.PI*1.5,false);ctx.closePath();
        ctx.fillStyle='#'+entry.color.replace('#','');ctx.fill();
        const align=ctx.measureText('0h e 00m');ctx.fillStyle='#000000';ctx.textAlign='center';ctx.textBaseline='alphabetic';
        ctx.fillText(entry.label,0,(align.actualBoundingBoxAscent-align.actualBoundingBoxDescent)/2);ctx.restore();
      }
    }
    else throw new Error('Unsupported drawing operation: '+op.type);
  }
  ctx.restore();
}

function replayWeekdayShade(ctx,{x,y,width,height},transition=.77,opaque=false){
  if(opaque){
    ctx.save();
    ctx.fillStyle='#000000';
    ctx.fillRect(x,y,width,height);
    ctx.restore();
    return;
  }
  const stops=[[0,.88],[.62,.86],[transition,.76],[.88,.40],[.96,.08],[1,0]];
  const ink=alpha=>'rgba(3,4,6,'+alpha+')';
  ctx.save();
  const gradient=ctx.createLinearGradient?.(x,y,x,y+height);
  if(gradient?.addColorStop){
    for(const [position,alpha] of stops)gradient.addColorStop(position,ink(alpha));
    ctx.fillStyle=gradient;ctx.fillRect(x,y,width,height);
  }else{
    // The iOS Canvas bridge may not expose gradient objects. Fine strips
    // follow the same stops instead of falling back to a hard border.
    const bands=Math.max(16,Math.ceil(height/3));
    let stop=1;
    for(let i=0;i<bands;i++){
      const fraction=(i+.5)/bands;
      while(stops[stop][0]<fraction)stop++;
      const [a,from]=stops[stop-1],[b,to]=stops[stop];
      const top=y+Math.round(i*height/bands),bottom=y+Math.round((i+1)*height/bands);
      ctx.fillStyle=ink(from+(to-from)*(fraction-a)/(b-a));
      ctx.fillRect(x,top,width,bottom-top);
    }
  }
  ctx.restore();
}

const weekdayRowBounds=new WeakMap();
export function weekdayDividerRects(ctx,{rect,headers,width,inset,followRows}){
  prepareWeekEdgeAlignment(ctx,headers,width);
  const blocks=headers.map(op=>{
    const plan=twoRowHeaderPlan(ctx,op,false);
    return unionHeaderBounds([plan.word.bounds,plan.number.bounds,plan.weather.bounds]);
  });
  // On iPhone use the same measured row block that is actually painted.
  const y=followRows ? Math.max(rect.y+width,Math.min(...blocks.map(b=>b.top))) : rect.y+inset;
  const bottom=followRows ? Math.min(rect.y+rect.height-width,Math.max(...blocks.map(b=>b.bottom))) : rect.y+rect.height-inset;
  const height=bottom-y;
  if(height<=0)return [];
  const shared=headers[0]?.shared;
  if(headers.length!==7||!Number.isFinite(shared?.weekFrameLeft)||!Number.isFinite(shared?.weekFrameRight)){
    return blocks.slice(1).flatMap((right,i)=>{
      const left=blocks[i],gap=right.left-left.right;
      return Number.isFinite(gap)&&gap>=width?[{x:(left.right+right.left-width)/2,y,width,height}]:[];
    });
  }
  const midpoint=y+height/2;
  const rain=headers.every(op=>op.rain);
  let ruleTop=y,ruleBottom=bottom;
  if(rain){
    const rimLimit=Math.min(...headers.map(op=>op.rain.bottomLimit??Infinity));
    const halfRoom=Math.max(0,Math.min(midpoint-10,rect.y+rect.height-1-midpoint,rimLimit-midpoint));
    ruleTop=midpoint-halfRoom;
    ruleBottom=midpoint+halfRoom;
  }
  const rowBounds={midpoint,top:ruleTop,bottom:ruleBottom};
  for(const op of headers)weekdayRowBounds.set(op,rowBounds);
  const step=(shared.weekFrameRight-shared.weekFrameLeft)/7;
  return Array.from({length:6},(_,i)=>({x:shared.weekFrameLeft+step*(i+1)-width/2,y:ruleTop,width,height:ruleBottom-ruleTop}));
}
// The same live text measurements define the usable horizontal span of
// the weekday rows and the clipping limits for the hour legend.
export function weekdayContentBounds(ctx,headers,dividerWidth){
  prepareWeekEdgeAlignment(ctx,headers,dividerWidth);
  if(headers.length!==7)return null;
  const first=headerPlan(ctx,headers[0]),last=headerPlan(ctx,headers[6]);
  return {left:first.weather.bounds.left,right:last.weather.bounds.right};
}
function replayWeekdayDividers(ctx,op){
  ctx.save();
  ctx.fillStyle=op.color?.css()??'rgba(255,255,255,0.26)';
  for(const {x,y,width,height} of weekdayDividerRects(ctx,op))ctx.fillRect(x,y,width,height);
  ctx.restore();
}

function grayscale(css){
  const hex=css.startsWith('#');
  const [red,green,blue,alpha=1]=hex
    ? [1,3,5].map(index=>parseInt(css.slice(index,index+2),16))
    : css.slice(css.indexOf('(')+1,-1).split(',').map(Number);
  const gray=Math.round(.2126*red+.7152*green+.0722*blue);
  return `rgba(${gray},${gray},${gray},${alpha})`;
}

const originalColor=color=>color;


function replayMaskedWeek(ctx,op,width,height){
  // A moon is one continuous object, including while it enters the lens.
  if(op.type==='mediumMoon'&&op.lensRect&&op.lensGraphRect){
    const lens=op.lensRect,graph=op.lensGraphRect,zoom=lens.height/graph.height;
    const marks=op.marks.map(mark=>{
      const radius=mark.size/2;
      const inside=Math.min(mark.x-lens.x,lens.x+lens.width-mark.x);
      const t=Math.max(0,Math.min(1,(inside+radius)/(2*radius||1)));
      const weight=t*t*(3-2*t);
      const enlargedY=lens.y+lens.height/2+(mark.y-graph.y-graph.height/2)*zoom;
      return {...mark,y:mark.y+(enlargedY-mark.y)*weight,size:mark.size*(1+(zoom-1)*weight)};
    });
    ctx.save();
    if(op.weekPass==='focused'){
      ctx.beginPath();for(const [method,...args] of op.weekMask)ctx[method](...args);ctx.clip();
    }else if(op.weekPass==='outsideBase')ctx.globalAlpha=(Number.isFinite(ctx.globalAlpha)?ctx.globalAlpha:1)*.85;
    replayMediumMoon(ctx,{marks});ctx.restore();
    return;
  }
  // The clockwise lens and the counterclockwise canvas form complementary clips.
  for(const focused of [false,true]){
    if(op.weekPass==='focused'&&!focused||op.weekPass==='outsideBase'&&focused)continue;
    const tint=originalColor;
    if(focused&&!op.weekMask.length)continue;
    ctx.save();
    if(op.weekPass==='outsideBase')ctx.globalAlpha=(Number.isFinite(ctx.globalAlpha)?ctx.globalAlpha:1)*.85;
    if(op.weekPass!=='outsideBase'){
      ctx.beginPath();
      if(!focused){
        ctx.moveTo(0,0);ctx.lineTo(0,height);ctx.lineTo(width,height);ctx.lineTo(width,0);ctx.closePath();
      }
      for(const [method,...args] of op.weekMask)ctx[method](...args);
      ctx.clip();
    }
    if(focused&&op.type!=='mediumWeekDividers'&&op.type!=='mediumMoon'&&op.lensRect&&op.lensGraphRect){
      const r=op.lensRect,cx=r.x+r.width/2,cy=r.y+r.height/2;
      const graphCenter=op.lensGraphRect.y+op.lensGraphRect.height/2;
      const zoom=r.height/op.lensGraphRect.height;
      ctx.translate(cx,cy);ctx.scale(zoom,zoom);ctx.translate(-cx,-graphCenter);
    }
    if(op.type==='mediumMoon'){
      const lens=op.lensRect,graph=op.lensGraphRect;
      const zoom=focused&&lens&&graph?lens.height/graph.height:1;
      const graphCenter=graph?graph.y+graph.height/2:0;
      const lensCenter=lens?lens.y+lens.height/2:0;
      const marks=focused&&lens&&graph?op.marks.map(mark=>({...mark,
        y:lensCenter+(mark.y-graphCenter)*zoom,size:mark.size*zoom})):op.marks;
      replayMediumMoon(ctx,{marks});
    }
    else if(op.type==='mediumWeather')replayMediumWeather(ctx,op,tint,focused);
    else if(op.type==='mediumDaylight')replayMediumDaylight(ctx,op.bands,tint,undefined,focused?lensBend(op):null);
    else if(op.type==='fillRect'){
      ctx.fillStyle=op.state.fill.css();
      ctx.fillRect(op.rect.x,op.rect.y,op.rect.width,op.rect.height);
    }
    else if(op.type==='weekendBand'){
      ctx.save();ctx.beginPath();
      for(const [method,...args] of op.path)ctx[method](...args);
      ctx.clip();ctx.fillStyle=tint(op.color.css());
      ctx.fillRect(op.rect.x,op.rect.y,op.rect.width,op.rect.height);ctx.restore();
    }
    else if(op.type==='mediumWeekDividers'){
      const lineWidth=focused?op.focusWidth:op.width;
      const top=focused&&op.lensRect?op.lensRect.y:op.rect.y;
      const height=focused&&op.lensRect?op.lensRect.height:op.rect.height;
      ctx.fillStyle=tint(op.color.css());
      for(const x of op.centers)ctx.fillRect(x-lineWidth/2,top,lineWidth,height);
    }
    ctx.restore();
  }
}

function replayWeekdayCapsule(ctx,{rect:{x,y,width,height},title,font,filled,weekday,weekdayColor,strokeWidth,fillColor,focusLeft,focusRight}){
  ctx.save();
  ctx.font=canvasFont(font);
  const titleWidth=ctx.measureText(title).width;
  if(filled){
    const capsuleWidth=Math.min(width,titleWidth+22);
    ctx.beginPath();
    rainbowRoundedPath(ctx,x+(width-capsuleWidth)/2,y,capsuleWidth,height,height/2);
    const saturday=weekday===6;
    ctx.fillStyle=fillColor?.css()??(weekday===0?'#52202C':'#DA3445');ctx.fill();
    if(saturday||weekday===0){
      ctx.strokeStyle=saturday?'#569DE7':'#DA3445';ctx.lineWidth=strokeWidth;ctx.stroke();
    }
  }
  const dateColor=filled?'#FFFFFF':'#E4E9F0';
  const colorFor=(focused)=>{
    const date=dateColor;
    if(!weekdayColor)return date;
    const day=title.slice(0,title.indexOf(' '));
    const split=x+(width-titleWidth)/2+(ctx.measureText(day).width+ctx.measureText(' ').width/2);
    const gradient=ctx.createLinearGradient?.(split-.5,0,split+.5,0);
    if(!gradient)return date;
    gradient.addColorStop(0,weekdayColor);
    gradient.addColorStop(1,date);
    return gradient;
  };
  const hasFocus=Number.isFinite(focusLeft)&&Number.isFinite(focusRight);
  if(filled){
    ctx.textAlign='center';const {offset}=measureMiddleCanvasInk(ctx,title);
    ctx.lineJoin='round';ctx.lineWidth=1;ctx.strokeStyle=dateColor;
    ctx.strokeText(title,x+width/2,y+height/2+offset);
  }
  if(!hasFocus||focusRight<=x||focusLeft>=x+width){
    centerCanvasInk(ctx,title,x+width/2,y+height/2,colorFor(!hasFocus));
  }else{
    const dimInk=colorFor(false);
    for(const [left,right] of [[x,Math.min(x+width,focusLeft)],[Math.max(x,focusRight),x+width]]){
      if(right<=left)continue;
      ctx.save();ctx.beginPath();ctx.rect(left,y,right-left,height);ctx.clip();
      centerCanvasInk(ctx,title,x+width/2,y+height/2,dimInk);
      ctx.restore();
    }
    ctx.save();ctx.beginPath();
    ctx.rect(focusLeft,y,Math.max(0,focusRight-focusLeft),height);ctx.clip();
    const focusedInk=colorFor(true);
    ctx.textAlign='center';
    const {offset}=measureMiddleCanvasInk(ctx,title);
    ctx.lineJoin='round';ctx.lineWidth=1;
    ctx.strokeStyle=focusedInk;
    ctx.strokeText(title,x+width/2,y+height/2+offset);
    centerCanvasInk(ctx,title,x+width/2,y+height/2,focusedInk);
    ctx.restore();
  }
  ctx.restore();
}

function measureMiddleCanvasInk(ctx,text){
  ctx.textBaseline='middle';
  const metrics=ctx.measureText(text);
  const {actualBoundingBoxAscent:asc,actualBoundingBoxDescent:desc}=metrics;
  ctx.textBaseline='alphabetic';
  const baseline=ctx.measureText(text);
  ctx.textBaseline='middle';
  // Native Canvas can return the same ink metrics for both anchors.
  const relative=Number.isFinite(asc)&&Number.isFinite(desc)&&asc+desc>0&&
    (asc!==baseline.actualBoundingBoxAscent||desc!==baseline.actualBoundingBoxDescent);
  return {metrics,offset:relative?(asc-desc)/2:0};
}

function centerCanvasInk(ctx,text,x,y,color,shadow=false){
  ctx.textAlign='center';
  const {offset}=measureMiddleCanvasInk(ctx,text);
  if(shadow){
    ctx.lineJoin='round';
    ctx.strokeStyle='rgba(0,0,0,0.32)';
    ctx.lineWidth=3.4;
    ctx.strokeText(text,x,y+offset);
    ctx.strokeStyle='rgba(0,0,0,0.70)';
    ctx.lineWidth=1.7;
    ctx.strokeText(text,x,y+offset);
  }
  ctx.fillStyle=color;
  ctx.fillText(text,x,y+offset);
}

// Neutral labels keep a dark edge and shadow over weather and calendar items.
function thermalCanvasInk(ctx,text,x,y,color){
  ctx.save();ctx.textAlign='center';
  const {offset}=measureMiddleCanvasInk(ctx,text);
  ctx.lineJoin='round';ctx.shadowColor='rgba(0,0,0,0.75)';ctx.shadowBlur=2.5;ctx.shadowOffsetY=1;
  ctx.strokeStyle='rgba(0,0,0,0.82)';ctx.lineWidth=3.4;ctx.strokeText(text,x,y+offset);
  ctx.shadowBlur=0;ctx.shadowOffsetY=0;
  ctx.fillStyle=color;ctx.fillText(text,x,y+offset);ctx.restore();
}

function replayMediumMoon(ctx,{marks,clip}){
  ctx.save();
  if(clip){ctx.beginPath();for(const [method,...args] of clip)ctx[method](...args);ctx.clip();}
  for(const {x,y,size,moon} of marks){
    const radius=size/2,phase=moon.phase;
    const light=Math.max(0,Math.min(1,moon.illumination));
    const waxing=moon.waxing??(phase.startsWith('waxing')||phase==='first-quarter');
    ctx.save();ctx.beginPath();ctx.arc(x,y,radius,0,2*Math.PI);
    ctx.fillStyle='#323943';ctx.fill();ctx.clip();
    if(light>0){
      const visible=light;
      const edge=(1-2*visible)*radius*1.3333;
      ctx.beginPath();
      if(waxing){
        ctx.arc(x,y,radius,-Math.PI/2,Math.PI/2);
        ctx.bezierCurveTo(x+edge,y+radius*.55,x+edge,y-radius*.55,x,y-radius);
      }else{
        ctx.arc(x,y,radius,Math.PI/2,Math.PI*1.5);
        ctx.bezierCurveTo(x-edge,y-radius*.55,x-edge,y+radius*.55,x,y+radius);
      }
      ctx.closePath();ctx.fillStyle=moon.litColor??'#F0F3F6';ctx.fill();
    }
    ctx.restore();ctx.beginPath();ctx.arc(x,y,radius,0,2*Math.PI);
    ctx.lineWidth=1;ctx.strokeStyle='rgba(235,242,255,0.75)';ctx.stroke();
  }
  ctx.restore();
}

function replayMediumDaylight(ctx,bands,tint=originalColor,clip,bend=null){
  ctx.save();
  if(clip){
    ctx.beginPath();
    for(const [method,...args] of clip)ctx[method](...args);
    ctx.clip();
  }
  const opacity=Number.isFinite(ctx.globalAlpha)?ctx.globalAlpha:1;
  const fillBand=(left,right,top,bottom)=>{
    if(!bend){ctx.fillRect(left,top,right-left,bottom-top);return;}
    ctx.beginPath();
    const steps=Math.max(1,Math.ceil((right-left)/5));
    for(let i=0;i<=steps;i++){
      const p=bend(left+(right-left)*i/steps,top);
      if(i===0)ctx.moveTo(p.x,p.y);else ctx.lineTo(p.x,p.y);
    }
    for(let i=steps;i>=0;i--){const p=bend(left+(right-left)*i/steps,bottom);ctx.lineTo(p.x,p.y);}
    ctx.closePath();ctx.fill();
  };
  // Both layers start at full strength. Weak daylight is mostly diffuse
  // and thins quickly, while strong daylight keeps a deeper amber layer.
  const layers=[
    {alpha:(total,strength)=>total*strength, depth:t=>1-.12*t*t},
    {alpha:(total,strength)=>total*(1-strength)/(1-total*strength),
      depth:t=>.24+.76*Math.pow(1-t,3)},
  ];
  for(const {left,right,dawn,dusk,top,bottom,solarTop=top,solar} of bands){
    if(right<=left||bottom<=top)continue;
    for(const layer of layers){
      const color=strength=>tint('rgba(255,'+Math.round(215-15*strength)+','+
        Math.round(103-34*strength)+','+layer.alpha(.22*Math.pow(strength,.85),strength)+')');
      const gradient=ctx.createLinearGradient?.(dawn,0,dusk,0);
      if(gradient?.addColorStop){
        for(const {position,strength} of solar)gradient.addColorStop(position,color(strength));
        ctx.fillStyle=gradient;
      }
      const steps=24,strip=(bottom-top)/steps;
      for(let i=0;i<steps;i++){
        ctx.globalAlpha=opacity*layer.depth(i/(steps-1));
        const y0=Math.round(top+i*strip),y1=Math.round(top+(i+1)*strip);
        if(y1<=y0)continue;
        if(gradient?.addColorStop){
          fillBand(left,right,y0,y1);
        }else{
          for(let j=1;j<solar.length;j++){
            const a=solar[j-1],b=solar[j];
            const x0=Math.max(left,dawn+(dusk-dawn)*a.position);
            const x1=Math.min(right,dawn+(dusk-dawn)*b.position);
            if(x1<=x0)continue;
            ctx.fillStyle=color((a.strength+b.strength)/2);
            fillBand(x0,x1,y0,y1);
          }
        }
      }
    }
    ctx.globalAlpha=opacity;
    const bar=ctx.createLinearGradient?.(dawn,0,dusk,0);
    if(bar?.addColorStop){
      for(const {position,strength} of solar)
        bar.addColorStop(position,tint('rgba(255,210,24,'+Math.min(1,strength*1.13)+')'));
      const solarBottom=solarTop+3;
      ctx.save();
      ctx.fillStyle=bar;
      // Share the same hourly gradient so both the core and its halo dim
      // together when sunlight weakens.
      ctx.globalAlpha=opacity*.46;
      ctx.shadowColor='rgba(255,190,40,0.94)';
      ctx.shadowBlur=11;
      fillBand(left,right,solarTop-2,solarBottom+2);
      ctx.shadowBlur=0;
      ctx.globalAlpha=opacity*.28;
      fillBand(left,right,solarTop-1,solarBottom+1);
      ctx.globalAlpha=opacity;
      fillBand(left,right,solarTop,solarBottom);
      ctx.restore();
    }
  }
  ctx.restore();
}

const thermalColors=[[-20,[15,74,212]],[0,[23,141,255]],[13,[88,211,255]],[13.999999,[88,211,255]],
  [14,[255,225,43]],[20,[255,197,24]],[25,[255,166,15]],
  [28,[255,112,15]],[30,[255,76,36]],[33,[255,47,128]],[40,[249,44,182]]];
function thermalColor(value){
  const v=Math.max(thermalColors[0][0],Math.min(thermalColors.at(-1)[0],value));
  const index=Math.max(1,thermalColors.findIndex(stop=>stop[0]>=v));
  const a=thermalColors[index-1],b=thermalColors[index],t=(v-a[0])/(b[0]-a[0]);
  return 'rgb('+a[1].map((c,i)=>Math.round(c+(b[1][i]-c)*t)).join(',')+')';
}
function temperatureForY(y,rect,scale){
  const top=scale.top??rect.y;
  return scale.high-(y-top)/(scale.bottom-top||1)*(scale.high-scale.low);
}
function timelineStroke(ctx,{rect,curve,temperatureScale}){
  const gradient=ctx.createLinearGradient(rect.x,0,rect.x+rect.width,0);
  let previousX=-Infinity;
  for(let i=0;i<curve.length;i++){
    const b=curve[i],a=curve[i-1]??b;
    if(i<curve.length-1&&!b.move&&b.x-previousX<3)continue;
    previousX=b.x;
    const steps=b.move?1:Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/7));
    for(let j=1;j<=steps;j++){
      const x=a.x+(b.x-a.x)*j/steps,y=a.y+(b.y-a.y)*j/steps;
      gradient.addColorStop(Math.max(0,Math.min(1,(x-rect.x)/rect.width)),
        thermalColor(temperatureForY(y,rect,temperatureScale)));
    }
  }
  return gradient;
}

// Bend only the weather geometry inside the moving contour. The path already
// accounts for the compressed corners at both ends of the week.
function lensBend({lensRect:r,weekMask}){
  if(!r||!weekMask?.length)return null;
  const points=weekMask.filter(([m])=>m==='moveTo'||m==='lineTo');
  return (x,y)=>{
    if(x<r.x||x>r.x+r.width||y<r.y||y>r.y+r.height)return {x,y};
    let best=16,dx=0,dy=0;
    for(let i=0;i<points.length;i++){
      const [,ax,ay]=points[i],[,bx,by]=points[(i+1)%points.length];
      const u=bx-ax,v=by-ay;
      const t=Math.min(1,Math.max(0,((x-ax)*u+(y-ay)*v)/(u*u+v*v||1)));
      const sx=ax+t*u-x,sy=ay+t*v-y,d=Math.hypot(sx,sy);
      if(d<best){best=d;dx=sx;dy=sy;}
    }
    const scale=best>0?4.5*Math.sin(Math.PI*best/16)*(1-best/16)/best:0;
    return {x:x+dx*scale,y:y+dy*scale};
  };
}

function weeklyLabelLayout(op, focused, bend) {
  const {lensRect:lens,lensGraphRect:graph,weekMask}=op;
  if(!lens||!graph||!weekMask?.length)return null;
  const zoom=lens.height/graph.height;
  const cx=lens.x+lens.width/2;
  const points=weekMask.filter(([method])=>method==='moveTo'||method==='lineTo')
    .map(([,x,y])=>[cx+(x-cx)/zoom,graph.y+(y-lens.y)/zoom]);
  const left=lens.x,right=left+lens.width;
  const spanAt=y=>{
    let min=Infinity,max=-Infinity;
    for(let i=0;i<points.length;i++){
      const [ax,ay]=points[i],[bx,by]=points[(i+1)%points.length];
      if(ay===by||y<Math.min(ay,by)||y>Math.max(ay,by))continue;
      const x=ax+(bx-ax)*(y-ay)/(by-ay);
      min=Math.min(min,x);
      max=Math.max(max,x);
    }
    return [min,max];
  };
  return {
    includes(mark,width){
      const point=bend?bend(mark.x,mark.y):mark;
      const [start,end]=spanAt(point.y);
      return (point.x>=start&&point.x<=end&&lens.width/zoom>=width)===focused;
    },
    horizontal(mark,top,bottom){
      if(!focused)return mark.x<cx?[-Infinity,left-3]:[right+3,Infinity];
      const [leftTop,rightTop]=spanAt(top-2);
      const [leftBottom,rightBottom]=spanAt(bottom+2);
      return [Math.max(leftTop,leftBottom)+2,Math.min(rightTop,rightBottom)-2];
    },
  };
}

// Shape-preserving interpolation of the gust envelope. Horizontal tangents
// at each observed extremum round the peak without reducing its magnitude;
// monotone slopes avoid inventing stronger gusts between forecast samples.
export function windGustTrace(points) {
  if (points.length < 2) return points.map(p=>({x:p.x,y:p.gustY}));
  const slopes=points.slice(1).map((p,i)=>(p.gustY-points[i].gustY)/Math.max(1e-6,p.x-points[i].x));
  const tangents=points.map((p,i)=>{
    if(i===0)return slopes[0];
    if(i===points.length-1)return slopes[i-1];
    const a=slopes[i-1],b=slopes[i];
    return a*b>0?2*a*b/(a+b):0;
  });
  const trace=[{x:points[0].x,y:points[0].gustY}];
  for(let i=0;i<points.length-1;i++){
    const a=points[i],b=points[i+1],dx=b.x-a.x;
    const steps=Math.max(12,Math.min(48,Math.ceil(dx/1.5)));
    for(let j=1;j<=steps;j++){
      const t=j/steps,t2=t*t,t3=t2*t;
      const y=(2*t3-3*t2+1)*a.gustY+(t3-2*t2+t)*dx*tangents[i]+
        (-2*t3+3*t2)*b.gustY+(t3-t2)*dx*tangents[i+1];
      // Keep the filled envelope above the original sustained wind line.
      const clamped=Math.min(Math.max(Math.min(a.gustY,b.gustY),Math.min(Math.max(a.gustY,b.gustY),y)),a.y+(b.y-a.y)*t);
      trace.push({x:a.x+dx*t,y:j===steps?b.gustY:clamped});
    }
  }
  return trace;
}

function replayWindGusts(ctx, wind, weekly, bend) {
  const place = (method, x, y) => {
    const point = bend ? bend(x, y) : {x, y};
    ctx[method](point.x, point.y);
  };
  ctx.save();
  // Fill only the space between sustained wind and gusts. Missing
  // gust readings end the band without interrupting the speed line.
  ctx.fillStyle = 'rgba(211, 43, 48, .17)';
  for (const run of wind.runs) {
    let start = 0;
    while (start < run.length) {
      if (run[start].gustY === null) { start++; continue; }
      let end = start + 1;
      while (end < run.length && run[end].gustY !== null) end++;
      if (end - start > 1) {
        const trace=windGustTrace(run.slice(start,end));
        ctx.beginPath();
        trace.forEach((p,i)=>place(i===0?'moveTo':'lineTo',p.x,p.y));
        for (let i = end - 1; i >= start; i--) place('lineTo', run[i].x, run[i].y);
        ctx.closePath();
        ctx.fill();
        // Trace the outside edge of the gust band with a solid red line.
        ctx.beginPath();
        trace.forEach((p,i)=>place(i===0?'moveTo':'lineTo',p.x,p.y));
        ctx.save();ctx.globalAlpha=.80;ctx.strokeStyle = '#5C0000';
        ctx.lineWidth = weekly ? 1.25 : 1.75;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        ctx.stroke();ctx.restore();
      }
      start = end;
    }
  }
  ctx.restore();
}

// True area centroid of the two arrow polygons, kept at the weather sample.
const WIND_ARROW_SHAPES=[[[1.05,0],[-.12,-.68],[.13,0],[-.12,.68]],
  [[-.50,-.48],[-.03,0],[-.50,.48],[-.32,0]]];
function windPolygonCentroid(points){
  let crossSum=0,xSum=0,ySum=0;
  for(let i=0;i<points.length;i++){
    const a=points[i],b=points[(i+1)%points.length],cross=a[0]*b[1]-b[0]*a[1];
    crossSum+=cross;xSum+=(a[0]+b[0])*cross;ySum+=(a[1]+b[1])*cross;
  }
  return {area:Math.abs(crossSum)/2,x:xSum/(3*crossSum),y:ySum/(3*crossSum)};
}
const WIND_ARROW_CENTER=(()=>{
  const parts=WIND_ARROW_SHAPES.map(windPolygonCentroid),area=parts.reduce((a,p)=>a+p.area,0);
  return {x:parts.reduce((a,p)=>a+p.x*p.area,0)/area,
    y:parts.reduce((a,p)=>a+p.y*p.area,0)/area};
})();
const WIND_ARROW_RADIUS=Math.max(...WIND_ARROW_SHAPES.flat().map(([x,y])=>
  Math.hypot(x-WIND_ARROW_CENTER.x,y-WIND_ARROW_CENTER.y)));
export function windArrowPolygons(x,y,direction,size){
  const angle=(direction+180)*Math.PI/180,dx=Math.sin(angle),dy=-Math.cos(angle);
  return WIND_ARROW_SHAPES.map(points=>points.map(([u,v])=>{
    const forward=(u-WIND_ARROW_CENTER.x)*size,side=(v-WIND_ARROW_CENTER.y)*size;
    return [x+dx*forward-dy*side,y+dy*forward+dx*side];
  }));
}

// Markers stay on even local hours, but the polyline still passes through
// every observed hourly speed (including odd-hour peaks and troughs).
export function windForegroundGeometry(run, weekly, bend=null) {
  const anchors=run.map(p=>{
    const arrow=Number.isFinite(p.direction),q=bend?bend(p.x,p.y):p;
    return {x:q.x,y:q.y,direction:arrow?p.direction:null,
      marker:p.marker===true?(arrow?'arrow':'dot'):null};
  });
  const size=weekly?4.5:16, radius=weekly?2.1:5.5;
  const gap=weekly?.75:4;
  const clearance=p=>p.marker==='arrow'?WIND_ARROW_RADIUS*size+gap:
    p.marker==='dot'?radius+gap:0;
  const segments=[];
  for(let i=1;i<anchors.length;i++){
    const a=anchors[i-1],b=anchors[i],dx=b.x-a.x,dy=b.y-a.y;
    const length=Math.hypot(dx,dy),left=clearance(a),right=clearance(b);
    if(length<=left+right+0.15)continue;
    segments.push({x1:a.x+dx*left/length,y1:a.y+dy*left/length,
      x2:b.x-dx*right/length,y2:b.y-dy*right/length});
  }
  return {segments,markers:anchors.filter(p=>p.marker),size,radius};
}

function replayWindForeground(ctx, op, bend) {
  const {wind,weekly} = op;
  const windColor = '#FF0000';
  ctx.save();
  ctx.globalAlpha=1;
  ctx.strokeStyle=windColor;
  ctx.fillStyle=windColor;
  ctx.lineWidth=weekly?2.8:5.2;
  ctx.lineCap='round';
  ctx.lineJoin='round';
  for(const run of wind.runs){
    const {segments,markers,size,radius}=windForegroundGeometry(run,weekly,bend);
    ctx.beginPath();
    for(const {x1,y1,x2,y2} of segments){
      ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);
    }
    ctx.stroke();
    for(const p of markers){
      if(p.marker==='dot'){
        ctx.beginPath();ctx.arc(p.x,p.y,radius,0,Math.PI*2);ctx.fill();
        continue;
      }
      // Rotate both straight-edged pieces around their exact joint centroid.
      for(const points of windArrowPolygons(p.x,p.y,p.direction,size)){
        ctx.beginPath();
        points.forEach((point,i)=>ctx[i?'lineTo':'moveTo'](...point));
        ctx.closePath();ctx.fill();
      }
    }
  }
  ctx.restore();
}

function replayMediumWeather(ctx,op,tint=originalColor,focused=true){
  const {rect,bars,curve,agenda,lineMarks,weekly,temperatureLabelSize}=op;
  ctx.save();
  ctx.beginPath();ctx.rect(rect.x,rect.y-22,rect.width,rect.height+30);ctx.clip();
  const lensRefraction=weekly&&tint===originalColor?lensBend(op):null;
  const bend=focused?lensRefraction:null;
  replayMediumRainProbability(ctx,op,tint,bend,op.wind?.runs.length?'fill':'both');
  if(weekly)replayMediumCloudBands(ctx,op.cloudBands,tint,bend);
  replayMediumPrecipitationSymbols(ctx,op.weatherMarks,tint,bend,weekly);
  if(op.wind?.runs.length)replayWindGusts(ctx,op.wind,weekly,bend);
  if(curve.length>1){
    ctx.save();
    const adaptive=!weekly&&op.obstacles&&ctx.createLinearGradient;
    const gradient=adaptive?timelineStroke(ctx,op):ctx.createLinearGradient?.(0,rect.y,0,rect.y+rect.height);
    if(!adaptive&&gradient?.addColorStop){
      for(let i=0;i<=40;i++){
        const y=rect.y+rect.height*i/40;
        gradient.addColorStop(i/40,tint(thermalColor(temperatureForY(y,rect,op.temperatureScale))));
      }
    }
    ctx.beginPath();
    for(const {x,y,move} of curve){
      const p=bend?bend(x,y):{x,y};
      ctx[move?'moveTo':'lineTo'](p.x,p.y);
    }
    ctx.lineCap='round';ctx.lineJoin='round';
    const curveWidth=weekly?4.4:5.6;
    ctx.lineWidth=curveWidth+1.6;ctx.strokeStyle=tint('rgba(23,27,33,0.88)');ctx.stroke();
    ctx.globalAlpha=1;ctx.lineWidth=curveWidth;ctx.strokeStyle=gradient?.addColorStop?gradient:tint('#D2E4F8');
    if(adaptive){
      ctx.shadowColor='rgba(160,206,255,0.38)';ctx.shadowBlur=5;
    }
    ctx.stroke();
    ctx.restore();
  }
  if(op.uvBars?.length){
    ctx.save();
    // Keep precipitation visibly in front even on antialiased edges: reserve
    // the exact rain footprint in the UV pass before painting the cyan bars.
    // This masks only UV ink; time positions, forecast heights and other
    // weather layers are unchanged. Both the lens and lower timeline use it.
    if(bars?.length){
      ctx.beginPath();ctx.rect(rect.x-32,rect.y-54,rect.width+64,rect.height+94);
      for(const bar of bars){
        const shape=mediumRainBarRect(bar,bend);
        if(!shape)continue;
        const {left,y,width,height}=shape;
        const gap=Math.min(.5,width*.12);
        ctx.moveTo(left-gap,y-gap);ctx.lineTo(left-gap,y+height+gap);
        ctx.lineTo(left+width+gap,y+height+gap);ctx.lineTo(left+width+gap,y-gap);ctx.closePath();
      }
      ctx.clip();
    }
    // The same vertical level represents the same UV index in every line.
    const bottom=op.uvBars[0].bottom;
    const gradient=ctx.createLinearGradient(0,bottom,0,op.uvScaleTop??op.temperatureScale.top);
    const maximum=Math.max(11,op.temperatureScale.uvScaleMaximum??11);
    // Fine, continuous strokes: teal/green at the base, then yellow,
    // orange, red and violet as the forecast UV index increases.
    for(const [uv,color] of [[0,'#00BFA5'],[1,'#35F27B'],[3,'#F4F32B'],[6,'#FFAA24'],[8,'#FF416B'],[11,'#DC50FF']])
      gradient.addColorStop(uv/maximum,tint(color));
    if(maximum>11)gradient.addColorStop(1,tint('#DC50FF'));
    ctx.globalAlpha=1;ctx.strokeStyle=gradient;ctx.lineWidth=weekly?1.65:2;ctx.lineCap='butt';ctx.beginPath();
    for(const bar of op.uvBars){
      if(!bend){ctx.moveTo(bar.x,bar.bottom);ctx.lineTo(bar.x,bar.y);continue;}
      const count=Math.max(1,Math.ceil((bar.bottom-bar.y)/3));
      for(let i=0;i<=count;i++){
        const y=bar.bottom+(bar.y-bar.bottom)*i/count,p=bend(bar.x,y);
        if(i===0)ctx.moveTo(p.x,p.y);else ctx.lineTo(p.x,p.y);
      }
    }
    ctx.stroke();
    ctx.restore();
  }
  if(weekly){
    replayMediumRainBars(ctx,bars,tint,bend);
    if(op.wind?.runs.length){
      replayWindForeground(ctx,op,bend);
      replayMediumRainProbability(ctx,op,tint,bend,'stroke');
    }
  }
  const agendaBounds=agenda?replayMediumAgenda(ctx,agenda,tint):[];
  if(weekly){
    const layout=weeklyLabelLayout(op,focused,lensRefraction);
    ctx.font=canvasFont(new Font('AvenirNext-DemiBold',temperatureLabelSize));
    const marks=layout?lineMarks.filter(mark=>layout.includes(mark,ctx.measureText(mark.value).width+14)):lineMarks;
    const anchors=bend?marks.map(mark=>({...mark,...bend(mark.x,mark.y)})):marks;
    const cloudBottom=Math.max(-Infinity,...(op.cloudBands??[]).map(band=>band.y+10+band.height*.6+1.1));
    const labelTop=Math.max(cloudBottom,op.temperatureScale.top-7-(temperatureLabelSize+1));
    replayMediumTemperatureLabels(ctx,anchors,rect.x,rect.x+rect.width,temperatureLabelSize,tint,agendaBounds,
      rect,labelTop,layout?.horizontal);
  }
  ctx.restore();
}

function replayMediumCloudBands(ctx,bands=[],tint=originalColor,bend=null){
  const groups=[];
  for(const band of bands){
    if(band.right<=band.left)continue;
    const first={x:band.left,depth:(band.startHeight??band.height)*.6,alpha:band.startAlpha??band.alpha};
    const last={x:band.right,depth:(band.endHeight??band.height)*.6,alpha:band.endAlpha??band.alpha};
    const base=band.y+10;
    const current=groups.at(-1);
    const previous=current?.points.at(-1);
    if(previous&&Math.abs(previous.x-first.x)<1e-6&&current.base===base&&previous.depth>0&&first.depth>0){
      current.points.push(last);
      current.openEnd=band.openEnd;
    }else{
      groups.push({base,points:[first,last],openStart:band.openStart,openEnd:band.openEnd});
    }
  }
  ctx.save();
  ctx.lineJoin='round';ctx.lineCap='round';ctx.lineWidth=3;
  const map=(x,y)=>bend?bend(x,y):{x,y};
  const move=(x,y)=>{const p=map(x,y);ctx.moveTo(p.x,p.y);};
  const bezier=(x1,y1,x2,y2,x3,y3)=>{const a=map(x1,y1),b=map(x2,y2),c=map(x3,y3);ctx.bezierCurveTo(a.x,a.y,b.x,b.y,c.x,c.y);};
  for(const {base,points,openStart,openEnd} of groups){
    const first=points[0],last=points.at(-1);
    if(!openStart&&first.depth>0){
      const inset=Math.min(18,(points[1].x-first.x)*.3);
      points.splice(1,0,{...first,x:first.x+inset});
      first.depth=0;
    }
    if(!openEnd&&last.depth>0){
      const inset=Math.min(18,(last.x-points.at(-2).x)*.3);
      points.splice(-1,0,{...last,x:last.x-inset});
      last.depth=0;
    }
    const rates=points.slice(1).map((point,i)=>(point.depth-points[i].depth)/(point.x-points[i].x));
    // A bounded slope keeps the contour smooth without inventing a thicker
    // cloud between two readings or flattening each interval into a step.
    const slopes=points.map((_,i)=>{
      const before=rates[i-1],after=rates[i];
      return before*after>0?2*before*after/(before+after):0;
    });
    const trace=(sign,begin,end)=>{
      const step=Math.sign(end-begin);
      for(let i=begin;i!==end;i+=step){
        const a=points[i],b=points[i+step],dx=(b.x-a.x)/3;
        bezier(a.x+dx,base+sign*(a.depth+dx*slopes[i]),
          b.x-dx,base+sign*(b.depth-dx*slopes[i+step]),b.x,base+sign*b.depth);
      }
    };
    const path=fill=>{
      ctx.beginPath();
      move(first.x,base-first.depth);
      trace(-1,0,points.length-1);
      const turn=map(last.x,base+last.depth);
      if(fill||!openEnd)ctx.lineTo(turn.x,turn.y);
      else ctx.moveTo(turn.x,turn.y);
      trace(1,points.length-1,0);
      if(fill||!openStart&&!openEnd)ctx.closePath();
    };
    const tone=(rgb,max,baseAlpha,gain)=>{
      const color=alpha=>tint('rgba('+rgb+','+Math.min(max,baseAlpha+alpha*gain)+')');
      if(points.every(point=>point.alpha===first.alpha))return color(first.alpha);
      const gradient=ctx.createLinearGradient(first.x,0,last.x,0);
      for(const point of points)gradient.addColorStop((point.x-first.x)/(last.x-first.x),color(point.alpha));
      return gradient;
    };
    path(true);
    ctx.fillStyle=tone('215,228,241',.57,.14,.63);
    ctx.fill();
    if(openStart||openEnd)path(false);
    ctx.save();ctx.globalAlpha=1;ctx.strokeStyle=tint('#F5F5F5');
    ctx.stroke();ctx.restore();
  }
  ctx.restore();
}

// Probability uses a continuous scale independent of the precipitation bars.
// A shape-preserving cubic through the actual forecast points. At a local
// peak, trough or plateau the tangent is horizontal, so there are no sharp
// corners or probability overshoots. The upper/week frame stays unchanged.
export function rainProbabilityCurve(points) {
  if(points.length<2)return [];
  const slopes=points.slice(1).map((p,i)=>(p.y-points[i].y)/Math.max(1e-9,p.x-points[i].x));
  const tangent=points.map((p,i)=>{
    if(i===0||i===points.length-1)return 0;
    const a=slopes[i-1],b=slopes[i];
    if(a*b<=0)return 0;
    const h0=p.x-points[i-1].x,h1=points[i+1].x-p.x;
    const w0=2*h1+h0,w1=h1+2*h0;
    return (w0+w1)/(w0/a+w1/b);
  });
  return points.slice(1).map((p,i)=>{
    const a=points[i],h=p.x-a.x,lo=Math.min(a.y,p.y),hi=Math.max(a.y,p.y);
    const clamp=y=>Math.max(lo,Math.min(hi,y));
    return {x1:a.x+h/3,y1:clamp(a.y+tangent[i]*h/3),
      x2:p.x-h/3,y2:clamp(p.y-tangent[i+1]*h/3),x:p.x,y:p.y};
  });
}

function replayMediumRainProbability(ctx, op, tint, bend, phase='both') {
  const base=op.rainBase, height=(base-op.rect.y)*.32;
  const map=(x,y)=>bend?bend(x,y):{x,y};
  const put=(method,x,y)=>{const p=map(x,y);ctx[method](p.x,p.y);};
  for(const run of op.rainProbability??[]){
    if(!run.some(p=>p.chance>0))continue;
    const first=run[0],last=run.at(-1);
    const points=[{...first,x:first.left},...run,{...last,x:last.right}];
    const yAt=p=>base-height*p.chance/100;
    const coords=points.map(p=>({x:p.x,y:yAt(p)}));
    const curves=op.weekly?null:rainProbabilityCurve(coords);
    const trace=(method)=>{
      put(method,coords[0].x,coords[0].y);
      if(curves){
        for(const c of curves)ctx.bezierCurveTo(c.x1,c.y1,c.x2,c.y2,c.x,c.y);
      }else{
        for(const p of coords.slice(1))put('lineTo',p.x,p.y);
      }
    };
    if(phase!=='stroke'){
      ctx.beginPath();
      put('moveTo',first.left,base);
      trace('lineTo');
      put('lineTo',last.right,base);
      ctx.closePath();
      ctx.fillStyle=tint('rgba(70,111,183,0.25)');ctx.fill();
    }
    if(phase!=='fill'){
      ctx.beginPath();
      trace('moveTo');
      ctx.strokeStyle=tint('rgba(145,181,245,0.62)');ctx.lineWidth=op.weekly?1:1.35;
      ctx.save();if(!op.weekly){ctx.lineJoin='round';ctx.lineCap='round';}
      ctx.stroke();ctx.restore();
    }
  }
}

function replayMediumPrecipitationSymbols(ctx, marks, tint, bend, weekly) {
  for(const mark of marks??[]){
    const anchor=bend?bend(mark.x,mark.y):mark;
    ctx.save();ctx.translate(anchor.x,anchor.y);const scale=mark.scale*(weekly?1.15:1.62);ctx.scale(scale,scale);ctx.globalAlpha=1;
    if(mark.rain){
      const x=mark.storm?-4:0;
      ctx.beginPath();ctx.moveTo(x,0);
      ctx.bezierCurveTo(x-1.6,2.4,x-3.4,4.2,x-3.4,6.2);
      ctx.bezierCurveTo(x-3.4,10,x+3.4,10,x+3.4,6.2);
      ctx.bezierCurveTo(x+3.4,4.2,x+1.6,2.4,x,0);
      ctx.globalAlpha=1;ctx.fillStyle=tint('#15BEF3');ctx.fill();
    }
    if(mark.storm){
      ctx.translate(mark.rain?4:0,0);
      ctx.beginPath();ctx.moveTo(1,0);ctx.lineTo(-3,5);ctx.lineTo(0,5);ctx.lineTo(-1,10);
      ctx.lineTo(4,3.7);ctx.lineTo(1,3.7);ctx.closePath();ctx.fillStyle=tint('#FFE6AD');ctx.fill();
    }
    ctx.restore();
  }
}

function mediumRainBarRect({x,y,width,height},bend=null){
  if(width<=0||height<=0)return null;
  const center=x+width/2;
  const top=bend?bend(center,y):{x:center,y};
  const bottom=bend?bend(center,y+height):{x:center,y:y+height};
  const barHeight=bottom.y-top.y;
  if(barHeight<=0)return null;
  return {left:(top.x+bottom.x-width)/2,y:top.y,width,height:barHeight};
}
function replayMediumRainBars(ctx,bars,tint=originalColor,bend=null){
  ctx.save();
  for(const bar of bars){
    const shape=mediumRainBarRect(bar,bend);
    if(!shape)continue;
    const {left,y,width,height:barHeight}=shape, {color}=bar;
    const radius=Math.min(1,width/2,barHeight/2);
    ctx.globalAlpha=1;ctx.fillStyle=tint(color);
    ctx.beginPath();
    rainbowRoundedPath(ctx,left,y,width,barHeight,radius);
    ctx.fill();
    // Keep the outline within the original bar and preserve its forecast fill.
    const border=Math.min(.72,width*.3,barHeight*.25),inset=border/2;
    ctx.beginPath();
    rainbowRoundedPath(ctx,left+inset,y+inset,width-border,barHeight-border,Math.max(0,radius-inset));
    ctx.lineWidth=border;ctx.strokeStyle=tint('#15BEF3');ctx.stroke();
  }
  ctx.restore();
}

function coveredArea(x,y,width,height,obstacles){
  let area=0;
  for(const rect of obstacles){
    const horizontal=Math.min(x+width,rect.x+rect.width)-Math.max(x,rect.x);
    const vertical=Math.min(y+height,rect.y+rect.height)-Math.max(y,rect.y);
    if(horizontal>0&&vertical>0)area+=horizontal*vertical;
  }
  return area;
}

function replayCurrentTemperature(ctx,{x,y,color,value,bounds,obstacles,showValue}){
  ctx.save();
  ctx.globalAlpha=1;
  ctx.font=canvasFont(new Font('AvenirNext-DemiBold',22));
  const width=ctx.measureText(value).width+4;
  const left=x+8;
  const limit=bounds.y+bounds.height-12;
  const candidates=[y,y-18,y+18];
  for(const rect of obstacles){
    if(rect.x>=left+width||rect.x+rect.width<=left)continue;
    for(const edge of [rect.y-9,rect.y+rect.height+9]){
      if(Math.abs(edge-y)<=18)candidates.push(edge);
    }
  }
  const positions=candidates.map(cy=>Math.min(limit,Math.max(bounds.y+12,cy)));
  const score=cy=>coveredArea(left,cy-8,width,16,obstacles)+Math.abs(cy-y);
  const cy=positions.reduce((a,b)=>score(a)<=score(b)?a:b);
  ctx.save();
  ctx.shadowColor=color;ctx.shadowBlur=5;
  ctx.beginPath();ctx.arc(x,y,4.5,0,Math.PI*2);
  ctx.fillStyle=color;ctx.fill();ctx.restore();
  if(Math.abs(cy-y)>20)ctx.font=canvasFont(new Font('AvenirNext-DemiBold',18));
  if(showValue)thermalCanvasInk(ctx,value,left+width/2,cy,'#D8DEE6');
  ctx.restore();
}

function replayMediumTemperatureLabels(ctx,lineMarks,panelLeft,panelRight,size,tint=originalColor,obstacles=[],weekBounds,minLabelTop=-Infinity,labelBounds){
  ctx.font=canvasFont(new Font('AvenirNext-DemiBold',size));
  const height=size+1;
  const gap=7;
  const placed=[];
  for(const mark of lineMarks){
    const {x,y,value,maximum,left,right}=mark;
    const color=tint(maximum?'#FFFFFF':'#AEB8C2');
    const width=ctx.measureText(value).width+6;
    const clampX=(px,top)=>{
      const [visibleLeft,visibleRight]=labelBounds?.(mark,top,top+height)??[-Infinity,Infinity];
      let start=Math.max(panelLeft,left,visibleLeft),end=Math.min(panelRight,right,visibleRight);
      if(labelBounds&&end-start<width+2){
        // An extremum near the moving seam can use the nearest available
        // room in the same lens pass, even across a weekday boundary.
        start=Math.max(panelLeft,visibleLeft);
        end=Math.min(panelRight,visibleRight);
      }
      if(end-start<width+2)return null;
      return Math.max(start+width/2+1,Math.min(end-width/2-1,px));
    };
    const base=Math.max(minLabelTop,y-gap-height);
    let cx=clampX(x,base),top=base;
    const anchor=cx??x;
    const avoid=[...obstacles,...placed];
    if(cx===null||avoid.length){
      const score=(px,py)=>{
        const overlap=coveredArea(px-width/2-2,py-2,width+4,height+4,avoid)/(width*height);
        const obstruction=overlap>0?size*(2+3*Math.min(1,overlap)):0;
        return Math.hypot((px-x)*1.5,py-base)+obstruction;
      };
      const step=3,maxX=Math.floor(size/step)*step,maxY=size*.75;
      let best=cx===null?Infinity:score(cx,top);
      const lowest=cx===null&&weekBounds?Math.max(maxY,weekBounds.y+weekBounds.height-height-base):0;
      for(let dy=-lowest;dy<=maxY;dy+=step)for(let dx=-maxX;dx<=maxX;dx+=step){
        const py=base-dy;
        if(py<minLabelTop||(weekBounds&&(py<weekBounds.y||py+height>weekBounds.y+weekBounds.height)))continue;
        const px=clampX(anchor+dx,py);
        if(px===null)continue;
        const candidate=score(px,py);
        if(candidate<best){best=candidate;cx=px;top=py;}
      }
    }
    if(cx===null)continue;
    thermalCanvasInk(ctx,value,cx,top+height/2,color);
    placed.push({x:cx-width/2,y:top,width,height});
  }
}

function drawMediumCompletedReminder(ctx,count,x,y,size,fontSize,ink) {
  const text=String(count);
  ctx.save();
  ctx.translate(x,y);
  ctx.save();
  const scale=Math.min(1,size*.65/Math.max(1,ctx.measureText(text).width));
  ctx.scale(scale,scale);
  centerCanvasInk(ctx,text,0,0,ink);
  ctx.restore();
  const checkSize=size*.23,checkX=size*.27,checkY=-size*.27;
  ctx.beginPath();
  ctx.moveTo(checkX-checkSize*.47,checkY);
  ctx.lineTo(checkX-checkSize*.11,checkY+checkSize*.33);
  ctx.lineTo(checkX+checkSize*.48,checkY-checkSize*.33);
  ctx.strokeStyle=ink;
  ctx.lineWidth=Math.max(.6,size*.065);
  ctx.lineCap='round';
  ctx.lineJoin='round';
  ctx.stroke();
  ctx.restore();
}

function replayMediumAgenda(ctx,{events,reminders,birthdays,markerSize},tint){
  const bounds=[];
  const indicators=[...events.map(mark=>({...mark,square:true})),...reminders,...birthdays.map(mark=>({...mark,shape:"cake"}))];
  for(const {x,y,count,size=markerSize,fontSize=19,color='#B6EE96',completed,square,shape,cakeHeight} of indicators){
    const hex=new Color(color).hex;
    const rgb=[0,2,4].map(i=>parseInt(hex.slice(i,i+2),16))
      .map(channel=>completed?Math.round(channel*.54+7):channel);
    const [red,green,blue]=rgb.map(channel=>{
      const srgb=channel/255;
      return srgb<=.04045?srgb/12.92:((srgb+.055)/1.055)**2.4;
    });
    const luminance=.2126*red+.7152*green+.0722*blue;
    const radius=size/2;
    const fill=tint('rgb('+rgb.join(',')+')');
    const ink=tint(luminance>.179?'#000000':'#FFFFFF');
    if(shape==='cake'){
      const height=Math.min(size,Number.isFinite(cakeHeight)?cakeHeight:size);
      drawMediumBirthdayCount(ctx,{x,y,count,size,height,fontSize},fill,ink,tint);
      bounds.push({x:x-radius,y:y-height/2,width:size,height});
      continue;
    }
    ctx.fillStyle=fill;
    if(square)ctx.fillRect(x-radius,y-radius,size,size);
    else{ctx.beginPath();ctx.arc(x,y,radius,0,Math.PI*2);ctx.fill();}
    ctx.font=canvasFont(new Font('AvenirNext-DemiBold',fontSize));
    if(completed)drawMediumCompletedReminder(ctx,count,x,y,size,fontSize,ink);
    else centerCanvasInk(ctx,String(count),x,y,ink);
    bounds.push({x:x-radius,y:y-radius,width:size,height:size});
  }
  return bounds;
}

// Compact birthday-cake silhouette with its actual count in the cake body.
// The geometry stays in the same fitted marker bounds; no circular backing.
function drawMediumBirthdayCount(ctx,{x,y,count,size,height,fontSize},fill,ink,tint){
  if(!(size>0&&height>0))return;
  const left=x-size*.48,right=x+size*.48,top=y-height*.20,bottom=y+height*.48;
  const radius=Math.min(size,height)*.11;
  ctx.save();
  ctx.fillStyle=tint('#FFD166');
  // Candle and flame above the body, plus a rounded cake base.
  ctx.beginPath();
  ctx.moveTo(x,y-height*.49);
  ctx.bezierCurveTo(x+size*.15,y-height*.37,x+size*.12,y-height*.29,x,y-height*.31);
  ctx.bezierCurveTo(x-size*.12,y-height*.29,x-size*.15,y-height*.37,x,y-height*.49);
  ctx.fill();
  ctx.fillStyle=tint('#FCE9F3');
  ctx.beginPath();ctx.moveTo(x-size*.045,y-height*.29);ctx.lineTo(x+size*.045,y-height*.29);
  ctx.lineTo(x+size*.045,top);ctx.lineTo(x-size*.045,top);ctx.closePath();ctx.fill();
  ctx.fillStyle=fill;
  ctx.beginPath();ctx.moveTo(left,top+radius);ctx.bezierCurveTo(left,top,left+radius,top,left+radius,top);
  ctx.lineTo(right-radius,top);ctx.bezierCurveTo(right,top,right,top,right,top+radius);
  ctx.lineTo(right,bottom-radius);ctx.bezierCurveTo(right,bottom,right,bottom,right-radius,bottom);
  ctx.lineTo(left+radius,bottom);ctx.bezierCurveTo(left,bottom,left,bottom,left,bottom-radius);
  ctx.closePath();ctx.fill();
  // A shallow icing scallop differentiates the cake from the event squares.
  ctx.fillStyle=tint('#FCE9F3');
  const frostingY=top+height*.09,quarter=(right-left-radius*2)/4;
  ctx.beginPath();ctx.moveTo(left+radius,top);ctx.lineTo(right-radius,top);
  ctx.lineTo(right-radius,frostingY);
  for(let i=4;i>0;i--){const edge=left+radius+i*quarter;
    ctx.bezierCurveTo(edge-quarter*.24,frostingY+height*.08,edge-quarter*.76,frostingY+height*.08,edge-quarter,frostingY);}
  ctx.closePath();ctx.fill();
  const digits=String(count);
  ctx.font=canvasFont(new Font('AvenirNext-DemiBold',Math.min(fontSize,height*.60,size*.80/(digits.length*.66))));
  centerCanvasInk(ctx,digits,x,(top+bottom)/2+height*.045,ink);
  ctx.restore();
}

function replayTitleGlass(ctx,{type,path,rect:{x,y,width,height},backdrop,chromatic,atmosphere=[],canvasWidth,canvasHeight,role,lightRim,frameBand}){
  const upperLens=type==='titleGlass'&&lightRim&&!frameBand;
  const trace=()=>{ctx.beginPath();for(const [method,...args] of path)ctx[method](...args);};
  ctx.save();
  if(frameBand){
    // Keep the timeline's shadow and highlights within its own panel.
    ctx.beginPath();ctx.rect(0,frameBand.top,canvasWidth,frameBand.bottom-frameBand.top);ctx.clip();
  }
  if(lightRim){
    ctx.save();trace();
    ctx.shadowColor=upperLens?'rgba(0,0,0,0.64)':'rgba(0,0,0,0.52)';
    ctx.shadowBlur=upperLens?7:4;ctx.shadowOffsetY=1;
    ctx.strokeStyle=upperLens?'rgba(0,0,0,0.46)':'rgba(0,0,0,0.35)';ctx.lineWidth=2;ctx.stroke();
    ctx.restore();
  }
  trace();ctx.clip();

  if(lightRim){
    const rim=ctx.createLinearGradient?.(0,y,0,y+height);
    if(rim?.addColorStop){
      rim.addColorStop(0,upperLens?'rgba(255,255,255,0.96)':'rgba(255,255,255,0.89)');
      rim.addColorStop(.27,upperLens?'rgba(255,255,255,0.58)':'rgba(255,255,255,0.44)');
      rim.addColorStop(1,upperLens?'rgba(255,255,255,0.48)':'rgba(255,255,255,0.34)');
      ctx.strokeStyle=rim;
    }else{
      ctx.strokeStyle='rgba(255,255,255,0.43)';
    }
    ctx.lineWidth=upperLens?3.1:2.8;
    ctx.stroke();
    if(upperLens){
      // Short edge reflections leave the center and the information legible.
      const edges=ctx.createLinearGradient?.(x,0,x+width,0);
      if(edges?.addColorStop){
        edges.addColorStop(0,'rgba(240,248,255,0.38)');
        edges.addColorStop(.18,'rgba(240,248,255,0.04)');
        edges.addColorStop(.5,'rgba(240,248,255,0)');
        edges.addColorStop(.82,'rgba(240,248,255,0.04)');
        edges.addColorStop(1,'rgba(240,248,255,0.38)');
        trace();ctx.strokeStyle=edges;ctx.lineWidth=6;ctx.stroke();
      }
    }
    // Keep the inner reflection away from the titles and the top rim.
    ctx.beginPath();ctx.rect(x,y+37,width,height-37);ctx.clip();
    trace();
    for(const [size,alpha] of [[23,.012],[19,.02],[15,.03],[11,.04],[8,.05],[5,.06],[2.8,.28]]){
      ctx.strokeStyle='rgba(225,240,255,'+alpha+')';ctx.lineWidth=size;ctx.stroke();
    }
    ctx.restore();
    return;
  }

  // Clear folder-like glass: the center keeps the real background, while the
  // rim bends a bounded copy of it. No screenshot or wallpaper access is needed.
  if(backdrop)replayContourRefraction(ctx,{path,x,y,width,height,backdrop,chromatic,atmosphere,canvasWidth,canvasHeight,role});

  ctx.fillStyle='rgba(255,255,255,0.078)';
  ctx.fillRect(x,y,width,height);
  const sheen=ctx.createLinearGradient?.(x,y,x,y+height);
  if(sheen?.addColorStop){
    sheen.addColorStop(0,'rgba(255,255,255,0.115)');
    sheen.addColorStop(.14,'rgba(255,255,255,0.032)');
    sheen.addColorStop(.54,'rgba(255,255,255,0.00)');
    sheen.addColorStop(.90,'rgba(0,0,0,0.13)');
    sheen.addColorStop(1,'rgba(0,0,0,0.22)');
    ctx.fillStyle=sheen;ctx.fillRect(x,y,width,height);
  }else{
    ctx.fillStyle='rgba(255,255,255,0.043)';
    ctx.fillRect(x,y,width,height*.15);
    ctx.fillStyle='rgba(0,0,0,0.09)';
    ctx.fillRect(x,y+height*.89,width,height*.11);
  }
  trace();
  ctx.lineWidth=Math.min(4.6,height*.12);
  ctx.strokeStyle='rgba(0,0,0,0.20)';
  ctx.stroke();
  const rim=ctx.createLinearGradient?.(x,y,x+width,y+height);
  if(rim?.addColorStop){
    rim.addColorStop(0,'rgba(255,255,255,0.62)');
    rim.addColorStop(.32,'rgba(255,255,255,0.30)');
    rim.addColorStop(.64,'rgba(255,255,255,0.10)');
    rim.addColorStop(1,'rgba(255,255,255,0.32)');
  }
  trace();
  ctx.lineWidth=Math.min(2.5,height*.08);
  ctx.strokeStyle=rim?.addColorStop?rim:'rgba(255,255,255,0.36)';
  ctx.stroke();
  ctx.restore();
}

function replaySatinChart(ctx,satin,fill,y,height){
  const channels=fill.hex.match(/../g).map(value=>parseInt(value,16));
  const shade=amount=>{
    const rgb=channels.map(value=>Math.round(amount<0 ? value*(1+amount) : value+(255-value)*amount));
    return 'rgba('+rgb.join(',')+','+fill.alpha+')';
  };
  satin.addColorStop(0,shade(.18));
  satin.addColorStop(.075,shade(.10));
  satin.addColorStop(.36,shade(.045));
  satin.addColorStop(1,shade(-.03));
  ctx.fillStyle=satin;
  ctx.fill();
  const edge=ctx.createLinearGradient(0,y,0,y+height);
  edge.addColorStop(0,shade(.23));
  edge.addColorStop(.62,shade(.035));
  edge.addColorStop(1,shade(.015));
  ctx.clip();
  ctx.lineWidth=2.3;
  ctx.strokeStyle=edge;
  ctx.stroke();
}

export function intersect(a,b){
  const x=Math.max(a.x,b.x),y=Math.max(a.y,b.y),right=Math.min(a.x+a.width,b.x+b.width),bottom=Math.min(a.y+a.height,b.y+b.height);
  return right>x&&bottom>y?{x,y,width:right-x,height:bottom-y}:null;
}
function bounds(op){
  if(op.rect)return op.rect;
  if(op.path?.length){
    const coordinates=op.path.flatMap(([, ...values])=>values),xs=[],ys=[];
    for(let i=0;i<coordinates.length;i+=2){xs.push(coordinates[i]);ys.push(coordinates[i+1]);}
    if(!xs.length)return null;
    const margin=(op.state?.width??1)+2,x=Math.min(...xs)-margin,y=Math.min(...ys)-margin;
    return {x,y,width:Math.max(...xs)+margin-x,height:Math.max(...ys)+margin-y};
  }
  if(op.type==='text'){
    const size=op.state.font.size,width=Math.max(size,op.text.length*size*1.5);
    return {x:op.point.x-(op.state.align==='center'?width/2:0)-size,y:op.point.y-size,width:width+size*2,height:size*4};
  }
  return null;
}
export function childViewport(image,rect,viewport){
  const visible=intersect(rect,viewport);if(!visible)return null;
  const sx=image.size.width/rect.width,sy=image.size.height/rect.height;
  return {x:(visible.x-rect.x)*sx,y:(visible.y-rect.y)*sy,width:visible.width*sx,height:visible.height*sy};
}
export function drawWeeklyEdgeMask(ctx,rect){
  const {x,y,width,height}=rect;
  const gradient=ctx.createLinearGradient(x,0,x+width,0);
  gradient.addColorStop(0,'rgba(255,255,255,0)');
  gradient.addColorStop(.06,'rgba(255,255,255,1)');
  gradient.addColorStop(.94,'rgba(255,255,255,1)');
  gradient.addColorStop(1,'rgba(255,255,255,0)');
  ctx.fillStyle=gradient;
  ctx.fillRect(x,y,width,height);
}
const segmentCache=new WeakMap();
export function segments(image,viewport={x:0,y:0,width:image.size.width,height:image.size.height}){
  const key=[viewport.x,viewport.y,viewport.width,viewport.height].join(',');
  let cached=segmentCache.get(image);if(cached?.has(key))return cached.get(key);
  const result=[];let run=[],runEdgeFade,runWeekBlur,runWeekMask;
  function flush(){if(run.length){result.push({type:'canvas',ops:run,edgeFade:runEdgeFade,weekBlurRadius:runWeekBlur,weekMask:runWeekMask});run=[];runEdgeFade=undefined;runWeekBlur=undefined;runWeekMask=undefined;}}
  for(const op of image.ops){
    const box=bounds(op);
    if(box&&!intersect(box,viewport))continue;
    if(op.type==='image'){
      if(op.image.symbol)run.push({type:'symbol',symbol:op.image.symbol,rect:op.rect,state:{fill:new Color('FFFFFF')}});
      else if(op.image.native)run.push({type:'raster',image:op.image.native,rect:op.rect});
      else {flush();result.push(op);}
    }else {
      if(run.length&&(runEdgeFade!==op.weekEdgeFade||runWeekBlur!==op.weekBlurRadius||runWeekMask!==op.weekMask))flush();
      runEdgeFade=op.weekEdgeFade;
      runWeekBlur=op.weekBlurRadius;runWeekMask=op.weekMask;
      // Merge adjacent equal-color scanline fills without altering their union.
      const previous=run.at(-1),a=previous?.rect,b=op.rect;
      if(previous?.type==='fillRect'&&op.type==='fillRect'&&previous.state.fill.css()===op.state.fill.css()
        &&a.y===b.y&&a.height===b.height&&Math.abs(a.x+a.width-b.x)<1e-8){
        run[run.length-1]={...previous,rect:{...a,width:a.width+b.width}};
      }else if(previous?.type==='fillRect'&&op.type==='fillRect'&&previous.state.fill.css()===op.state.fill.css()
        &&a.x===b.x&&a.width===b.width&&Math.abs(a.y+a.height-b.y)<1e-8){
        run[run.length-1]={...previous,rect:{...a,height:a.height+b.height}};
      }else run.push(op);
    }
  }
  flush();if(!cached){cached=new Map();segmentCache.set(image,cached)}
  if(cached.size>=4)cached.clear();cached.set(key,result);return result;
}

function unionHeaderBounds(boxes){return {left:Math.min(...boxes.map(b=>b.left)),right:Math.max(...boxes.map(b=>b.right)),top:Math.min(...boxes.map(b=>b.top)),bottom:Math.max(...boxes.map(b=>b.bottom))};}
function headerSlotIndex(op){return Number.isInteger(op.slotIndex)?op.slotIndex:op.weekday;}
function headerAlignment(op){if(op.edgeAlignment==='right'||op.edgeAlignment==='left'||op.edgeAlignment==='center')return op.edgeAlignment;const index=headerSlotIndex(op);return index===0?'right':index===6?'left':'center';}
const headerMeasureCache=new WeakMap();
export function headerTextBounds(ctx,op,text=op.text,cache){
  const font=op.state.font;ctx.font=canvasFont(font);ctx.textAlign='left';ctx.textBaseline='top';
  const key=font.name+':'+font.size+':'+text;
  let m=cache?.get(key);if(!m){m=ctx.measureText(text);cache?.set(key,m)}
  const width=Number.isFinite(m.width)?m.width:text.length*font.size*0.62;
  const left=Number.isFinite(m.actualBoundingBoxLeft)?-m.actualBoundingBoxLeft:0;
  const right=Number.isFinite(m.actualBoundingBoxRight)?m.actualBoundingBoxRight:width;
  // Scripting measures UIKit baseline metrics but draws through SwiftUI
  // anchors. Do not turn those vertical metrics into top-anchor offsets.
  // The stable 0.3.18 renderer positioned top-aligned text by its line box.
  const top=0,bottom=font.size;
  const r=op.rect,anchor=op.point.x+(r?(op.state.align==='right'?r.width:op.state.align==='center'?r.width/2:0):0);
  const x=anchor-(op.state.align==='right'?width:op.state.align==='center'?width/2:0);
  return {left:x+left,right:x+right,top:op.point.y+top,bottom:op.point.y+bottom};
}
function headerWeatherBounds(ctx,op,cache){
  const texts=op.weather.ops.filter(o=>o.type==='text').map(o=>headerTextBounds(ctx,o,o.text,cache));
  const vector=op.shared.icons[headerSlotIndex(op)]??{left:0,right:0,top:0,bottom:0};
  return unionHeaderBounds([...texts,vector]);
}
// All seven cards share native row metrics; only their horizontal internal
// alignment differs. The measured block is centered in each visible card.
export function headerPlan(ctx,op){
  if(op.twoRows)return twoRowHeaderPlan(ctx,op);
  ctx.save();
  const s=op.shared;let cache=headerMeasureCache.get(s);if(!cache){cache=new Map();headerMeasureCache.set(s,cache)}
  const title=headerTextBounds(ctx,op.title,op.title.text,cache),count=headerTextBounds(ctx,op.count,op.count.text,cache),weather=headerWeatherBounds(ctx,op,cache);
  const titleRows=s.headlines.map(t=>headerTextBounds(ctx,op.title,t,cache));
  const countRows=s.counts.map(t=>headerTextBounds(ctx,op.count,t,cache));
  const temperature=op.weather.ops.find(o=>o.type==='text');
  const weatherRows=[...s.temperatures.map(t=>headerTextBounds(ctx,temperature,t,cache)),...s.icons];
  const a=unionHeaderBounds(titleRows),b=unionHeaderBounds(weatherRows),c=unionHeaderBounds(countRows);
  const h1=a.bottom-a.top,h2=b.bottom-b.top,h3=c.bottom-c.top;
  const height=h1+s.gap+h2+s.rowGap+h3,top=op.frame.y+(op.frame.height-height)/2,center=op.frame.x+op.frame.width/2;
  const y1=top-a.top,y2=top+h1+s.gap-b.top,y3=top+h1+s.gap+h2+s.rowGap-c.top;
  const alignment=headerAlignment(op);
  const relativeTitleX=alignment==='right'?weather.right-title.right:alignment==='left'?weather.left-title.left:(weather.left+weather.right-title.left-title.right)/2;
  const combinedLeft=Math.min(weather.left,title.left+relativeTitleX),combinedRight=Math.max(weather.right,title.right+relativeTitleX);
  const weatherX=center-(combinedLeft+combinedRight)/2,titleX=relativeTitleX+weatherX;
  const countX=center-(count.left+count.right)/2;
  const shift=(box,x,y)=>({left:box.left+x,right:box.right+x,top:box.top+y,bottom:box.bottom+y});
  const plan={title:{x:titleX,y:y1,bounds:shift(title,titleX,y1)},weather:{x:weatherX,y:y2,bounds:shift(weather,weatherX,y2)},count:{x:countX,y:y3,bounds:shift(count,countX,y3)},block:{left:0,right:0,top,bottom:top+height},rowTops:[top,top+h1+s.gap,top+h1+s.gap+h2+s.rowGap],alignment};
  const block=unionHeaderBounds([plan.title.bounds,plan.weather.bounds,plan.count.bounds]);plan.block.left=block.left;plan.block.right=block.right;
  ctx.restore();return plan;
}
// Canvas text draws through SwiftUI anchors, while its measured bounds come
// from UIKit. Measure both conventions without applying offsets to text itself.
export function headerInkBounds(ctx,op,cache){
  const box=headerTextBounds(ctx,op,op.text,cache),font=op.state.font;
  const key=font.name+':'+font.size+':'+op.text;
  const m=cache?.get(key)??ctx.measureText(op.text);
  const alphabeticKey=key+':alphabetic';let baseline=cache?.get(alphabeticKey);
  if(!baseline){ctx.textBaseline='alphabetic';baseline=ctx.measureText(op.text);cache?.set(alphabeticKey,baseline)}
  ctx.textBaseline='top';
  const ascent=Number(m.actualBoundingBoxAscent),descent=Number(m.actualBoundingBoxDescent);
  if(!Number.isFinite(ascent)||!Number.isFinite(descent)||ascent+descent<=0||ascent+descent>font.size*2)return {...box,metricMode:'line-box-fallback'};
  const anchorRelative=Math.abs(ascent-Number(baseline.actualBoundingBoxAscent))>1e-7||Math.abs(descent-Number(baseline.actualBoundingBoxDescent))>1e-7;
  // A UIKit rectangle whose origin is already zero needs no baseline shift.
  const baselineOffset=anchorRelative||ascent===0?0:Number(m.fontBoundingBoxAscent);
  if(!Number.isFinite(baselineOffset))return {...box,metricMode:'line-box-fallback'};
  return {...box,top:op.point.y+baselineOffset-ascent,bottom:op.point.y+baselineOffset+descent,metricMode:anchorRelative?'anchor-relative':ascent===0?'uikit-top-box':'uikit-baseline'};
}

// These rounded strokes have known ink bounds on every Canvas host.
// The iPhone widget's text baseline differs from desktop font measurement.
const astroDigits={
  0:[[[1.4,0],[4.2,0],[5.6,1.5],[5.6,7.5],[4.2,9],[1.4,9],[0,7.5],[0,1.5],[1.4,0]]],
  1:[[[0.6,1.7],[2.7,0],[2.7,9]],[[0.6,9],[4.8,9]]],
  2:[[[0,1.5],[1.5,0],[4.0,0],[5.6,1.3],[5.6,2.9],[0,8.3],[0,9],[5.6,9]]],
  3:[[[0,0],[4.0,0],[5.6,1.4],[5.6,3.2],[4.3,4.4],[2.2,4.4]],[[4.3,4.4],[5.6,5.6],[5.6,7.5],[4.1,9],[0,9]]],
  4:[[[4.4,9],[4.4,0],[0,5.7],[0,6.3],[5.6,6.3]]],
  5:[[[5.6,0],[0.3,0],[0.3,4.0],[4.1,4.0],[5.6,5.5],[5.6,7.5],[4.1,9],[0,9]]],
  6:[[[5.0,0],[2.1,0],[0,2.1],[0,7.5],[1.5,9],[4.2,9],[5.6,7.6],[5.6,5.5],[4.1,4.1],[1.5,4.1],[0,5.5]]],
  7:[[[0,0],[5.6,0],[5.6,0.6],[2.2,9]]],
  8:[[[1.4,4.4],[0,2.9],[0,1.4],[1.4,0],[4.2,0],[5.6,1.4],[5.6,2.9],[4.2,4.4],[1.4,4.4],[0,5.8],[0,7.5],[1.4,9],[4.2,9],[5.6,7.5],[5.6,5.8],[4.2,4.4]]],
  9:[[[0.6,9],[3.6,9],[5.6,7.1],[5.6,1.5],[4.2,0],[1.4,0],[0,1.4],[0,3.6],[1.5,5],[4.2,5],[5.6,3.6]]],
  '-':[[[0,4.5],[3.6,4.5]]],
  '°':[[[0.6,0],[2.1,0],[2.7,0.6],[2.7,2.1],[2.1,2.7],[0.6,2.7],[0,2.1],[0,0.6],[0.6,0]]],
};
function replayTimelineNumber(ctx, op) {
  const {rect, text, color} = op;
  if(op.type==='hourRulerNumber' && op.font){
    ctx.save();ctx.font=canvasFont(op.font);
    ctx.shadowColor=op.glow?color.css():'rgba(0,0,0,0.55)';
    ctx.shadowBlur=op.glow?1:1.5;ctx.shadowOffsetY=op.glow?0:1;
    centerCanvasInk(ctx,text,rect.x+rect.width/2,rect.y+rect.height/2,color.css());
    ctx.restore();return;
  }
  const degreeWidth = .58;
  const cell = rect.width / (text.endsWith('°') ? text.length - 1 + degreeWidth : text.length);
  const strokeWidth = rect.height * .12;
  const scale = (rect.height - strokeWidth) / 9;
  const top = rect.y + strokeWidth / 2;
  ctx.save();
  if(op.type==='hourRulerNumber'){
    ctx.shadowColor=op.glow?color.css():'rgba(0,0,0,0.55)';ctx.shadowBlur=op.glow?1:1.5;ctx.shadowOffsetY=op.glow?0:1;
  }
  ctx.strokeStyle = color.css();
  ctx.lineWidth = strokeWidth;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  for (const [index, digit] of [...text].entries()) {
    const glyph = astroDigits[digit];
    const coordinates = glyph.flatMap(line => line.map(([x]) => x));
    const glyphMidX = (Math.min(...coordinates) + Math.max(...coordinates)) / 2;
    const cellWidth = digit === '°' ? degreeWidth * cell : cell;
    const x0 = rect.x + index * cell + cellWidth / 2 - glyphMidX * scale;
    for (const [[x,y], ...line] of glyph) {
      ctx.moveTo(x0 + x * scale, top + y * scale);
      for (const [u,v] of line) ctx.lineTo(x0 + u * scale, top + v * scale);
    }
  }
  ctx.stroke();
  ctx.restore();
}

function replayAstroTemperature(ctx,op){
  const strokes=[];
  let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity,offset=0;
  for(const digit of op.text){
    const glyph=astroDigits[digit];
    if(!glyph)return;
    let width=0;
    for(const line of glyph){
      strokes.push(line.map(([u,y])=>{
        const x=offset+u;width=Math.max(width,u);
        left=Math.min(left,x);right=Math.max(right,x);
        top=Math.min(top,y);bottom=Math.max(bottom,y);return [x,y];
      }));
    }
    offset+=width+3.1;
  }
  if(!strokes.length)return;
  const weight=op.font?.name==='SFMono-Bold'?2.45:op.font?.name==='SFMono-Regular'?1.45:1.72,halo=op.outline?0.43:0;
  const scale=Math.min(op.radius*0.070,op.radius*0.92/(Math.hypot(right-left,bottom-top)/2+weight/2+halo));
  ctx.save();
  ctx.translate(op.point.x,op.point.y);ctx.scale(scale,scale);ctx.translate(-(left+right)/2,-(top+bottom)/2);
  const paint=(color,r)=>{
    ctx.strokeStyle=color;ctx.lineWidth=2*r;ctx.beginPath();
    for(const line of strokes)for(let i=1;i<line.length;i++){ctx.moveTo(...line[i-1]);ctx.lineTo(...line[i]);}
    ctx.stroke();
    ctx.fillStyle=color;ctx.beginPath();
    for(const line of strokes)for(const [x,y] of line){ctx.moveTo(x+r,y);ctx.ellipse(x,y,r,r,0,0,Math.PI*2,false);}
    ctx.fill();
  };
  if(halo)paint('#14131B',weight/2+halo);
  paint(op.inkColor??(op.outline?'#FFF9F3':'#23170F'),weight/2);
  ctx.restore();
}

let titleGraphemes;
function timelineTitleParts(text) {
  titleGraphemes ??= typeof Intl.Segmenter === "function"
    ? new Intl.Segmenter("pt-BR", {granularity:"grapheme"}) : false;
  return titleGraphemes ? Array.from(titleGraphemes.segment(text), part => part.segment) : Array.from(text);
}

function fitTimelineLabel(ctx,text,room,collision){
  const width=value=>{const m=ctx.measureText(value);const ink=Number(m.actualBoundingBoxLeft)+Number(m.actualBoundingBoxRight);return ink>0?ink:m.width;};
  if(width(text)<=room)return text;
  const ellipsis="\u2026";
  if(width(ellipsis)>room)return "";
  const parts=timelineTitleParts(text);
  // At most 28 graphemes plus the ellipsis, only when another item is in the way.
  let count=Math.min(parts.length-1,collision?28:parts.length);
  while(count>0){
    const candidate=parts.slice(0,count--).join("").trimEnd()+ellipsis;
    if(width(candidate)<=room)return candidate;
  }
  return ellipsis;
}

// Paint intact glyphs at the normal font size; a foreign chart or reminder
// limits only the label, never the item layout or its calendar title.
function replayOverflowChartTitle(ctx,op,canvasWidth){
  const {rect,ink}=op,nominal=op.font??op.state.font;
  const pad=Math.min(1.5,rect.width/8),size=ink.markerColor?nominal.size:Math.min(nominal.size,rect.height-2);
  if(!(size>0)||!op.text)return;
  ctx.save();ctx.font=canvasFont({...nominal,size});ctx.textAlign="left";ctx.textBaseline="middle";
  const drawTitle=(value,x,y,color)=>{
    ctx.save();
    if(ink.titleShadow){
      ctx.shadowColor='rgba(0,0,0,0.72)';ctx.shadowBlur=3.5;ctx.shadowOffsetY=1;
      ctx.strokeStyle='rgba(0,0,0,0.78)';ctx.lineWidth=1.2;ctx.lineJoin='round';ctx.strokeText(value,x,y);
      ctx.shadowBlur=0;ctx.shadowOffsetY=0;
    }
    ctx.fillStyle=color;ctx.fillText(value,x,y);ctx.restore();
  };
  let text = String(op.text);
  // Draw cakes as vector glyphs so Canvas hosts without a color-emoji font
  // still show the same symbol next to every name.
  const cakeTitle=op.type==='birthdayTitle'&&text.includes('🎂');
  if(cakeTitle)text=text.replace(/🎂/gu,'\u2003');
  if (ink.characterLimit) {
    const parts = timelineTitleParts(text);
    if (parts.length > ink.characterLimit) text = parts.slice(0, ink.characterLimit - 1).join("").trimEnd() + "…";
  }
  const m = ctx.measureText(text);
  ctx.textBaseline="alphabetic";const baseline=ctx.measureText(text);ctx.textBaseline="middle";
  const asc=Number(m.actualBoundingBoxAscent),desc=Number(m.actualBoundingBoxDescent);
  const relative=Number.isFinite(asc)&&Number.isFinite(desc)&&asc+desc>0&&
    (asc!==Number(baseline.actualBoundingBoxAscent)||desc!==Number(baseline.actualBoundingBoxDescent));
  const y=op.point.y-(relative?(desc-asc)/2:0);
  const boundary=Number.isFinite(ink.overflowLimitX)?Math.min(canvasWidth,ink.overflowLimitX):canvasWidth;
  const collision=Number.isFinite(ink.collisionLimitX)&&ink.collisionLimitX<boundary;
  const rightLimit=collision?ink.collisionLimitX:boundary;
  if(ink.markerColor){
    ctx.textBaseline="alphabetic";const cap=ctx.measureText("H");ctx.textBaseline="middle";
    const extent=Number(cap.actualBoundingBoxAscent)+Number(cap.actualBoundingBoxDescent);
    const diameter=Math.min(rect.height,extent>0?extent:size*.73);
    const start=rect.x+pad;
    if(start+diameter>=boundary){ctx.restore();return;}
    if(ink.birthdayLabel && Array.isArray(ink.birthdayNames)){
      // Give each visible birthday name its own cake. The original plain row,
      // font, marker footprint, spacing and midnight/collision clipping remain.
      const gap=ink.markerGap??4,iconSize=Math.min(rect.height,diameter*1.2);
      let cursor=start,remaining=Number.isFinite(ink.characterLimit)?ink.characterLimit:Infinity;
      ctx.beginPath();ctx.rect(rect.x,rect.y,Math.max(0,rightLimit-rect.x),rect.height);ctx.clip();
      for(const name of ink.birthdayNames){
        const parts=timelineTitleParts(name),room=rightLimit-(cursor+diameter+gap)-1;
        if(remaining<=1||room<=0)break;
        const shortened=parts.length>remaining;
        const candidate=shortened?parts.slice(0,remaining-1).join("").trimEnd()+"\u2026":name;
        const shown=fitTimelineLabel(ctx,candidate,room,collision);
        if(!shown||shown==="\u2026")break; // Never paint an orphan cake.
        const actual=ctx.measureText(shown),offset=Number(actual.actualBoundingBoxLeft);
        const textStart=cursor+diameter+gap;
        replayBirthdayCake(ctx,{point:{x:cursor+diameter/2,y:op.point.y},size:iconSize});
        drawTitle(shown,textStart+(Number.isFinite(offset)?offset:0),y,ink.color);
        if(shortened||shown!==candidate)break;
        remaining-=parts.length+5;
        cursor=textStart+Math.max(actual.width,Number(actual.actualBoundingBoxLeft)+Number(actual.actualBoundingBoxRight)||0)+size*.55;
      }
      ctx.restore();return;
    }
    ctx.globalAlpha=1;ctx.fillStyle=ink.markerColor;
    ctx.beginPath();ctx.ellipse(ink.markerCenterX??start+diameter/2,op.point.y,diameter/2,diameter/2,0,0,Math.PI*2);
    ctx.fill();
    const textStart=start+diameter+(ink.markerGap??4),room=rightLimit-textStart-1;
    const shown=fitTimelineLabel(ctx,text,room,collision);
    if(shown){
      const actual=ctx.measureText(shown),offset=Number(actual.actualBoundingBoxLeft);
      ctx.beginPath();ctx.rect(textStart,rect.y,room+1,rect.height);ctx.clip();
      drawTitle(shown,textStart+(Number.isFinite(offset)?offset:0),y,ink.color);
    }
    ctx.restore();return;
  }
  const start=rect.x+pad;
  const full=collision||ink.characterLimit?fitTimelineLabel(ctx,text,rightLimit-start-2,collision):text;
  if(!full){ctx.restore();return;}
  const painted=ctx.measureText(full),bl=Number(painted.actualBoundingBoxLeft),br=Number(painted.actualBoundingBoxRight);
  const measured=Number.isFinite(bl)&&Number.isFinite(br)&&bl+br>0;
  const x=start+(measured?bl:0),spills=(measured?bl+br:painted.width)>rect.width-2*pad;
  ctx.beginPath();ctx.rect(rect.x,rect.y,Math.max(0,Math.min(rightLimit,
    spills?canvasWidth:rect.x+rect.width)-rect.x),rect.height);ctx.clip();
  if(cakeTitle){
    const spaceWidth=ctx.measureText('\u2003').width;
    for(let index=full.indexOf('\u2003');index>=0;index=full.indexOf('\u2003',index+1)){
      const cakeX=x+ctx.measureText(full.slice(0,index)).width+spaceWidth/2;
      replayBirthdayCake(ctx,{point:{x:cakeX,y:op.point.y},size:Math.min(size*.9,rect.height*.9)});
    }
  }
  if(ink.outsideColor && spills && Number.isFinite(ink.surfaceRightX)){
    // Keep the white birthday card and flip only the part of the title that
    // leaves it. A white halo on the whole title made small glyphs look heavy.
    const edge=Math.max(rect.x,Math.min(ink.surfaceRightX,rightLimit));
    ctx.save();ctx.beginPath();ctx.rect(rect.x,rect.y,edge-rect.x,rect.height);ctx.clip();
    ctx.fillStyle=ink.color;ctx.fillText(full,x,y);ctx.restore();
    if(edge<rightLimit){
      ctx.beginPath();ctx.rect(edge,rect.y,rightLimit-edge,rect.height);ctx.clip();
      ctx.fillStyle=ink.overflowOutline;ctx.fillText(full,x,y+1);
      ctx.fillStyle=ink.outsideColor;ctx.fillText(full,x,y);
    }
    ctx.restore();return;
  }
  const outline=spills?(ink.overflowOutline??ink.outline):ink.outline;
  if(outline){
    ctx.fillStyle=outline;
    for(const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1]])ctx.fillText(full,x+dx,y+dy);
  }
  drawTitle(full,x,y,ink.color);
  const prefix=ink.priorityPrefix?.trim();
  if(prefix&&full.startsWith(prefix)){ctx.fillStyle="#FF453A";ctx.fillText(prefix,x,y);}
  ctx.restore();
}

function replayChartText(ctx,op,canvasWidth){
  if(op.ink.overflowRight)return replayOverflowChartTitle(ctx,op,canvasWidth);
  const {rect,ink}=op,nominal=op.font??op.state.font;
  if(rect.width<=0||rect.height<=0||!op.text)return;
  ctx.save();ctx.beginPath();ctx.rect(rect.x,rect.y,rect.width,rect.height);ctx.clip();
  const pad=Math.min(ink.outline?1.5:0.5,rect.width/8,rect.height/8);
  const width=rect.width-2*pad,height=rect.height-2*pad;
  const size=Math.max(1,nominal.size);
  ctx.font=canvasFont({...nominal,size});ctx.textAlign='left';ctx.textBaseline='middle';
  const metrics=new Map();
  const measure=text=>{
    if(metrics.has(text))return metrics.get(text);
    const m=ctx.measureText(text),l=Number(m.actualBoundingBoxLeft),r=Number(m.actualBoundingBoxRight);
    const advance=Number.isFinite(m.width)?m.width:size*0.60*[...text].length;
    const result={m,left:Number.isFinite(l)&&Number.isFinite(r)&&l+r>0?-l:0,
      right:Number.isFinite(l)&&Number.isFinite(r)&&l+r>0?r:advance};
    metrics.set(text,result);return result;
  };
  const inkWidth=text=>{const m=measure(text);return m.right-m.left;};
  const full=String(op.text);
  const lineHeight=size*1.15;
  let splitWords=full.match(/\S+\s*|\s+/gu)??[full];
  if(splitWords.length===1&&full.length>12&&typeof Intl.Segmenter==='function'){
    splitWords=Array.from(new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(full),x=>x.segment);
  }
  const tryLines=(limit,count)=>{
    const lines=[];let line='';
    for(const word of splitWords){
      if(inkWidth(word.trimEnd())>limit)return null;
      const joined=line+word;
      if(line&&inkWidth(joined.trimEnd())>limit){lines.push(line);line=word;}
      else line=joined;
      if(lines.length>=count)return null;
    }
    if(line)lines.push(line);return lines;
  };
  let lines=[full],zoom=Math.min(1,width/Math.max(1,inkWidth(full)),height/lineHeight);
  if(!ink.singleLine&&zoom<0.999&&splitWords.length>1){
    for(const count of [2,3]){
      if(splitWords.length<count)break;
      let low=0,high=1;
      for(let i=0;i<11;i++){
        const factor=(low+high)/2;
        if(factor*count*lineHeight<=height&&tryLines(width/factor,count))low=factor;
        else high=factor;
      }
      if(low>zoom*1.045){lines=tryLines(width/low,count)??lines;zoom=low;}
    }
  }
  ctx.translate(op.point.x,op.point.y);ctx.scale(zoom,zoom);
  for(let i=0;i<lines.length;i++){
    // At a wrap the space remains represented by the line break, not a glyph.
    const text=lines[i].trimEnd();if(!text)continue;
    const {m,left,right}=measure(text);
    const x=-(left+right)/2;
    ctx.textBaseline='alphabetic';const baseline=ctx.measureText(text);ctx.textBaseline='middle';
    const asc=Number(m.actualBoundingBoxAscent),desc=Number(m.actualBoundingBoxDescent);
    const relative=Number.isFinite(asc)&&Number.isFinite(desc)&&asc+desc>0&&
      (asc!==Number(baseline.actualBoundingBoxAscent)||desc!==Number(baseline.actualBoundingBoxDescent));
    const y=(i-(lines.length-1)/2)*lineHeight-(relative?(desc-asc)/2:0);
    if(ink.outline){
      const stroke=Math.min(1,pad/zoom);ctx.fillStyle=ink.outline;
      for(const [dx,dy] of [[-stroke,0],[stroke,0],[0,-stroke],[0,stroke]])ctx.fillText(text,x+dx,y+dy);
    }
    ctx.fillStyle=ink.color;ctx.fillText(text,x,y);
    const prefix=ink.priorityPrefix?.trim();
    if(i===0&&prefix&&text.startsWith(prefix)){ctx.fillStyle='#FF453A';ctx.fillText(prefix,x,y);}
  }
  ctx.restore();
}

function replayBirthdayCake(ctx,op){
  ctx.save();ctx.translate(op.point.x,op.point.y);ctx.scale(op.size/24,op.size/24);
  ctx.fillStyle='#F49A46';ctx.beginPath();ctx.moveTo(0,-10);ctx.bezierCurveTo(2.7,-7.4,2.5,-5.8,0,-5.5);
  ctx.bezierCurveTo(-2.4,-5.8,-2.3,-7.7,0,-10);ctx.fill();
  ctx.fillStyle='#AC62EA';ctx.fillRect(-0.9,-5,1.8,5);
  ctx.fillStyle='#DD5B87';ctx.fillRect(-8.5,1,17,7);
  ctx.fillStyle='#FFB9D0';ctx.beginPath();ctx.ellipse(0,1,8.5,2.5,0,0,Math.PI*2,false);ctx.fill();
  ctx.fillStyle='#FFF2B2';ctx.fillRect(-8.5,4.3,17,1.45);
  ctx.fillStyle='#53468C';ctx.fillRect(-10,8,20,1.8);ctx.restore();
}

const birthdayRainbow=[[255,65,96],[255,149,50],[246,203,56],[62,198,122],[62,167,245],[145,93,246],[239,78,183]];
function rainbowRoundedPath(ctx,x,y,w,h,r,reverse=false){
  r=Math.max(0,Math.min(r,w/2,h/2));
  const k=r*0.5522847498,R=x+w,B=y+h;
  ctx.moveTo(x+r,y);
  if(reverse){
    ctx.bezierCurveTo(x+r-k,y,x,y+r-k,x,y+r);ctx.lineTo(x,B-r);
    ctx.bezierCurveTo(x,B-r+k,x+r-k,B,x+r,B);ctx.lineTo(R-r,B);
    ctx.bezierCurveTo(R-r+k,B,R,B-r+k,R,B-r);ctx.lineTo(R,y+r);
    ctx.bezierCurveTo(R,y+r-k,R-r+k,y,R-r,y);ctx.lineTo(x+r,y);
  }else{
    ctx.lineTo(R-r,y);ctx.bezierCurveTo(R-r+k,y,R,y+r-k,R,y+r);ctx.lineTo(R,B-r);
    ctx.bezierCurveTo(R,B-r+k,R-r+k,B,R-r,B);ctx.lineTo(x+r,B);
    ctx.bezierCurveTo(x+r-k,B,x,B-r+k,x,B-r);ctx.lineTo(x,y+r);
    ctx.bezierCurveTo(x,y+r-k,x+r-k,y,x+r,y);
  }
  ctx.closePath();
}
function replayRainbowFrame(ctx,op){
  const {x,y,width:w,height:h}=op.rect,r=op.radius,b=Math.min(op.border,w/3,h/3);
  const inner=[x+b,y+b,w-2*b,h-2*b,r-b];
  ctx.save();ctx.beginPath();rainbowRoundedPath(ctx,...inner);
  ctx.fillStyle=op.role==='birthday-chart'?'rgba(255,255,255,0.80)':'#FFFFFF';ctx.fill();
  // Opposite winding keeps the rainbow only on the frame, not under the translucent center.
  ctx.beginPath();rainbowRoundedPath(ctx,x,y,w,h,r);rainbowRoundedPath(ctx,...inner,true);ctx.clip();
  const n=48;
  for(let i=0;i<n;i++){
    const t=i/(n-1)*(birthdayRainbow.length-1),index=Math.min(birthdayRainbow.length-2,Math.floor(t));
    const rgb=birthdayRainbow[index].map((v,c)=>Math.round(v+(birthdayRainbow[index+1][c]-v)*(t-index)));
    ctx.fillStyle='rgb('+rgb.join(',')+')';ctx.fillRect(x+w*i/n,y,w/n+0.3,h);
  }
  ctx.restore();
}

const weekSpacingCache=new WeakMap();
const weekEdgePrepared=new WeakSet();
function prepareWeekEdgeAlignment(ctx,headers,dividerWidth){
  if(headers.length!==7)return;
  const shared=headers[0].shared;
  if(!shared||weekEdgePrepared.has(shared)||!Number.isFinite(shared.weekFrameLeft)||!Number.isFinite(shared.weekFrameRight))return;
  const plans=headers.map(op=>headerPlan(ctx,op));
  const sunday=plans[0],monday=plans[1],saturday=plans[6];
  const sunWeather=sunday.weather.bounds.right-sunday.weather.bounds.left;
  const satWeather=saturday.weather.bounds.right-saturday.weather.bounds.left;
  const sunTitle=sunday.title.bounds.right-sunday.title.bounds.left;
  const edgeGap=(monday.block.left-dividerWidth-shared.weekFrameLeft-sunWeather)/3;
  if(!Number.isFinite(edgeGap)||edgeGap<0)return;
  const targets=weekSpacingCache.get(shared)?.slice();if(!targets)return;
  targets[0]=shared.weekFrameLeft+edgeGap+sunWeather-sunTitle;
  targets[6]=shared.weekFrameRight-edgeGap-satWeather;
  const step=(shared.weekFrameRight-shared.weekFrameLeft)/7;
  for(let i=1;i<6;i++){
    const center=shared.weekFrameLeft+(i+.5)*step;
    targets[i]+=center-(plans[i].block.left+plans[i].block.right)/2;
  }
  weekSpacingCache.set(shared,targets);weekEdgePrepared.add(shared);
}
function equalWeekTitleLeft(ctx,op,cache){
  const s=op.shared;let result=weekSpacingCache.get(s);
  if(!result){
    const size=s.titleSize;
    const box=(name,text)=>{
      const spec={...op.word,state:{...op.word.state,font:{name,size}}};
      return headerTextBounds(ctx,spec,text,cache);
    };
    const gap=Math.max(1,...['AvenirNextCondensed-DemiBold','AvenirNextCondensed-Heavy'].map(name=>{
      box(name,'0 0');box(name,'00');return cache.get(name+':'+size+':0 0').width-cache.get(name+':'+size+':00').width;
    }));
    const widths=s.headlines.map((label,i)=>{
      const [word,number]=label.split(' '), name=i===s.weekTodayIndex?'AvenirNextCondensed-Heavy':'AvenirNextCondensed-Medium';
      const w=box(name,word), n=box(name,number), start=cache.get(name+':'+size+':'+word).width+gap;
      return Math.max(w.right,n.right+start)-Math.min(w.left,n.left+start);
    });
    const total=widths.reduce((a,b)=>a+b,0),padding=s.weekSidePadding;
    const between=(s.weekWidth-2*padding-total)/(widths.length-1);
    let x=padding;
    result=widths.map(w=>{const left=x;x+=w+between;return left;});
    weekSpacingCache.set(s,result);
  }
  return result[headerSlotIndex(op)];
}
function twoRowHeaderPlan(ctx,op,alignToDivider=true){
  ctx.save();
  const s=op.shared;let cache=headerMeasureCache.get(s);if(!cache){cache=new Map();headerMeasureCache.set(s,cache)}
  // Measure the original grid before placing the smaller title and the rain row.
  const paintedRows=weekdayRowBounds.get(op);
  const midpoint=paintedRows?.midpoint;
  const rain=op.rain&&alignToDivider&&Number.isFinite(midpoint)?op.rain:null;
  const resized=(part,fontSize)=>({...part,state:{...part.state,font:{...part.state.font,size:fontSize}}});
  if(op.rain&&!rain)op={...op,...Object.fromEntries(['word','number','title'].map(k=>[k,resized(op[k],s.titleSize)]))};
  const word=headerTextBounds(ctx,op.word,op.word.text,cache),number=headerTextBounds(ctx,op.number,op.number.text,cache),weather=headerWeatherBounds(ctx,op,cache),numberInk=headerInkBounds(ctx,op.number,cache);
  const size=op.title.state.font.size;
  const titleLayoutSize=s.titleLayoutSize??size;
  const spacingAt=fontSize=>{
    const metric=(name,text)=>{const spec={...op.word,state:{...op.word.state,font:{name,size:fontSize}}};headerTextBounds(ctx,spec,text,cache);return cache.get(name+':'+fontSize+':'+text)};
    const faces=op.word.state.font.name.startsWith('AvenirNextCondensed')
      ? ['AvenirNextCondensed-DemiBold','AvenirNextCondensed-Heavy'] : ['SFMono-Regular','SFMono-Heavy'];
    const spaceAdvance=Math.max(1,...faces.map(name=>metric(name,'0 0').width-metric(name,'00').width));
    return {spaceAdvance,wordAdvance:metric(op.word.state.font.name,op.word.text).width};
  };
  const {spaceAdvance,wordAdvance}=spacingAt(size),numberX=wordAdvance+spaceAdvance,wordX=0;
  // Lock the card footprint and second-row position to the pre-adjustment
  // layout. Only the title ink grows and moves: keep its edge/center anchor.
  const rowHeight=titleLayoutSize*(s.diskScale??1.375)+(s.diskPadding??1.5);
  const baseTextY=(rowHeight-titleLayoutSize)/2;
  const titleBox=(w,n,nx)=>({left:Math.min(w.left,n.left+nx),right:Math.max(w.right,n.right+nx)});
  const unpositionedTitle=titleBox(word,number,numberX);
  let layoutTitle=unpositionedTitle;
  if(titleLayoutSize!==size){
    const baseline=spacingAt(titleLayoutSize);
    layoutTitle=titleBox(headerTextBounds(ctx,resized(op.word,titleLayoutSize),op.word.text,cache),
      headerTextBounds(ctx,resized(op.number,titleLayoutSize),op.number.text,cache),baseline.spaceAdvance+baseline.wordAdvance);
  }
  const temperature=op.weather.ops.find(o=>o.type==='text');
  const row2=unionHeaderBounds([...s.temperatures.map(t=>headerTextBounds(ctx,temperature,t,cache)),...s.icons.filter(Boolean)]);
  const height=rowHeight+s.gap+row2.bottom-row2.top,center=op.frame.x+op.frame.width/2,alignment=headerAlignment(op);
  let top=op.frame.y+(op.frame.height-height)/2;
  // Negative native DrawContext anchors can suppress the whole glyph. Keep
  // the requested rise wherever the original card contour has room.
  const titleAnchorFloor=op.frame.y+1-top+Math.max(word.top,number.top);
  const textY=Math.max(baseTextY+(s.titleOffsetY??0),titleAnchorFloor);
  // Measure ink relative to each draw anchor. Keep the rule on its original
  // line boxes so repeated paints cannot move it along with the labels.
  let rainY,inkTop,weatherFit;
  if(alignToDivider&&Number.isFinite(midpoint)){
    const weatherY=rowHeight+s.gap-row2.top+(s.weatherOffsetY??0);
    const ink=[
      [headerInkBounds(ctx,op.word,cache),textY-word.top],
      [numberInk,textY-number.top],
      ...op.weather.ops.filter(t=>t.type==='text').map(t=>[headerInkBounds(ctx,t,cache),weatherY])
    ];
    const icon=s.icons[headerSlotIndex(op)];
    if(icon&&icon.bottom>icon.top)ink.push([icon,weatherY]);
    const first=Math.min(...ink.map(([box,y])=>box.top+y));
    const last=Math.max(...ink.map(([box,y])=>box.bottom+y));
    if(rain){
      const titleTop=Math.min(...ink.slice(0,2).map(([box,y])=>box.top+y));
      const titleBottom=Math.max(...ink.slice(0,2).map(([box,y])=>box.bottom+y));
      // Keep the previous slot for the climate row, independent of the
      // visible top of the weekday (digits can have a different ascent).
      const slotTop=paintedRows.top-titleTop;
      const [letters,anchor]=ink[0];
      let letterTop=letters.top;
      if(letters.metricMode==='uikit-top-box'){
        // Zero-origin glyph bounds omit the leading above capitals. Measure
        // capitals without the descending tail of Q against the font ascent.
        const caps=op.word.text.replace(/Q/g,'');
        headerTextBounds(ctx,op.word,caps,cache);
        const m=cache.get(op.word.state.font.name+':'+size+':'+caps);
        const leading=m.fontBoundingBoxAscent-m.actualBoundingBoxDescent;
        if(Number.isFinite(leading)&&leading>0)letterTop+=Math.min(leading,paintedRows.top-1);
      }
      top=paintedRows.top-anchor-letterTop;
      inkTop=paintedRows.top;
      rainY=paintedRows.bottom-rain.height;
      // UIKit can report ink bounds smaller than the actual SwiftUI text frame.
      // Give the climate row its own slot between the complete date and rain rows.
      const titleSafeBottom=slotTop+Math.max(titleBottom,textY+size);
      const weatherInk=ink.slice(2).map(([box,y])=>({top:box.top+y-weatherY,bottom:box.bottom+y-weatherY}));
      const sourceTop=Math.min(weather.top,...weatherInk.map(box=>box.top));
      const sourceBottom=Math.max(weather.bottom,...weatherInk.map(box=>box.bottom));
      const clearance=Math.min(4,Math.max(0,(rainY-titleSafeBottom)*0.12));
      const start=titleSafeBottom+clearance,end=rainY-clearance;
      const fit=Math.max(0,Math.min(1,(end-start)/Math.max(1,sourceBottom-sourceTop)));
      weatherFit={top:start,bottom:end,scale:fit,sourceY:(sourceTop+sourceBottom)/2,
        y:(start+end)/2,sourceTop,sourceBottom,sourceX:(weather.left+weather.right)/2};
    }else top=midpoint-(first+last)/2;
  }
  const title={...unpositionedTitle,top:textY,bottom:textY+size};
  // Only the two spatial edge slots use internal edge alignment.
  const alignedX=box=>alignment==='right'?weather.right-box.right:alignment==='left'?weather.left-box.left:(weather.left+weather.right-box.left-box.right)/2;
  const layoutRelative=alignedX(layoutTitle);
  const commonLeft=Math.min(weather.left,layoutTitle.left+layoutRelative),commonRight=Math.max(weather.right,layoutTitle.right+layoutRelative);
  // Week cells stay fixed for the time window; text uses equal optical gaps.
  // Keep both lines paired by their shared left, right, or center anchor.
  const target=op.fixedWeek&&s.weekWidth?equalWeekTitleLeft(ctx,op,cache):null;
  let wx=target===null?center-(commonLeft+commonRight)/2:target-title.left-alignedX(title);
  if(rain&&target!==null){
    const grid=spacingAt(s.titleSize);
    const box=titleBox(headerTextBounds(ctx,resized(op.word,s.titleSize),op.word.text,cache),
      headerTextBounds(ctx,resized(op.number,s.titleSize),op.number.text,cache),grid.spaceAdvance+grid.wordAdvance);
    wx=target-box.left-alignedX(box);
  }
  const tx=wx+alignedX(title),wy=weatherFit?weatherFit.y-weatherFit.sourceY*weatherFit.scale:top+rowHeight+s.gap-row2.top+(s.weatherOffsetY??0);
  // Preserve the title ink anchor while keeping wide weather rows inside the
  // same frame edges; their measured widths can exceed the weekday title.
  if(op.fixedWeek&&s.weekWidth&&headerSlotIndex(op)!==0&&headerSlotIndex(op)!==6){
    wx=Math.max(s.weekSidePadding-weather.left,Math.min(s.weekWidth-s.weekSidePadding-weather.right,wx));
  }
  const shift=(box,x,y)=>({...box,left:box.left+x,right:box.right+x,top:box.top+y,bottom:box.bottom+y});
  const positionedNumber=shift(number,tx+numberX,top+textY-number.top),positionedInk=shift(numberInk,tx+numberX,top+textY-number.top);
  // Preserve the common text line boxes; today has no decoration or extra reservation.
  const circle=null;
  const visualTitle=unionHeaderBounds([shift(title,tx,top),...(circle?[{left:circle.x,right:circle.x+circle.width,top:circle.y,bottom:circle.y+circle.height}]:[])]);
  const result={title:{x:tx,y:top,bounds:shift(title,tx,top),visualBounds:visualTitle},word:{x:tx+wordX,y:top+textY-word.top,bounds:shift(word,tx+wordX,top+textY-word.top)},number:{x:tx+numberX,y:top+textY-number.top,bounds:positionedNumber,ink:positionedInk},weather:{x:wx,y:wy,bounds:shift(weather,wx,wy)},circle,circleFilled:!!circle,spacing:{spaceAdvance,wordAdvance,numberAdvance:numberX},alignment,block:{left:Math.min(tx+title.left,wx+weather.left),right:Math.max(tx+title.right,wx+weather.right),top,bottom:top+height},rowTops:[top,top+rowHeight+s.gap+(s.weatherOffsetY??0)]};
  if(rain){
    result.rain={y:rainY,bottom:rainY+rain.height};
    result.weather.fit=weatherFit;
    if(weatherFit){
      result.rowTops[1]=wy+weatherFit.sourceTop*weatherFit.scale;
      result.weather.bounds.top=result.rowTops[1];
      result.weather.bounds.bottom=wy+weatherFit.sourceBottom*weatherFit.scale;
    }
    result.rowTops.push(rainY);
    result.block.top=inkTop;
    result.block.bottom=result.rain.bottom;
  }
  ctx.restore();return result;
}

function offsetHeaderOp(op,x,y){
  return {...op,
    ...(op.point?{point:{x:op.point.x+x,y:op.point.y+y}}:{}),
    ...(op.rect?{rect:{...op.rect,x:op.rect.x+x,y:op.rect.y+y}}:{}),
    ...(op.path?{path:op.path.map(([method,...args])=>[method,...args.map((v,i)=>v+(i%2?y:x))])}:{})};
}
// Share the baseline across physical pixels, without UIKit/SwiftUI text
// anchor differences. Reuse the compact weather numerals and their color.
const rainPercentPaths=[
  [[0.3,2.7],[0.3,0.4],[2.5,0.4],[2.5,2.7],[0.3,2.7]],
  [[0,9],[6,0]],
  [[3.5,8.6],[3.5,6.3],[5.7,6.3],[5.7,8.6],[3.5,8.6]],
];
const rainDigitPaths=ch=>ch==='%'?rainPercentPaths:astroDigits[ch==='—'?'-':ch];
const rainDigitAdvance=ch=>ch==='%'?7.4:ch==='—'?5:7;
const rainDigitWeight=text=>text==='—'?1.3:1.75;
function replayHeaderRainDigits(ctx,op){
  const r=op.rect,weight=rainDigitWeight(op.text),scale=r.height/(9+weight),w=weight*scale,pad=w/2;
  ctx.save();ctx.strokeStyle=op.state.text.css();ctx.lineWidth=w;
  ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();
  let offset=0;
  for(const ch of op.text){
    for(const path of rainDigitPaths(ch)??[])path.forEach(([x,y],i)=>{
      ctx[i===0?'moveTo':'lineTo'](r.x+pad+(offset+x)*scale,r.y+pad+y*scale);
    });
    offset+=rainDigitAdvance(ch);
  }
  ctx.stroke();ctx.restore();
}
export function headerRainRowOps(ctx,rain){
  const blocks=rain.ops.filter(o=>o.type==='fillRect');
  const label=rain.ops.find(o=>o.type==='text');
  if(blocks.length===4&&!label&&Number.isFinite(rain.centerX)){
    const first=blocks[0].rect.x,last=blocks.at(-1).rect;
    const center=(first+last.x+last.width)/2;
    return blocks.map(o=>({...o,rect:{...o.rect,x:o.rect.x+rain.centerX-center}}));
  }
  if(blocks.length!==4||!label||!Number.isFinite(rain.centerX)||!/^([0-9]{1,3}%|—)$/.test(label.text))return rain.ops;
  const height=rain.height*.72;
  let advance=0,right=0;
  for(const ch of label.text){
    for(const path of rainDigitPaths(ch))for(const [x] of path)right=Math.max(right,advance+x);
    advance+=rainDigitAdvance(ch);
  }
  const weight=rainDigitWeight(label.text);
  const inkWidth=(right+weight)*height/(9+weight);
  const blockWidth=blocks[0].rect.width,gap=Math.min(rain.gap,blockWidth*.28);
  const width=4*blockWidth+4*gap+inkWidth,left=rain.centerX-width/2;
  const labelX=left+2*(blockWidth+gap), rightX=labelX+inkWidth+gap;
  const placed=blocks.map((o,i)=>({...o,rect:{...o.rect,x:i<2?left+i*(blockWidth+gap):rightX+(i-2)*(blockWidth+gap),y:0,height}}));
  return [...placed,{type:'headerRainDigits',text:label.text,state:label.state,rect:{x:labelX,y:0,width:inkWidth,height}}];
}
function replayHeader(ctx,op,resolveSymbol){
  const plan=headerPlan(ctx,op);
  if(op.twoRows){
    const paint=ops=>{
      for(const part of segments({size:{width:1092,height:510},ops})){
        if(part.type==='canvas')replay(ctx,part.ops,1092,510,1092,510,resolveSymbol);
        else if(part.image?.native)ctx.drawImage({image:part.image.native},part.rect.x,part.rect.y,part.rect.width,part.rect.height);
      }
    };
    const ops=[offsetHeaderOp(op.word,plan.word.x,plan.word.y),offsetHeaderOp(op.number,plan.number.x,plan.number.y)];
    const fit=plan.weather.fit;
    if(!fit)ops.push(...op.weather.ops.map(o=>offsetHeaderOp(o,plan.weather.x,plan.weather.y)));
    if(plan.rain)for(const part of headerRainRowOps(ctx,op.rain))ops.push(offsetHeaderOp(part,0,plan.rain.y));
    if(plan.circle)ops.unshift({type:'fillEllipse',rect:plan.circle,state:{...op.title.state,fill:new Color('FFFFFF')}});
    paint(ops);
    if(fit&&fit.scale>0){
      ctx.save();
      ctx.beginPath();ctx.rect(0,fit.top,1092,fit.bottom-fit.top);ctx.clip();
      const pivot=plan.weather.x+fit.sourceX;
      ctx.translate(pivot,fit.y);ctx.scale(fit.scale,fit.scale);ctx.translate(-pivot,-fit.sourceY);
      paint(op.weather.ops.map(o=>offsetHeaderOp(o,plan.weather.x,0)));
      ctx.restore();
    }
    return;
  }
  const parts=[['title',{size:{width:1092,height:510},ops:[op.title]}],['weather',op.weather],['count',{size:{width:1092,height:510},ops:[op.count]}]];
  for(const [name,image]of parts){
    // Use absolute points and clip rectangles, as in the working renderer.
    // Avoid nesting text anchors inside a translated header context.
    const shifted={...image,ops:image.ops.map(o=>offsetHeaderOp(o,plan[name].x,plan[name].y))};
    for(const part of segments(shifted)){
      if(part.type==='canvas')replay(ctx,part.ops,1092,510,1092,510,resolveSymbol);
      else if(part.image?.native)ctx.drawImage({image:part.image.native},part.rect.x,part.rect.y,part.rect.width,part.rect.height);
    }
  }
}
