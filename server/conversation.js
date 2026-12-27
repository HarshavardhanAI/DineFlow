import {localSuggestion} from './waiter/suggest.js'
import {nativeRequest} from './waiter/native.js'
import {routeRequest} from './waiter/requests.js'
import {menuQuestion,tamilMenuReply} from './waiter/menu-answer.js'
import {fullMenuLanguage} from './waiter/browse.js'
import {choose,normalize,localize,clarify} from './waiter/language.js'
import {prompt,voiceStyle} from './waiter/prompt.js'
import {offeredChoice,repeatRequest,plain,confirms,danger} from './waiter/rules.js'
import {mock} from './waiter/mock.js'
import {model} from './waiter/model.js'
import {reply} from './waiter/respond.js'
import {catalog} from '../shared/orders.js'

export async function converse(k,s,{text,action,detected},call){
 let r
 const choice=!action&&offeredChoice(k,s,text)
 const repeating=!action&&s.lastAnswer&&repeatRequest.test(plain(text))
 const question=!action&&(menuQuestion(k,text)||routeRequest(k,s,text)||nativeRequest(k,s,text)||localSuggestion(text))
 const menuLanguage=!action&&fullMenuLanguage(text)
 if(s.receipt)r={intent:'submitted',language:s.language}
 else if(action){
   text=action.type
   r={intent:'order',operations:[action],language:s.language}
   if(action.type==='CONFIRM_ORDER')text='confirm'
 }else if(danger.test(text))r={intent:'allergy',language:s.language}
 else if(repeating)r={language:/[a-z]/i.test(text)?'en-IN':s.language}
 else if(question)r=question
 else if(choice)r={intent:'order',operations:[choice],language:s.language}
 else if(confirms(text)&&!s.suggested&&(s.review||s.order.items.length)){
   const type=s.review&&s.order.status==='pending_confirmation'?'CONFIRM_ORDER':'REQUEST_CONFIRMATION'
   r={intent:'order',operations:[{type}],language:s.language}
 }
 else if(menuLanguage)r={intent:"menu",language:menuLanguage}
 else if(!call)r=mock(s,text,k)
 else{
   const context={suggestedDish:s.suggested,lastDiscussed:s.focus,lastOptionsInOrder:s.options??[],speechLanguage:normalize(detected),catalog:catalog.map(({name,id})=>({id,name,category:k.dish(id).category,aliases:k.dish(id).regionalNames,customizations:k.dish(id).customizations})),preferences:s.prefs,draft:s.order,language:s.language}
   r=await model(call,[{role:'system',content:prompt+JSON.stringify(context)},...s.history.slice(-4),{role:'user',content:text}])
 }
 if(!k.sessions.has(s.key))throw Error('Expired')
 if(!action){
   if(r.intent==='switch')s.requestedLanguage=r.requestedLanguage
   const tanglish=/\b(enakku|venum|sollunga|pannunga|kaaram|kudunga|irukka|enna|evlo|pesunga|rendu|kammi|epdi|maathunga|aama|athoda|edhu|adhukku|rendayum)\b/i.test(text)
   const language=choose(text,tanglish?'ta-IN':detected,r,s.language)
   s.language=s.requestedLanguage&&!r.requestedLanguage&&!/[^\p{ASCII}₹]/u.test(text)?s.requestedLanguage:language
 }
 let message
 if(s.receipt)message='Your order has already been sent to the kitchen.'
 else if(repeating)message=s.lastAnswer
 else try{message=reply(k,s,r,text,question)}catch{s.review=null;message='Please clarify the item and quantity.'}
 if(!s.review&&!s.receipt)s.order.status='draft'
 s.lastAnswer=message
 let voiceUnavailable=false
 const tamil=s.language==='ta-IN'&&tamilMenuReply(k,message)
 if(tamil)message=tamil
 else if(call&&s.language!=='en-IN'){
   const localized=await localize(call,message,s.language,()=>model(call,[{role:'system',content:voiceStyle+s.language},{role:'user',content:message}]))
   if(localized)message=localized
   else voiceUnavailable=true
 }
 s.history.push({role:'user',content:text},{role:'assistant',content:message})
 s.history=s.history.slice(-12)
 return {reply:message,repeat:clarify(s.language),voiceUnavailable,language:s.language,order:s.order,receipt:s.receipt}
}
