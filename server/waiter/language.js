import {languages} from './prompt.js'
const codes=['hi','bn','pa','gu','od','ta','te','kn','ml']
const scripts=[/\p{Script=Devanagari}/u,/\p{Script=Bengali}/u,/\p{Script=Gurmukhi}/u,/\p{Script=Gujarati}/u,/\p{Script=Oriya}/u,/\p{Script=Tamil}/u,/\p{Script=Telugu}/u,/\p{Script=Kannada}/u,/\p{Script=Malayalam}/u]
export function normalize(value){
 const code=String(value).toLowerCase().split(/[-_]/)[0].replace(/^or$/,'od')+'-IN'
 return languages.includes(code)?code:null
}
export function choose(text,detected,intent,previous){
 const speech=normalize(detected),model=normalize(intent.language)
 const requested=normalize(intent.requestedLanguage)
 if(requested)return requested
 if(speech&&speech!=='en-IN'&&!scripts.some(re=>re.test(text)))return speech
 const index=scripts.findIndex(re=>re.test(text))
 if(index===0)return [speech,model,previous].find(l=>['mr-IN','hi-IN'].includes(l))||'hi-IN'
 if(index>0)return codes[index]+'-IN'
 if(/^(ok|yes|no|confirm|cancel|okay|\d+)[.!? ]*$/i.test(text.trim()))return previous
 return speech||model||previous
}
const repeat={
 en:'Could you repeat that, please?',hi:'कृपया फिर से बोलेंगे?',ta:'தயவுசெய்து மீண்டும் சொல்ல முடியுமா?',
 te:'దయచేసి మళ్లీ చెబుతారా?',kn:'ದಯವಿಟ್ಟು ಮತ್ತೊಮ್ಮೆ ಹೇಳುತ್ತೀರಾ?',ml:'ദയവായി വീണ്ടും പറയാമോ?',
 mr:'कृपया पुन्हा सांगाल का?',bn:'দয়া করে আবার বলবেন?',gu:'કૃપા કરીને ફરી કહેશો?',pa:'ਕਿਰਪਾ ਕਰਕੇ ਦੁਬਾਰਾ ਦੱਸੋਗੇ?',od:'ଦୟାକରି ପୁଣି କହିବେ କି?'
}
export const clarify=lang=>repeat[lang.slice(0,2)]
function numbers(text){
 const ascii=text.replace(/[०-९০-৯੦-੯૦-૯୦-୯௦-௯౦-౯೦-೯൦-൯]/gu,c=>String((c.charCodeAt(0)&127)-102))
 return JSON.stringify((ascii.replace(/(\d),(?=\d{3}\b)/g,'$1').match(/\d+/g)||[]).sort())
}

export function targetLanguage(s,text,detected,intent={}){
 const tanglish=/\b(enakku|venum|sollunga|pannunga|kaaram|kudunga|irukka|enna|evlo|pesunga|rendu|kammi|epdi|maathunga|aama|athoda|edhu|adhukku|rendayum)\b/i.test(text)
 if(s.requestedLanguage&&!intent.requestedLanguage&&!/[^\p{ASCII}₹]/u.test(text))return s.requestedLanguage
 return choose(text,tanglish?'ta-IN':detected,intent,s.language)
}

export function matchesLanguage(text,language){
 if(typeof text!=='string'||!text.trim()||text.length>1200)return false
 const code=language.slice(0,2)
 const index=code==='mr'?0:codes.indexOf(code)
 if(code==='en')return /[a-z]/i.test(text)&&!scripts.some(re=>re.test(text))
 return !!scripts[index]?.test(text)&&!scripts.some((re,i)=>i!==index&&re.test(text))
}

export function validReply(original,text,language){
 return matchesLanguage(text,language)&&numbers(text)===numbers(original)
}

// Only an English source may be sent to Translate with source_language_code=en-IN.
export async function localize(call,message,language,render,trace){
 if(matchesLanguage(message,language))return message
 if(render){
   try{
     const result=await render()
     if(validReply(message,result?.reply,language))return result.reply
   }catch{/* Fall through to Translate for an English source. */}
 }
 if(language==='en-IN'||!matchesLanguage(message,'en-IN'))return null
 trace?.('Translate fallback · '+language)
 try{
   const response=await call('translate',{input:message,model:'sarvam-translate:v1',source_language_code:'en-IN',target_language_code:language})
   const {translated_text}=await response.json()
   if(validReply(message,translated_text,language))return translated_text
 }catch{/* Preserve the original text without playing the wrong voice. */}
 return null
}
