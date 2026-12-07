import {createHash} from 'node:crypto'
import {existsSync,mkdirSync,readdirSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {dmx,Pause,read,save} from '../learning/dmx'
import type {Messages,ContentPart} from '../learning/agents'
import type {Answer,Ask} from './provider'

type Receipt={
  hash:string
  body:{model:string;messages:Messages<string|ContentPart[]>}
  start:string
  status?:number
  raw?:string
  latency?:number
  error?:string
}

const digest=(value:unknown)=>createHash('sha256').update(JSON.stringify(value)).digest('hex')

/**
 * A successful exact request is immutable and reused. A completed failed
 * request gets a new numbered receipt on a later process invocation, so an
 * out-of-balance stop can continue after recharge without overwriting audit
 * evidence or re-billing successful steps.
 */
export function resumableProvider(dir:string):Ask{
  mkdirSync(dir,{recursive:true})
  return async(name,messages)=>{
    if(!/^[a-z0-9-]+$/i.test(name))throw Error('Unexpected receipt name')
    const body={model:dmx.model,messages},hash=digest(body)
    const prefix=name+'-'
    const files=readdirSync(dir).filter(file=>file.startsWith(prefix)&&/\.json$/.test(file)).sort((a,b)=>{
      const ai=Number(a.slice(prefix.length,-5)),bi=Number(b.slice(prefix.length,-5));return ai-bi
    })
    const prior=files.map(file=>({file,receipt:read<Receipt>(join(dir,file))}))
    if(prior.some(({receipt})=>receipt.hash!==hash))throw new Pause('request_reconstruction_mismatch')
    for(const {receipt} of prior){
      if(receipt.status!==200)continue
      let data:any
      try{data=JSON.parse(receipt.raw!)}catch{throw new Pause('invalid_envelope')}
      return answer(data,receipt)
    }
    const last=prior.at(-1)?.receipt
    if(last&&last.latency===undefined)throw new Pause('unknown_inflight')
    const key=process.env.DMXAPI_API_KEY,base=process.env.DMXAPI_BASE_URL
    if(!key||!base)throw new Pause('missing_environment')
    const url=new URL(base)
    if(url.protocol!=='https:'||!(url.hostname==='dmxapi.cn'||url.hostname.endsWith('.dmxapi.cn'))||url.username||url.password||url.search||url.hash)throw new Pause('unexpected_endpoint')
    const payload=JSON.stringify(body)
    if(payload.includes(key))throw new Pause('credential_in_payload')
    const file=join(dir,prefix+prior.length+'.json')
    const receipt:Receipt={hash,body,start:new Date().toISOString()}
    writeFileSync(file,JSON.stringify(receipt),{flag:'wx',mode:0o600,flush:true})
    const start=performance.now()
    try{
      const response=await fetch(url.toString().replace(/\/+$/,'')+'/chat/completions',{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:payload,redirect:'error',signal:AbortSignal.timeout(120000)})
      receipt.status=response.status
      receipt.raw=(await response.text()).replaceAll(key,'[REDACTED]')
    }catch(error){receipt.error=(error as Error).name==='TimeoutError'?'timeout':'network_error'}
    receipt.latency=(performance.now()-start)/1000
    save(file,receipt)
    if(receipt.status===200){
      let data:any
      try{data=JSON.parse(receipt.raw!)}catch{throw new Pause('invalid_envelope')}
      return answer(data,receipt)
    }
    if([401,402,403].includes(receipt.status??0)||/insufficient|quota exceeded|balance|余额不足|额度不足/i.test(receipt.raw??''))throw new Pause('auth_or_balance')
    throw new Pause(receipt.error??'http_'+receipt.status)
  }
}

function answer(data:any,receipt:Receipt):Answer{
  if(data.error)throw new Pause('provider_error')
  if(![dmx.model,dmx.acceptedSnapshot].includes(data.model))throw new Pause('model_mismatch')
  const choice=data.choices?.[0]
  if(!data.id||!Number.isSafeInteger(data.usage?.prompt_tokens)||!Number.isSafeInteger(data.usage?.completion_tokens))throw new Pause('missing_metadata')
  if(choice?.finish_reason!=='stop'||choice.message?.refusal||typeof choice.message?.content!=='string')throw new Pause('invalid_response_'+(choice?.finish_reason??'missing'))
  return {content:choice.message.content,model:data.model,usage:data.usage,latency:receipt.latency!}
}
