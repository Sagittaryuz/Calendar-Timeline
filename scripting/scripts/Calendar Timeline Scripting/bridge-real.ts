import { EXTRA_FIELDS, hasExtras, normalizeDetails, normalizeExtras, patchedDetails, detailsKey } from './bridge-fields'
import { agendaDate } from './bridge-agenda'
function write(key:string,value:any){if(!Storage.set(key,value))throw Error('Não foi possível guardar o diário de escrita.')}
export function writeRevision(i:any){return JSON.stringify([i.kind,i.id,i.calendarId,i.title,i.due,i.completed])}
export function projectReal(kind:string,n:any,includeDetails=false){
 const i:any={kind,id:n.identifier,title:n.title,calendarId:n.calendar?.identifier,calendarTitle:n.calendar?.title??'',calendarType:n.calendar?.type??'unknown',writeAccess:{writable:n.calendar?.allowsContentModifications===true,recurring:typeof n.hasRecurrenceRules==='boolean'?n.hasRecurrenceRules:null,participants:typeof n.hasAttendees==='boolean'?n.hasAttendees:null}}
 i.due=agendaDate(n.dueDateComponents);i.completed=!!n.isCompleted
 if(includeDetails){i.details=projectDetails(kind,n);i.detailsRevision=detailRevision(kind,i.details)}
 return i
}
function markers(notes:any){return String(notes??'').split('\n').filter(line=>/^ct-bridge-(real|command):[a-zA-Z0-9-]+$/.test(line))}
function visibleNotes(notes:any){return String(notes??'').replace(/\r\n?/g,'\n').split('\n').filter(line=>!/^ct-bridge-(real|command):[a-zA-Z0-9-]+$/.test(line)).join('\n')||null}
function nativeLocation(v:any){if(!v)return null;if(!v.geoLocation)throw Error('Localização nativa sem coordenadas; leitura detalhada não confirmada.');return {title:v.title??null,latitude:v.geoLocation.latitude,longitude:v.geoLocation.longitude,radius:v.radius}}
function projectDetails(kind:string,n:any){
 const alarms=(n.alarms??[]).map((a:any)=>({absoluteDate:a.absoluteDate?new Date(a.absoluteDate).toISOString():null,relativeOffset:a.absoluteDate?0:a.relativeOffset??0,location:nativeLocation(a.structuredLocation),proximity:a.proximity??'none'}))
 return normalizeDetails(kind==='event'?{notes:visibleNotes(n.notes),alarms,location:n.location??null,url:n.url??null,structuredLocation:nativeLocation(n.structuredLocation)}:{notes:visibleNotes(n.notes),alarms,priority:n.priority??0},kind)
}
function detailRevision(kind:string,details:any){const data=Data.fromString(detailsKey(details,kind));if(!data)throw Error('Não foi possível calcular a revisão dos detalhes.');return 'sha256:'+Crypto.sha256(data).toHexString().toLowerCase()}
function toNativeLocation(v:any){return v?{title:v.title,geoLocation:{latitude:v.latitude,longitude:v.longitude},radius:v.radius}:null}
function applyDetails(c:any,n:any){
 const before=projectDetails(c.kind,n),after=patchedDetails(before,c.payload,c.kind),p=c.payload
 if('notes'in p){const internal=markers(n.notes);n.notes=[after.notes,...internal].filter(x=>x!==null&&x!=='').join('\n')||null}
 for(const key of ['location','url','priority'])if(key in p)n[key]=after[key]
 if('structuredLocation'in p)n.structuredLocation=toNativeLocation(after.structuredLocation)
 if('alarms'in p){
  for(const alarm of [...(n.alarms??[])])n.removAlarm(alarm)
  for(const spec of after.alarms){
   const alarm=spec.absoluteDate?EventAlarm.fromAbsoluteDate(new Date(spec.absoluteDate)):EventAlarm.fromRelativeOffset(spec.relativeOffset)
   alarm.structuredLocation=toNativeLocation(spec.location);alarm.proximity=spec.proximity as any;n.addAlarm(alarm)
  }
 }
}
function assertWritable(n:any,kind:string){
 if(!n||!n.calendar?.allowsContentModifications||(typeof n.hasRecurrenceRules!=='boolean'||kind==='event'&&n.hasRecurrenceRules)||n.hasAttendees!==false||['birthday','subscription'].includes(n.calendar.type))throw Error('Item indisponível, somente leitura, recorrente ou com participantes; nenhuma alteração foi autorizada nesse formato.')
}
export async function realCapabilities(version:string){
 const lists=await Calendar.forReminders()
 return {protocol:2,clientVersion:version,at:new Date().toISOString(),features:['recurring-reminders-v1'],calendars:lists.map(c=>({kind:'reminder',id:c.identifier,title:c.title??'Sem título',writable:c.allowsContentModifications===true&&!['birthday','subscription'].includes(c.type)}))}
}
async function calendarFor(c:any){
 const lists=await Calendar.forReminders()
 const id=c.calendarId??c.baseline?.calendarId
 const found=lists.find(x=>x.identifier===id)
 if(!found||(c.action!=='read'&&(!found.allowsContentModifications||['birthday','subscription'].includes(found.type))))throw Error('Destino não gravável ou não encontrado no iPhone.')
 return found
}
async function nativeRows(c:any){
 const calendar=await calendarFor(c)
 return Reminder.getAll([calendar])
}
export async function readReal(c:any,id:string){
 const rows=(await nativeRows(c)).filter(n=>n.identifier===id)
 if(!rows.length)return null
 if(rows.some(n=>writeRevision(projectReal(c.kind,n))!==writeRevision(projectReal(c.kind,rows[0]))||(c.detailsProtocol===1&&projectReal(c.kind,n,true).detailsRevision!==projectReal(c.kind,rows[0],true).detailsRevision)))throw Error('Mais de uma ocorrência ou leituras diferentes; sincronize antes de editar.')
 return rows[0]
}
function matches(c:any,i:any){
 const expected={...(c.baseline??{}),...c.payload}
 if(c.action==='complete')expected.completed=true
 if(c.action==='reopen')expected.completed=false
 if(c.action==='create'&&c.kind==='reminder'){expected.due??=null;expected.completed=false}
 const core=(c.kind==='event'?['title','start','end','isAllDay']:['title','due','completed']).every(k=>expected[k]===undefined||expected[k]===i[k])
 if(!core)return false
 if(c.detailsProtocol!==1)return true
 if(!i.details)return false
 if(c.action==='create')return Object.entries(normalizeExtras(Object.fromEntries(Object.entries(c.payload).filter(([k])=>EXTRA_FIELDS.includes(k))),c.kind)).filter(([k])=>k!=='notesMode').every(([k,v])=>JSON.stringify(i.details[k])===JSON.stringify(v))
 return detailsKey(i.details,c.kind)===detailsKey(patchedDetails(c.baseline.details,c.payload,c.kind),c.kind)
}
function validate(c:any){
 if(!c||typeof c.id!=='string'||c.kind!=='reminder'||!['create','update','complete','reopen','read'].includes(c.action))throw Error('Somente comandos de Lembretes são permitidos.')
 if(!c.payload||Object.keys(c.payload).some(k=>!['title','due','notes','notesMode','priority','alarms'].includes(k)))throw Error('Campo fora do escopo de escrita')
 if((hasExtras(c.payload)||c.action==='read')&&c.detailsProtocol!==1)throw Error('Cliente sem protocolo de detalhes')
 if(c.action!=='create'&&c.action!=='read'&&c.detailsProtocol===1&&(!c.baseline?.details||c.expectedDetailsRevision!==c.baseline.detailsRevision))throw Error('Revisão dos detalhes ausente')
 if(c.action!=='create'&&(!c.baseline||c.itemId!==c.baseline.id||c.kind!==c.baseline.kind||writeRevision(c.baseline)!==c.expectedRevision))throw Error('Identificador ou revisão inválidos')
}
export async function executeReal(c:any){
 validate(c)
 const key='real-journal:'+c.id,journal=Storage.get<any>(key)
 let n:any,isNew=false
 if(c.action==='create'){
  n=journal?.nativeId?await readReal(c,journal.nativeId):null
  if(journal?.nativeId&&!n)return {status:'conflict',error:'A criação registrada não foi encontrada no intervalo; nenhuma nova cópia foi criada.'}
  if(!n){const found=(await nativeRows(c)).filter(x=>x.notes?.split('\n').includes('ct-bridge-real:'+c.id));if(found.length>1)return {status:'conflict',error:'Criação duplicada encontrada; confira no iPhone.'};n=found[0]}
  if(!n){
   // Deduplicate a pending reminder created natively or through a separate command.
   const title=(x:any)=>String(x??'').normalize('NFC').trim().replace(/\s+/g,' ').toLocaleLowerCase('pt-BR')
   const duplicates=(await nativeRows(c)).filter(x=>x.isCompleted!==true&&title(x.title)===title(c.payload.title))
   if(duplicates.length)return {status:'conflict',error:'Já existe um lembrete pendente com este título. Nenhuma cópia foi criada.'}
   const calendar=await calendarFor(c)
   write(key,{state:'started',calendarId:calendar.identifier})
   n=new Reminder();n.calendar=calendar
   n.notes='ct-bridge-real:'+c.id;isNew=true
  }
 }else n=await readReal(c,c.itemId)
 if(!n)return {status:'conflict',error:'Item não encontrado no iPhone; nenhuma recriação foi feita.'}
 if(c.action==='read'){
  if(writeRevision(projectReal(c.kind,n))!==c.expectedRevision)return {status:'conflict',error:'O item mudou antes da leitura detalhada; sincronize a agenda.'}
  try{return {status:'applied',item:projectReal(c.kind,n,true)}}catch{return {status:'failed',error:'Detalhes nativos fora do formato suportado; nenhum campo foi alterado.'}}
 }
 if(!isNew){
  try{assertWritable(n,c.kind)}catch{return {status:'conflict',error:'O item não permite esta alteração.'}}
  const current=projectReal(c.kind,n,c.detailsProtocol===1)
  if(journal&&matches(c,current)){write(key,{state:'applied',nativeId:n.identifier});return {status:'applied',item:current}}
  if(journal?.state==='written'||journal?.state==='applied')return {status:'conflict',error:'A grava��o anterior n�o corresponde � releitura; nenhuma segunda grava��o foi executada.'}
  if(c.action==='create'||writeRevision(current)!==c.expectedRevision||(c.detailsProtocol===1&&current.detailsRevision!==c.expectedDetailsRevision))return {status:'conflict',error:'O item mudou desde a captura; consulte a nova revisão.'}
  // Requery through the same range API as the real agenda before writing.
  n=await readReal(c,c.itemId)
  if(!n||writeRevision(projectReal(c.kind,n))!==c.expectedRevision||(c.detailsProtocol===1&&projectReal(c.kind,n,true).detailsRevision!==c.expectedDetailsRevision))return {status:'conflict',error:'Leitura mudou antes da gravação.'}
  assertWritable(n,c.kind)
 }
 write(key,{state:'started',nativeId:n.identifier??null})
 const p=c.payload
 if(p.title!==undefined)n.title=p.title
 {
  if('due'in p){if(p.due===null)n.dueDateComponents=null;else if(p.due.length===10){const [year,month,day]=p.due.split('-').map(Number);n.dueDateComponents=new DateComponents({year,month,day})}else n.dueDateComponents=DateComponents.fromDate(new Date(p.due))}
  if(c.action==='complete')n.isCompleted=true
  if(c.action==='reopen'||c.action==='create')n.isCompleted=false
 }
 if(c.detailsProtocol===1)applyDetails(c,n)
 await n.save()
 if(!n.identifier)throw Error('A gravação não retornou identificador; aguarde a recuperação da fila.')
 write(key,{state:'written',nativeId:n.identifier})
 const reread=await readReal(c,n.identifier);assertWritable(reread,c.kind)
 const item=projectReal(c.kind,reread,c.detailsProtocol===1)
 if(!matches(c,item))throw Error('A releitura ainda não confirmou a alteração; nenhuma nova gravação será iniciada.')
 write(key,{state:'applied',nativeId:n.identifier})
 return {status:'applied',item}
}
