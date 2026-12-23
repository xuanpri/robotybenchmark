import http from 'node:http'
import {readFile} from 'node:fs/promises'
import {resolve,extname} from 'node:path'
import {root} from './browser.mjs'
const mime={'.html':'text/html','.png':'image/png','.jpg':'image/jpeg','.webm':'video/webm','.mp4':'video/mp4','.md':'text/plain; charset=utf-8','.pdf':'application/pdf','.otf':'font/otf','.txt':'text/plain; charset=utf-8','.json':'application/json'}
const port=Number(process.env.PORT??8138)
http.createServer(async(req,res)=>{
 try{
  const path=decodeURIComponent(new URL(req.url,'http://localhost').pathname)
  const file=resolve(root,'.'+(path==='/'?'/gallery.html':path))
  if(!file.startsWith(root)||!Object.hasOwn(mime,extname(file)))throw Error()
  const bytes=await readFile(file)
  res.writeHead(200,{'Content-Type':mime[extname(file)],'Content-Length':bytes.length});res.end(bytes)
 }catch{res.writeHead(404);res.end()}
}).listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port))
