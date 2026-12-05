import { Script, Widget } from 'scripting'
import { isEnabled, synchronize } from './bridge-client'
async function run(){
 if(!isEnabled()){Script.exit({ok:false,disabled:true,reason:'Ative a ponte de Lembretes no Calendar Timeline.'});return}
 let result:any
 try{result=await synchronize('intent');Widget.reloadAll()}catch(e:any){result={ok:false,error:String(e?.message??e)}}
 Script.exit(result)
}
run()
