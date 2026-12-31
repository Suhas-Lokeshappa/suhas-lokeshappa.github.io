import {existsSync} from 'node:fs'

export function fieldFeed(files) {
  const validText = s => typeof s === 'string' && s.trim().length > 0
  const entries = Object.entries(files).map(([path,n]) => {
    function check(condition, message) {
      if (!condition) throw Error(path+' — '+message)
    }
    check(/^\d{19}$/.test(n.id) && path.endsWith('/'+n.id+'.json'), 'Use the LinkedIn activity ID as filename and id')
    check([n.topic,n.title,n.intro].every(validText),'Missing text')
    check(Array.isArray(n.takeaways) && n.takeaways.length && n.takeaways.every(t=>validText(t.heading)&&validText(t.body)), 'Missing takeaway')
    check(Array.isArray(n.photos) && n.photos.every(p=>validText(p.caption)), 'Missing photo captions')
    check(typeof n.video==='boolean','Set video true if the source post contains a video')
    function media(file, pattern) {
      check(validText(file) && pattern.test(file),'Invalid filename')
      const folder=n.id==='7521143437304225792'?'munich':'field-notes/'+n.id
      const relative=folder+'/'+file
      check(existsSync('public/'+relative), 'Missing '+relative)
      return relative
    }
    const urnType=n.urnType??'activity'
    check(['activity','share','ugcPost'].includes(urnType),'Invalid LinkedIn identifier type')
    return {...n, source:n.id==='7521143437304225792'?'https://lnkd.in/p/dN3sa-AT':'https://www.linkedin.com/feed/update/urn:li:'+urnType+':'+n.id+'/',
      photos:n.photos.map(p=>({...p,path:media(p.file,/^[\w-]+\.(jpg|jpeg|png|webp)$/)})),
      clip:n.clip ? media(n.clip,/^[\w-]+\.mp4$/) : null}
  })
  return entries.sort((a,b)=>b.id.localeCompare(a.id))
}
