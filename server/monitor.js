import express from 'express'

export function monitor(){
 const app=express.Router(),turns=[]
 let nextId=0
 app.use((req,res,next)=>{
   if(!['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress)||
      !['127.0.0.1','localhost','[::1]'].includes(req.hostname)||
      ![undefined,'none','same-origin'].includes(req.get('sec-fetch-site'))||
      (req.get('origin')&&req.get('origin')!=='http://'+req.get('host')))return next()
   res.set('Cache-Control','no-store')
   req.startTrace=(table,query)=>{
     const turn={id:++nextId,table,query,start:Date.now(),events:[]}
     turns.unshift(turn)
     if(turns.length>40)turns.pop()
     return (event,data)=>turn.events.push({event,data,ms:Date.now()-turn.start})
   }
   next()
 })
 app.get('/monitor/turns',(req,res)=>req.startTrace?res.json(turns):res.sendStatus(403))
 app.get('/monitor',(req,res)=>req.startTrace?res.type('html').send(page):res.sendStatus(403))
 return app
}

const page=`<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1">
<title>DineFlow · Waiter trace</title>
<style>
body{margin:32px auto;max-width:900px;padding:0 18px;background:#f2f6f5;color:#16343b;font:16px/1.5 system-ui}
header{color:#076d5a;font-weight:700;letter-spacing:2px;font-size:13px}h1{margin:4px 0}article{margin:18px 0;padding:20px 24px;border-radius:16px;background:white;border:1px solid #dce6e1}
h2{font-size:21px;margin:6px 0 14px}small{color:#516576}b,summary{color:#146958}
summary{cursor:pointer}p{margin:8px 0;white-space:pre-wrap}pre{white-space:pre-wrap;background:#f5f6fa;padding:12px;max-height:320px;overflow:auto}
article{overflow-wrap:anywhere}section{border-top:1px solid #eee;padding:9px 0}#status{color:#6852ac}
</style>
<header>DINEFLOW &nbsp; / &nbsp; LOCAL DEBUG</header><h1>Waiter conversations</h1>
<div id=status>Connecting…</div><main></main>
<script>
const main=document.querySelector('main'),statusLine=document.querySelector('#status')
let last=''
function add(parent,tag,text){
 const el=document.createElement(tag)
 el.textContent=text
 parent.append(el)
 return el
}
async function poll(){
 try{
   const res=await fetch('/monitor/turns',{cache:'no-store'})
   if(!res.ok)throw Error()
   const turns=await res.json()
   statusLine.textContent=turns.length?'Live · Newest first · Last 40 turns in memory':'Live · Waiting for a diner query'
   const key=JSON.stringify(turns.map(t=>[t.start,t.events.length]))
   if(key===last)return
   last=key
   const open=new Set([...document.querySelectorAll('details[open]')].map(el=>el.id))
   main.replaceChildren()
   for(const t of turns){
     const box=add(main,'article','')
     add(box,'small','#'+t.id+'   ·   Table '+t.table+'   ·   '+new Date(t.start).toLocaleTimeString())
     add(box,'h2',t.query)
     for(const [i,e] of t.events.entries()){
       const row=add(box,'section','')
       const label=(e.ms/1000).toFixed(2)+'s   ·   '+e.event
       if(typeof e.data==='object'&&e.data){
         const detail=add(row,'details','')
         detail.id='row'+t.id+'-'+i
         detail.open=open.has(detail.id)
         add(detail,'summary',label)
         add(detail,'pre',JSON.stringify(e.data,null,2))
       }else{
         add(row,'b',label)
         if(e.data)add(row,'p',e.data)
       }
     }
   }
 }catch{statusLine.textContent='Disconnected · Retrying…'}
 finally{setTimeout(poll,1000)}
}
poll()
</script>`
