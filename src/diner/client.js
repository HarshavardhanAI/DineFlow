export function createClient(signal){
 return async function api(route,data){
   const raw=data instanceof Blob
   const response=await fetch('/api/'+route,{method:data?'POST':'GET',signal:AbortSignal.any([signal,AbortSignal.timeout(route==='turn'?140000:26000)]),
     headers:data?{'Content-Type':raw?'audio/wav':'application/json'}:{},body:raw?data:JSON.stringify(data)})
   if(response.status===429)throw Object.assign(Error('Credit limit'),{budget:true})
   if(!response.ok)throw Error('Connection failed')
   return route==='speak'?response:response.json()
 }
}
