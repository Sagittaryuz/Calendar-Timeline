import { Canvas, ZStack } from 'scripting'
import { replay, segments, childViewport, weekdayContentBounds, drawWeeklyEdgeMask } from './drawing'
import { runCanvasDraw } from './diagnostics'

const symbols = new Map<string,UIImage|null>()
function resolveSymbol(name:string,color:string){
  const key=name+color
  if(!symbols.has(key))symbols.set(key,UIImage.fromSFSymbol(name)?.withTintColor(color,'alwaysOriginal')??null)
  return symbols.get(key)
}

// Each offscreen Scriptable image keeps its own clip and painter order.
// Native blur is isolated to the future layer, rather than blurring current events.
export function GraphView({image,width,height,viewport}:{image:any;width:number;height:number;viewport?:any}){
  const sx=width/image.size.width,sy=height/image.size.height
  const visible=viewport??{x:0,y:0,width:image.size.width,height:image.size.height}
  return <ZStack alignment="topLeading" frame={{width,height}} clipped
    mask={image.outerClip?<Canvas frame={{width,height}} opaque={false} draw={(ctx,size)=>runCanvasDraw(()=>{
      ctx.scale(size.width/image.size.width,size.height/image.size.height);
      ctx.beginPath();for(const [method,...args] of image.outerClip)ctx[method](...args);
      ctx.fillStyle='white';ctx.fill();
    })}/>:image.weekHoursMask?<Canvas frame={{width,height}} opaque={false} draw={(ctx,size)=>runCanvasDraw(()=>{
      ctx.scale(size.width/image.size.width,size.height/image.size.height);
      const m=image.weekHoursMask,bounds=weekdayContentBounds(ctx,m.headers,m.dividerWidth);
      ctx.fillStyle='white';
      if(bounds&&bounds.right>bounds.left)ctx.fillRect(bounds.left-m.offsetX,0,bounds.right-bounds.left,image.size.height);
      else ctx.fillRect(0,0,image.size.width,image.size.height);
    })}/>:undefined}
    blur={image.blurRadius ? image.blurRadius*Math.min(sx,sy) : undefined}>
    {segments(image,visible).map((part:any,index:number)=>{
      if(part.type==='canvas'){
        if(part.weekBlurRadius){
          const outside=part.ops.map((op:any)=>({...op,weekPass:'outsideBase'}))
          const inside=part.ops.map((op:any)=>({...op,weekPass:'focused'}))
          const edgeMask=<Canvas frame={{width,height}} opaque={false} draw={(ctx,size)=>runCanvasDraw(()=>{
            ctx.scale(size.width/image.size.width,size.height/image.size.height)
            const graph=part.ops[0].lensGraphRect
            if(graph){ctx.beginPath();ctx.rect(graph.x,graph.y,graph.width,graph.height);ctx.clip()}
            ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,image.size.height);ctx.lineTo(image.size.width,image.size.height);ctx.lineTo(image.size.width,0);ctx.closePath()
            for(const [method,...args] of part.weekMask??[])ctx[method](...args)
            ctx.fillStyle='white';ctx.fill()
          })}/>
          return <ZStack key={String(index)} frame={{width,height}}>
            <ZStack frame={{width,height}} mask={edgeMask}>
              <ZStack frame={{width,height}} blur={part.weekBlurRadius*Math.min(sx,sy)}>
                <Canvas frame={{width,height}} opaque={false} draw={(ctx,size)=>runCanvasDraw(()=>replay(ctx,outside,image.size.width,image.size.height,size.width,size.height,resolveSymbol))}/>
              </ZStack>
            </ZStack>
            <Canvas frame={{width,height}} opaque={false} draw={(ctx,size)=>runCanvasDraw(()=>replay(ctx,inside,image.size.width,image.size.height,size.width,size.height,resolveSymbol))}/>
          </ZStack>
        }
        const canvas=<Canvas frame={{width,height}} opaque={false}
          draw={(ctx,size)=>runCanvasDraw(()=>replay(ctx,part.ops,image.size.width,image.size.height,size.width,size.height,resolveSymbol))} />
        if(!part.edgeFade)return <Canvas key={String(index)} frame={{width,height}} opaque={false}
          draw={(ctx,size)=>runCanvasDraw(()=>replay(ctx,part.ops,image.size.width,image.size.height,size.width,size.height,resolveSymbol))} />
        return <ZStack key={String(index)} frame={{width,height}} mask={<Canvas frame={{width,height}} opaque={false}
          draw={(ctx,size)=>runCanvasDraw(()=>{
            ctx.scale(size.width/image.size.width,size.height/image.size.height)
            drawWeeklyEdgeMask(ctx,part.edgeFade)
          })}/>}>{canvas}</ZStack>
      }
      const r=part.rect
      const child=childViewport(part.image,r,visible)
      if(!child)return null
      return <ZStack key={String(index)} frame={{width:r.width*sx,height:r.height*sy}}
        position={{x:(r.x+r.width/2)*sx,y:(r.y+r.height/2)*sy}}>
        <GraphView image={part.image} width={r.width*sx} height={r.height*sy} viewport={child}/>
      </ZStack>
    })}
  </ZStack>
}
