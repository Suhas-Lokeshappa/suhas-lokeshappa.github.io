const months='Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')
const unsafe=/[\r\n\p{Cc}\p{Cf}<>@#$£€¥]|https?:|www\.|\b(?:salary|payroll|compensation|confidential|internal only|nda|password|token|phone|mobile|address|credential id|certificate id|license number|private|EUR|USD|INR)\b|(?:\d[ ()+.-]*){7}|\b\w+\.(com|org|net|de|io|in|edu)\b|\b(?=[a-z\d-]{12,}\b)(?=[a-z-]*\d)[a-z\d-]+\b/iu
function label(value){
  if(typeof value!=='string')return null
  const s=value.normalize('NFKC').trim()
  if(!s||s.length>160||unsafe.test(s)||!/[\p{L}]/u.test(s))return null
  return s.replace(/ +/g,' ')
}
function date(value){
  if(!value)return ''
  if(typeof value!=='string')return null
  const s=value.trim()
  if(/^(19|20)\d\d$/.test(s))return s
  const iso=s.match(/^((?:19|20)\d\d)[-\/](\d{1,2})(?:-\d\d)?$/)
  const other=s.match(/^([A-Za-z]{3,9}|\d{1,2})[ .\/-]+((?:19|20)\d\d)$/)
  const year=iso?.[1]||other?.[2]
  const part=iso?.[2]||other?.[1]
  if(!year||!part)return null
  const month=months[Number(part)-1]||months.find(m=>m.toLowerCase()===part.slice(0,3).toLowerCase())
  return month?month+' '+year:null
}
function rank(s){
  if(!s)return 0
  return Number(s.slice(-4))*12+months.indexOf(s.slice(0,3))+1
}
export function select(domain,rows){
  const roles=domain==='POSITIONS'
  if(!roles&&domain!=='CERTIFICATIONS')throw Error('Invalid domain')
  const result=new Map()
  for(const row of rows){
    const from=date(row['Started On'])
    const to=roles?date(row['Finished On']):''
    if(from===null||to===null)throw Error('Unsupported date')
    const entry=roles?
      {title:label(row.Title),employer:label(row['Company Name']),start:from,end:to}:
      {name:label(row.Name),issuer:label(row.Authority),issued:from}
    if(Object.values(entry).includes(null))continue
    result.set(JSON.stringify(entry),entry)
  }
  if(rows.length&&!result.size)throw Error('No safe fields')
  return [...result.values()].sort((a,b)=>
    (roles?Number(!b.end)-Number(!a.end):0)||rank(b.start||b.issued)-rank(a.start||a.issued)||
    JSON.stringify(a).localeCompare(JSON.stringify(b)))
}
