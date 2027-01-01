import assert from 'node:assert/strict'
import {publicCareer} from '../src/career.mjs'
const role={title:'Test Engineer',employer:'Example Labs',start:'Oct 2024',end:'',salary:'hidden',description:'hidden',email:'hidden'}
const cert={name:'Automation',issuer:'Testing Guild',issued:'Apr 2025',id:'hidden',url:'hidden'}
const sample=publicCareer({roles:[role],certifications:[cert]})
assert.equal(sample.roles[0].dates,'Oct 2024 – Present')
assert.equal(sample.certifications[0].issued,'Apr 2025')
assert(!JSON.stringify(sample).includes('hidden'))
assert.throws(()=>publicCareer({roles:[{...role,title:'employee@example.org'}],certifications:[]}))
assert.equal(publicCareer({roles:[],certifications:[{...cert,name:'IREB CPRE'}]}).certifications.length,1)
import {professional} from '../src/professional.mjs'
const input={skills:['Python','Python (Programming Language)','confidential notes'],languages:[{name:'English',level:'C1',phone:'hidden'}],education:[{school:'Test University',degree:'MSc',start:'2025',end:'2026',grades:'hidden'}],projects:[{title:'Robotics',summary:'hidden',members:'hidden'}]}
const result=professional(input,[{name:'Robotics',description:'Firmware tests',url:'https://github.com/Suhas-Lokeshappa/Robotics',language:'Rust'},{name:'hidden',private:true,url:'https://github.com/Suhas-Lokeshappa/hidden'}])
assert(!/hidden|confidential/.test(JSON.stringify(result)))
assert.equal(result.projects.length,1)
assert.equal(result.languages[0].level,'C1')
assert.equal(result.education[0].dates,'2025 – 2026')
assert.equal(JSON.stringify(result.skills).match(/Python/g).length,1)
assert(JSON.stringify(result.skills).includes('Rust'))
