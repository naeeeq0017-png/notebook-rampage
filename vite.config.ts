import {existsSync} from 'node:fs'
import {defineConfig} from "vite"
export default defineConfig({base:'./',define:{__BGM__:JSON.stringify(['normal','boss'].filter(id=>existsSync('public/audio/bgm-'+id+'.mp3')))},build:{target:'es2022'}})
