import { agendaDate } from './bridge-agenda'

const scalar=(v:any)=>typeof v==='string'||typeof v==='number'?v:undefined
const nums=(v:any)=>Array.isArray(v)?v.filter(n=>typeof n==='number'&&Number.isFinite(n)):undefined
function rule(r:any){
 const date=r.recurrenceEnd?.endDate
 return {
  frequency:scalar(r.frequency),interval:scalar(r.interval),
  firstDayOfTheWeek:scalar(r.firstDayOfTheWeek),
  daysOfTheWeek:Array.isArray(r.daysOfTheWeek)?r.daysOfTheWeek.map((d:any)=>typeof d==='string'?d:{weekday:scalar(d.weekday),weekNumber:scalar(d.weekNumber)}):undefined,
  daysOfTheMonth:nums(r.daysOfTheMonth),daysOfTheYear:nums(r.daysOfTheYear),
  weeksOfTheYear:nums(r.weeksOfTheYear),monthsOfTheYear:nums(r.monthsOfTheYear),setPositions:nums(r.setPositions),
  endDate:date&&Number.isFinite(+new Date(date))?new Date(date).toISOString():undefined,
  occurrenceCount:scalar(r.recurrenceEnd?.occurrenceCount)
 }
}
export async function inventory(read:()=>Promise<any[]>=()=>Reminder.getAll()){
 const raw=await read()
 if(!Array.isArray(raw))throw Error('A leitura dos Lembretes não foi confirmada.')
 const capturedAt=new Date().toISOString(),timeZone=Intl.DateTimeFormat().resolvedOptions().timeZone
 const items=raw.filter(n=>n.isCompleted===false).map(n=>{
  const components=n.dueDateComponents
  const due=components?.hour!=null&&components?.minute!=null&&components.date&&Number.isFinite(+new Date(components.date))
   ?new Date(components.date).toISOString():agendaDate(components)
  let rules:any[]=[]
  try{if(Array.isArray(n.recurrenceRules))rules=n.recurrenceRules.map(rule)}catch{}
  return {title:n.title??'(sem título)',list:n.calendar?.title??'(sem lista)',due,recurring:n.hasRecurrenceRules===true||rules.length>0,rules}
 }).sort((a,b)=>a.list.localeCompare(b.list,'pt-BR')||(a.due??'9999').localeCompare(b.due??'9999')||a.title.localeCompare(b.title,'pt-BR'))
 return {capturedAt,timeZone,items}
}
export function pages(data:Awaited<ReturnType<typeof inventory>>,max=11000){
 const groups:any[][]=[[]]
 let bytes=0
 for(const item of data.items){
  const n=JSON.stringify(item).length
  if(bytes+n>max&&groups[groups.length-1].length){groups.push([]);bytes=0}
  groups[groups.length-1].push(item);bytes+=n+2
 }
 return groups.map((items,i)=>JSON.stringify({tipo:'Lembretes Apple pendentes',capturedAt:data.capturedAt,timeZone:data.timeZone,parte:i+1,partes:groups.length,total:data.items.length,items}))
}
