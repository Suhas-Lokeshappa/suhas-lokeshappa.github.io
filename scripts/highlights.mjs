import {safeLabel} from './profile-fields.mjs'

export function project(repo){
  const name=repo.name.toLowerCase()
  if(name==='skyguard')return 'skyguard'
  if(name==='embedded-vv-framework')return 'framework'
  if(repo.topics?.includes('masters-thesis') ||
    /(?:^|[-_.])(?:masters?[-_.]?)?thesis(?:$|[-_.])/.test(name) ||
    /\bmaster(?:['’]?s)?[ -]thesis\b/i.test(repo.description||''))return 'thesis'
}

const technical=/\b(controller|control loop|initialization|sil|hil|simulink|simulation|simulator|flight|quadrotor|perception|safety|runtime assurance|integration|verification|validation|faults?|fault injection|traceability|architecture|requirements|pytest|automated tests?|test automation|adapter|benchmark\w*|profiling|measurements?|results?|inference|latency|jitter|deadlines?|power|energy|gpu|cpu|cuda|pipeline|experiments?|dataset|thesis defence|thesis defense|final thesis)\b/i
const noise=/\b(chore|typo|wip|bump|draft|dependencies|dependency|renovate|formatting|readme|refactor|cleanup|roadmap|todo|planned|proposal|cancelled|canceled|abandoned|revert|reverted|incomplete)\b/i

export function highlight(repo,events,pulls){
  const options=[...events,...pulls.filter(p=>p.merged_at && !p.draft && p.base.ref===repo.default_branch &&
    p.user?.type==='User' && !p.user.login.endsWith('[bot]')).map(p=>({
      kind:'Merged',title:p.title,date:p.merged_at.slice(0,10),url:p.html_url
    }))]
  return options.map(e=>({...e,title:safeLabel(e.title)})).filter(e=>{
    if(!e.title||e.title.length>100||noise.test(e.title)||!e.url?.startsWith(repo.html_url+'/'))return false
    if(e.kind==='Release')return technical.test(e.title)||/^v?[1-9]\d*(?:\.0){0,2}$/i.test(e.title)
    return technical.test(e.title) && (e.kind!=='Merged'||/\b(implement\w*|integrat\w*|demonstrat\w*|defin\w*|validat\w*|verif\w*|measur\w*|benchmark\w*|complet\w*|automate\w*|publish\w*|introduc\w*|establish\w*|first|feat|baseline|results)\b/i.test(e.title))
  }).sort((a,b)=>b.date.localeCompare(a.date))[0]
}
