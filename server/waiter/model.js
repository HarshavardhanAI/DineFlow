export async function model(call,messages){
 const response=await call('v2/chat/completions',{messages,model:'sarvam-105b',reasoning_effort:null,max_tokens:1100,response_format:{type:'json_object'}})
 const content=(await response.json()).choices?.[0]?.message?.content
 try{
   const parsed=JSON.parse(content)
   if(parsed&&typeof parsed==='object'&&!Array.isArray(parsed))return parsed
 }catch{}
 return {intent:'clarify'}
}
