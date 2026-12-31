import {createHmac} from 'node:crypto'
import {existsSync,readFileSync,writeFileSync,appendFileSync} from 'node:fs'
const {LINKEDIN_TOKEN,PROFILE_KEY,LINKEDIN_VERSION='202312',GITHUB_OUTPUT}=process.env
const file='.github/profile-state.json'
const old=existsSync(file)?JSON.parse(readFileSync(file,'utf8')):{}
const state={...old}
const stable=value=>Array.isArray(value)?value.map(stable).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b))):
  value && typeof value==='object'?Object.fromEntries(Object.keys(value).sort().map(k=>[k,stable(value[k])])):value
// Report only fixed schema categories, never field contents or private key names.
function visibilityFields(value,found=new Set()){
  if(value && typeof value==='object'){
    for(const [key,child] of Object.entries(value)){
      if(/visib|public|audience|privacy|display|permission|accessLevel/i.test(key))found.add('visibility-related')
      visibilityFields(child,found)
    }
  }
  return found.size>0
}
async function check(domain){
  const rows=[]
  for(let page=0;page<50;page++){
    const url=new URL('https://api.linkedin.com/rest/memberSnapshotData')
    url.search=new URLSearchParams({q:'criteria',domain,start:String(page)})
    const res=await fetch(url,{headers:{Authorization:'Bearer '+LINKEDIN_TOKEN,'LinkedIn-Version':LINKEDIN_VERSION,'X-Restli-Protocol-Version':'2.0.0'},redirect:'error',signal:AbortSignal.timeout(45000)})
    if(res.status===404||res.status===202){console.log(domain+' snapshot pending or unavailable (HTTP '+res.status+')');return false}
    if(!res.ok)throw Error('HTTP '+res.status)
    const {elements,paging}=await res.json()
    if(!Array.isArray(elements))throw Error()
    for(const element of elements){
      if(element.snapshotDomain!==domain||!Array.isArray(element.snapshotData))throw Error()
      rows.push(...element.snapshotData)
      if(visibilityFields(element))console.log(domain+' visibility-related metadata detected')
    }
    if(!paging?.links?.some(link=>link.rel==='next')){
      if(!elements.length&&!rows.length&&!old[domain]){console.log(domain+' snapshot has no data yet');return false}
      console.log(domain+' schema: '+(!rows.length?'empty':rows.some(row=>visibilityFields(row))?'inspect visibility metadata':'no visibility fields'))
      const allowed=/^(company( name)?|title|position title|started on|start date|finished on|end date|name|certification name|authority|issuer|issuing organization|issued on|issue date|date|organization)$/i
      const keys=[...new Set(rows.flatMap(r=>Object.keys(r)))].filter(k=>allowed.test(k))
      console.log(domain+' fields: '+keys.map(k=>k+'='+[...new Set(rows.map(r=>String(r[k]??'').replace(/[A-Za-z]+/g,'X').replace(/\\d/g,'9')).filter(v=>/^[X9. /-]{1,14}$/.test(v)&&v.includes('9')&&/date| on/i.test(k)))].join('|')).join(', '))
      state[domain]=createHmac('sha256',PROFILE_KEY).update(JSON.stringify([domain,stable(rows)])).digest('hex')
      console.log(domain+' snapshot checked')
      return true
    }
  }
  throw Error()
}
if(!PROFILE_KEY||!LINKEDIN_TOKEN)throw Error('Missing profile check credentials')
let pending=false
for(const domain of ['POSITIONS','CERTIFICATIONS']){
  try{if(!await check(domain))pending=true}
  catch(e){console.error(domain+' check failed',/^HTTP \d+$/.test(e.message)?e.message:'Unexpected response');process.exitCode=1}
}
if(!process.exitCode){
  const changed=Object.keys(state).some(k=>old[k]&&state[k]!==old[k])
  writeFileSync(file,JSON.stringify(state,null,2)+'\n')
  appendFileSync(GITHUB_OUTPUT,'changed='+changed+'\npending='+pending+'\n')
}
