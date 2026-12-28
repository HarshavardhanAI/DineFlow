import {Kitchen,terminal} from '../domain/kitchen.js'
import {converse} from '../conversation.js'
import {staffRoutes} from './staff.js'
export function kitchenRoutes(api,key,k=new Kitchen()){
 staffRoutes(api,k)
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
   const trace=req.startTrace?.(s.tableId,text??action.type)
   s.busy=true;s.time=Date.now()
   try{
     const result=await converse(k,s,{action,text,detected:req.body.detected},key?req.call:null,trace)
     trace?.('Waiter reply · '+result.language,result.reply)
     s.last={...result,requestId,revision:++s.revision,stock:k.getKitchenAvailability()}
     res.json(s.last)
   }catch(error){
     trace?.('Turn failed',/^Sarvam [0-9]+$/.test(error.message)?error.message:'Request interrupted or unavailable')
     throw error
   }finally{s.busy=false}
 })
}
