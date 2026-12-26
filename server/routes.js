import {Kitchen,recipeTemplate,terminal} from './kitchen.js'
import {converse} from './conversation.js'
import {timingSafeEqual} from 'node:crypto'
export function kitchenRoutes(api,key,k=new Kitchen()){
 const secret=Buffer.from(process.env.KITCHEN_PASSWORD||'')
 api.get('/screens',(req,res)=>res.json(k.screens()))
 api.post('/session',(req,res)=>{
   const table={'charpai_01':'01',seat_01:'02',seat_02:'02'}[req.body?.seat]
   if(!['01','02'].includes(table))return res.sendStatus(400)
   const s=k.open(table)
   const last=k.latest(table)
   res.json({active:last&&!terminal(last.status)?last.status:null,session:s.key,revision:0,tableId:table,mock:!key,stock:k.getKitchenAvailability()})
 })
 api.post('/end',(req,res)=>{
   k.sessions.delete(req.body?.session);res.sendStatus(204)
 })
 api.post('/turn',async(req,res)=>{
   const {session,revision,action,text,requestId}=req.body??{}
   const s=k.sessions.get(session)
   if(!s||Date.now()-s.time>1800000)return res.sendStatus(410)
   if(typeof requestId!=='string'||requestId.length>64||!requestId.length)return res.sendStatus(400)
   if(s.last?.requestId===requestId)return res.json(s.last)
   if(s.busy||s.revision!==revision||s.receipt)return res.sendStatus(409)
   if(action?typeof action.type!=='string'||text!=null:typeof text!=='string'||!text.trim()||text.length>800)return res.sendStatus(400)
   s.busy=true;s.time=Date.now()
   try{
     const result=await converse(k,s,{action,text,detected:req.body.detected},key?req.call:null)
     s.last={...result,requestId,revision:++s.revision,stock:k.getKitchenAvailability()}
     res.json(s.last)
   }finally{s.busy=false}
 })
 api.use('/staff',(req,res,next)=>{
   const token=Buffer.from(req.get('authorization')||'')
   const expected=Buffer.from('Bearer '+secret.toString())
   if(!secret.length||token.length!==expected.length||!timingSafeEqual(token,expected))return res.sendStatus(401)
   next()
 })
 api.get('/staff',(req,res)=>res.json({stock:k.getKitchenAvailability(),orders:k.orders.slice(-50).reverse(),tickets:k.tickets.filter(t=>!t.done).map(({key,...t})=>t),fields:Object.keys(recipeTemplate),workload:k.workload}))
 api.post('/staff',(req,res)=>{
   const {kind,id,patch,status}=req.body??{}
   try{
     if(kind==='stock')k.edit(id,patch)
     else if(kind==='order')k.progress(id,status)
     else if(kind==='ticket'){
       const ticket=k.tickets.find(t=>t.id===id)
       if(!ticket)throw Error('Missing request')
       ticket.done=true
     }else return res.sendStatus(400)
     res.sendStatus(204)
   }catch(e){res.status(409).json({error:e.message})}
 })
}
