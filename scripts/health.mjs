import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
const {GITHUB_REPOSITORY:repo,GH_TOKEN,LINKEDIN_EXPIRES_AT}=process.env
async function api(path,method='GET',body){
  const res=await fetch('https://api.github.com/repos/'+repo+'/'+path,{method,headers:{Authorization:'Bearer '+GH_TOKEN,Accept:'application/vnd.github+json'},body:JSON.stringify(body)})
  if(!res.ok)throw Error('Monitoring API '+res.status)
  return res.json()
}
export function late(runs,now){
  return !runs.some(r=>['workflow_dispatch','schedule'].includes(r.event)&&r.conclusion==='success'&&Date.parse(r.created_at)>now-36*3600000)
}
export function renewal(date,now){
  return !Number.isFinite(Date.parse(date))||Date.parse(date)-now<=14*86400000
}
async function run(){
  const event=JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH))
  const issues=await api('issues?state=open&creator=github-actions%5Bbot%5D&per_page=100')
  async function notify(title,problem,message){
    const open=issues.find(i=>i.user.login==='github-actions[bot]'&&i.title===title)
    if(problem&&!open)await api('issues','POST',{title,body:message,assignees:[repo.split('/')[0]]})
    if(!problem&&open)await api('issues/'+open.number,'PATCH',{state:'closed'})
    console.log(title,problem?'attention required':'OK')
  }
  for(const [file,name] of [['pages.yml','Portfolio'],['profile.yml','Profile check']]){
    const path='actions/workflows/'+file
    const {workflow_runs:runs}=await api(path+'/runs?branch=main&per_page=100')
    const last=runs.find(r=>r.status==='completed'&&['schedule','workflow_dispatch'].includes(r.event))
    const failed=event.workflow_run?.name===name&&event.workflow_run.conclusion!=='success'
    const problem=failed||last?.conclusion!=='success'||late(runs,Date.now())
    await notify(name+' automation needs attention',problem,
      'A run failed or no successful cloud check was recorded for 36 hours. [Inspect workflow runs](https://github.com/'+repo+'/'+path+'). For a LinkedIn authorization error, renew the Actions secret. Never paste credentials in an issue.')
  }
  await notify('Renew portfolio access credentials',renewal(LINKEDIN_EXPIRES_AT,Date.now()),
    'The recorded renewal date is within 14 days, past due or missing. Renew the LinkedIn token, replace the LINKEDIN_TOKEN Actions secret and update the LINKEDIN_EXPIRES_AT variable with the new ISO UTC expiry. Never post credentials here.')
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await run()
