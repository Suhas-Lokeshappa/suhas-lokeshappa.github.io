import {existsSync, mkdirSync, writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'

import {safeLabel} from './profile-fields.mjs'
import {execFileSync} from 'node:child_process'
const topics = [
  ['Verification & validation', /\b(HIL|SIL|V&V|CANoe|dSPACE|ISO 26262|ASPICE|hardware.in.the.loop|functional safety)\b/i],
  ['Robotics & physical AI', /\b(robotics?|robots|ROS ?2|physical AI|edge AI|SkyGuard|Simulink|GPU|accelerated computing|CUDA|quadrotor|autonomous systems)\b/i],
  ['Embedded systems', /\b(embedded|firmware|microcontrollers?|BMS|AUTOSAR|hypervisors?|RTOS|ECUs?|oscilloscopes?|real.time systems)\b/i]
]
export function extract(event) {
  if(!['shares','ugcPosts','posts'].includes(event.resourceName) || event.method!=='CREATE' ||
     !/^urn:li:person:[\w-]+$/.test(event.owner) || event.actor!==event.owner ||
     (event.activityStatus && event.activityStatus!=='SUCCESS')) return
  const p=event.processedActivity ?? event.activity
  if(!p || p.author!==event.owner || p.lifecycleState!=='PUBLISHED' ||
     p.reshareContext || p.responseContext || p.resharedShare || p.parent || p.originalShare ||
     p.distribution?.feedDistribution==='NONE')return
  const visibility=p.visibility?.['com.linkedin.ugc.MemberNetworkVisibility'] ?? p.visibility
  if(visibility!=='PUBLIC')return
  const urn=[p.activity,p.activityUrn,p.id,event.resourceId].map(v=>/^urn:li:(activity|share|ugcPost):(\d{19})$/.exec(v)).find(Boolean)
  const id=urn?.[2]
  const share=p.specificContent?.['com.linkedin.ugc.ShareContent']
  if(share?.shareMediaCategory==='RESHARE'||share?.shareMediaCategory==='ARTICLE' && share?.media?.some(m=>m.originalUrl?.includes('linkedin.com/posts/')))return
  const text=share?.shareCommentary?.text ?? p.commentary?.text ?? p.commentary
  if(!id || id<='7521143437304225792'||typeof text!=='string')return
  const topic=topics.find(([,pattern])=>pattern.test(text))?.[0]
  if(!topic || /confidential|internal only|non.disclosure|@\S+\.\w+/i.test(text))return
  const lines=text.replace(/https?:\/\/\S+|#\S+/g,'').split(/\n+|(?<=[.!?])\s+/).map(s=>s.trim()).filter(s=>s.length>=18 && s.length<=500)
  if(!lines.length)return
  const media=p.content?.multiImage?.images ?? share?.media ?? (p.content?.media?[p.content.media]:[])
  const video=share?.shareMediaCategory==='VIDEO'||media.some(m=>String(m.id??m.media).startsWith('urn:li:video:'))
  const images=media.filter(m=>String(m.id??m.media).startsWith('urn:li:image:')||share?.shareMediaCategory==='IMAGE')
  if(!images.length||video||lines.some(s=>!safeLabel(s)))return
  const title=lines.length>=3&&lines[0].length<=95?lines.shift():topic+' · Field note'
  const intro=lines.length>1?lines.shift(): 'From my engineering workbench.'
  const takeaways=lines.slice(0,3).map((body,i)=>({heading:i?'Observation '+(i+1):'Technical takeaway',body}))
  return {note:{id,urnType:urn[1],title,topic,intro,takeaways,photos:[],video},images}
}

async function photo(m) {
  const url=new URL(m.downloadUrl ?? m['media~']?.downloadUrl ?? m.thumbnails?.[0]?.url ?? m.originalUrl ?? m.url)
  if(url.protocol!=='https:'||url.hostname!=='media.licdn.com'||url.port||url.username||url.password)throw Error()
  const r=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(20000)})
  if(!r.ok)throw Error()
  const chunks=[]
  let size=0
  for await (const chunk of r.body){
    size+=chunk.length
    if(size>10000000)throw Error()
    chunks.push(chunk)
  }
  const bytes=Buffer.concat(chunks)
  const ext=bytes.subarray(0,3).toString('hex')==='ffd8ff'?'jpg':bytes.subarray(0,8).toString('hex')==='89504e470d0a1a0a'?'png':null
  if(!ext)throw Error()
  // Re-encode without GPS, camera metadata or appended data.
  const clean=execFileSync('python3',['-c',`import sys
from PIL import Image,ImageOps
Image.MAX_IMAGE_PIXELS=20000000
im=ImageOps.exif_transpose(Image.open(sys.stdin.buffer,formats=['JPEG','PNG']))
im.thumbnail((1800,1800))
im=im.convert('RGB')
im.info.clear()
im.save(sys.stdout.buffer,'JPEG',quality=87)`],{input:bytes,maxBuffer:10000000,stdio:['pipe','pipe','ignore']})
  return {bytes:clean,ext:'jpg'}
}

async function run(){
  const {LINKEDIN_TOKEN,LINKEDIN_VERSION='202312',LINKEDIN_MODE}=process.env
  if(!LINKEDIN_TOKEN)throw Error('Missing LinkedIn credentials')
  let cursor=Date.now()-7*86400000
  const candidates=new Map()
  let complete=false
  for(let page=0;page<100;page++){
    const url=new URL('https://api.linkedin.com/rest/memberChangeLogs')
    url.search=new URLSearchParams({q:'memberAndApplication',count:'50',startTime:String(cursor)})
    const r=await fetch(url,{headers:{Authorization:'Bearer '+LINKEDIN_TOKEN,'LinkedIn-Version':LINKEDIN_VERSION,'X-Restli-Protocol-Version':'2.0.0'},redirect:'error',signal:AbortSignal.timeout(45000)})
    if(!r.ok){
      const error=await r.json().catch(()=>({}))
      console.error('LinkedIn access failed, HTTP',r.status)
      if(/^[A-Z_]{3,48}$/.test(error.code))console.error('LinkedIn status:',error.code)
      process.exitCode=1
      return
    }
    if(!page)console.log('LinkedIn status:',LINKEDIN_VERSION)
    const {elements}=await r.json()
    if(!Array.isArray(elements))throw Error()
    for(const event of elements){
      const entry=extract(event)
      if(entry && !existsSync('src/field-notes/'+entry.note.id+'.json')) candidates.set(entry.note.id,entry)
    }
    if(elements.length<50){complete=true;break}
    const next=Math.max(...elements.map(e=>Number(e.processedAt)))
    if(!(next>cursor))throw Error()
    cursor=next
  }
  if(!complete)throw Error()
  console.log('LinkedIn access confirmed. Eligible new notes:',candidates.size)
  if(LINKEDIN_MODE!=='publish'){console.log('Preview only.');return}
  for(const {note,images} of candidates.values()){
    const folder='public/field-notes/'+note.id
    for(const m of images.slice(0,6)){
      try{
        const {bytes,ext}=await photo(m)
        const file=(note.photos.length+1)+'.'+ext
        mkdirSync(folder,{recursive:true})
        writeFileSync(folder+'/'+file,bytes,{flag:'wx'})
        note.photos.push({file,caption:safeLabel(m.altText)||note.title})
      }catch{console.warn('Photo unavailable. See the original LinkedIn post.')}
    }
    if(!note.photos.length)continue
    writeFileSync('src/field-notes/'+note.id+'.json',JSON.stringify(note,null,2)+'\n',{flag:'wx'})
  }
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href)
  run().catch(()=>{console.error('LinkedIn sync failed. Private response omitted.');process.exitCode=1})
