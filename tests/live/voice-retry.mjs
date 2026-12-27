import {readFileSync} from 'node:fs'
const inputs=readFileSync('voice-inputs.log','utf8').trim().split('\n').map(JSON.parse)
const latest=new Map(inputs.map(x=>[x.key,x]))
const hints={}
for(const [key,x] of latest)if(!x.hinted&&(x.language!==key.slice(0,2)+'-IN'||/^(kn:I have|ml:Add Veg|kn:Add one Butter|pa:Add one Butter|mr:Add one Butter|te:I want something|pa:Which one|od:Add 100|gu:Add two)/.test(key)))hints[key]=''
process.argv[2]=JSON.stringify(hints)
await import('./voice-inputs.mjs')
