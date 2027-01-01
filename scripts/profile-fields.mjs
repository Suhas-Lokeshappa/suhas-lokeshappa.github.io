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

export function safeLabel(value){
  const s=label(value)
  if(!s||/\b(?:dob|address|birth|student id|employee id|internal|proprietary|passport|personal|password|secret|api key|restricted|nda|under embargo|client only|gpa|grade|matriculation|registration number|account number)\b|:\/\/|\b(?:ghp|github_pat|sk|AKIA)[_-]?\w{10,}/iu.test(s))return null
  return s
}
const technical=/embedded|verification|validation|\btest|testing|software|systems? engineering|hardware|batter|automotive|electric|electronic|controls?|simulation|programming|developer|automation|architecture|safety|robot|physical ai|artificial intelligence|computer vision|machine learning|deep learning|real.time|diagnostic|debugging|microcontroller|firmware|engineering|\b(?:AI|ML|ROS2?|STM32|MATLAB|Simulink|Python|Linux|C|C#|Rust|Java|Git|GitHub|CAN|CANoe|CAPL|UDS|BMS|AUTOSAR|SPI|I2C|UART|TCP|Agile|Scrum|Jira|DOORS|INCA|Vector|Modbus|Ethernet|UML|SysML|MBSE|RTOS|IoT|PLC|Jenkins|Bash|Docker|SQL|ASPICE|HIL|SIL|dSPACE|ISO|ECU|PCB|VHDL|FPGA|Verilog|LabVIEW|debug|QA|pytest|CI\/CD)\b/i
const proficiency=/^(?:[ABC][12]|elementary|limited working|professional working|full professional|native or bilingual|native|bilingual|fluent|beginner|intermediate|advanced|professional|basic|conversational)(?: proficiency)?$/i
export function extra(domain,rows){
  const items=[]
  for(const r of rows){
    if(domain==='SKILLS'){
      const name=safeLabel(r.Name)
      if(name&&name.length<=75&&technical.test(name))items.push(name)
    }else if(domain==='PROJECTS'){
      const title=safeLabel(r.Title)
      if(title&&/smart glasses|recognition|drone|sensor|aerial|perception/i.test(title)||title&&technical.test(title))
        items.push({title,start:date(r['Started On'])||'',end:date(r['Finished On'])||''})
    }else if(domain==='EDUCATION'){
      const school=safeLabel(r['School Name']),degree=safeLabel(r['Degree Name'])
      if(school&&degree&&/bachelor|master|doctor|ph\.?d|^[bm]\.?\s*(eng|tech|sc|e\b|s\b|a\b|ba)|diplom/i.test(degree)
          && !/high school|pre.university|secondary/i.test(school))
        items.push({school,degree,start:date(r['Start Date'])||'',end:date(r['End Date'])||''})
    }else if(domain==='LANGUAGES'){
      const name=safeLabel(r.Name),level=safeLabel(r.Proficiency)?.replaceAll('_',' ')
      if(name&&/^[\p{L} ()-]{2,45}$/u.test(name))items.push({name,level:level&&proficiency.test(level)?level:''})
    }else throw Error('Unsupported profile domain')
  }
  const unique=[...new Map(items.map(item=>[JSON.stringify(item).toLowerCase(),item])).values()]
  return unique.sort((a,b)=>rank(b.start||'')-rank(a.start||'')||JSON.stringify(a).localeCompare(JSON.stringify(b)))
}
