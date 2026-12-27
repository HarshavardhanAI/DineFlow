import {readFileSync,writeFileSync,renameSync} from 'node:fs'
import {basename} from 'node:path'
import {setTimeout as sleep} from 'node:timers/promises'
import {catalog} from '../shared/orders.js'

async function request(path,body){
 const key=process.env.SARVAM_API_KEY?.trim()
 if(!key)throw Error('Set SARVAM_API_KEY before importing')
 const res=await fetch('https://api.sarvam.ai/doc-ai/v1/job/'+path,{
   method:body?'POST':'GET',body,headers:{'api-subscription-key':key},signal:AbortSignal.timeout(60000)
 })
 if(!res.ok)throw Error('Document AI HTTP '+res.status)
 return res.json()
}
async function parse(file){
 const form=new FormData()
 form.append('file',new Blob([readFileSync(file)],{type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'}),basename(file))
 form.append('output_format','md')
 const {job_id}=await request('parse',form)
 console.log('Document AI job',job_id)
 for(let i=0;i<90;i++){
   await sleep(2000)
   const {status}=await request(job_id+'/status')
   if(status==='completed')return request(job_id+'/results')
   if(/fail|cancel|reject|partial|expir/.test(status))throw Error(status)
 }
 throw Error('Document AI timeout')
}
const result=process.argv[2]==='--results'?JSON.parse(readFileSync(process.argv[3])):await parse(process.argv[2]??'Menu.docx')
const [doc]=result.documents
if(result.status!=='completed'||doc.partial||doc.pages.length!==doc.page_count)throw Error('Incomplete menu')
const notes={}
for(const page of doc.pages){
 const lines=page.blocks.map(b=>b.text.replace(/\s+/g,' ').trim())
 for(const dish of catalog){
   const i=lines.indexOf(dish.name)
   if(i<0||!/^₹/.test(lines[i+1]))continue
   const [price,description,prep,pair]=lines.slice(i+1,i+5)
   const matches=catalog.filter(x=>x!==dish&&pair?.includes(x.name))
   if(notes[dish.id]||price.replaceAll(' ','')!=='₹'+dish.unitPrice||!description||!prep?.startsWith('Typical preparation ')||!pair?.startsWith('Try it with ')||matches.length!==1||/[₹<>]/.test(description+prep))throw Error('Review '+dish.name)
   notes[dish.id]={page:page.page_num,description,method:prep.slice('Typical preparation '.length),pair:matches[0].id}
 }
}
if(Object.keys(notes).length!==catalog.length)throw Error('Missing dishes. Check the menu layout.')
const target=new URL('./data/menu-notes.json',import.meta.url)
const temp=new URL('./data/menu-notes.json.tmp',import.meta.url)
writeFileSync(temp,JSON.stringify(notes,null,2)+'\n')
renameSync(temp,target)
console.log('Imported',catalog.length,'dishes from',doc.page_count,'pages')
