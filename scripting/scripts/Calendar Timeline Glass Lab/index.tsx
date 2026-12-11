import { Navigation, NavigationStack, VStack, Text, Script } from 'scripting'
import { Preview } from './preview'
async function main(){try{await Navigation.present(<NavigationStack><VStack spacing={12} padding={12} navigationTitle="Glass Lab"><Text>Mesmo fundo: sem e com refração. Prévia experimental; riscos podem aparecer nas bordas.</Text><Preview width={350} height={164}/></VStack></NavigationStack>)}finally{Script.exit()}}
main()
