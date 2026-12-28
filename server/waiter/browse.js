import {menu} from '../../shared/menu.js'

const categories=[
 ['RICE',/\b(rice|chawal|chaawal|saadam|sadam|annam)\b|चावल|சாதம்|சோறு|అన్నం|ಅನ್ನ|ചോറ്|भात|ভাত|ભાત|ਚੌਲ|ଭାତ/iu],
 ['INDIAN BREADS',/\b(breads?|rotis?|naans?)\b|रोटी|रोटियाँ/iu],
 ['BEVERAGES',/\b(drinks?|beverages?|something to drink)\b|पीने के लिए/iu],
 ['MAIN COURSE',/\b(main courses?|mains|curries|curry)\b/iu]
]
const namedRice=/\b(jeera|zeera|jira|cumin|bir[yi]ani|biryani)\b|जीरा|बिरयानी|பிரியாணி|ஜீரா|బిర్యానీ/iu
const words=['one','two','three','four','five','six','seven','eight','nine','ten']
export function browseIntent(k,s,text,r){
 if(['staff','complaint','allergy'].includes(r.intent)||r.intent==='order'&&r.operations?.length)return
 const q=text.trim().toLowerCase().replace(/[.!।]+$/u,'').trim()
 const named=k.food.filter(d=>[d.name,...d.regionalNames].some(n=>q.includes(n.toLowerCase())))
 if(named.length===1&&s.options?.includes(named[0].id)&&q.endsWith(named[0].name.toLowerCase())){
   const prefix=q.slice(0,-named[0].name.length).trim().replace(/^(?:i'll take|i will take|give me|add|order|please)\s*/,'')
   if(!prefix||words.includes(prefix)||/^\d+$/.test(prefix)){
     r.intent='order';r.operations=[{type:'ADD_ITEM',id:named[0].id,quantity:words.includes(prefix)?words.indexOf(prefix)+1:Number(prefix||1)}];return
   }
 }
 const found=categories.find(([name,pattern])=>pattern.test(q)&&!(name==='RICE'&&namedRice.test(q)))
 r.explicitCategory=found?.[0]
 const category=found?.[0]||(r.intent==='browse'&&Object.hasOwn(menu,r.category)?r.category:null)
 if(category&&!named.length&&!/\b(remove|cancel|avoid|without|don't|not|instead of|no rice)\b/.test(q)){
   r.intent='browse';r.category=category;r.operations=[]
   return
 }
 if(!s.options?.length)return
 const match=q.match(/^(?:(?:i(?:'ll| will) (?:take|have)|give me|add|order|please|can i get) )?(?:(\d+|one|two|three|four|five|six|seven|eight|nine|ten) (?:portions? |plates? )?(?:of )?)?(?:the )?(first|second|third|fourth|last|[1-4](?:st|nd|rd|th)|option [1-4])(?: one| option| item)?(?: please)?$/)
 let id
 if(match){
   const index=['first','second','third','fourth'].indexOf(match[2])
   id=s.options[match[2]==='last'?s.options.length-1:index>=0?index:Number(match[2].match(/\d/)[0])-1]
   if(!id){r.intent='clarify';r.operations=[];return}
 }else return
 const count=match[1]
 const quantity=words.includes(count)?words.indexOf(count)+1:/^\d+$/.test(count)?Number(count):1
 r.intent='order';r.operations=[{type:'ADD_ITEM',id,quantity}]
}
export function listCategory(k,s,category){
 const p=s.prefs
 const stock=k.food.filter(d=>d.category===category&&k.checkDishAvailability(d.id))
 const options=stock.filter(d=>k.compatible(d,p)&&
   (p.budget==null||s.order.total+d.price<=p.budget)&&
   (!p.minutes||k.getPreparationTime(d.id)<=p.minutes)&&
   (!p.mild||(d.spiceLevel!==null&&d.spiceLevel<=2)))
 s.options=options.map(d=>d.id)
 if(!stock.length)return 'Sorry, no '+category.toLowerCase()+' items are available right now. Would you like another category?'
 if(!options.length)return 'I cannot verify a '+category.toLowerCase()+' option that fits your requirements. Would you like me to ask the kitchen?'
 return 'We have '+options.map(d=>d.name+' for ₹'+d.price).join(', ')+'. '+(options.length===1?'Would you like this dish? If so, how many portions?':'Which would you like, and how many portions?')
}

export function fullMenuLanguage(text){
 const nativeMenus={'మీ దగ్గర ఏమి ఉంది':'te','ನಿಮ್ಮ ಬಳಿ ಏನು ಇದೆ':'kn','നിങ്ങളുടെ പക്കൽ എന്തൊക്കെ ഉണ്ട്':'ml','നിങ്ങളുടെ പക്കൽ എന്തൊക്കെയുണ്ട്':'ml','तुमच्याकडे काय आहे':'mr','আপনাদের কাছে কী আছে':'bn','আপনাদের কাছে কি আছে':'bn','તમારી પાસે શું છે':'gu','ਤੁਹਾਡੇ ਕੋਲ ਕੀ ਹੈ':'pa','ଆପଣଙ୍କ ପାଖରେ କଣ ଅଛି':'od'}
 const native=nativeMenus[text.trim().replace(/[?!।]+$/,'')]
 if(typeof native==='string')return native+'-IN'
 const q=text.toLowerCase().replace(/[.,?!।]/g,'').replace(/\s+/g,' ').trim()
   .replace(/^(?:hey |okay |ok |please |can you |could you |tell me )+/,'')
   .replace(/ (?:please|today|right now|to eat|here|sir|ji)$/,'')
 if(/^(?:what(?: is|'s|s) there(?: to eat)?|what can (?:i|we) eat|what food do you have)$/.test(q))return 'en-IN'
 if(/^(?:saa?p+a?i?da |saapta |sapda )?enna(?: enna)? (?:iruk+u|iruka)$/.test(q))return 'ta-IN'
 if(/^(?:what(?: else| all)? (?:do you have|have you got|do you serve|is available|can i order|can i get)|what(?: is|'s|s) (?:on )?(?:your |the )?menu|(?:(?:show|read|list|tell|give)(?: me)? )?(?:the |your )?(?:full |entire |whole |complete |all )?(?:menu(?: items)?|dishes|items|food options))$/.test(q))return 'en-IN'
 if(/^(?:(?:आपके पास |मेन्यू में |खाने में )?क्या(?: क्या)? है|(?:aapke paas |menu mein |khane mein )?kya(?: kya)? hai)$/u.test(q))return 'hi-IN'
 if(/^(?:சாப்பிட |உங்ககிட்ட )?என்ன(?: என்ன|ென்ன)? (?:இருக்கு|இருக்கிறது)$/.test(q))return 'ta-IN'
 return null
}

export function listMenu(k,s){
 s.focus=[];s.suggested=null;s.review=null
 const available=k.food.filter(d=>k.checkDishAvailability(d.id))
 s.options=available.map(d=>d.id)
 if(!available.length)return 'Sorry, nothing is available right now.'
 const groups=[]
 for(const section of Object.keys(menu)){
   const items=available.filter(d=>d.category===section)
   if(items.length)groups.push(section[0]+section.slice(1).toLowerCase()+': '+items.map(d=>d.name+' ₹'+d.price).join(', ')+'.')
 }
 const next=s.order.items.length?'What else would you like to add?':'What would you like to order?'
 return groups.join(' ')+(k.blocked(s)?' Please speak with staff before ordering.':' '+next)
}
