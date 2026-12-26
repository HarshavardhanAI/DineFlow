import {normalize} from './language.js'
import express from 'express'
import {Readable} from 'node:stream'
import {languages} from './prompt.js'
import {kitchenRoutes} from './routes.js'
import {existsSync} from 'node:fs'
if(existsSync('.env'))process.loadEnvFile('.env')
const key=process.env.SARVAM_API_KEY?.trim()
export const api=express.Router()
api.use((req,res,next)=>{
 res.set('Cache-Control','no-store')
 if(req.headers['sec-fetch-site']==='cross-site'||(req.headers.origin&&req.headers.origin!==(process.env.VERCEL?'https://':'http://')+req.headers.host))return res.sendStatus(403)
 next()
})
api.get('/mode',(req,res)=>res.json({mock:!key}))
api.use(express.json({limit:'32kb'}))
api.use((req,res,next)=>{
 if(!key)return next()
 const controller=new AbortController()
 res.on('close',()=>controller.abort())
 req.call=async(path,data)=>{
   const headers={'api-subscription-key':key}
   const body=data instanceof FormData?data:JSON.stringify(data)
   if(typeof body==='string')headers['Content-Type']='application/json'
   const result=await fetch('https://api.sarvam.ai/'+path,{method:'POST',headers,body,signal:AbortSignal.any([controller.signal,AbortSignal.timeout(22000)])})
   if(!result.ok)throw Error('Sarvam '+result.status)
   return result
 }
 next()
})
kitchenRoutes(api,key)
api.use((req,res,next)=>key?next():res.sendStatus(503))
api.post('/listen',express.raw({type:'audio/wav',limit:'1mb'}),async(req,res)=>{
 if(!Buffer.isBuffer(req.body)||req.body.toString('ascii',0,4)!=='RIFF')return res.sendStatus(400)
 const data=new FormData()
 data.set('file',new Blob([req.body],{type:'audio/wav'}),'turn.wav')
 data.set('model','saaras:v4');data.set('mode','codemix');data.set('language_code','unknown')
 const {transcript,language_code}=await (await req.call('speech-to-text',data)).json()
 res.json({transcript,language:normalize(language_code)})
})
const valid=(s,n)=>typeof s==='string'&&s.trim().length&&s.length<=n
api.post('/speak',async(req,res)=>{
 const {text,language}=req.body??{}
 if(!valid(text,1200)||!languages.includes(language))return res.sendStatus(400)
 const upstream=await req.call('text-to-speech/stream',{text,language_code:language,model:'bulbul:v3',speaker:'shubh',output_audio_codec:'mp3'})
 res.type('audio/mpeg')
 Readable.fromWeb(upstream.body).on('error',()=>res.destroy()).pipe(res)
})
api.use((err,req,res,next)=>{
 if(!res.headersSent)res.status(err.status||502).json({error:'Request failed'})
})
