import {writeFileSync} from 'node:fs'
import {select,extra} from './profile-fields.mjs'
const {LINKEDIN_TOKEN,LINKEDIN_VERSION='202312'}=process.env
const output={}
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

    }
    if(!paging?.links?.some(link=>link.rel==='next')){
      if(!elements.length&&!rows.length)return false
      const base=domain==='POSITIONS'||domain==='CERTIFICATIONS'
      const safe=base?select(domain,rows):extra(domain,rows)
      const key=domain==='POSITIONS'?'roles':domain.toLowerCase()
      output[key]=safe
      console.log(domain+' safe records: '+safe.length)
      return true
    }
  }
  throw Error()
}
if(!LINKEDIN_TOKEN)throw Error('Missing credentials')
for(const domain of ['POSITIONS','CERTIFICATIONS','SKILLS','PROJECTS','EDUCATION','LANGUAGES']){
  try{if(!await check(domain))process.exitCode=1}
  catch(e){
    const reason=/^HTTP \d+$/.test(e.message)||['Unsupported date','No safe fields'].includes(e.message)?e.message:'Unexpected response'
    console.error(domain+' check failed: '+reason)
    process.exitCode=1
  }
}
if(!process.exitCode)writeFileSync('src/linkedin-profile.json',JSON.stringify(output,null,2)+'\n')
