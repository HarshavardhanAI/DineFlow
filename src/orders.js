import {menu} from './menu.js'
export const catalog=Object.values(menu).flat().map(([name,unitPrice])=>({name,unitPrice,id:name.toLowerCase().replaceAll(' ','_')}))
export const state={isSeated:false,currentSeatId:null,currentTableId:null,isScanning:false,isPhoneVisible:false,isVoiceSessionActive:false,isListening:false,isSpeaking:false,currentOrder:null,confirmedOrders:{},transition:false}
export const blank=tableId=>({tableId,items:[],total:0,status:'draft'})
export function change(order,ops){
 if(!Array.isArray(ops)||ops.length>24||order.status==='confirmed')throw Error('Invalid actions')
 const next=structuredClone(order)
 for(const {type,id,quantity} of ops){
   if(type==='CONFIRM_ORDER'){
     if(ops.length!==1||order.status!=='pending_confirmation'||!order.items.length)throw Error('Review first')
     next.status='confirmed'
     continue
   }
   if(type==='VIEW_ORDER')continue
   if(type==='REQUEST_CONFIRMATION'){
     if(next.items.length)next.status='pending_confirmation'
     continue
   }
   next.status='draft'
   if(['CANCEL_ORDER','CLEAR_ORDER'].includes(type)){next.items=[];continue}
   const food=catalog.find(f=>f.id===id)
   const existing=next.items.find(i=>i.id===id)
   if(!food)throw Error('Unknown dish')
   if(type==='REMOVE_ITEM'&&existing){next.items.splice(next.items.indexOf(existing),1);continue}
   if(!Number.isInteger(quantity)||quantity<1||quantity>99)throw Error('Invalid quantity')
   if(type==='ADD_ITEM'&&!existing)next.items.push({...food,quantity})
   else if(type==='ADD_ITEM'&&existing.quantity+quantity<=99)existing.quantity+=quantity
   else if(type==='UPDATE_QUANTITY'&&existing)existing.quantity=quantity
   else throw Error('Check that change')
 }
 next.total=next.items.reduce((sum,i)=>sum+i.quantity*i.unitPrice,0)
 return next
}
export function summary(order,lang){
 const items=order.items.map(i=>i.quantity+' '+i.name).join(', ')
 return items+(lang==='hi-IN'?'। कुल '+order.total+' रुपये। ऑर्डर पक्का करें?':'. Total '+order.total+' rupees. Shall I place this order?')
}
