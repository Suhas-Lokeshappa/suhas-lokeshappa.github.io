import {safeLabel} from '../scripts/profile-fields.mjs'
import profile from './linkedin-profile.json' with {type:'json'}
import repos from './repositories.json' with {type:'json'}

const aliases=new Map([
  ['C (Programming Language)','C'],['Python (Programming Language)','Python'],
  ['Automation desk','AutomationDesk'],['Control desk','ControlDesk'],
  ['CAN Protocol','CAN'],['CAN bus','CAN'],['Hardware in the loop Testing','HiL'],
  ['HIL','HiL'],['Computer Vision, /Lidar and Radar','Computer vision, LiDAR and radar'],
  ['Facial recognition smart glasses for visually impaired','Smart glasses for people with visual impairments'],
  ['JSS SCIENCE AND TECHNOLOGY UNIVERSITY','JSS Science and Technology University'],
  ['embedded-vv-framework','Embedded V&V Framework'],['skyguard','SkyGuard']
])
export const clean=v=>safeLabel(v)?aliases.get(v)||safeLabel(v):''
const key=v=>v.toLowerCase().replace(/[^a-z0-9+#]/g,'')
const period=(start,end)=>[start,end].filter(Boolean).join(' – ')
const groups=[
  ['Programming & tools',/^(C|C#|C\+\+|Python|Rust|Git|Jira|Java|Bash|Docker|SQL|Jenkins|GitHub|pytest|CI\/CD)$/i],
  ['Test systems',/^(HiL|AutomationDesk|ControlDesk|CANoe|CAPL|dSPACE|INCA|Vector|LabVIEW)$/i],
  ['Automotive & safety',/Batter|Vehicle|safety|^(CAN|UDS|ISO|BMS|AUTOSAR|ASPICE)/i],
  ['Verification & validation',/test|verification|validation|debug/i],
  ['Robotics & AI',/robot|vision|\bAI\b|machine learning|deep learning|ROS|control systems|LiDAR/i],
  ['Embedded engineering',/.*/]
]
export function professional(data,repositories){
  const buckets=groups.map(([name])=>[name,[]])
  const seen=new Set()
  for(const raw of data.skills){
    const s=clean(raw)
    if(!s||seen.has(key(s))||['Engineering','Test Cases','Development and Testing'].includes(s))continue
    seen.add(key(s))
    buckets[groups.findIndex(([,pattern])=>pattern.test(s))][1].push(s)
  }
  // Previously verified résumé skills that are not always listed in LinkedIn's Skills section.
  for(const [index,labels] of [[0,['Bash','Jenkins']],[1,['vTESTstudio','vFlash','VT System','SCALEXIO','INCA']],[2,['SPI','isoSPI','AUTOSAR DEM/DCM','ASPICE']],[5,['Linux','Windows','RTOS','Type-1 hypervisors','Bare metal']]]){
    for(const s of labels)if(!seen.has(key(s))){buckets[index][1].push(s);seen.add(key(s))}
  }
  const skills=buckets.filter(([,a])=>a.length).map(([name,a])=>[name,a.join(' · ')])
  const code=[...new Set(repositories.map(r=>clean(r.language)).filter(s=>s&&!seen.has(key(s))))]
  if(code.length)skills.push(['Languages in public repositories',code.join(' · ')])
  const education=data.education.map(r=>{
    const school=clean(r.school)
    let degree=clean(r.degree)
    if(school.startsWith('Ravensburg-Weingarten')&&degree==='MSc')degree='Master’s studies'
    const end=r.end&&Number(r.end.slice(-4))>new Date().getUTCFullYear()?'expected '+r.end:r.end
    return {school,degree,dates:period(r.start,end)}
  }).filter(r=>r.school&&r.degree)
  const languages=data.languages.map(r=>({name:clean(r.name),level:clean(r.level).replace(/ proficiency$/i,'')})).filter(r=>r.name)
  const projects=[]
  for(const r of repositories){
    if(r.private||r.fork||!/^https:\/\/github\.com\/Suhas-Lokeshappa\/[\w.-]+$/.test(r.url)||!clean(r.name))continue
    projects.push({title:clean(r.name),summary:clean(r.description),source:'GitHub',dates:''})
  }
  for(const r of data.projects){
    const title=clean(r.title)
    if(!title||projects.some(p=>key(p.title)===key(title)))continue
    const summary=title==='Smart glasses for people with visual impairments'?'Design for facial recognition and obstacle detection.':''
    projects.push({title,summary,source:'LinkedIn',dates:period(r.start,r.end)})
  }
  return {skills,education,languages,projects}
}
export default professional(profile,repos)
