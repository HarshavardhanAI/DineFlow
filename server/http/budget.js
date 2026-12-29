import { createHmac } from 'node:crypto'
import { isIP } from 'node:net'
import { get, put } from '@vercel/blob'

// Integer micro-rupees. Reserve before sending, even if the upstream response is lost.
const limit = 20_000_000
const failure = status => Object.assign(new Error('Credit check failed'), {status})

export async function estimate(path, data) {
  switch (path) {
    case 'text-to-speech/stream': return 3000 * data.text.length
    case 'translate': return 2000 * data.input.length
    case 'v2/chat/completions':
      // Conservative input estimate plus template overhead and maximum output.
      return 10 * (Buffer.byteLength(JSON.stringify(data)) + 1024) + 25 * data.max_tokens
    case 'speech-to-text': {
      const wav = Buffer.from(await data.get('file').arrayBuffer())
      // Only the diner's canonical 16 kHz mono PCM format. Derive duration from actual bytes.
      if (wav.length <= 44 || wav.length % 2 || wav.toString('hex',8,36) !==
        '57415645666d74201000000001000100803e0000007d000002001000' ||
        wav.toString('ascii',0,4) !== 'RIFF' || wav.toString('ascii',36,40) !== 'data' ||
        wav.readUInt32LE(4) !== wav.length-8 || wav.readUInt32LE(40) !== wav.length-44)
        throw failure(400)
      return Math.ceil(Math.ceil((wav.length-44)/32000) * 490000 / 60)
    }
    default: throw failure(503)
  }
}

export async function reserve(ip, secret, cost, storage = {get, put}) {
  if (!secret || !isIP(ip) || !Number.isSafeInteger(cost) || cost <= 0) throw failure(503)
  const address = isIP(ip) === 6 ? new URL('http://['+ip+']/').hostname : ip
  const key = 'credits/' + createHmac('sha256',secret).update(address).digest('hex') + '.txt'
  for (let attempt=0; attempt<4; attempt++) {
    try {
      const prior = await storage.get(key, {access:'private',useCache:false})
      const etag = prior?.blob?.etag
      if (prior !== null && (!etag || !prior.stream)) throw failure(503)
      const used = prior ? Number(await new Response(prior.stream).text()) : 0
      if (!Number.isSafeInteger(used) || used < 0 || (prior && !used)) throw failure(503)
      if (used + cost > limit) throw failure(429)
      await storage.put(key, String(used + cost), {
        access:'private', addRandomSuffix:false, allowOverwrite:!!prior,
        ...(prior ? {ifMatch:etag} : {})
      })
      return
    } catch (err) {
      if (err.status === 429) throw err
      if (!['BlobPreconditionFailedError','BlobAlreadyExistsError'].includes(err.name)) throw failure(503)
    }
  }
  throw failure(503)
}

export async function charge(req,path,data) {
  await reserve(req.headers['x-vercel-forwarded-for'], process.env.DINEFLOW_BUDGET_SECRET, await estimate(path,data))
}
