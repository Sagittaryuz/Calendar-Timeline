import { Button, Text, VStack, useState } from 'scripting'
import { inventory, pages } from './reminder-inventory'
export function ReminderInventory(){
 const [parts,setParts]=useState<string[]>([]),[status,setStatus]=useState(''),[busy,setBusy]=useState(false)
 return <VStack spacing={8}>
  <Button title={busy?'Lendo no iPhone…':'Copiar todos os lembretes pendentes'} action={async()=>{
   if(busy)return
   setBusy(true);setParts([])
   try{
    const data=await inventory(),list=pages(data)
    await Pasteboard.setString(list[0]);setParts(list)
    setStatus(data.items.length+' pendentes. '+(list.length===1?'Lista copiada; cole no chat.':'Parte 1 copiada. Cole-a no chat e copie as próximas aqui.'))
   }catch{setStatus('Não consegui ler e copiar os Lembretes. Confira a permissão no iPhone.')}
   finally{setBusy(false)}
  }}/>
  {parts.length>1?parts.map((v,i)=><Button key={i} title={'Copiar parte '+(i+1)+' de '+parts.length} action={async()=>{await Pasteboard.setString(v);setStatus('Parte '+(i+1)+' copiada. Cole no chat.')}}/>):null}
  {status?<Text>{status}</Text>:null}
 </VStack>
}
