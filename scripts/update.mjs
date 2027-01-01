import {readFileSync,writeFileSync} from 'node:fs'
import {safeLabel} from './profile-fields.mjs'
import {execFileSync} from 'node:child_process'
import {project,highlight} from './highlights.mjs'
const owner='Suhas-Lokeshappa'
const clean=s=>s?.replace(/\s+/g,' ').trim()
async function github(path,raw=false){
  const res=await fetch('https://api.github.com/'+path,{headers:{...(process.env.GH_TOKEN?{Authorization:'Bearer '+process.env.GH_TOKEN}:{}),Accept:raw?'application/vnd.github.raw+json':'application/vnd.github+json'}})
  if(raw && res.status===404)return ''
  if(!res.ok)throw Error('GitHub API '+res.status)
  return raw?res.text():res.json()
}
export function summary(readme,description){
  const prose=readme.replace(/<!--[\s\S]*?-->/g,'').replace(/```[\s\S]*?```/g,'').replace(/!?\[([^\]]*)\]\([^)]*\)/g,'$1')
    .split(/\n\s*\n/).map(x=>clean(x.replace(/^#+.*$/gm,'').replace(/[*`]/g,'')))
    .find(x=>x.length>24 && /^[\p{L}\d]/u.test(x) && !x.includes('<'))
  const text=safeLabel(clean(description))||safeLabel(prose)||'Explore the source on GitHub.'
  return text.length>175?text.slice(0,172).replace(/\s+\S*$/,'')+'…':text
}
const read=name=>JSON.parse(readFileSync('src/'+name+'.json','utf8'))
const save=(name,rows)=>writeFileSync('src/'+name+'.json',JSON.stringify(rows,null,2)+'\n')
async function list(path){
  const all=[]
  for(let page=1;;page++){
    const items=await github(path+(path.includes('?')?'&':'?')+'per_page=100&page='+page)
    all.push(...items)
    if(items.length<100)return all
  }
}
export function eligible(repo){
  return repo.private===false&&repo.visibility==='public'&&!repo.fork&&repo.size>0&&repo.owner.login===owner&&
    ![owner.toLowerCase()+'.github.io',owner.toLowerCase()].includes(repo.name.toLowerCase())
}
export function progress(md){
  const section=md.match(/^#{1,4}\s+(?:project )?(?:status|current status|progress)\s*\n+([^#\n]+)/im)
  return safeLabel(clean(section?.[1]?.replace(/[*`]/g,'')))||''
}
export function releases(items,milestones){
  return [
    ...items.filter(r=>!r.draft&&!r.prerelease&&r.published_at).map(r=>({kind:'Release',title:r.name||r.tag_name,url:r.html_url,date:r.published_at.slice(0,10)})),
    ...milestones.filter(m=>m.closed_at&&m.state==='closed').map(m=>({kind:'Milestone closed',title:m.title,url:m.html_url,date:m.closed_at.slice(0,10)}))
  ].filter(e=>safeLabel(e.title)).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,10)
}
const date=d=>new Date(d).toISOString().slice(0,10)
async function sync(){
  const rows=[]
  const since=date(Date.now()-190*86400000)
  for(const repo of (await list('users/'+owner+'/repos?type=owner')).filter(eligible)){
    if(!safeLabel(repo.name))continue
    const path='repos/'+repo.full_name
    const md=await github(path+'/readme',true)
    const commits=await list(path+'/commits?author='+owner+'&since='+since+'T00:00:00Z')
    const days={}
    for(const c of commits){
      if(c.author?.login!==owner)continue
      const day=date(c.commit.author.date)
      days[day]=(days[day]||0)+1
    }
    const events=releases(await list(path+'/releases'),await list(path+'/milestones?state=closed&sort=updated&direction=desc'))
    const focus=project(repo)
    const latest=focus ? highlight(repo,events,await list(path+'/pulls?state=closed&sort=updated&direction=desc')) : undefined
    const description=summary(md,repo.description)
    const prose=summary(md)
    rows.push({name:repo.name,focus,latest,language:safeLabel(repo.language)||'',description,readme:prose!==description&&prose!=='Explore the source on GitHub.'?prose:'',
      url:repo.html_url,date:date(repo.pushed_at),archived:repo.archived,progress:progress(md),events,days,
      lastCommit:Object.keys(days).sort().at(-1)||null})
  }
  const monday=new Date()
  monday.setUTCDate(monday.getUTCDate()-(monday.getUTCDay()+6)%7)
  save("calendar-week",date(monday))
  save('repositories',rows.sort((a,b)=>(b.lastCommit||'').localeCompare(a.lastCommit||'')||a.name.localeCompare(b.name)))
}
function resource(){
  const title=clean(process.env.TITLE),reason=clean(process.env.REASON)
  const url=new URL(process.env.LINK)
  if(!title||!reason||title.length>120||reason.length>350||url.protocol!=='https:'||url.username||url.password||url.port)throw Error('Supply a short title, HTTPS link and recommendation.')
  const rows=read('resources')
  const key=s=>s.split('#')[0].replace(/\/$/,'')
  if(rows.some(r=>key(r.url)===key(url.href)))throw Error('Already listed')
  execFileSync('curl',['--fail','--silent','--show-error','--location','--proto','=https','--max-time','25','--max-filesize','25000000','--output','/dev/null','--',url.href])
  rows.unshift({title,url:url.href,reason})
  save('resources',rows)
}
if(process.argv[2]==='sync')await sync()
if(process.argv[2]==='resource')resource()
