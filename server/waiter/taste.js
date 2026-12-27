// Typical sensory descriptions only. Never use these to infer ingredients,
// dietary suitability, exact heat levels, portions or kitchen capabilities.
const styles={
 dal_makhani:'creamy, buttery and gently smoky',
 paneer_butter_masala:'creamy and buttery with a mildly sweet, tangy finish',
 kadai_paneer:'bold, peppery and spicy with a savoury finish',
 chole_masala:'tangy, earthy and spicy',
 tandoori_roti:'mild and savoury with a smoky edge',
 butter_naan:'mild, buttery and slightly sweet',
 lachha_paratha:'rich, savoury and toasty',
 jeera_rice:'mild, aromatic and earthy',
 veg_biryani:'aromatic, savoury and often spicy',
 sweet_lassi:'sweet, creamy and gently tangy',
 masala_chai:'aromatic with warm spice notes',
 fresh_lime_soda:'tangy, citrusy and refreshing'
}
const mild=new Set(['dal_makhani','paneer_butter_masala','jeera_rice','butter_naan','tandoori_roti','sweet_lassi','fresh_lime_soda'])
const tastes=['creamy','buttery','spicy','sweet','tangy','smoky','savoury','rich','aromatic','refreshing','peppery','earthy','mild','salty','sour','bitter']
const clean=t=>t.toLowerCase().replace(/savory/g,'savoury').replace(/smokey/g,'smoky').replace(/hot and spicy/g,'spicy')
export function sensory(d){
 const verified=d.flavour.length>0
 const description=verified?d.flavour.join(', '):styles[d.id]
 const words=clean([description,d.sweetness,d.richness,d.texture].filter(Boolean).join(' ')).split(/[^a-z]+/)
 const tags=new Set(tastes.filter(t=>words.includes(t)))
 if(d.spiceLevel!=null){
   tags.delete('spicy');tags.delete('mild')
   if(d.spiceLevel<=2)tags.add('mild')
   if(d.spiceLevel>=4)tags.add('spicy')
 }else if(!verified&&mild.has(d.id))tags.add('mild')
 return {verified,description,tags}
}
export function describe(d,field){
 if(field==='spiceLevel'&&d.spiceLevel!=null)return d.name+' is rated '+d.spiceLevel+' out of 5 for heat.'
 if(['texture','sweetness','richness'].includes(field)&&d[field])return d.name+' — '+d[field]+'.'
 const {verified,description}=sensory(d)
 const heat=d.spiceLevel==null?'':' Heat: '+d.spiceLevel+'/5.'
 return d.name+(verified?' is ':' is typically ')+description+'.'+heat
}
export function tasteIntent(k,s,text,r){
 if(r.intent==='compare'||['staff','complaint','allergy'].includes(r.intent)||r.preferences?.allergies?.length)return
 const q=clean(text)
 const names=k.food.filter(d=>[d.name,...d.regionalNames].some(n=>q.includes(n.toLowerCase())))
 const bare=names.reduce((t,d)=>t.replace(d.name.toLowerCase(),''),q)
 const p=r.preferences??={}
 if(names.length&&r.intent==='order'&&r.operations?.length&&!/[?]|taste|flavou?r|how spicy|is it/.test(q))return
 const ask=/\b(tastes?|flavou?rs?|how spicy|how hot|how sweet|spice level|difference|compare)\b|स्वाद|சுவை/.test(q)
 const wants=/\b(recommend|suggest|craving|something|which|looking for|feel like|want|like to eat)\b/.test(q)
 const mildRequest=/\b(non[ -]?spicy|not (too |very )?spicy|less spicy|mild|no heat|low spice)\b/.test(bare)
 const detected=tastes.filter(t=>new RegExp('\\b'+t+'\\b').test(bare)&&!(mildRequest&&t==='spicy'))
 const fields=['flavour','flavor','taste','spiceLevel','richness','sweetness','texture']
 const question=ask||detected.length&&/^(is|are|does|how|what)\b/.test(q)
 const ref=q.match(/\b(first|second|third|fourth)\b/)
 const inquiry=question||r.intent==='explain'&&fields.includes(r.field)||fields.includes(r.intent)
 const ids=names.length?names.map(d=>d.id):Array.isArray(r.ids)?r.ids:[]
 if(inquiry&&!wants&&(ids.length||s.focus?.length||s.options?.length||ask)){
   r.intent='explain';r.operations=[]
   const option=ref&&s.options?.[['first','second','third','fourth'].indexOf(ref[1])]
   r.ids=option?[option]:ids.length?[...new Set([...ids,...(Array.isArray(r.ids)?r.ids:[])])]:s.focus?.length?s.focus:s.options||[]
   if(!['texture','richness','sweetness','spiceLevel'].includes(r.field))r.field=/spicy|spice level|how hot/.test(q)?'spiceLevel':'flavour'
   delete p.flavours;delete p.mild
   return
 }
 const supplied=Array.isArray(p.flavours)?p.flavours:Array.isArray(p.flavors)?p.flavors:[]
 const requested=detected.length||mildRequest||supplied.length||p.mild
 if(!requested||(!wants&&r.intent==='order')||(!wants&&names.length&&r.intent!=='recommend'))return
 if(['time','availability','explain'].includes(r.intent)&&!wants&&!ask)return
 const avoid=detected.filter(t=>new RegExp("(?:not|no|avoid|dislike|don't like|do not like) (?:too )?"+t+'\\b').test(bare))
 if(avoid.length)p.dislikes=[...new Set([...s.prefs.dislikes,...avoid])]
 const flavours=detected.length?detected:supplied.map(x=>clean(String(x)))
 p.flavours=flavours.filter(t=>!avoid.includes(t)&&t!=='mild'&&!(mildRequest&&t==='spicy'))
 if(mildRequest||flavours.includes('mild'))p.mild=true
 if(p.flavours.includes('spicy'))p.mild=false
 if(/\b(with|alongside|pair with|goes with) (?:a |some |butter )?(naan|roti|bread|paratha)\b/.test(q)){
   r.category='MAIN COURSE';r.pairing=true
 }else if(!r.category&&/\b(food|eat|dish|dishes)\b/.test(q))r.foodOnly=true
 if(r.intent!=='browse'&&r.category==null&&/\b(drink|beverage)s?\b/.test(q))r.category='BEVERAGES'
 r.intent='recommend';r.operations=[];r.taste=true
}

// Compare the last spoken options without changing their ordinal positions.
export function compareChoices(k,s,text,r){
 if(!s.options?.length||['staff','complaint','allergy'].includes(r.intent)||r.preferences?.allergies?.length)return
 const q=clean(text)
 if(/\b(entire|whole|full|anywhere|other dishes|menu|instead|order|add|remove|cancel|give me|first|second|third|fourth)\b/.test(q))return
 const named=k.food.filter(d=>[d.name,...d.regionalNames].some(n=>q.includes(n.toLowerCase())))
 if(named.length===1||named.some(d=>!s.options.includes(d.id)))return
 if(r.explicitCategory&&!s.options.some(id=>k.dish(id).category===r.explicitCategory))return
 const question=/\b(which|what|spicier|spiciest|hotter|hottest|milder|mildest|sweeter|creamier|among these)\b|कौन|किसमें|எது|எந்த|ఏది|ಯಾವ|ഏത്|কোন|કયું|ਕਿਹੜ|କେଉଁ/.test(q)
 const mild=/less spicy|not spicy|non.spicy|mild|कम तीखा|காரம் குறை/.test(q)
 const heat=/spic(y|ier|iest)|hot(ter|test)?\b|तेज़|तीख|காரம்|காரம|కారం|ಖಾರ|എരിവ്|ঝাল|તીખ|ਤਿੱਖ|ରାଗ/.test(q)
 const target=r.compareTaste==='mild'||mild?'mild':heat?'spicy':/sweet/.test(q)?'sweet':/cream/.test(q)?'creamy':tastes.find(t=>q.includes(t))||r.compareTaste
 if(!tastes.includes(target)||(!question&&!r.compareTaste))return
 r.intent='compare';r.operations=[];r.preferences={};r.compareTaste=target
}
export function comparison(k,s,target){
 const options=s.options.map(id=>k.dish(id)).filter(d=>k.checkDishAvailability(d.id)&&k.compatible(d,s.prefs))
 s.focus=[]
 if(!options.length)return 'Those options are sold out. Would you like to see other dishes?'
 const heat=['spicy','mild'].includes(target)
 const rated=heat&&options.every(d=>d.spiceLevel!=null)
 const ranked=rated?[...options].sort((a,b)=>(a.spiceLevel-b.spiceLevel)*(target==='mild'?1:-1)):options
 const matches=ranked.filter(d=>rated?d.spiceLevel===ranked[0].spiceLevel:sensory(d).tags.has(target))
 if(matches.length===1)s.focus=[matches[0].id]
 if(rated)return ranked.map(d=>describe(d,'spiceLevel')).join(' ')
 if(!matches.length)return 'None of those is typically '+target+'. Would you like a different option?'
 if(heat&&matches.length===1&&options.length===2){
   const other=options.find(d=>d!==matches[0])
   const opposite=target==='spicy'?'mild':'spicy'
   if(sensory(other).tags.has(opposite)){
     s.suggested=matches[0].id
     return matches[0].name+' is usually '+(target==='spicy'?'spicier':'milder')+' than '+other.name+'. Would you like '+matches[0].name+'?'
   }
 }
 return matches.map(d=>describe(d,'flavour')).join(' ')
}
