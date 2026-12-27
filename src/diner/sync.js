import {state} from '../orders.js'
import {updateOrderScreen} from '../scene/displays.js'
let version=0
export function showOrder(id,order){
 version++
 if(!order||['Served','Rejected'].includes(order.status))delete state.confirmedOrders[id]
 else state.confirmedOrders[id]=order
 updateOrderScreen(id,order??undefined)
}
export function syncKitchen(){
 let previous=''
 async function poll(){
   const current=version
   try{
     if(document.hidden)return
     const response=await fetch('/api/screens',{signal:AbortSignal.timeout(5000)})
     if(!response.ok)return
     const data=await response.json(),key=JSON.stringify(data)
     if(current!==version||key===previous)return
     previous=key
     for(const id of ['01','02'])showOrder(id,data[id])
   }catch{/* Keep the last verified receipt while offline. */}
   finally{setTimeout(poll,1500)}
 }
 poll()
}
