import {select} from './profile-fields.mjs'
import assert from 'node:assert/strict'
const row={Title:'Engineer','Company Name':'Example GmbH','Started On':'2026-03','Finished On':'',Description:'Private text',Salary:'123456',Phone:'1234567890',Location:'Berlin',Name:'Test Analyst',Authority:'Testing Institute','License Number':'secret',Url:'https://example.com'}
assert.deepEqual(select('POSITIONS',[row,row]),[{title:'Engineer',employer:'Example GmbH',start:'Mar 2026',end:''}])
assert.deepEqual(select('CERTIFICATIONS',[{...row,'Started On':'November 2024','Finished On':'2027'}]),[{name:'Test Analyst',issuer:'Testing Institute',issued:'Nov 2024'}])
for(const Title of ['Name@example.org','+49 123 456 789','Confidential','Credential ID ABC-123','Salary: 120k','https://example.org','Text\nprivate',{}])
  assert.deepEqual(select('POSITIONS',[row,{...row,Title}]),select('POSITIONS',[row]))
assert.throws(()=>select('POSITIONS',[{...row,'Started On':'hidden text'}]))
assert.deepEqual(select('POSITIONS',[]),[])
console.log('Profile privacy tests passed')
