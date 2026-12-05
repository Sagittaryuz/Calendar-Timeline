import { isEnabled, synchronize } from './bridge-client'

// All contexts remain fail-open for rendering and navigation. Explicit activation
// is read before any I/O, and the server lease still controls each native write.
export async function syncOnRefresh(origin:'widget'|'widget-touch',budgetMS:number){
 let timer:any
 try{
  if(!isEnabled())return
  const outcome=await Promise.race([
   synchronize(origin,budgetMS),
   new Promise<never>((_,reject)=>{timer=setTimeout(()=>reject(Error('refresh timeout')),budgetMS)})
  ])
  Storage.set('ct-bridge-auto-state',{origin,at:Date.now(),ok:outcome.ok,count:outcome.count,applied:outcome.applied})
 }catch{
  try{Storage.set('ct-bridge-auto-state',{origin,at:Date.now(),ok:false})}catch{}
 }finally{clearTimeout(timer)}
}
