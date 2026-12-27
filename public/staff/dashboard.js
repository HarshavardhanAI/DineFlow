
const $=q=>document.querySelector(q),notice=$('#notice'),dialog=$('dialog')
let password='',previous='',dirty=false,version='',pending=false
function add(parent,tag,text,click){
 const el=document.createElement(tag);el.textContent=text??'';parent.append(el)
 if(click)el.onclick=click
 return el
}
async function request(data){
 const r=await fetch('/api/staff',{method:data?'POST':'GET',headers:{Authorization:'Bearer '+password,'Content-Type':'application/json'},body:JSON.stringify(data)})
 if(!r.ok)throw Error(r.status===401?'Staff password required.':(await r.json()).error)
 return data?null:r.json()
}
async function save(data){
 try{await request(data);dirty=false;version='';dialog.close();await load();notice.textContent='Saved.'}
 catch(e){(dialog.open?$('dialog p[role]'):notice).textContent=e.message+' Reload for latest stock.'}
}
function recipe(d,fields){
 dialog.querySelector('h2').textContent=d.name
 $('dialog p[role]').textContent=''
 $('textarea').value=JSON.stringify(Object.fromEntries(fields.map(f=>[f,d[f]])),null,2)
 $('dialog button').onclick=()=>{
   try{save({kind:'stock',id:d.id,patch:{...JSON.parse($('textarea').value),version:d.version}})}
   catch{$('dialog p[role]').textContent='Check JSON syntax.'}
 }
 dialog.showModal()
}
$('#cancel').onclick=()=>dialog.close()
function drawStock({stock,fields}){
 const body=$('tbody');body.replaceChildren()
 for(const d of stock){
   const row=add(body,'tr');add(row,'td',d.name+' · ₹'+d.price)
   const patch={version:d.version}
   for(const field of ['available','temporary','remainingPortions','estimatedPrepMinutes']){
     const input=add(add(row,'td'),'input'),flag=typeof d[field]==='boolean'
     input.type=flag?'checkbox':'number';input.setAttribute('aria-label',d.name+' '+field)
     if(flag)input.checked=d[field];else input.value=d[field]
     input.oninput=()=>{for(const other of body.rows)if(other!==row)for(const field of other.querySelectorAll('input,button'))field.disabled=true;dirty=true;patch[field]=flag?input.checked:input.valueAsNumber}
   }
   add(row,'td',d.orderable?d.minutes+' min':'Off menu')
   add(add(row,'td'),'button','Save',()=>save({kind:'stock',id:d.id,patch}))
   add(add(row,'td'),'button','Recipe',()=>recipe(d,fields))
 }
}
async function load(){
 if(pending)return
 pending=true
 try{
   const data=await request()
   $('#desk').hidden=$('#logout').hidden=false;$('#login').hidden=true
   $('#work').textContent=data.workload+' active in the kitchen'
   const key=JSON.stringify([data.orders,data.tickets])
   if(previous!==key){
     previous=key
     $('#tickets').textContent=data.tickets.length?'':'No open requests.'
     for(const t of data.tickets){
       const card=add($('#tickets'),'article')
       add(card,'strong','Table '+t.tableId+(t.safety?' · Allergy review required':''))
       add(card,'div',t.text)
       add(card,'button','Handled in person',()=>save({kind:'ticket',id:t.id}))
     }
     $('#orders').textContent=data.orders.length?'':'Waiting for confirmed orders.'
     for(const o of data.orders){
       const card=add($('#orders'),'article')
       add(card,'strong','Table '+o.tableId+' · '+o.status)
       for(const i of o.items)add(card,'div',i.quantity+' × '+i.name+(i.customization?' · '+i.customization:''))
       add(card,'b','₹'+o.total+' · '+o.minutes+' min');add(card,'br')
       const choices={'Order received':['Accepted','Rejected'],Accepted:['Preparing','Rejected'],Preparing:['Ready','Rejected'],Ready:['Served']}
       for(const status of choices[o.status]||[])add(card,'button',({Accepted:'Accept',Rejected:'Reject'})[status]||status,()=>save({kind:'order',id:o.id,status}))
     }
   }
   const v=JSON.stringify(data.stock)
   if(!dirty&&!dialog.open&&version!==v){drawStock(data);version=v}
 }catch(e){notice.textContent=e.message}
 finally{pending=false}
}
$('#logout').onclick=()=>location.reload()
$('#login').onsubmit=e=>{e.preventDefault();password=$('#login input').value;$('#login input').value='';notice.textContent='';load()}
setInterval(()=>{if(!$('#desk').hidden&&!document.hidden)load()},2000)
