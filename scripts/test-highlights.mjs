import assert from 'node:assert/strict'
import {project,highlight} from './highlights.mjs'
const repo={name:'masters-thesis-robotics',default_branch:'main',html_url:'https://github.com/Suhas-Lokeshappa/masters-thesis-robotics'}
assert.equal(project(repo),'thesis')
assert.equal(project({...repo,name:'skyguard'}),'skyguard')
assert.equal(project({...repo,name:'notes'}),undefined)
const pr={merged_at:'2027-01-03T00:00:00Z',user:{login:'example',type:'User'},title:'Benchmark GPU inference latency',html_url:repo.html_url+'/pull/3',base:{ref:'main'}}
assert.equal(highlight(repo,[],[pr]).kind,'Merged')
for(const patch of [{title:'Update README'},{merged_at:null},{title:'Benchmark confidential GPU results'},{base:{ref:'dev'}},{title:'Refactor benchmark code'}])assert(!highlight(repo,[],[{...pr,...patch}]))
const release={kind:'Release',title:'v1.0.0',date:'2027-01-04',url:repo.html_url+'/releases/tag/v1.0.0'}
assert.equal(highlight(repo,[release],[pr]).title,'v1.0.0')
