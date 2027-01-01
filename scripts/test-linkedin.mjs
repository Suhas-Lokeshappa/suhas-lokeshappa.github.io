import assert from 'node:assert/strict'
import {extract} from './linkedin.mjs'
const owner='urn:li:person:example'
const p={author:owner,visibility:'PUBLIC',lifecycleState:'PUBLISHED',activity:'urn:li:activity:8000000000000000000',commentary:'Testing embedded systems. Timing matters in hardware-in-the-loop tests.',content:{media:{id:'urn:li:video:example'}}}
const event={owner,actor:owner,resourceName:'posts',method:'CREATE',processedActivity:p}
assert.equal(extract(event),undefined)
assert.equal(extract({...event,processedActivity:{...p,content:{}}}),undefined)
for(const patch of [{visibility:'CONNECTIONS'},{visibility:null},{reshareContext:{}},{author:'another'},{activity:null},{commentary:'A holiday in Munich.'},{lifecycleState:'DRAFT'}])
  assert.equal(extract({...event,processedActivity:{...p,...patch}}),undefined)
for(const patch of [{actor:'another'},{resourceName:'messages'},{method:'DELETE'}])
  assert.equal(extract({...event,...patch}),undefined)
console.log('LinkedIn filters passed')
const ugc={author:owner,id:'urn:li:share:8000000000000000001',lifecycleState:'PUBLISHED',
 visibility:{'com.linkedin.ugc.MemberNetworkVisibility':'PUBLIC'},
 specificContent:{'com.linkedin.ugc.ShareContent':{shareMediaCategory:'IMAGE',shareCommentary:{text:p.commentary},media:[{media:'urn:li:digitalmediaAsset:example'}]}}}
const entry=extract({...event,resourceName:'ugcPosts',processedActivity:ugc})
assert.equal(entry.note.urnType,'share')
assert.equal(entry.images.length,1)
assert.equal(extract({...event,processedActivity:{...ugc,visibility:{}}}),undefined)
const photoPost={...p,content:{media:{id:'urn:li:image:sample'}}}
assert.equal(extract({...event,processedActivity:photoPost}).images.length,1)
for(const patch of [{visibility:'CONNECTIONS'},{reshareContext:{}},{commentary:'Embedded systems verification. My phone is +49 123456789.'}])
  assert.equal(extract({...event,processedActivity:{...photoPost,...patch}}),undefined)
