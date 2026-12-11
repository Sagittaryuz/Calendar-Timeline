import { Widget } from 'scripting'
import { Preview } from './preview'
const {width,height}=Widget.displaySize
Widget.present(<Preview width={width} height={height} />)
