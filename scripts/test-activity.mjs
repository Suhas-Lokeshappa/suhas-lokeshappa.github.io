import assert from 'node:assert/strict'
import {eligible,progress,releases,summary} from './update.mjs'
const r={private:false,visibility:'public',fork:false,size:1,owner:{login:'Suhas-Lokeshappa'},name:'embedded-vv-framework'}
assert(eligible(r))
for(const patch of [{private:true},{fork:true},{visibility:'private'},{size:0},{name:'suhas-lokeshappa.github.io'}])assert(!eligible({...r,...patch}))
assert.equal(progress('# Project Status\n\nStage 2: Simulation'),'Stage 2: Simulation')
assert.equal(summary('','Latest description'),'Latest description')
const release={published_at:'2026-03-10',tag_name:'v1'}
assert.deepEqual(releases([release,{...release,draft:true},{...release,prerelease:true}],[{state:'closed',closed_at:'2026-04-04',title:'Testing'},{state:'open'}]).map(e=>e.title),['Testing','v1'])
import {late,renewal} from './health.mjs'
const now=Date.now()
assert(late([],now))
assert(!late([{event:'schedule',conclusion:'success',created_at:new Date(now).toISOString()}],now))
assert(renewal(new Date(now+86400000).toISOString(),now))
assert(!renewal(new Date(now+30*86400000).toISOString(),now))
