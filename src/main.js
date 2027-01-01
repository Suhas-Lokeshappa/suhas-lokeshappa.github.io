const dialogs=document.querySelectorAll('dialog')
document.querySelectorAll('[data-open]').forEach(button=>{
  button.onclick=()=>{
    const index=Number(button.dataset.open)
    if(index===3) location.hash='lab-notes'
    else dialogs[index].showModal()
  }
})
dialogs.forEach((dialog,index)=>{
  dialog.querySelector('.close').onclick=()=>dialog.close()
  dialog.onclick=e=>{
    const rect=dialog.getBoundingClientRect()
    if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)dialog.close()
  }
  if(!index)return
  const slider=dialog.querySelector('input')
  const ctx=dialog.querySelector('canvas').getContext('2d')
  function line(color,width,...points){
    ctx.beginPath()
    for(const [x,y] of points)ctx.lineTo(x,y)
    ctx.strokeStyle=color
    ctx.lineWidth=width
    ctx.stroke()
  }
  function draw(){
    const value=Number(slider.value)
    const orange='#ff742f', mint='#73ebce'
    ctx.fillStyle='#19232c'
    ctx.fillRect(0,0,800,400)
    for(let i=0;i<800;i+=40){
      line('#2c3944',1,[i,0],[i,400])
      line('#2c3944',1,[0,i],[800,i])
    }
    const arm=index===1
    dialog.querySelector('output').textContent=value+(arm?'°':' ms')
    let reading
    if(arm){
      const theta=(45-value)*Math.PI/180
      const x=200*Math.SQRT1_2+160*Math.cos(theta)
      const y=200*Math.SQRT1_2+160*Math.sin(theta)
      const joints=[[210,290],[210+200*Math.SQRT1_2,290-200*Math.SQRT1_2],[210+x,290-y]]
      line('#85929b',2,[0,290],[800,290])
      line('#85929b',2,[210,0],[210,400])
      line(orange,25,...joints)
      joints.forEach(([a,b])=>{
        ctx.fillStyle=mint
        ctx.beginPath()
        ctx.arc(a,b,17,0,Math.PI*2)
        ctx.fill()
      })
      reading='X = '+(x/10).toFixed(1)+' cm    Y = '+(y/10).toFixed(1)+' cm'
    }else{
      const end=100+1.2*value
      line(orange,5,[100,100],[100,310])
      line(mint,6,[100,240],[end,240])
      ctx.fillStyle=mint
      ctx.fillRect(end-46,170,92,55)
      for(const dx of [-28,28])ctx.fillRect(end+dx-12,230,24,24)
      ctx.font='25px monospace'
      ctx.fillStyle=orange
      ctx.fillText('Capture',48,80)
      ctx.fillStyle=mint
      ctx.fillText('Action',end-45,300)
      reading='Distance travelled = '+(value*.2).toFixed(1)+' cm'
    }
    dialog.querySelector('.reading').textContent=reading
  }
  slider.oninput=draw
  draw()
})
const links=[...document.querySelectorAll('nav a')]
function highlight(){
  const current=window.innerHeight+scrollY>=document.body.scrollHeight-2?links.at(-1):links.filter(a=>document.querySelector(a.hash).getBoundingClientRect().top<=100).at(-1)
  links.forEach(a=>a.classList.toggle('active',a===current))
}
addEventListener('scroll',highlight)
highlight()
function openDemo(){
  if(['#latency','#controller','#robot'].includes(location.hash))document.getElementById(location.hash.slice(1))?.click()
}
openDemo()
addEventListener('hashchange',openDemo)
