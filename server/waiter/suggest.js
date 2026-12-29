// Parse clear recommendation constraints without treating a side or a
// negated flavour as the requested dish. Leave uncertain turns to the LLM.
export function localSuggestion(text){
 const q=text.toLowerCase().replace(/[-,?!]/g,' ').replace(/\s+/g,' ').trim()
 if(!/\b(suggest|recommend|pick|craving|hungry|recommendation|recommendations)\b/.test(q))return
 if(/\b(allerg\w*|without|vegan|vegetarian|jain|diet|gluten|lactose|nuts?|dairy|avoid|garlic|onion|add|order|remove|instead|except|people|minutes|another|other|else|paneer|biryani|lassi|chole|dosa)\b/.test(q))return
 const mild=/காரம் வேண்டாம்|kaaram? (?:kammi|kura)|\b(mild|non spicy|not (?:too )?spicy|less spicy)\b/.test(q)
 const meal=/\b(dinner|lunch|meal|combos?)\b/.test(q)
 const gravy=/\b(curry|curries|gravy)\b/.test(q)
 const drink=/\b(drinks?|beverages?)\b/.test(q)
 const budget=q.match(/(?:₹|under |below |within |budget (?:of )?|rs\.? *)\s*(\d+)|(\d+) (?:rupees|rs)\b/)
 if(/\d/.test(q)&&(!budget||q.match(/\d+/g).length!==1))return
 const dislikes=[],flavours=[]
 for(const taste of ['creamy','smoky','sweet','tangy','buttery','peppery','spicy','refreshing']){
   if(!q.includes(taste)||taste==='spicy'&&(mild||drink&&meal))continue
   if(['not ','no ','nothing ','non '].some(prefix=>q.includes(prefix+taste)))dislikes.push(taste)
   else flavours.push(taste)
 }
 if(!mild&&/\b(?:kick|hot and spicy|kaarama?|karama?)\b|காரம/.test(q)&&!drink)flavours.push('spicy')
 if(!meal&&!gravy&&!drink&&!mild&&!flavours.length&&!budget)return
 const preferences={meal:meal&&!drink&&!gravy,mild,flavours:[...new Set(flavours)]}
 if(dislikes.length)preferences.dislikes=dislikes
 if(budget)preferences.budget=Number(budget[1]||budget[2])-Number(/under |below /.test(q))
 const category=drink?'BEVERAGES':gravy?'MAIN COURSE':/\brice\b/.test(q)?'RICE':null
 return {intent:'recommend',category,foodOnly:!category,taste:true,preferences,language:/kaaram|pannunga|kooda/.test(q)?'ta-IN':'en-IN'}
}