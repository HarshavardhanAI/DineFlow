import {createClient} from './client.js'
import {state as s,blank,catalog} from '../orders.js'
import {audioManager} from './audio.js'
import {showOrder} from './sync.js'

export function assistant(close,ctx){
 const id=s.currentTableId,controller=new AbortController(),signal=controller.signal
 s.currentOrder=blank(id)
 let repeat='कृपया फिर से बोलेंगे?',submitted=false,session,revision=0,mock,muted=true,busy=false,lang='hi-IN',retry
 const ui=document.createElement('aside')
 ui.innerHTML=`<header><strong>DESI DHABA</strong><button aria-label="Close">×</button></header>
 <h2>Your voice waiter</h2><small>Table ${id}</small>
 <div class="orb">III</div><b role="status">Connecting…</b>
 <div class="chat" aria-live="polite"></div>
 <section class="cart"><strong>Your order</strong><div></div><p></p></section>
 <div class="actions"><select aria-label="Choose dish"></select><button>Add</button></div>
 <form><input aria-label="Message" placeholder="Type your request…" maxlength="800" required><button>Send</button></form>
 <label class="actions">Mic language <select class="speech-language"><option value="">Auto-detect</option></select></label>
 <button class="review">Review order</button>
 <div class="actions"><button class="mic">Enable mic</button><button class="retry" hidden>Retry</button><button class="end">End</button></div>`
 document.body.append(ui)
 const el=q=>ui.querySelector(q),chat=el('.chat'),select=el('select'),input=el('input')
 const speechLanguage=el('.speech-language')
 for(const [code,label] of Object.entries({en:'English',hi:'हिन्दी',ta:'தமிழ்',te:'తెలుగు',kn:'ಕನ್ನಡ',ml:'മലയാളം',mr:'मराठी',bn:'বাংলা',gu:'ગુજરાતી',pa:'ਪੰਜਾਬੀ',od:'ଓଡ଼ିଆ'}))
   speechLanguage.add(new Option(label,code+'-IN'))
 const audio=audioManager(ctx,signal,blob=>turn(blob))
 el('header button').onclick=el('.end').onclick=close
 for(const item of catalog)select.add(new Option(item.name+' · ₹'+item.unitPrice,item.id))
 const status=text=>el('b').textContent=text
 function say(role,content){

   const row=document.createElement('div')
   row.textContent=(role==='user'?'You · ':'Waiter · ')+content
   chat.append(row);chat.scrollTop=chat.scrollHeight
 }
 const api=createClient(signal)
 function render(){
   const order=s.currentOrder,rows=el('.cart div')
   rows.textContent=order.items.length?'':'No items added yet'
   for(const item of order.items){
     const row=document.createElement('div')
     row.textContent=item.name+' ×'+item.quantity+' · ₹'+item.quantity*item.unitPrice+(item.customization?' · '+item.customization:'')
     for(const delta of [-1,1]){
       const button=document.createElement('button')
       button.textContent=delta>0?'+':'−'
       button.onclick=()=>act({type:item.quantity+delta?'UPDATE_QUANTITY':'REMOVE_ITEM',id:item.id,quantity:item.quantity+delta})
       row.append(button)
     }
     rows.append(row)
   }
   el('.cart p').textContent='Total   ₹'+order.total+(order.minutes?' · ~'+order.minutes+' min':'')
   el('.review').textContent=order.status==='pending_confirmation'?'Confirm order':'Review order'
   el('.review').hidden=!order.items.length||!!submitted
   for(const b of ui.querySelectorAll('button:not(header button,.end,.retry)'))b.disabled=busy||mock===undefined||!!submitted
   el('.mic').hidden=!!mock
   el('.mic').textContent=muted?'Enable mic':'Mute'
   el('.retry').hidden=!retry
 }
 function ready(){
   if(signal.aborted)return
   busy=false;s.isSpeaking=false
   audio.listening(!muted&&!mock&&!retry&&!submitted)
   ui.classList.toggle('pulse',s.isListening)
   if(!retry)status(submitted?'Order confirmed':s.currentOrder.status==='pending_confirmation'?'Awaiting confirmation…':mock?'Development mock · Text only':s.isListening?'Listening…':'Mic off · Type or enable mic')
   render()
 }
 function limited(error){
   if(!error?.budget)return false
   muted=true;retry=null;ready()
   status('₹20 demo limit for this IP. Insufficient credits for this request.')
   return true
 }
 function fail(fn,message='Connection failed'){
   if(signal.aborted)return
   retry=fn;status(message);ready()
 }
 function pause(){
   busy=true;retry=null;audio.listening(false);ui.classList.remove('pulse');render()
 }
 async function speak(text){
   if(signal.aborted)return
   pause()
   try{
     if(!mock){
       s.isSpeaking=true;status('Speaking…');ui.classList.add('pulse')
       await audio.play(await api('speak',{text,language:lang}))
       await new Promise(resolve=>setTimeout(resolve,250))
     }
     if(signal.aborted)return
     ready()
     if(submitted)setTimeout(()=>{if(!signal.aborted)close()},1500)
   }catch(error){if(!limited(error))fail(()=>speak(text),submitted?'Order confirmed · Audio failed':'Voice playback failed')}
 }
 function answer(text){say('assistant',text);return speak(text)}
 function stock(items){
   for(const option of select.options){
     const d=items.find(f=>f.id===option.value)
     option.textContent=d.name+' · ₹'+d.price+(d.orderable?'':' · unavailable')
   }
 }
 async function send(payload,requestId=crypto.randomUUID()){
   if(signal.aborted||submitted)return
   pause();status('Checking kitchen…')
   try{
     const result=await api('turn',{...payload,session,revision,requestId})
     if(signal.aborted)return
     revision=result.revision;lang=result.language;repeat=result.repeat
     s.currentOrder=result.order;stock(result.stock)
     if(result.receipt){submitted=true;showOrder(id,result.receipt)}
     if(result.voiceUnavailable){say('assistant',result.reply);ready();status('Translation unavailable · Text only');return}
     return answer(result.reply)
   }catch(error){if(!limited(error))fail(()=>send(payload,requestId),'Unable to verify kitchen details. Retry.')}
 }
 function act(action){
   if(!busy&&session)send({action})
 }
 el('.actions button').onclick=()=>act({type:'ADD_ITEM',id:select.value,quantity:1})
 el('.review').onclick=()=>act({type:s.currentOrder.status==='pending_confirmation'?'CONFIRM_ORDER':'REQUEST_CONFIRMATION'})
 el('.retry').onclick=()=>retry?.()
 el('.mic').onclick=async()=>{
   pause()
   try{
     if(muted)await audio.enable()
     muted=!muted;ready()
   }catch{muted=true;fail(()=>el('.mic').click(),'Microphone permission required')}
 }
 async function turn(input){
   if(busy||signal.aborted||submitted)return
   pause();status('Understanding…')
   let text=input,detected
   try{
     if(input instanceof Blob){
       const speech=await api('listen'+(speechLanguage.value?'?language='+speechLanguage.value:''),input)
       text=speech.transcript?.trim();detected=speech.language
     }
     if(signal.aborted)return
     if(!text){await answer(repeat);return}
     say('user',text)
     await send({text,detected})
   }catch(error){if(!limited(error))fail(()=>text instanceof Blob?ready():turn(text))}
 }
 el('form').onsubmit=e=>{e.preventDefault();if(mock!==undefined&&!busy&&input.value.trim()){turn(input.value.trim());input.value=''}}
 async function connect(){
   pause()
   try{
     const mode=await api('session',{seat:s.currentSeatId})
     if(signal.aborted)return
     if(mode.tableId!==id)throw Error('Wrong table')
     session=mode.session;stock(mode.stock);mock=mode.mock
     el('strong').textContent=mock?'DEVELOPMENT MOCK':'SARVAM AI'
     if(mock){lang='en-IN';input.placeholder='Try 3 Butter Naan'}
     if(mode.active)return answer('Your order status is '+mode.active+'. How can I help?')
     answer('Namaste ji! Desi Dhaba mein aapka swagat hai. Aaj kya khana pasand karenge?')
   }catch{fail(connect,'Kitchen availability could not be verified.')}
 }
 connect()
 return ()=>{
   if(session)fetch('/api/end',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({session}),keepalive:true}).catch(()=>{})
   controller.abort();s.isSpeaking=s.isListening=false;s.currentOrder=null
   ui.classList.add('leaving');setTimeout(()=>ui.remove(),240)
 }
}
