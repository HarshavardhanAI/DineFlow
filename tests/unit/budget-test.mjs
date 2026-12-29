import test from 'node:test'
import assert from 'node:assert/strict'
import {reserve,estimate} from '../../server/http/budget.js'
test('shared IP cannot exceed 20 rupees even with simultaneous requests',async()=>{
  const map=new Map()
  const store={
    async get(k){ const v=map.get(k); return v?{blob:{etag:v},stream:new Response(v).body}:null },
    async put(k,v,o){ if(map.get(k)!==o.ifMatch || !!map.get(k)!==o.allowOverwrite) throw Object.assign(new Error(),{name:'BlobPreconditionFailedError'});map.set(k,v) }
  }
  const take=(cost,ip='::1')=>reserve(ip,'test',cost,store)
  const results=await Promise.allSettled([take(11000000),take(11000000)])
  assert.equal(results.filter(x=>x.status==='fulfilled').length,1)
  await take(9000000)
  await assert.rejects(take(1,'0:0:0:0:0:0:0:1'),{status:429})
  await take(20000000,'192.0.2.5')
  await assert.rejects(take(1,''),{status:503})
  await assert.rejects(reserve('::1','secret',1,{}),{status:503})
})
test('paid routes reserve in micro-rupees',async()=>{
  assert.equal(await estimate('text-to-speech/stream',{text:'hello'}),15000)
  assert.equal(await estimate('translate',{input:'hello'}),10000)
  assert.ok(await estimate('v2/chat/completions',{max_tokens:720})>18000)
  const f=new FormData()
  f.set('file',new Blob([Buffer.from('524946462600000057415645666d74201000000001000100803e0000007d00000200100064617461020000000000','hex')]))
  assert.equal(await estimate('speech-to-text',f),8167)
  f.set('file',new Blob(['RIFF']))
  await assert.rejects(estimate('speech-to-text',f),{status:400})
  await assert.rejects(estimate('unknown',{}),{status:503})
})
