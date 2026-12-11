import { Canvas } from 'scripting'
import { gradientBackground } from './gradient-background'
import { replayContourRefraction } from './lens'

const background=UIImage.fromBase64String(gradientBackground)
function outline(x:number,y:number,width:number,height:number){
  const r=Math.min(width,height)*.16,p:any[]=[]
  const corners=[[x+width-r,y+r,-Math.PI/2],[x+width-r,y+height-r,0],[x+r,y+height-r,Math.PI/2],[x+r,y+r,Math.PI]]
  for(const [cx,cy,start] of corners)for(let i=0;i<=16;i++){const t=start+i*Math.PI/32;p.push([p.length?'lineTo':'moveTo',cx+r*Math.cos(t),cy+r*Math.sin(t)])}
  p.push(['closePath']);return p
}
export function Preview({width,height}:{width:number,height:number}){
 return <Canvas frame={{width,height}} opaque={true} draw={(ctx,size)=>{
  const w=500,h=450,margin=35,scale=Math.min(size.width/1092,size.height/510)
  ctx.scale(scale,scale);ctx.fillStyle='#101014';ctx.fillRect(0,0,1092,510)
  if(!background)return
  for(let side=0;side<2;side++){
   const left=side?557:35,top=30,path=outline(0,0,w,h)
   ctx.save();ctx.translate(left,top);ctx.drawImage({image:background},0,0,w,h)
   ctx.beginPath();for(const [method,...args] of path)ctx[method](...args);ctx.clip()
   if(side)replayContourRefraction(ctx,{path,x:0,y:0,width:w,height:h,backdrop:background,chromatic:null,atmosphere:[],canvasWidth:w,canvasHeight:h})
   ctx.fillStyle='rgba(255,255,255,0.05)';ctx.fillRect(0,0,w,h);ctx.restore()
   ctx.save();ctx.translate(left,top);ctx.beginPath();for(const [method,...args] of path)ctx[method](...args);ctx.lineWidth=3;ctx.strokeStyle='rgba(255,255,255,0.55)';ctx.stroke()
   ctx.fillStyle='white';ctx.font=25;ctx.textAlign='center';ctx.fillText(side?'COM REFRAÇÃO':'SEM REFRAÇÃO',w/2,h/2);ctx.restore()
  }
 }}/>
}
