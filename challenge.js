'use strict'
const endpoint='https://guess-words.sztom.workers.dev'
const el=id=>document.getElementById(id)
const form=document.querySelector('form')
const fields=[...form.querySelectorAll('textarea')]
const modes=[...document.querySelectorAll('[data-mode]')]
const historyList=document.querySelector('section')
const optOut=navigator.doNotTrack==='1'||navigator.globalPrivacyControl
const privacy=el('private')
if(optOut) privacy.checked=true
const options={credentials:'omit',referrerPolicy:'no-referrer'}
if(!optOut) fetch(endpoint+'/view',{...options,method:'POST'}).catch(()=>{})
let bank=[],singles=[],question,mode,best,attempts=0
const day=()=>Math.floor((Date.now()+8*3600000-Date.UTC(2026,11,22))/86400000)
function daily(){return bank[((day()*853)%bank.length+bank.length)%bank.length]}
function random(mode){
  const pool=mode==='single'?singles:bank
  let q
  do { q=pool[Math.floor(Math.random()*pool.length)] } while(q===question && pool.length>1)
  return q
}
function busy(value){
  for(const item of [...form.elements,el('share')]) item.disabled=value
  el('next').disabled=value || !question
  form.setAttribute('aria-busy',String(value))
}
function storageKey(){return 'reverse-v1-'+question.id}
function updateBest(n){
  if(n && (!best||n<best)) {
    best=n
    try {localStorage.setItem(storageKey(),String(best))} catch {}
  }
  el('best').textContent=best?'最佳 '+best+' 字':''
  el('share').textContent=best?'分享成绩':'分享题目'
}
function select(q,m){
  question=q
  mode=m
  attempts=0
  best=0
  try {best=Number(localStorage.getItem(storageKey()))||0} catch {}
  updateBest()
  for(const key of ['a','b','pa','pb']) el(key).textContent=q[key]
  for(const button of modes) button.setAttribute('aria-pressed',String(button.dataset.mode===mode))
  el('number').textContent=q.id
  el('next').textContent=mode==='daily'?'随机换题 ↻':'换一题 ↻'
  for(const [i,field] of fields.entries()){
    field.value=''
    field.placeholder=m==='single'?'只填一侧，共一个字':'提示 '+(i?'B':'A')+'，可留空一侧'
  }
  historyList.replaceChildren()
  document.querySelector('.intro').hidden=false
  document.querySelector('.output').hidden=true
  el('alert').textContent=''
  if(m==='single') el('number').textContent=q.id+' · 限 1 字'
  updateFields()
  busy(false)
  history.replaceState(null,'',location.pathname+'?id='+q.id+(mode==='single'?'&single=1':''))
}
function updateFields(){
  let count=0
  for(const field of fields){
    const n=Array.from(field.value).length
    count+=n
    field.nextElementSibling.textContent=n
    field.setAttribute('aria-invalid',String(n>100))
    field.style.height='auto'
    field.style.height=field.scrollHeight+'px'
  }
  el('cost').textContent='共 '+count+' 字'
  return count
}
for(const field of fields) {
  field.oninput=()=>{updateFields();el('alert').textContent=''}
  field.onkeydown=e=>{
    if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){
      e.preventDefault()
      form.requestSubmit()
    }
  }
}
for(const button of modes) button.onclick=()=>{
  const m=button.dataset.mode
  select(m==='daily'?daily():random(m),m)
}
el('next').onclick=()=>{
  const m=mode==='single'?'single':'random'
  select(random(m),m)
}
function showGuess(data){
  const {won,matched,first,score,tied}=data
  attempts++
  if(won) updateBest(score)
  document.querySelector('.intro').hidden=true
  document.querySelector('.output').hidden=false
  el('headline').textContent=won?(score===1?'一字千金！':score===2?'惜字如金！':'挑战成功！'):tied?'第一名并列':matched.some(Boolean)?(matched[0]?'A':'B')+' 猜对了':'再试一次'
  el('status').textContent=won?(score===1?'只用一个字，已是最短解。':'两词都猜中了，试试更短的提示。'):tied?'需要唯一第一名，请换个提示。':'看下方 AI 的首选，调整提示再试。'
  const row=document.createElement('div')
  row.className='attempt'
  function cell(tag,text,hit=false){
    const node=document.createElement(tag)
    node.textContent=text
    if(hit) node.className='hit'
    row.append(node)
  }
  cell('small','#'+attempts)
  for(let i=0;i<2;i++)cell('span',(first[i]?.[0]||'—')+(matched[i]?' ✓':''),matched[i])
  cell('strong',score+' 字')
  historyList.prepend(row)
  if(historyList.children.length>5) historyList.lastChild.remove()
}
form.onsubmit=async e=>{
  e.preventDefault()
  if(!question||form.getAttribute('aria-busy')==='true') return
  const clues=fields.map(f=>f.value)
  const count=updateFields()
  const warn=text=>{el('alert').textContent=text}
  if(!count) return warn('请至少填写一侧提示。')
  if(mode==='single'&&count!==1) return warn('一字千金只允许一侧填一个字，另一侧留空。')
  for(let i=0;i<2;i++){
    const side=i?'B':'A'
    if(Array.from(clues[i]).length>100)return warn(side+' 提示最多 100 字。')
    if([...question[side.toLowerCase()]].some(c=>clues[i].includes(c)))return warn(side+' 提示不能含有对应答案中的字。')
  }
  warn('')
  busy(true)
  el('cost').textContent='正在猜词…'
  try{
    const record=!privacy.checked&&!optOut
    const res=await fetch(endpoint+'/judge'+(record?'?record=1':''),{
      ...options,method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({id:question.id,clues,single:mode==='single'}),signal:AbortSignal.timeout(30000)
    })
    if(res.status===429)return warn('请求太频繁，请稍等一分钟再试。')
    if(res.status===400)return warn('请检查题号、字数和避字规则。')
    if(!res.ok)throw Error('unavailable')
    showGuess(await res.json())
  }catch{warn('判定服务暂时无法连接，请重试。')}
  finally{busy(false); updateFields()}
}
el('share').onclick=async()=>{
  const text='变调猜词 · '+(mode==='single'?'一字千金':'反向挑战')+' '+question.id+'\n'+question.a+' ↔ '+question.b+(best?' · 最佳 '+best+' 字':'')+'\n'+location.href
  try{
    await navigator.clipboard.writeText(text)
    el('share').textContent='已复制'
    setTimeout(()=>updateBest(),1800)
  }catch{window.prompt('复制题目链接',text)}
}
async function start(){
  busy(true)
  try{
    const res=await fetch('./puzzles.json')
    if(!res.ok)throw Error('questions')
    bank=await res.json()
    singles=bank.filter(q=>q.single)
    const params=new URLSearchParams(location.search)
    const q=bank.find(q=>q.id===params.get('id'))
    const single=params.get('single')==='1'
    if(single)select(q?.single?q:random('single'),'single')
    else select(q||daily(),!q||q===daily()?'daily':'random')
  }catch{el('number').textContent='取题失败';el('alert').textContent='题库加载失败，请刷新页面重试。'}
}
start()
