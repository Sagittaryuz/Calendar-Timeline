import { Link, Rectangle, ZStack } from 'scripting'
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
  const base=[{target:'weathergraph',url:WEATHERGRAPH_URL?'scripting://run_single/Calendar%20Timeline%20Scripting?refresh=1&target=weathergraph':null,x:0,y:0,width:model.width,height:split,label:'Abrir Weathergraph'},
    {target:'calendar',url:'scripting://run_single/Calendar%20Timeline%20Scripting?refresh=1',x:0,y:split,width:model.width,height:model.height-split,label:'Abrir Calendário'}]
  const groups=new Map((model.reminderGroups??[]).map((g:any)=>[g.key,g]))
  return base.concat((model.touchSplit?.charts??[]).flatMap((rect:any,index:number)=>{
    const group=groups.get(rect.reminderGroup) as any
    if(!group)return []
    const x=Math.max(0,rect.x),y=Math.max(split,rect.y)
    const width=Math.min(model.width,rect.x+rect.width)-x,height=Math.min(model.height,rect.y+rect.height)-y
    if(!(width>0&&height>0))return []
    return [{target:'reminder-group:'+group.key+':'+index,
      url:'scripting://run_single/Calendar%20Timeline%20Scripting?reminderGroup='+encodeURIComponent(group.key),
      label:group.title+', '+group.items.length+' lembretes',x,y,width,height}]
  }))
}
export function TimelineView({model,width,height,extraLarge=false}:{model:any;width:number;height:number;extraLarge?:boolean}){
  const layout=timelineLayout(model.width,model.height,width,height,extraLarge),{sy}=layout
  return <ZStack alignment="topLeading" frame={{width,height}} clipped widgetBackground="#0A0A0B">
    <ZStack frame={{width:layout.width,height:layout.height}} position={{x:width/2,y:height/2}}><GraphView image={model.image} width={layout.width} height={layout.height}/></ZStack>
    {timelineTouchRegions(model).map(region=>{
      const group=region.target.startsWith('reminder-group:')
      const top=!group&&region.y===0?0:layout.top+region.y*sy
      const end=!group&&region.y+region.height===model.height?height:layout.top+(region.y+region.height)*sy
      const frame={width:group?region.width*layout.sx:width,height:end-top},position={x:group?layout.left+(region.x+region.width/2)*layout.sx:width/2,y:(top+end)/2}
      return region.url?<Link key={region.target} url={region.url} accessibilityLabel={region.label} frame={frame} position={position}>
        <Rectangle fill="black" opacity={0.001} frame={frame}/>
      </Link>:null
    })}
  </ZStack>
}
