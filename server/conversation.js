import {compareChoices,comparison,tasteIntent,describe,sensory} from './taste.js'
import {browseIntent,listCategory,fullMenuLanguage,listMenu} from './browse.js'
import {choose,normalize,localize,clarify} from './language.js'
import {prompt,voiceStyle} from './prompt.js'
import {terminal} from './kitchen.js'
import {catalog} from '../src/orders.js'

const yes=/^(yes( please)?|confirm( order)?|place (it|the order)|go ahead|haan( ji)?|हाँ( जी)?|हां( जी)?|जी हाँ|ठीक है|कर दो|पक्का|ஆம்|சரி|aama|seri|అవును|సరే|avunu|ಹೌದು|ಸರಿ|അതെ|ശരി|हो|होय|হ্যাঁ|હા|ਹਾਂ|ହଁ)[.!। ]*$/iu
// Only complete, affirmative utterances can approve the last readback.
function confirms(text){
 const phrase=text.trim().replace(/[,.!।]+/gu,' ').replace(/\s+/g,' ').trim()
 return yes.test(phrase)||/^(?:(?:yes|yeah|ok|okay|sure|go ahead|haan|हाँ|हां) )?(?:please )?(?:(?:send|place|confirm|submit) (?:it|this|that|(?:(?:the|my|this) )?order)(?: to (?:the )?kitchen)?|send it now|go ahead and send it|bhej do|भेज दो|भेज दीजिए|send कर दो|அனுப்புங்க|அனுப்புங்கள்|పంపండి)(?: please)?$/iu.test(phrase)
}
const danger=/allerg|anaphyla|एलर्ज|அலர்ஜ|ஒவ்வாம|అలర్జ|ಅಲರ್ಜ|അലർജ|অ্যালার্জ|એલર્જ|ਐਲਰਜ|ଆଲର୍ଜ/iu
const fields=['description','regionalNames','price','ingredients','method','flavour','spiceLevel','texture','sweetness','richness','diet','allergens','pairings','servingSize','customizations']
const intents=['compare','browse','recommend','explain','availability','time','order','staff','complaint','clarify','allergy']
function patch(s,p){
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
async function model(call,messages){
 const response=await call('v2/chat/completions',{messages,model:'sarvam-105b',reasoning_effort:null,max_tokens:1200,response_format:{type:'json_object'}})
 return JSON.parse((await response.json()).choices[0].message.content)
}
function mock(s,text,k){
 const q=text.toLowerCase(),preferences={},operations=[]
 let language=/[\u0b80-\u0bff]|tamil|venum/.test(q)?'ta-IN':/[\u0900-\u097f]|chahiye|batao|haan|hindi/.test(q)?'hi-IN':/english|[a-z]/.test(q)?'en-IN':s.language
 const foods=k.food.map(d=>({...d,pos:Math.min(...[d.name,...d.regionalNames].map(n=>q.indexOf(n.toLowerCase())).filter(x=>x>=0))})).filter(d=>isFinite(d.pos)).sort((a,b)=>a.pos-b.pos)
 const ids=foods.map(d=>d.id)
 const amount=q.match(/(?:₹|under|budget|with|have|below|within|rs\.?)\s*₹?\s*(\d+)/)
 if(amount)preferences.budget=Number(amount[1])-Number(/under|below/.test(q))
 if(/two people|for two|we are two|2 people/.test(q))preferences.people=2
 if(/meal|lunch|dinner/.test(q))preferences.meal=true
 if(/cheapest/.test(q))preferences.cheapest=true
 if(/mild|non.spicy|not (too )?spicy|कम तीखा|காரம் வேண்டாம்/.test(q))preferences.mild=true
 if(/vegan|vegetarian|jain|dairy-free/.test(q))preferences.diet=[q.match(/vegan|vegetarian|jain|dairy-free/)[0]]
 if(/no onion|no garlic/.test(q))preferences.avoid=[q.includes('onion')?'onion':'garlic']
 const preferenceText=foods.reduce((v,d)=>v.replace(d.name.toLowerCase(),''),q)
 const flavours=['creamy','smoky','buttery','savoury','tangy','sweet'].filter(x=>preferenceText.includes(x))
 if(flavours.length)preferences.flavours=flavours
 let intent='clarify',field='description'
 if(confirms(q)){intent='order';operations.push({type:'CONFIRM_ORDER'})}
 else if(/^(clear|cancel)/.test(q)){intent='order';operations.push({type:'CLEAR_ORDER'})}
 else if(/staff|chef|complain|unhappy|too long/.test(q))intent='staff'
 else if(/minutes|how long|prep time/.test(q))intent='time'
 else if(/available|in stock/.test(q))intent='availability'
 else if(/taste|flavou?r|ingredients?|spice level|price|pairings?|serving|difference|சுவை|स्वाद/.test(q)){
   intent='explain';field=/ingredient/.test(q)?'ingredients':/spice level/.test(q)?'spiceLevel':/price/.test(q)?'price':/pair/.test(q)?'pairings':/serving/.test(q)?'servingSize':'flavour'
 }else if(/recommend|suggest|under|budget|meal|சாப்பிட|பரிந்துரை|सुझा/.test(q)||Object.keys(preferences).length)intent='recommend'
 else if(foods.length&&!q.includes('?')){
   intent='order'
   for(const {id,pos} of foods)operations.push({id,quantity:Number(q.slice(0,pos).match(/(\d+)\s*$/)?.[1]||1),type:/remove|hata/.test(q)?'REMOVE_ITEM':/change|set/.test(q)?'UPDATE_QUANTITY':'ADD_ITEM'})
 }
 return {intent,ids,preferences,operations,language,field}
}

const repeatRequest=/^(?:(?:sorry|please|wait) )?(?:i (?:can't|cant|cannot|didn't|didnt|don't|dont) (?:get|understand|catch)(?: you| that| it)?|(?:can|could) you (?:please )?(?:repeat(?: that)?|say (?:it|that) again)|repeat(?: that)?|say (?:that|it) again|புரியவில்லை|புரியல|மறுபடியும் சொல்லுங்க|समझ नहीं आया)(?: please)?$/u
const portions=new Map([['one',1],['ஒரு',1],['ஒன்று',1],['ஒன்னு',1],['two',2],['ரெண்டு',2],['இரண்டு',2],['three',3],['மூன்று',3],['four',4],['நான்கு',4]])
const plain=text=>text.toLowerCase().normalize('NFC').replace(/’/g,"'").replace(/[,.!।?]+/g,' ').trim().replace(/\s+/g,' ')

// Only shortcut an unambiguous choice from the just-offered dishes.
function offeredChoice(k,s,text){
 if(!s.options?.length||/[?？]/.test(text))return
 const q=plain(text).replace(/^(?:ஆ|ஆமா|ஆமாம்|ஆம்|சரி|yes|yeah|okay|ok|please|give me|i'll take) /u,'')
   .replace(/ (?:குடுங்கள்|கொடுங்கள்|குடுங்க|கொடுங்க|வேண்டும்|வேணும்|தாங்க|kudunga|kodunga|venum|please)$/u,'')
 const words=q.split(' ')
 const count=portions.get(words[0])??(/^\d+$/.test(words[0])?Number(words[0]):undefined)
 const name=count===undefined?q:words.slice(1).join(' ').replace(/^(?:plates?|portions?|பிளேட்) /u,'')
 const matches=s.options.filter(id=>{
   const dish=k.dish(id)
   return [dish.name,...dish.regionalNames].some(n=>plain(n)===name)
 })
 if(matches.length===1)return {type:'ADD_ITEM',id:matches[0],quantity:count??1}
}

function reply(k,s,r,text){
 if(r.intent==='menu'&&!r.preferences?.allergies?.length&&!danger.test(text))return listMenu(k,s)
 const suggested=s.suggested
 s.suggested=null
 if(suggested&&yes.test(text.trim())&&r.intent!=='allergy'&&!r.preferences?.allergies?.length){
   r.intent='order';r.operations=[{type:'ADD_ITEM',id:suggested,quantity:1}];r.preferences={}
 }
 browseIntent(k,s,text,r)
 compareChoices(k,s,text,r)
 tasteIntent(k,s,text,r)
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
   if(active&&!terminal(active.status))return 'Your order is already with the kitchen. Would you like to contact staff?'
   if(confirmation)return k.submitConfirmedOrder(s)
   // A single named addition can omit quantity. Updates and invalid values must still fail validation.
   const op=ops[0]
   if(ops.length===1&&op.type==='ADD_ITEM'&&op.quantity==null&&k.dish(op.id)){
     const hasNumber=/\p{N}|\b(?:two|three|four|five|six|seven|eight|nine|ten)\b|இரண்டு|ரெண்டு|மூன்று|நான்கு|ஐந்து/iu.test(text)
     if(hasNumber)return 'How many portions of '+k.dish(op.id).name+' would you like?'
     op.quantity=1
   }
   const message=k.review(s,ops)
   if(s.review||!s.order.items.length)s.options=[]
   return message
 }
 if(k.blocked(s))return 'Staff review is required before ordering. Please speak with the kitchen team.'
 if(r.intent==='compare')return comparison(k,s,r.compareTaste)
 if(r.intent==='recommend'){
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
   return choices.map(o=>o.items.map(i=>i.quantity+' × '+i.name).join(' + ')+' for ₹'+o.total+' ('+(o.reasons.join(', ')||'in stock')+')').join('. ')+
   (choices.some(o=>!o.verified)?'. Serving sizes are unverified.':'')+' Which would you prefer?'
 }
 if(['explain','availability','time'].includes(r.intent)){
   const mentioned=k.food.filter(d=>[d.name,...d.regionalNames].some(n=>text.toLowerCase().includes(n.toLowerCase()))).map(d=>d.id)
   if(/दाल\s*म[खक]नी|தால் மகானி|தால் மக்கனி/u.test(text)&&!mentioned.includes('dal_makhani'))mentioned.push('dal_makhani')
   const dishes=(mentioned.length?mentioned:ids.length?ids:s.order.items.map(i=>i.id)).slice(0,3).map(id=>k.dish(id))
   if(!dishes.length||dishes.some(d=>!d))return 'Which dish do you mean?'
   s.focus=dishes.map(d=>d.id)
   return dishes.map(d=>{
     if(!k.checkDishAvailability(d.id))return k.check(s,{total:0,items:[{...d,quantity:1}]})
     if(r.intent==='time')return d.name+': about '+k.getPreparationTime(d.id)+' minutes.'
     if(r.intent==='availability')return d.name+': '+d.remainingPortions+' available.'
     const field=fields.includes(r.field)?r.field:'description',v=d[field]
     if(['flavour','spiceLevel','texture','sweetness','richness'].includes(field))return describe(d,field)
     if(v==null||!String(v).length){
       if(field==='pairings')return 'I don’t have a listed pairing for '+d.name+'. What flavours do you like?'
       k.request(s,'Verify '+field+' for '+d.name)
       return d.name+': '+field+' unverified. I asked the kitchen team to check.'
     }
     return d.name+' · '+field+': '+(field==='price'?'₹':'')+(Array.isArray(v)?v.join(', '):v)+(field==='spiceLevel'?'/5':'')+'.'
   }).join(' ')
 }
 return 'Could you clarify what you would like?'
}
export async function converse(k,s,{text,action,detected},call){
 let r
 const choice=!action&&offeredChoice(k,s,text)
 const repeating=!action&&s.lastAnswer&&repeatRequest.test(plain(text))
 const menuLanguage=!action&&fullMenuLanguage(text)
 if(action){
   text=action.type
   r={intent:'order',operations:[action],language:s.language}
   if(action.type==='CONFIRM_ORDER')text='confirm'
 }else if(danger.test(text))r={intent:'allergy',language:s.language}
 else if(repeating)r={language:/[a-z]/i.test(text)?'en-IN':s.language}
 else if(choice)r={intent:'order',operations:[choice],language:s.language}
 else if(confirms(text)&&!s.suggested&&(s.review||s.order.items.length)){
   const type=s.review&&s.order.status==='pending_confirmation'?'CONFIRM_ORDER':'REQUEST_CONFIRMATION'
   r={intent:'order',operations:[{type}],language:s.language}
 }
 else if(menuLanguage)r={intent:"menu",language:menuLanguage}
 else if(!call)r=mock(s,text,k)
 else{
   const context={suggestedDish:s.suggested,lastDiscussed:s.focus,lastOptionsInOrder:s.options??[],speechLanguage:normalize(detected),catalog:catalog.map(({name,id})=>({id,name,category:k.dish(id).category,aliases:k.dish(id).regionalNames,customizations:k.dish(id).customizations})),preferences:s.prefs,draft:s.order,language:s.language}
   r=await model(call,[{role:'system',content:prompt+JSON.stringify(context)},...s.history,{role:'user',content:text}])
 }
 if(!k.sessions.has(s.key))throw Error('Expired')
 if(!action)s.language=choose(text,detected,r,s.language)
 let message
 if(repeating)message=s.lastAnswer
 else try{message=reply(k,s,r,text)}catch{s.review=null;message='Please clarify the item and quantity.'}
 if(!s.review&&!s.receipt)s.order.status='draft'
 s.lastAnswer=message
 let voiceUnavailable=false
 if(call&&s.language!=='en-IN'){
   const localized=await localize(call,message,s.language,()=>model(call,[{role:'system',content:voiceStyle+s.language},{role:'user',content:message}]))
   if(localized)message=localized
   else voiceUnavailable=true
 }
 s.history.push({role:'user',content:text},{role:'assistant',content:message})
 s.history=s.history.slice(-12)
 return {reply:message,repeat:clarify(s.language),voiceUnavailable,language:s.language,order:s.order,receipt:s.receipt}
}
