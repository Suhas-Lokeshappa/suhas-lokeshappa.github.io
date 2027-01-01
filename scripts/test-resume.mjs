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
