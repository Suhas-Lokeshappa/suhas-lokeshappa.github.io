import assert from 'node:assert/strict'
import {fieldFeed} from '../src/field-feed.mjs'
import original from '../src/field-notes/7521143437304225792.json' with {type:'json'}
const path=n=>'./field-notes/'+n.id+'.json'
const next={...original,id:'8000000000000000000',photos:[],video:true}
const list=fieldFeed({[path(original)]:original,[path(next)]:next})
assert.equal(list[0].source,'https://www.linkedin.com/feed/update/urn:li:activity:8000000000000000000/')
assert.equal(list[1].photos.length,6)
assert.throws(()=>fieldFeed({[path(next)]:original}),/filename/)
assert.throws(()=>fieldFeed({[path(next)]:{...next,photos:original.photos}}),/Missing field-notes/)
assert.throws(()=>fieldFeed({[path(next)]:{...next,clip:'../unsafe.mp4'}}),/Invalid filename/)
assert.throws(()=>fieldFeed({[path(next)]:{...next,takeaways:[]}}),/Missing takeaway/)
console.log('Field note validation passed')
