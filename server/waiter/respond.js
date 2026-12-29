import {yes,confirms,danger} from './rules.js'
import {menuAnswer} from './menu-answer.js'
import {compareChoices,comparison,tasteIntent,describe,sensory} from './taste.js'
import {browseIntent,listCategory,listMenu} from './browse.js'
import {terminal} from '../domain/kitchen.js'
const fields=['description','regionalNames','price','ingredients','method','flavour','spiceLevel','texture','sweetness','richness','diet','allergens','pairings','servingSize','customizations']
const intents=['compare','browse','recommend','explain','availability','time','order','staff','complaint','clarify','allergy']
export function patch(s,p){
 const next=structuredClone(s.prefs)
 for(const k of ['people','budget','minutes']){
   if(p[k]===null&&k!=='people')delete next[k]
   else if(k in p){
     if(!Number.isInteger(p[k])||p[k]<0||p[k]>100000||(k==='people'&&!p[k]))throw Error('Invalid preference')
     next[k]=p[k]
   }
 }
 for(const k of ['flavours','likes','dislikes','tags','avoid','diet','allergies'])if(k in p){
   if(!Array.isArray(p[k])||p[k].length>20||!p[k].every(x=>typeof x==='string'&&x.length&&x.length<64))throw Error('Invalid preference')
   next[k]=k==='allergies'?[...new Set([...next[k],...p[k]])]:p[k]
 }
 for(const k of ['mild','meal','cheapest'])if(typeof p[k]==='boolean')next[k]=p[k]
 s.prefs=next
}
export function reply(k,s,r,text,local){
 s.pair=null
 if(r.intent==='switch')return 'I will speak in '+(r.requestedLanguage==='ta-IN'?'Tamil':'English')+'.'
 if(r.intent==='whichDish'){
   s.review=null
   const names=(s.options||[]).map(id=>k.dish(id)?.name).filter(Boolean)
   return names.length?'Which dish do you mean: '+names.join(', ')+'?':'Which dish do you mean?'
 }
 if(r.intent==='paneerOptions'&&!k.blocked(s)){
   s.review=null;s.suggested=null;s.focus=[]
   const dishes=k.food.filter(d=>/paneer/i.test(d.name)&&k.checkDishAvailability(d.id)&&k.compatible(d,s.prefs)&&(s.prefs.budget==null||d.price<=s.prefs.budget))
   s.options=dishes.map(d=>d.id)
   return dishes.length?dishes.map(d=>describe(d,'flavour')).join(' '):'No matching paneer dishes are available.'
 }
 if(r.intent==='offMenu'&&Array.isArray(r.missing)&&r.missing.length&&r.missing.every(n=>['Masala Dosa','Filter Coffee'].includes(n))){
   s.review=null;s.suggested=null;s.options=[];s.focus=[]
   return r.missing.join(' and ')+(r.missing.length===1?' is':' are')+' not available here.'
 }
 if(r.intent==='menu'&&!r.preferences?.allergies?.length&&!danger.test(text))return listMenu(k,s)
 const suggested=s.suggested
 s.suggested=null
 if(suggested&&yes.test(text.trim())&&r.intent!=='allergy'&&!r.preferences?.allergies?.length){
   r.intent='order';r.operations=[{type:'ADD_ITEM',id:suggested,quantity:1}];r.preferences={}
 }
 if(!(r===local&&r.intent==='recommend'&&r.taste)){
   browseIntent(k,s,text,r)
   compareChoices(k,s,text,r)
   tasteIntent(k,s,text,r)
 }
 const ids=r.ids??[],ops=r.operations??[],p=r.preferences??{}
 if(r.intent==='allergy'||p.allergies?.length||danger.test(text)){
   k.request(s,'Allergy / cross-contact review: '+text,true)
   s.review=null
   return 'I have flagged this for staff. I cannot guarantee safety or rule out cross-contact. Please speak to staff before ordering.'
 }
 if(fields.includes(r.intent)){r.field=r.intent;r.intent='explain'}
 if(!intents.includes(r.intent)||!Array.isArray(ids)||!Array.isArray(ops)||ops.length>24||!p||typeof p!=='object')throw Error('Invalid intent')
 const confirmation=ops.some(o=>o.type==='CONFIRM_ORDER')
 if(!confirmation) s.review=null
 if(confirmation&&(!confirms(text)||ops.length!==1||Object.keys(p).length))return 'Please review your order and confirm explicitly.'
 patch(s,p)
 if(['staff','complaint'].includes(r.intent)){
   k.request(s,text)
   return 'I’m sorry for the trouble. I sent a request to the kitchen team.'
 }
 if(r.intent==='browse'&&!k.blocked(s)){s.focus=[];return listCategory(k,s,r.category)}
 const active=k.latest(s.tableId)
 if(active&&!terminal(active.status)&&['time','order','availability'].includes(r.intent)&&!ids.length)return 'Your order status is '+active.status+'. Initial estimate: '+active.minutes+' minutes. Would you like to contact staff?'
 if(r.intent==='order'&&ops.length){
   s.focus=[]
   if(active&&!terminal(active.status))return 'Your order is already with the kitchen. Would you like to contact staff?'
   if(confirmation)return k.submitConfirmedOrder(s)
   // A single named addition can omit quantity. Updates and invalid values must still fail validation.
   const op=ops[0]
   if(ops.length===1&&op.type==='ADD_ITEM'&&op.quantity==null&&k.dish(op.id)){
     const hasNumber=/\p{N}|\b(?:two|three|four|five|six|seven|eight|nine|ten)\b|இரண்டு|ரெண்டு|மூன்று|நான்கு|ஐந்து/iu.test(text)
     if(hasNumber)return 'How many portions of '+k.dish(op.id).name+' would you like?'
     op.quantity=1
   }
   if(ops.some(op=>['ADD_ITEM','UPDATE_QUANTITY'].includes(op.type)&&op.quantity>99))
     return 'The maximum is 99 portions per dish. Please choose a smaller quantity.'
   const message=k.review(s,ops)
   if(s.review||!s.order.items.length)s.options=[]
   return message
 }
 if(k.blocked(s))return 'Staff review is required before ordering. Please speak with the kitchen team.'
 if(r.intent==='compare')return comparison(k,s,r.compareTaste)
 if(r.intent==='recommend'){
   s.focus=[]
   const category=r.foodOnly?'food':k.food.some(d=>d.category===r.category)?r.category:null
   const choices=k.recommend(s.prefs,'',1,category)
   s.focus=[];s.options=choices.filter(o=>o.items.length===1&&o.items[0].quantity===1).map(o=>o.items[0].id)
   if(s.options.length!==choices.length)s.options=[]
   if(!choices.length&&r.taste&&!s.prefs.diet.length&&!s.prefs.avoid.length)return 'I don’t have a matching option right now. Would you like to try another flavour?'
   if(!choices.length){
     k.request(s,'Check suitable options: '+text)
     return 'I cannot verify a match. I’ve asked the kitchen team to check. Would you like to adjust your preferences?'
   }
   if((r.taste||s.prefs.flavours.length||s.prefs.mild)&&s.options.length){
     const details=choices.map(o=>{
       const d=k.dish(o.items[0].id),taste=sensory(d)
       return d.name+' for ₹'+o.total+' — '+(taste.verified?'':'typically ')+taste.description
     })
     return details.join('. ')+'. Which would you like?'
   }
   return choices.map(o=>o.items.map(i=>(i.quantity===1?'':i.quantity+' ')+i.name).join(' + ')+' for ₹'+o.total+' ('+(o.reasons.join(', ')||'in stock')+')').join('. ')+
   (choices.some(o=>!o.verified)?'. Serving sizes are unverified.':'')+' Which would you prefer?'
 }
 if(['explain','availability','time'].includes(r.intent)){
   const mentioned=k.food.filter(d=>[d.name,...d.regionalNames].some(n=>text.toLowerCase().includes(n.toLowerCase()))).map(d=>d.id)
   if(/दाल\s*म[खक]नी|தால் மகானி|தால் மக்கனி/u.test(text)&&!mentioned.includes('dal_makhani'))mentioned.push('dal_makhani')
   const dishes=(mentioned.length||ids.length?[...new Set([...mentioned,...ids])]:s.order.items.map(i=>i.id)).slice(0,3).map(id=>k.dish(id))
   if(!dishes.length||dishes.some(d=>!d))return 'Which dish do you mean?'
   s.focus=dishes.map(d=>d.id)
   return dishes.map(d=>{
     if(!k.checkDishAvailability(d.id))return k.check(s,{total:0,items:[{...d,quantity:1}]})
     if(r.intent==='time')return d.name+': about '+k.getPreparationTime(d.id)+' minutes.'
     if(r.intent==='availability')return d.name+': '+d.remainingPortions+' available.'
     const field=fields.includes(r.field)?r.field:'description',v=d[field]
     if(['flavour','spiceLevel','texture','sweetness','richness'].includes(field))return describe(d,field)
     if(v==null||!String(v).length){
       const answer=menuAnswer(k,d,field)
       if(answer){
         if(field==='pairings'&&dishes.length===1){
           const other=k.food.find(x=>answer.startsWith('Try '+d.name+' with '+x.name+'.'))
           if(other)s.pair=[d.id,other.id]
         }
         return answer
       }
       if(field==='pairings')return 'I don’t have a listed pairing for '+d.name+'. What flavours do you like?'
       k.request(s,'Verify '+field+' for '+d.name)
       return d.name+': '+field+' unverified. I asked the kitchen team to check.'
     }
     return d.name+' · '+field+': '+(field==='price'?'₹':'')+(Array.isArray(v)?v.join(', '):v)+(field==='spiceLevel'?'/5':'')+'.'
   }).join(' ')
 }
 return 'Could you clarify what you would like?'
}
