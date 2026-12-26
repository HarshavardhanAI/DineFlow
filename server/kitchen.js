import {sensory} from './taste.js'
import {catalog,blank,change} from '../src/orders.js'
import {menu} from '../src/menu.js'
import {randomUUID} from 'node:crypto'

export const recipeTemplate={
 regionalNames:[],description:null,ingredients:[],method:null,flavour:[],spiceLevel:null,
 texture:null,sweetness:null,richness:null,diet:[],allergens:null,pairings:[],servingSize:null,
 customizations:[],tags:[],crossContact:null
}
const listKeys=['regionalNames','ingredients','flavour','diet','pairings','customizations','tags','allergens']
const string=x=>typeof x==='string'&&x.trim()&&x.length<=200
const integer=(x,min,max)=>Number.isInteger(x)&&x>=min&&x<=max
const norm=x=>x.trim().toLowerCase()
export const terminal=status=>['Served','Rejected'].includes(status)
const transitions={'Order received':['Accepted','Rejected'],Accepted:['Preparing','Rejected'],Preparing:['Ready','Rejected'],Ready:['Served']}
export class Kitchen {
 constructor(){
   this.food=catalog.map(({id,name,unitPrice},i)=>({
     id,name,price:unitPrice,category:Object.keys(menu).find(k=>menu[k].some(([n])=>n===name)),
     ...structuredClone(recipeTemplate),available:true,temporary:false,remainingPortions:12,
     estimatedPrepMinutes:[12,15,15,12,5,7,8,10,18,4,5,3][i],version:0
   }))
   this.orders=[];this.tickets=[];this.sessions=new Map()
 }
 dish(id){return this.food.find(d=>d.id===id)}
 checkDishAvailability(id){const d=this.dish(id);return !!d&&d.available&&!d.temporary&&d.remainingPortions>0}
 checkQuantityAvailability(id,q){return integer(q,1,99)&&this.checkDishAvailability(id)&&this.dish(id).remainingPortions>=q}
 get workload(){return this.orders.filter(o=>['Accepted','Preparing'].includes(o.status)).length}
 getPreparationTime(id){return this.dish(id).estimatedPrepMinutes+this.workload*3}
 getKitchenAvailability(){return this.food.map(d=>({...d,orderable:this.checkDishAvailability(d.id),minutes:this.getPreparationTime(d.id),workload:this.workload}))}
 latest(table){return this.orders.findLast(o=>o.tableId===table)}
 screens(){return Object.fromEntries(['01','02'].map(id=>[id,this.latest(id)??null]))}
 edit(id,patch){
   const d=this.dish(id)
   if(!d||!patch||patch.version!==d.version)throw Error('Refresh inventory before saving')
   const allowed=['available','temporary','remainingPortions','estimatedPrepMinutes','version',...Object.keys(recipeTemplate)]
   if(Object.keys(patch).some(k=>!allowed.includes(k)))throw Error('Unknown field')
   const next={...d,...patch}
   if(!integer(next.remainingPortions,0,999)||!integer(next.estimatedPrepMinutes,1,360)||
     typeof next.available!=='boolean'||typeof next.temporary!=='boolean')throw Error('Check stock and time')
   for(const k of Object.keys(recipeTemplate)){
     const value=next[k]
     if(value===null&&recipeTemplate[k]===null)continue
     if(k==='spiceLevel'? !integer(value,1,5):k==='servingSize'?!integer(value,1,50):
       listKeys.includes(k)?!Array.isArray(value)||value.length>30||!value.every(string):!string(value))throw Error('Check '+k)
   }
   Object.assign(d,next,{version:d.version+1})
 }
 open(tableId){
   if(!['01','02'].includes(tableId))throw Error('Invalid table')
   const now=Date.now()
   for(const [key,s] of this.sessions)if(now-s.time>1800000)this.sessions.delete(key)
   const s={key:randomUUID(),tableId,time:now,order:blank(tableId),prefs:{people:1,flavours:[],avoid:[],diet:[],allergies:[],likes:[],dislikes:[],tags:[]},history:[],language:'en-IN',revision:0}
   this.sessions.set(s.key,s);return s
 }
 request(s,text,safety=false){
   if(safety)s.hold=true
   const ticket={id:randomUUID(),tableId:s.tableId,key:s.key,text,safety,done:false}
   this.tickets.push(ticket)
 }
 compatible(d,p){
   const has=(list,x)=>list.some(v=>norm(v)===norm(x))
   if(p.allergies.length)return false
   if(p.diet.some(x=>!has(d.diet,x)))return false
   if(p.avoid.length&&(!d.ingredients.length||p.avoid.some(x=>d.ingredients.some(i=>norm(i).includes(norm(x))))))return false
   return true
 }
 recommend(p,exclude='',quantity=1,category=null){
   const options=[],has=(a,b)=>a.some(x=>norm(x)===norm(b))
   const eligible=d=>(category==='food'?d.category!=='BEVERAGES':!category||category===d.category)&&d.id!==exclude&&this.checkDishAvailability(d.id)&&this.compatible(d,p)&&
     (!p.minutes||this.getPreparationTime(d.id)<=p.minutes)&&
     (!p.mild||sensory(d).tags.has('mild'))&&
     !p.dislikes.some(x=>has([...sensory(d).tags,...d.flavour,...d.ingredients,d.name],x))
   const pool=this.food.filter(eligible)
   const add=foods=>{
     const items=foods.map(d=>({name:d.name,quantity:Math.max(quantity,Math.ceil(p.people/(d.servingSize||1))),id:d.id}))
     if(items.some(i=>!this.checkQuantityAvailability(i.id,i.quantity)))return
     const total=items.reduce((a,i)=>a+i.quantity*this.dish(i.id).price,0)
     if(p.budget!=null&&total>p.budget)return
     const reasons=[]
     for(const d of foods){
       for(const x of [...p.flavours,...p.tags,...p.likes])if(has([...sensory(d).tags,...d.flavour,...d.tags,...d.ingredients,...d.pairings,d.name,d.category],x))reasons.push(x)
       if(p.mild)reasons.push('mild')
       if(exclude&&d.category===this.dish(exclude)?.category)reasons.push(d.category.toLowerCase())
     }
     if(p.flavours.length&&!p.flavours.some(f=>has(reasons,f)))return
     if((p.flavours.length||p.likes.length||p.tags.length)&&!reasons.some(x=>[...p.flavours,...p.likes,...p.tags].includes(x)))return
     if(p.meal&&foods.length===1&&!has(foods[0].tags,'full meal'))return
     const verified=foods.every(d=>d.servingSize)
     options.push({items,total,reasons,verified,score:reasons.length*10+(verified?2:0)+(p.meal&&foods.length>1?3:0)})
   }
   for(const d of pool){
     add([d])
     if(!exclude&&d.category==='MAIN COURSE'&&(p.meal||p.people>1))
       for(const side of pool.filter(x=>['INDIAN BREADS','RICE'].includes(x.category)))add([d,side])
   }
   const ranked=options.sort((a,b)=>p.cheapest?a.total-b.total:b.score-a.score||a.total-b.total)
   return ranked.filter((o,i)=>ranked.findIndex(v=>v.items[0].id===o.items[0].id)===i).slice(0,3)
 }
 getAvailableAlternatives(s,id,q){
   const remaining=s.order.items.filter(i=>i.id!==id).reduce((sum,i)=>sum+i.quantity*i.unitPrice,0)
   return this.recommend({...s.prefs,budget:(s.prefs.budget??Infinity)-remaining},id,q)
 }
 blocked(s){return s.hold||s.prefs.allergies.length>0||this.tickets.some(t=>t.safety&&!t.done&&t.tableId===s.tableId)}
 check(s,order){
   if(this.blocked(s))return 'Staff must review allergy and cross-contact concerns in person. Ordering is paused.'
   if(s.prefs.budget!=null&&order.total>s.prefs.budget)return 'That exceeds your ₹'+s.prefs.budget+' budget. Shall we change the selection?'
   for(const i of order.items){
     const d=this.dish(i.id)
     if(!this.compatible(d,s.prefs))return 'I cannot verify '+i.name+' against your restrictions. Please check with staff.'
     if(i.customization&&!d.customizations.includes(i.customization))return 'That customization is not verified. Please check with staff.'
     if(!this.checkQuantityAvailability(i.id,i.quantity)){
       const alt=this.getAvailableAlternatives(s,i.id,i.quantity)[0]
       return 'Sorry, '+i.name+(this.checkDishAvailability(i.id)?' has only '+d.remainingPortions+' left.':' is unavailable.')+
       (alt?' Would you prefer '+alt.items[0].quantity+' × '+alt.items[0].name+' for ₹'+alt.total+' ('+(alt.reasons.join(', ')||'available now')+')?':' Would you like another option?')
     }
   }
 }
 stamp(order){return JSON.stringify(order.items.map(i=>[i.id,i.quantity,i.customization,this.dish(i.id).version,this.getPreparationTime(i.id)]))}
 review(s,ops){
   s.review=null
   const order=change(s.order,ops)
   for(const op of ops)if(op.customization){
     const i=order.items.find(i=>i.id===op.id)
     if(!i||!this.dish(i.id).customizations.includes(op.customization))return 'That customization is not verified. Please check with staff.'
     i.customization=op.customization
   }
   if(!order.items.length){s.order=blank(s.tableId);return 'Your order is empty.'}
   const error=this.check(s,order)
   if(error)return error
   order.minutes=Math.max(...order.items.map(i=>this.getPreparationTime(i.id)))
   order.status='pending_confirmation';s.order=order;s.review=this.stamp(order)
   return order.items.map(i=>i.quantity+' × '+i.name+(i.customization?' ('+i.customization+')':'')).join(', ')+'. Total ₹'+order.total+'. Estimated '+order.minutes+' minutes. Shall I send it?'
 }
 submitConfirmedOrder(s){
   if(s.receipt)return 'Already submitted.'
   const previous=this.latest(s.tableId)
   if(previous&&!terminal(previous.status))return 'This table already has an active order.'
   const error=this.check(s,s.order)
   if(error){s.review=null;return error}
   if(!s.review||!s.order.items.length)return 'Please review your order before confirming.'
   if(this.stamp(s.order)!==s.review)return 'Kitchen details changed. '+this.review(s,[])
   // No await between the final stock check and reservation.
   const receipt={...structuredClone(s.order),id:randomUUID(),status:'Order received'}
   for(const i of receipt.items){const d=this.dish(i.id);d.remainingPortions-=i.quantity;d.version++}
   this.orders.push(receipt);s.receipt=receipt;s.review=null;s.order.status='confirmed'
   return 'Thank you! The kitchen received your order.'
 }
 progress(id,status){
   const o=this.orders.find(x=>x.id===id)
   if(!o||!transitions[o.status]?.includes(status))throw Error('Invalid order transition')
   if(status==='Rejected')for(const i of o.items){const d=this.dish(i.id);d.remainingPortions+=i.quantity;d.version++}
   o.status=status
 }
}
