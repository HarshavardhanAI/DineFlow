import { spokenText } from './spoken.js'
import { normalize } from '../waiter/language.js'
import express from 'express'
import { Readable } from 'node:stream'
import { languages } from '../waiter/prompt.js'

export function speechRoutes(api) {
  api.post('/listen', express.raw({ type: 'audio/wav', limit: '1mb' }), async (req, res) => {
    if (!Buffer.isBuffer(req.body) || req.body.toString('ascii', 0, 4) !== 'RIFF')
      return res.sendStatus(400)
    const data = new FormData()
    data.set('file', new Blob([req.body], { type: 'audio/wav' }), 'turn.wav')
    data.set('model', 'saaras:v4')
    data.set('mode', 'codemix')
    data.set(
      'language_code',
      languages.includes(req.query.language) ? req.query.language : 'unknown',
    )
    const { transcript, language_code } = await (await req.call('speech-to-text', data)).json()
    res.json({ transcript, language: normalize(language_code) })
  })
  const valid = (s, n) => typeof s === 'string' && s.trim().length && s.length <= n
  api.post('/speak', async (req, res) => {
    const { text, language } = req.body ?? {}
    if (!valid(text, 1200) || !languages.includes(language)) return res.sendStatus(400)
    const upstream = await req.call('text-to-speech/stream', {
      text: spokenText(text, language),
      language_code: language,
      model: 'bulbul:v3',
      speaker: 'shubh',
      output_audio_codec: 'mp3',
    })
    res.type('audio/mpeg')
    Readable.fromWeb(upstream.body)
      .on('error', () => res.destroy())
      .pipe(res)
  })
}
