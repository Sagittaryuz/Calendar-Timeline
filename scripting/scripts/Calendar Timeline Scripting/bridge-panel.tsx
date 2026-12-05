import { Button, Text, VStack, Widget, useEffect, useState } from 'scripting'
import { configuration, configure, isEnabled, setEnabled, synchronize } from './bridge-client'
export function RemindersBridge(){
 const [enabled,setActive]=useState(isEnabled()),[busy,setBusy]=useState(false),[status,setStatus]=useState('')
 useEffect(()=>{
  if(!isEnabled())return
  let mounted=true
  setBusy(true)
  void synchronize('app-open').then(result=>{
   if(mounted)setStatus(result.count+' lembretes consultados nesta abertura.'+(result.skipped?' Alguns comandos não foram executados.':''))
  },()=>{if(mounted)setStatus('Não foi possível sincronizar nesta abertura. Você pode tentar novamente.')}
  ).finally(()=>{if(mounted)setBusy(false)})
  return ()=>{mounted=false}
 },[])
 return <VStack spacing={8}>
  <Button title={busy?'Sincronizando…':enabled?'Sincronizar Lembretes':'Ativar ponte de Lembretes'} action={async()=>{
   if(busy)return
   setBusy(true)
   try{
    if(!isEnabled()&&!await Dialog.confirm({title:'Conectar só os Lembretes',message:'A ponte privada compartilha título, lista, vencimento e conclusão de lembretes datados desta semana e da próxima, e aplica pedidos do ChatGPT aos Lembretes. Nenhum evento do Calendário sai do aparelho pela ponte.',confirmLabel:'Ativar',cancelLabel:'Cancelar'}))return
    if(!configuration()){
     const raw=await Dialog.prompt({title:'Parear Lembretes',message:'Cole a configuração privada gerada no painel da ponte. Não envie a configuração pelo chat.',obscureText:true,confirmLabel:'Parear'})
     if(!raw)return
     configure(raw)
    }
    setEnabled(true);setActive(true);setStatus('Sincronizando Lembretes…')
    const result=await synchronize()
    Widget.reloadAll()
    setStatus((result.partial?'Leitura parcial. ':'')+result.count+' lembretes consultados. '+result.applied+' comandos confirmados no iPhone.'+(result.skipped?' Comandos antigos ou não verificáveis não foram executados.':''))
   }catch(e:any){setStatus(String(e?.message??'Sincronização não confirmada.'))}
   finally{setBusy(false)}
  }}/>
  {enabled?<Button title="Pausar ponte" action={()=>{if(!busy){setEnabled(false);setActive(false);setStatus('Ponte pausada; seus lembretes foram preservados.')}}}/>:null}
  {status?<Text>{status}</Text>:null}
 </VStack>
}
