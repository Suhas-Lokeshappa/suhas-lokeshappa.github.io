import {readFileSync,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
const owner='Suhas-Lokeshappa'
const clean=s=>s?.replace(/\s+/g,' ').trim()
async function github(path,raw=false){
  const res=await fetch('https://api.github.com/'+path,{headers:{Accept:raw?'application/vnd.github.raw+json':'application/vnd.github+json'}})
  if(raw && res.status===404)return ''
  if(!res.ok)throw Error('GitHub API '+res.status)
  return raw?res.text():res.json()
}
export function summary(readme,description){
  const prose=readme.replace(/<!--[\s\S]*?-->/g,'').replace(/```[\s\S]*?```/g,'').replace(/!?\[([^\]]*)\]\([^)]*\)/g,'$1')
    .split(/\n\s*\n/).map(x=>clean(x.replace(/^#+.*$/gm,'').replace(/[*`]/g,'')))
    .find(x=>x.length>24 && /^[\p{L}\d]/u.test(x) && !x.includes('<'))
  const text=clean(description)||prose||'Explore the source on GitHub.'
  return text.length>175?text.slice(0,172).replace(/\s+\S*$/,'')+'…':text
}
const read=name=>JSON.parse(readFileSync('src/'+name+'.json','utf8'))
const save=(name,rows)=>writeFileSync('src/'+name+'.json',JSON.stringify(rows,null,2)+'\n')
async function sync(){
  const old=read('repositories'), rows=[]
  for(let page=1;;page++){
    const repos=await github('users/'+owner+'/repos?type=owner&per_page=100&page='+page)
    for(const repo of repos){
      if(repo.private!==false||repo.visibility!=='public'||repo.fork||!repo.size||repo.owner.login!==owner||['embedded-vv-framework',owner.toLowerCase()+'.github.io',owner.toLowerCase()].includes(repo.name.toLowerCase()))continue
      const previous=old.find(r=>r.name===repo.name)
      if(previous){rows.push(previous);continue}
      const md=await github('repos/'+repo.full_name+'/readme',true)
      rows.push({name:repo.name,description:summary(md,repo.description),url:repo.html_url,date:repo.created_at.slice(0,10)})
    }
    if(repos.length<100)break
  }
  save('repositories',rows.sort((a,b)=>b.date.localeCompare(a.date)||a.name.localeCompare(b.name)))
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
