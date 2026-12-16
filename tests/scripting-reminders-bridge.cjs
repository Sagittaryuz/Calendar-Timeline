const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),{buildSync}=require('esbuild')
const dir=path.resolve('scripting/scripts/Calendar Timeline Scripting')
function bundle(file,extra={}){
 const m={exports:{}}
 const r=buildSync({entryPoints:[path.join(dir,file)],bundle:true,write:false,format:'cjs',platform:'neutral',external:['scripting'],metafile:true,jsxFactory:'createElement'})
 vm.runInNewContext(r.outputFiles[0].text,{module:m,exports:m.exports,Date,setTimeout,clearTimeout,...extra})
 return m.exports
}
;(async()=>{
 const map=new Map(),trace=[], rows=[],created=new Date().toISOString(), list={identifier:'list',title:'Lembretes',type:'local',allowsContentModifications:true}
 const storage={get:k=>map.get(k),set:(k,v)=>{map.set(k,v);return true},remove:k=>map.delete(k)}
 let n=0
 class Reminder{
  static async getAll(){return rows}
  constructor(){this.identifier='r'+(++n);this.hasRecurrenceRules=false;this.hasAttendees=false;this.dueDateComponents=null}
  async save(){trace.push(this.identifier);if(!rows.includes(this))rows.push(this)}
 }
 const fixture={Storage:storage,Calendar:{forReminders:async()=>[list],forEvents:()=>{throw Error('no calendar enumeration')}},CalendarEvent:()=>{throw Error('no event access')},Reminder,DateComponents:class{constructor(c){Object.assign(this,c)}}}
 const {syncQueue,allowed}=bundle('bridge-client.ts',fixture)
 const c={id:'new',kind:'reminder',action:'create',calendarId:list.identifier,createdAt:created,leaseUntil:new Date(Date.now()+60000).toISOString(),leaseToken:'lease',payload:{title:'Fixture',due:'2026-12-07'}}
 const old={...c,id:'old',createdAt:'2026-10-28T09:31:27Z'}
 const event={...c,id:'event',kind:'event'}
 const unknown={...c,id:'unknown',createdAt:undefined,leaseToken:''}
 const oldEnvelope={...c,id:'envelope',createdAt:undefined}
 assert(allowed(c));assert(!allowed(old));assert(!allowed(event));assert(!allowed(unknown));assert(allowed(oldEnvelope));assert(!allowed({...oldEnvelope,leaseUntil:new Date(Date.now()+61*60*1000).toISOString()}))
 const sent=[]
 const first=await syncQueue(async body=>{sent.push(body);return body.op==='real-sync'?{commands:[old,event,unknown,c],pendingCount:4}:{}},()=>15000,'one')
 assert.equal(first.applied,1);assert.equal(first.skipped,3);assert.equal(trace.length,1);assert.equal(sent[0].state.calendars.length,1);assert(sent[0].state.calendars.every(x=>x.kind==='reminder'));assert.equal(sent[1].item.due,'2026-12-07')
 await syncQueue(async body=>body.op==='real-sync'?{commands:[c]}:{},()=>15000,'one');assert.equal(trace.length,1)
 const bad={...c,id:'bad',payload:{title:'Simulated failed native save',due:'2026-12-08'}}
 const good={...c,id:'good',payload:{title:'Independent fixture',due:'2026-12-09'}}
 const save=Reminder.prototype.save
 Reminder.prototype.save=async function(){if(this.title===bad.payload.title)throw Error('Sensitive fixture text must not be uploaded');return save.call(this)}
 const failedBatch=[]
 await syncQueue(async body=>{failedBatch.push(body);return body.op==='real-sync'?{commands:[bad,good],pendingCount:2}:{}},()=>15000,'one')
 assert.equal(failedBatch[1].commandId,'bad');assert.equal(failedBatch[1].status,'failed');assert(!failedBatch[1].error.includes('Sensitive fixture'))
 assert.equal(failedBatch[2].commandId,'good');assert.equal(failedBatch[2].status,'applied')
 rows.splice(rows.findIndex(x=>x.title===good.payload.title),1)
 const snapshot=await bundle('bridge-agenda.ts',fixture).collectAgenda(new Date(2026,11,5,10))
 assert.equal(snapshot.items.length,1);assert.equal(snapshot.items[0].kind,'reminder');assert.equal(snapshot.coverage.event.count,0);assert(!('notes' in snapshot.items[0]))
 for(const file of ['app_intents.tsx','widget-refresh.ts']){
  const r=buildSync({entryPoints:[path.join(dir,file)],bundle:true,write:false,format:'cjs',platform:'neutral',external:['scripting'],metafile:true,jsxFactory:'createElement'})
  assert(!Object.keys(r.metafile.inputs).some(x=>/bridge-(panel|client|real)/.test(x)));assert(!r.outputFiles[0].text.includes('/api/device'))
 }
 console.log('PASS: reminder-only native reads and writes, replay-safe creation, no old/unknown/event writes or network in routing helpers.')
})().catch(e=>{console.error(e);process.exitCode=1})
