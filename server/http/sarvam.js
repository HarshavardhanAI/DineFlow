// Transport is injectable so connectivity tests cannot spend API credits.
export function sarvam(key,transport){
 return (req,res,next)=>{
   const controller=new AbortController()
   res.on('close',()=>controller.abort())
   req.call=async(path,data)=>{
     await req.charge?.(req,path,data)
     const headers={'api-subscription-key':key}
     const body=data instanceof FormData?data:JSON.stringify(data)
     if(typeof body==='string')headers['Content-Type']='application/json'
     const signal=AbortSignal.any([controller.signal,AbortSignal.timeout(22000)])
     const response=await transport('https://api.sarvam.ai/'+path,{method:'POST',headers,body,signal})
     if(!response.ok)throw Error('Sarvam '+response.status)
     return response
   }
   next()
 }
}
