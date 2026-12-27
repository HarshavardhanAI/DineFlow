import {recipeTemplate} from '../domain/kitchen.js'
import {timingSafeEqual} from 'node:crypto'
export function staffRoutes(api,k){
 const secret=Buffer.from(process.env.KITCHEN_PASSWORD||'')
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
