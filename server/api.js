import express from 'express'
import {existsSync} from 'node:fs'
import {kitchenRoutes} from './http/routes.js'
import {speechRoutes} from './http/speech.js'
import {sarvam} from './http/sarvam.js'

if(existsSync('.env'))process.loadEnvFile('.env')

export function createApi({key='',kitchen,transport=fetch}={}){
 const api=express.Router()
 api.use((req,res,next)=>{
   res.set('Cache-Control','no-store')
   const origin=req.headers.origin
   const expected=(process.env.VERCEL?'https://':'http://')+req.headers.host
   if(req.headers['sec-fetch-site']==='cross-site'||origin&&origin!==expected)return res.sendStatus(403)
   next()
 })
 api.get('/mode',(req,res)=>res.json({mock:!key}))
 api.use(express.json({limit:'32kb'}))
 if(key)api.use(sarvam(key,transport))
 kitchenRoutes(api,key,kitchen)
 if(key)speechRoutes(api)
 else api.post(['/listen','/speak'],(req,res)=>res.sendStatus(503))
 api.use((err,req,res,next)=>{
   if(res.headersSent)return next(err)
   res.status(err.status||502).json({error:'Request failed'})
 })
 return api
}
export const api=createApi({key:process.env.SARVAM_API_KEY?.trim()})
