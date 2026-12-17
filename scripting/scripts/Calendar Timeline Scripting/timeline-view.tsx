import { Link, Rectangle, Text, ZStack } from 'scripting'
import { GraphView } from './graph-view'

// Deep link supplied by the user; launch requires Weathergraph to be installed.
export const WEATHERGRAPH_URL:string|null='weathergraph://'
export function timelineLayout(modelWidth:number,modelHeight:number,width:number,height:number,extraLarge=false){
  if(![modelWidth,modelHeight,width,height].every(n=>Number.isFinite(n)&&n>0))throw Error('Dimensões da timeline inválidas.')
  const scale=Math.min(width/modelWidth,height/modelHeight)
  const drawingWidth=extraLarge?modelWidth*scale:width,drawingHeight=extraLarge?modelHeight*scale:height
  return {width:drawingWidth,height:drawingHeight,left:(width-drawingWidth)/2,top:(height-drawingHeight)/2,sx:drawingWidth/modelWidth,sy:drawingHeight/modelHeight}
}
export function timelineTouchRegions(model:any){
  const split=Math.max(0,Math.min(model.height,Number(model.touchSplit?.y)))
  if(!Number.isFinite(split))throw Error('Posição da linha solar ausente para os toques.')
  return [{target:'weathergraph',url:WEATHERGRAPH_URL?'scripting://run_single/Calendar%20Timeline%20Scripting?refresh=1&target=weathergraph':null,x:0,y:0,width:model.width,height:split},
    {target:'calendar',url:'scripting://run_single/Calendar%20Timeline%20Scripting?refresh=1',x:0,y:split,width:model.width,height:model.height-split}]
}
type WeekdayHeading = {text:string;rect:{x:number;y:number;width:number;height:number};size:number;color:string;today:boolean}

export function TimelineView({model,width,height,extraLarge=false}:{model:any;width:number;height:number;extraLarge?:boolean}){
  const layout=timelineLayout(model.width,model.height,width,height,extraLarge),{sx,sy}=layout
  const headings:WeekdayHeading[]=model.thermalLayout?.weekdayHeadings??[]
  const image=headings.length?{...model.image,ops:model.image.ops.filter((op:any)=>!op.nativeWeekday)}:model.image
  return <ZStack alignment="topLeading" frame={{width,height}} clipped widgetBackground="#0A0A0B">
    <ZStack alignment="topLeading" frame={{width:layout.width,height:layout.height}} position={{x:width/2,y:height/2}}>
      <GraphView image={image} width={layout.width} height={layout.height}/>
      {headings.map(({text,rect,size,color,today})=><Text key={text}
        font={size*sy} fontWeight={today?'bold':'regular'} lineLimit={1} foregroundStyle={color}
        frame={{width:rect.width*sx,height:rect.height*sy}}
        position={{x:(rect.x+rect.width/2)*sx,y:(rect.y+rect.height/2)*sy}}>{text}</Text>)}
    </ZStack>
    {timelineTouchRegions(model).map(region=>{
      const top=region.y===0?0:layout.top+region.y*sy
      const end=region.y+region.height===model.height?height:layout.top+(region.y+region.height)*sy
      const frame={width,height:end-top},position={x:width/2,y:(top+end)/2}
      return region.url?<Link key={region.target} url={region.url} accessibilityLabel={region.target==='calendar'?'Abrir Calendário':'Abrir Weathergraph'} frame={frame} position={position}>
        <Rectangle fill="black" opacity={0.001} frame={frame}/>
      </Link>:null
    })}
  </ZStack>
}
