import career from '../src/career.mjs'
import profile from '../src/profile.json' with {type:'json'}
const skills=profile.skills.filter(([name])=>name!=='Certifications')
process.stdout.write(JSON.stringify({...career,skills}))
