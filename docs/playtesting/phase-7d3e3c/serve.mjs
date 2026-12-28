import {createServer} from 'vite'
const server=await createServer({server:{watch:null,hmr:false,host:'127.0.0.1',port:5174,strictPort:true}})
if(server.config.server.watch!==null||server.config.server.hmr!==false)throw Error('Wrong review configuration')
await server.listen()
console.log(process.pid,Object.keys(server.watcher.getWatched()).length,server.config.server.watch,server.config.server.hmr)
server.printUrls()
