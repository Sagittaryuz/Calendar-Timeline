// Prepare fresh local calendar/reminder data, request a widget reload, then open Calendar.
const APPLE_EPOCH_MS=Date.UTC(2001,0,1)
export function calendarTodayURL(now:Date){
  return 'calshow:'+Math.floor((now.getTime()-APPLE_EPOCH_MS)/1000)
}
export async function openCalendarFromWidget(open:(url:string)=>Promise<boolean>,today?:Date){
  // The date-specific route is best-effort; keep the generic launch on rejection.
  if(today&&Number.isFinite(today.getTime())){
    try{if(await open(calendarTodayURL(today)))return}catch{}
  }
  if(!await open('calshow://'))throw Error('O iOS não conseguiu abrir o Calendário da Apple.')
}
export async function refreshFromWidget(host:any){
  let active=true,timer:ReturnType<typeof setTimeout>|undefined
  try{
    await Promise.race([
      host.prepare(()=>active),
      new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Tempo de consulta excedido')),host.budgetMS??1200)})
    ])
  }catch(error){try{host.failed?.(error)}catch{}}
  finally{active=false;if(timer!==undefined)clearTimeout(timer)}
  try{host.reload()}catch(error){try{host.failed?.(error)}catch{}}
  if(host.target==='weathergraph'){
    if(!await host.open('weathergraph://'))throw Error('O iOS não conseguiu abrir o Weathergraph.')
  }else await openCalendarFromWidget(host.open,host.today)
}
