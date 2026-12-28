import {localSuggestion} from './waiter/suggest.js'
import {nativeRequest} from './waiter/native.js'
import {routeRequest} from './waiter/requests.js'
import {menuQuestion,tamilMenuReply} from './waiter/menu-answer.js'
import {fullMenuLanguage} from './waiter/browse.js'
import {targetLanguage,localize,clarify,matchesLanguage} from './waiter/language.js'
import {voiceStyle} from './waiter/prompt.js'
import {offeredChoice,repeatRequest,plain,confirms,danger} from './waiter/rules.js'
import {mock} from './waiter/mock.js'
import {model} from './waiter/model.js'
import {reply} from './waiter/respond.js'
import {chat} from './waiter/brain.js'

export async function converse(k,s,{text,action,detected},call,trace){
 let r
 const offline=!action&&!call
 const choice=offline&&offeredChoice(k,s,text)
 const repeating=!action&&s.lastAnswer&&repeatRequest.test(plain(text))
 const question=offline&&(menuQuestion(k,text)||routeRequest(k,s,text)||nativeRequest(k,s,text)||localSuggestion(text))
 const menuLanguage=offline&&fullMenuLanguage(text)
 if(s.receipt)r={intent:'submitted',language:s.language}
 else if(action){
   text=action.type
   r={intent:'order',operations:[action],language:s.language}
   if(action.type==='CONFIRM_ORDER')text='confirm'
 }else if(danger.test(text))r={intent:'allergy',language:s.language}
 else if(repeating)r={language:/[a-z]/i.test(text)?'en-IN':s.language}
 else if(call&&!(confirms(text)&&s.review&&s.order.status==='pending_confirmation')){
   if(k.blocked(s))r={answer:'Please speak with staff before ordering.'}
   else r=await chat(k,s,text,detected,call,trace)
 }else if(question)r=question
 else if(choice)r={intent:'order',operations:[choice],language:s.language}
 else if(confirms(text)&&!s.suggested&&(s.review||s.order.items.length)){
   const type=s.review&&s.order.status==='pending_confirmation'?'CONFIRM_ORDER':'REQUEST_CONFIRMATION'
   r={intent:'order',operations:[{type}],language:s.language}
 }
 else if(menuLanguage)r={intent:"menu",language:menuLanguage}
 else r=mock(s,text,k)
 if(!k.sessions.has(s.key))throw Error('Expired')
 if(!action){
   if(r.requestedLanguage)s.requestedLanguage=r.requestedLanguage
   s.language=targetLanguage(s,text,detected,r)
 }
 let message
 if(s.receipt)message='Your order has already been sent to the kitchen.'
 else if(repeating)message=s.lastAnswer
 else if(r.answer){
   message=r.answer
   if(!r.reviewed)s.review=null
 }
 else try{message=reply(k,s,r,text,question)}catch{s.review=null;message='Please clarify the item and quantity.'}
 if(!s.review&&!s.receipt)s.order.status='draft'
 if(!r.answer)trace?.('Local handling · '+(repeating?'repeat':r.intent||'mock'))
 let voiceUnavailable=false
 const tamil=!r.answer&&s.language==='ta-IN'&&tamilMenuReply(k,message)
 if(tamil)message=tamil
 else if(call){
   if(matchesLanguage(message,s.language)){
     if(r.generated)trace?.('Direct 105B reply · '+s.language)
   }else{
     const render=async()=>{
       trace?.('105B · render in '+s.language)
       return model(call,[{role:'system',content:voiceStyle+s.language},{role:'user',content:message}])
     }
     // A model answer in English has already had its generation attempt.
     const fallbackOnly=r.generated&&matchesLanguage(message,'en-IN')
     const localized=await localize(call,message,s.language,fallbackOnly?null:render,trace)
     if(localized)message=localized
     else{
       trace?.('Language check failed · text only')
       voiceUnavailable=true
     }
   }
 }
 s.lastAnswer=message
 s.history.push({role:'user',content:text},{role:'assistant',content:message})
 s.history=s.history.slice(-12)
 return {reply:message,repeat:clarify(s.language),voiceUnavailable,language:s.language,order:s.order,receipt:s.receipt}
}
