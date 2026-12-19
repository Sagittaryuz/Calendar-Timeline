import { Navigation, NavigationStack, Link, ScrollView, VStack, Text, Script, Widget, useEffect, useState } from 'scripting'
import { calendarTodayURL, refreshFromWidget } from './widget-refresh'
import { loadModel } from './model'
import { VERSION, failureDetails } from './diagnostics'

async function main(){
  try{
    if(Script.queryParameters.refresh==='1'){
      await refreshFromWidget({
        today:new Date(),target:Script.queryParameters.target,
        budgetMS:2300,
        prepare:(isCurrent:()=>boolean)=>loadModel({background:true,prepareOnly:true,shouldPersist:isCurrent}),
        reload:()=>Widget.reloadAll(),open:(url:string)=>Safari.openURL(url),
        failed:()=>Storage.set('widget-tap-diagnostic',{at:Date.now(),state:'refresh-failed-or-timeout'})
      })
      return
    }
    const group=String(Script.queryParameters.reminderGroup??'')
    await Navigation.present(/^(academia|financeiro|lista-[0-9a-f]{1,8}):\d{4}-\d{2}-\d{2}$/.test(group)?<ReminderGroupScreen group={group}/>:<Screen/>)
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
function ReminderGroupScreen({group}:{group:string}){
  const [data,setData]=useState<any>(null),[error,setError]=useState('')
  const [category,day]=group.split(':'), title=category==='academia'?'Academia · FVS e PPC':category==='financeiro'?'Financeiro':'Lembretes'
  const [year,month,date]=day.split('-').map(Number)
  const targetDate=new Date(year,month-1,date,12)
  useEffect(()=>{
    let active=true
    void (async()=>{
      try{
        const model=await loadModel({prepareOnly:true})
        const current=model.reminderGroups.find((g:any)=>g.key===group)
        const local=model.sourceStatus?.schedule?.reminder!==false
        if(active)setData({current,local})
      }catch(e){if(active)setError(failureDetails(e))}
    })()
    return ()=>{active=false}
  },[group])
  const items=data?.current?.items??[]
  return <NavigationStack><ScrollView><VStack spacing={12} padding={16} navigationTitle={data?.current?.title??title}>
    <Text>{error||(!data?'Consultando os Lembretes do iPhone…':
      !data.local?'Não consegui confirmar o acesso para atualizar este grupo.':
      !items.length?'Este grupo mudou. Confira a lista atual no app Lembretes.':
      items.length+' pendências')}</Text>
    {data?.local&&items.map((item:any,index:number)=><VStack key={index} spacing={3}>
      <Text>{item.title}</Text>
      <Text>{[item.list,item.overdue?'Atrasado desde '+item.dueDay.split('-').reverse().join('/'):''].filter(Boolean).join(' · ')}</Text>
    </VStack>)}
    <Link url={calendarTodayURL(targetDate)}><Text>Abrir no Calendário Apple</Text></Link>
  </VStack></ScrollView></NavigationStack>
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
      <Text>O widget consulta o Calendário e os Lembretes no próprio iPhone.</Text>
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
