import notes from '../data/menu-notes.json' with {type:'json'}
import {blank,change} from '../../shared/orders.js'
import {terminal} from '../domain/kitchen.js'
import {patch} from './respond.js'
import {normalize,targetLanguage} from './language.js'
import {fullMenuLanguage,listMenu} from './browse.js'
import {model} from './model.js'
import {prompt} from './prompt.js'

const object=(properties,required=[])=>({type:'object',properties,required,additionalProperties:false})
const list=items=>({type:'array',items,maxItems:24})
const string={type:'string'},integer={type:'integer'}
const tool=(name,description,properties={},required=[])=>({
 type:'function',function:{name,description,parameters:object(properties,required)}
})
const item={id:string,quantity:integer}
const preferences={budget:integer,people:integer,minutes:integer}
for(const key of ['mild','cheapest','meal'])preferences[key]={type:'boolean'}
for(const key of ['flavours','likes','dislikes','avoid','diet','tags'])preferences[key]=list(string)
export const tools=[
 tool('menu','Read current prices, stock and prep times. Supply IDs for recipe details and typical pairings.',{ids:list(string)}),
 tool('recommend','Rank available meals. Supply only preferences stated by the diner. These persist for follow-ups.',preferences),
 tool('quote','Check quantities and compute the total without editing the cart.',{items:list(object(item,['id','quantity']))},['items']),
 tool('cart','Read the draft and latest table order status.'),
 tool('edit_cart','Only for requested changes or review. Never for suggestions. ADD_ITEM and UPDATE_QUANTITY require id and quantity. REMOVE_ITEM requires id. CLEAR_ORDER and REQUEST_CONFIRMATION take no other fields.',{
   operations:list(object({...item,customization:string,type:{type:'string',enum:['ADD_ITEM','UPDATE_QUANTITY','REMOVE_ITEM','CLEAR_ORDER','REQUEST_CONFIRMATION']}},['type']))
 },['operations']),
 tool('staff','Call staff for a requested service or safety concern. Set safety for allergies or cross-contact.',{safety:{type:'boolean'}},['safety'])
]

// Validate the provider's arguments before handing them to the kitchen.
function valid(schema,value){
 if(schema.type==='object')return value!==null&&typeof value==='object'&&!Array.isArray(value)&&
   schema.required.every(key=>Object.hasOwn(value,key))&&Object.entries(value).every(([key,v])=>
     Object.hasOwn(schema.properties,key)&&valid(schema.properties[key],v))
 if(schema.type==='array')return Array.isArray(value)&&value.length<=schema.maxItems&&value.every(v=>valid(schema.items,v))
 if(schema.type==='integer')return Number.isSafeInteger(value)
 return typeof value===schema.type&&(!schema.enum||schema.enum.includes(value))
}

function execute(k,s,text,name,args){
 const spec=tools.find(t=>t.function.name===name)?.function
 if(!spec||!valid(spec.parameters,args))throw Error('Invalid tool call')
 switch(name){
   case 'menu': {
     const stock=k.getKitchenAvailability()
     if(!args.ids?.length)return stock.map(({id,name,category,price,orderable,remainingPortions,minutes})=>
       ({id,name,category,price,orderable,remainingPortions,minutes}))
     return args.ids.map(id=>{
       const d=stock.find(d=>d.id===id)
       if(!d)return {id,available:false}
       const n=notes[id]
       return {...d,typicalDescription:d.description||n?.description,typicalMethod:d.method||n?.method,
         typicalPair:d.pairings.length?d.pairings:n?.pair}
     })
   }
   case 'recommend':
     patch(s,args)
     return k.recommend(s.prefs)
   case 'quote': {
     if(!args.items.length)throw Error('Empty quote')
     const quote=change(blank(s.tableId),args.items.map(i=>({...i,type:'ADD_ITEM'})))
     return {quote,problem:k.check(s,quote)||null}
   }
   case 'cart':
     return {draft:s.order,status:k.latest(s.tableId)?.status}
   case 'staff':
     k.request(s,text,args.safety)
     return {terminal:args.safety?'I flagged this for staff. I cannot guarantee safety. Please speak to staff before ordering.':'I sent your request to the kitchen team.'}
   case 'edit_cart': {
     const active=k.latest(s.tableId)
     if(active&&!terminal(active.status))return {terminal:'Your order is already with the kitchen.'}
     if(!args.operations.length)throw Error('Empty edit')
     for(const op of args.operations){
       if(['CLEAR_ORDER','REQUEST_CONFIRMATION'].includes(op.type)){
         if(args.operations.length!==1||Object.keys(op).length!==1)throw Error('Invalid edit')
       }else if(!k.dish(op.id)||(op.type==='REMOVE_ITEM'?Object.keys(op).length!==2:!Number.isInteger(op.quantity)))
         throw Error('Invalid item')
     }
     return {terminal:k.review(s,args.operations)}
   }
 }
}

// A broad menu request is read-only. Supply current availability before asking
// for prose so a missing tool call can never turn it into a clarification.
async function overview(k,s,text,language,call,trace){
 const stock=execute(k,s,text,'menu',{}).filter(d=>d.orderable)
 trace?.('Server lookup · menu',stock)
 const fallback=reason=>{
   trace?.('Menu fallback · '+reason)
   return {answer:listMenu(k,s),language}
 }
 if(!stock.length)return fallback('sold out')
 const instructions='Explain this dhaba menu directly in '+language+' using its native script for speech. Keep the exact English dish names and ASCII digits. Use short sentences, under 900 characters total. Group dishes by category. Include every dish exactly as Name ₹price. Give a brief useful distinction between options and end with one follow-up. Do not ask for clarification first. Return JSON {"reply":"..."}. Available menu: '
 trace?.('Sarvam 105B · menu overview')
 let reply
 try{
   const result=await model(call,[{role:'system',content:instructions+JSON.stringify(stock)},{role:'user',content:text}])
   reply=result?.reply
 }catch{
   return fallback('provider unavailable')
 }
 if(k.blocked(s))return {answer:'Please speak with staff before ordering.',language}
 if(typeof reply!=='string'||!reply.trim())return fallback('missing reply')
 trace?.('105B reply',reply.slice(0,1200))
 const current=k.food.filter(d=>k.checkDishAvailability(d.id))
 const normalized=reply.toLowerCase().replace(/\s+/g,' ')
 const prices=[...reply.matchAll(/₹\s*(\d+(?:\.\d+)?)/g)].map(m=>Number(m[1]))
 if(reply.length>1200||current.length!==stock.length||prices.length!==current.length||
    !current.every(d=>normalized.includes(d.name.toLowerCase()+' ₹'+d.price)&&prices.includes(d.price))||
    k.food.some(d=>!k.checkDishAvailability(d.id)&&normalized.includes(d.name.toLowerCase())))
   return fallback('incomplete or changed menu')
 return {answer:reply,language,generated:true}
}

const clarification='Could you clarify what you would like?'
export async function chat(k,s,text,detected,call,trace){
 const language=fullMenuLanguage(text)
 const target=targetLanguage(s,text,detected,{language})
 if(language)return overview(k,s,text,target,call,trace)
 const context={targetLanguage:target,previousLanguage:s.language,detected:normalize(detected),preferences:s.prefs,
   draft:s.order,menu:k.food.map(d=>[d.id,d.name])}
 const messages=[{role:'system',content:prompt+JSON.stringify(context)},...s.history.slice(-8),{role:'user',content:text}]
 // Stage preferences until a successful reply. Writes end the loop immediately:
 // a transport retry must never apply the same edit twice.
 const amounts=new Set()
 const work={...s,review:null,prefs:structuredClone(s.prefs)}
 for(let step=0;step<4;step++){
   trace?.('Sarvam 105B · call '+(step+1))
   const response=await call('v2/chat/completions',{model:'sarvam-105b',messages,tools,
     tool_choice:'auto',parallel_tool_calls:false,reasoning_effort:null,max_tokens:720})
   const m=(await response.json()).choices?.[0]?.message
   if(!k.sessions.has(s.key))throw Error('Expired')
   if(k.blocked(s))return {answer:'Please speak with staff before ordering.'}
   if(!m?.tool_calls?.length){
     let result
     try{result=JSON.parse(m?.content)}catch{
       if(typeof m?.content==='string'&&!/^[\s]*[\[{]/.test(m.content))result={reply:m.content}
     }
     const answer=typeof result?.reply==='string'&&result.reply.trim()
     if(answer)trace?.('105B reply',answer.slice(0,1200))
     if(!answer||answer.length>1200)return {answer:clarification}
     if(/₹\s*[^0-9\s]/u.test(answer))return {answer:clarification}
     for(const match of answer.matchAll(/(?:₹|INR|Rs[.]?)\s*([0-9,]+(?:\.\d+)?)/gi)){
       if(!amounts.has(Number(match[1].replaceAll(',',''))))return {answer:clarification}
     }
     s.prefs=work.prefs
     return {answer,generated:true,language:normalize(result.language)||target,requestedLanguage:normalize(result.requestedLanguage)}
   }
   if(!Array.isArray(m.tool_calls))return {answer:clarification}
   const [tc]=m.tool_calls
   if(m.tool_calls.length!==1||!tc?.id||tc.type!=='function')return {answer:clarification}
   const fn=tc.function
   let data,args
   try{
     args=JSON.parse(fn.arguments)
     trace?.('Tool requested · '+fn.name,args)
     data=execute(k,work,text,fn.name,args)
     trace?.('Tool result · '+fn.name,data)
   }catch{trace?.('Tool rejected');return {answer:clarification}}
   if(data.terminal){
     Object.assign(s,{prefs:work.prefs,order:work.order,review:work.review,hold:work.hold})
     return {answer:data.terminal,reviewed:!!work.review}
   }
   for(const row of Array.isArray(data)?data:[data]){
     for(const value of [row.price,row.total,row.quote?.total,row.draft?.total]){
       if(Number.isFinite(value))amounts.add(value)
     }
   }
   messages.push({role:'assistant',content:m.content||null,tool_calls:[tc]},
     {role:'tool',tool_call_id:tc.id,content:JSON.stringify(data)})
 }
 return {answer:clarification}
}
