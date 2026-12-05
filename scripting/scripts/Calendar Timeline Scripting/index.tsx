import { Navigation, NavigationStack, ScrollView, VStack, Text, Script, Widget, useEffect, useState } from 'scripting'
import { refreshFromWidget } from './widget-refresh'
import { loadModel } from './model'
import { VERSION, failureDetails } from './diagnostics'
import { RemindersBridge } from './bridge-panel'
import { ReminderInventory } from './reminder-inventory-panel'
import { syncOnRefresh } from './bridge-auto'

async function main(){
  try{
    if(Script.queryParameters.refresh==='1'){
      await refreshFromWidget({
        today:new Date(),target:Script.queryParameters.target,
        budgetMS:2300,
        prepare:(isCurrent:()=>boolean)=>Promise.all([loadModel({background:true,prepareOnly:true,shouldPersist:isCurrent}),syncOnRefresh('widget-touch',2100)]),
        reload:()=>Widget.reloadAll(),open:(url:string)=>Safari.openURL(url),
        failed:()=>Storage.set('widget-tap-diagnostic',{at:Date.now(),state:'refresh-failed-or-timeout'})
      })
      return
    }
    await Navigation.present(<Screen/>)
  }catch(error){
    const detail=failureDetails(error)
    await Navigation.present(<NavigationStack><ScrollView><VStack spacing={12} padding={16} navigationTitle="Diagnóstico Calendar Timeline">
      <Text>Falha ao preparar a timeline. Este erro não confirma falta de permissão.</Text>
      <Text>{detail}</Text>
      <Text>Envie uma captura desta tela para identificar a causa. O diagnóstico fica somente no aparelho.</Text>
    </VStack></ScrollView></NavigationStack>)
  }
  finally{Script.exit()}
}
function Screen(){
  const [model,setModel]=useState<any>(null),[error,setError]=useState('')
  useEffect(()=>{
    let active=true
    void (async()=>{
      try{
        const next=await loadModel({prepareOnly:true})
        Widget.reloadAll()
        if(active)setModel(next)
      }catch(error){if(active)setError(failureDetails(error))}
    })()
    return ()=>{active=false}
  },[])
  return <NavigationStack><ScrollView><VStack spacing={12} padding={16} navigationTitle="Calendar Timeline">
      <Text>{error||(!model?'Consultando agenda e preparando os dados…':'Dados locais preparados.')}</Text>
      <Text>O calendário continua local no widget e usa a integração oficial no ChatGPT. Só os Lembretes são compartilhados pela ponte privada quando ativada.</Text>
      <RemindersBridge/>
      <ReminderInventory/>
      <Text>Versão de teste para Scripting · {VERSION}</Text>
      <Text>Preparação local: {Storage.get<any>('render-diagnostic')?.elapsedMS??'—'} ms. Isso não mede o desenho final na Tela de Início.</Text>
      <Text>Motor original: {model?.version??'—'}. Dia: {model?.focusDate??'—'}.</Text>
      <Text>Avisos de desenho: {JSON.stringify(Storage.get('raster-warnings'))}. Se houver avisos, partes do efeito visual foram omitidas; a reprodução visual precisa de conferência.</Text>
      <Text>Calendário: {!model?'aguardando consulta':model.sourceStatus.schedule?.event===false?'acesso não confirmado':'consultado'}. Lembretes: {!model?'aguardando consulta':model.sourceStatus.schedule?.reminder===false?'acesso não confirmado':'consultado'}.</Text>
      <Text>A faixa dos dias acompanha a timeline. A timeline acompanha o horário atual em cada atualização permitida pelo iOS. Os quadros não selecionam outro dia.</Text>
      <Text>Eventos e lembretes são consultados novamente a cada execução. A atualização automática é solicitada após 1 minuto, sujeita ao iOS.</Text>
      <Text>Acima da linha solar, o toque abre o Weathergraph quando instalado. Abaixo, atualiza a agenda local e abre o Calendário na data de hoje quando o iOS aceita a navegação por data.</Text>
      <Text>Esta versão ainda exige conferência visual e teste dos toques na Tela de Início.</Text>
      <Text>Último diagnóstico do Canvas: {JSON.stringify(Storage.get('canvas-diagnostic'))??'sem registro'}. A primeira camada concluída não comprova o desenho inteiro.</Text>
      <Text>Último diagnóstico do widget: {Storage.get<any>('widget-diagnostic')?.error??Storage.get<any>('widget-diagnostic')?.phase??'sem registro'}.</Text>
    </VStack></ScrollView></NavigationStack>
}

main()
