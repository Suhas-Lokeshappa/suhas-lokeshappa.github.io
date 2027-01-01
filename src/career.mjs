import career from './linkedin-profile.json' with {type:'json'}
import {select} from '../scripts/profile-fields.mjs'

export function publicCareer(data){
  const roles=data.roles.map(({title,employer,start,end})=>{
    const checked=select('POSITIONS',[{Title:title,'Company Name':employer,'Started On':start,'Finished On':end}])[0]
    return {...checked,dates:[checked.start,checked.end||(checked.start?'Present':'')].filter(Boolean).join(' – ')}
  })
  const certifications=data.certifications.map(({name,issuer,issued})=>
    select('CERTIFICATIONS',[{Name:name,Authority:issuer,'Started On':issued}])[0])
  if(!certifications.some(c=>/IREB|CPRE|Certified Professional for Requirements Engineering/i.test(c.name))){
    certifications.push({name:'Certified Professional for Requirements Engineering · Foundation Level',issuer:'IREB',issued:'',supplement:true})
  }
  return {roles,certifications}
}
export default publicCareer(career)
