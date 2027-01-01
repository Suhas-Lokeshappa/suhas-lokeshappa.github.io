const nodes=document.querySelectorAll('.flow button')
nodes.forEach(node=>node.onclick=()=>{
  nodes.forEach(item=>{
    item.setAttribute('aria-pressed',String(item===node))
    document.getElementById(item.getAttribute('aria-controls')).hidden=item!==node
  })
})
const result=document.querySelector('.sandbox output')
const delay=document.querySelector('#delay')
if(delay){
  delay.oninput=()=>{
    const age=10+Number(delay.value)
    const blocked=age>50
    document.querySelector('#ms').textContent=delay.value+' ms'
    const bar=document.querySelector('.gauge div')
    bar.style.width=age+'%'
    bar.style.background=blocked?'#ff965b':'#95e4d7'
    result.textContent=age+' ms old · '+(blocked?'Block stale request':'Pass freshness check')
    document.querySelector('#route').textContent=blocked?'Request withheld from the flight controller.':'Request proceeds to the remaining checks.'
  }
  delay.oninput()
}else{
  const states=[...document.querySelectorAll('.states b')]
  const names=states.map(b=>b.textContent)
  // Each cell holds the case number and, for accepted events, the destination.
  // Columns follow the START, STOP, INJECT_FAULT, RESET order in the specification.
  const table=[
    [[2,1],[6],[7],[8]],
    [[9],[3,0],[4,2],[10]],
    [[11],[12],[13],[5,0]]
  ]
  let state=0
  function show(next,id,message){
    state=next
    states.forEach((b,i)=>b.setAttribute('aria-current',String(i===next)))
    result.textContent=message+' → '+names[next]
    const code=n=>String(n).padStart(3,'0')
    document.querySelector('#trace').textContent='TC-SUT-'+code(id)+' · SUT-FR-'+code(Math.min(id,6))
  }
  document.querySelectorAll('.commands button').forEach((button,index)=>button.onclick=()=>{
    const [id,next]=table[state][index]
    show(next??state,id,button.textContent+(next===undefined?' rejected':' accepted'))
  })
  document.querySelector('#restart').onclick=()=>show(0,1,'Initialise')
}
