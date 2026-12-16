import { VERSION } from './diagnostics'
import { collectAgenda } from './bridge-agenda'
import { executeReal, projectReal, readReal, realCapabilities, writeRevision } from './bridge-real'
const endpoint='https://calendar-timeline-bridge.sagittaryuz.chatgpt.site'
const configKey='ct-bridge-config-v1', enabledKey='ct-reminders-bridge-enabled', outboxKey='ct-reminders-bridge-outbox-v1'
const cutoff=Date.parse('2026-12-05T11:11:13.059Z')
function write(k:string,v:any){if(!Storage.set(k,v))throw Error('Não foi possível salvar o estado local.')}
function validate(v:any){
 if(v?.version!==1||v.endpoint!==endpoint||!['deviceId','deviceToken','siteAccess'].every(k=>typeof v[k]==='string'&&v[k].length>=20))throw Error('Configuração privada inválida.')
 return v
}
export function configuration(){const raw=Keychain.get(configKey);return raw?validate(JSON.parse(raw)):null}
export function configure(raw:string){
 if(!Keychain.set(configKey,JSON.stringify(validate(JSON.parse(raw))),{accessibility:'first_unlock_this_device',synchronizable:false}))throw Error('Não foi possível guardar a configuração privada.')
}
export const isEnabled=()=>Storage.get<boolean>(enabledKey)===true
export const setEnabled=(v:boolean)=>write(enabledKey,v)
export function allowed(command:any){
 // The authenticated device API expires real commands older than 24 h before claiming.
 // Older server envelopes can omit createdAt: require a live, bounded lease in that case.
 if(command?.kind!=='reminder')return false
 const now=Date.now(),expiry=Date.parse(command.leaseUntil)
 if(!Number.isFinite(expiry)||expiry<=now||expiry>now+10*60*1000||typeof command.leaseToken!=='string'||!command.leaseToken)return false
 if(command.createdAt==null)return now>=cutoff&&typeof command.id==='string'
 const created=Date.parse(command.createdAt)
 return Number.isFinite(created)&&created>=cutoff&&created<=now+300000
}
export async function syncQueue(send:(body:any)=>Promise<any>, left:()=>number, deviceId:string){
 const previous=Storage.get<any>(outboxKey)
 if(previous){
  const {command,device,...ack}=previous
  if(device!==deviceId)throw Error('Confirmação anterior pertence a outra conexão.')
  if(!allowed(command)){
   // An expired lease must not block the inbox; recovery still uses the native journal/marker.
   write('ct-reminders-expired-outbox-v1',previous);Storage.remove(outboxKey)
  }else{
  if(ack.status==='applied'&&command.action!=='read'){
   const n=await readReal(command,ack.item.id),i=n?projectReal('reminder',n,command.detailsProtocol===1):null
   if(!i||writeRevision(i)!==writeRevision(ack.item)||i.detailsRevision!==ack.item.detailsRevision){
    ack.status='conflict';delete ack.item;ack.error='Lembrete mudou após a gravação; nenhuma nova gravação foi feita.'
   }
  }
  await send(ack);Storage.remove(outboxKey)
  }
 }
 const state=await realCapabilities(VERSION)
 const first=await send({op:'real-sync',state,claim:left()>1150})
 if(!Array.isArray(first?.commands))throw Error('Resposta da fila não confirmada.')
 let applied=0,skipped=0,conflicts=0
 for(const c of first.commands){
  if(left()<1500)break
  if(!allowed(c)||!(Date.parse(c.leaseUntil)>Date.now())||typeof c.leaseToken!=='string'){skipped++;continue}
  let result:any
  try{result=await executeReal(c)}catch{
   // Report this command instead of stranding it and every later leased item.
   // Native errors may contain private titles or notes. Never forward them.
   result={status:'failed',error:'Nao foi possivel gravar ou confirmar o lembrete no iPhone. Nenhuma segunda gravacao foi iniciada.'}
  }
  const ack={op:'real-result',commandId:c.id,leaseToken:c.leaseToken,...result}
  write(outboxKey,{...ack,command:c,device:deviceId});await send(ack);Storage.remove(outboxKey)
  if(result.status==='applied')applied++;else conflicts++
 }
 return {applied,skipped,conflicts,pending:first.pendingCount}
}
let syncing=false
export async function synchronize(origin='manual',budgetMS=26000){
 if(!isEnabled())throw Error('Ative a ponte de Lembretes no Calendar Timeline.')
 if(syncing)throw Error('Já existe uma sincronização em andamento.')
 syncing=true
 try{
  const cfg=configuration();if(!cfg)throw Error('Pareie a ponte privada no iPhone.')
  const deadline=Date.now()+budgetMS
  const send=async(body:any)=>{
   const ms=Math.min(12000,deadline-Date.now());if(ms<150)throw Error('Tempo de sincronização esgotado.')
   let timer:any
   try{return await Promise.race([(async()=>{
    const r=await fetch(endpoint+'/api/device',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+cfg.deviceToken,'OAI-Sites-Authorization':'Bearer '+cfg.siteAccess},body:JSON.stringify(body)})
    if(!r.ok||!r.headers.get('content-type')?.includes('application/json'))throw Error('A ponte recusou a sincronização. Confira a conexão e o pareamento.')
    return await r.json()
   })(),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('A ponte não respondeu a tempo.')),ms)})])}finally{clearTimeout(timer)}
  }
  const writes=await syncQueue(send,()=>deadline-Date.now(),cfg.deviceId)
  const ms=deadline-Date.now()
  if(ms<150)throw Error('Tempo de consulta excedido.')
  let readTimer:any
  let snapshot
  try{snapshot=await Promise.race([collectAgenda(),new Promise<never>((_,reject)=>{readTimer=setTimeout(()=>reject(Error('Tempo de consulta excedido.')),ms)})])}
  finally{clearTimeout(readTimer)}
  const response=await send({op:'agenda',snapshot,meta:{clientVersion:VERSION,origin}})
  if(!response?.accepted||snapshot.coverage.reminder.state==='error')throw Error('O envio da leitura dos Lembretes não foi confirmado.')
  return {ok:true,version:VERSION,count:snapshot.coverage.reminder.count,partial:snapshot.truncated||snapshot.coverage.reminder.state!=='ok',...writes}
 }finally{syncing=false}
}
