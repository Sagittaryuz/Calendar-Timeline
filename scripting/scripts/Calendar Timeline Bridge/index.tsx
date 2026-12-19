import { Navigation, NavigationStack, Script, Text, VStack } from 'scripting'

async function main(){
  await Navigation.present(<NavigationStack><VStack spacing={12} padding={16} navigationTitle="Calendar Timeline Bridge">
    <Text>A ponte privada foi desativada.</Text>
    <Text>O Calendar Timeline consulta seus lembretes diretamente no iPhone.</Text>
  </VStack></NavigationStack>)
}

main().finally(()=>Script.exit())
