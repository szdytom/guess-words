const endpoint = 'https://guess-words.sztom.workers.dev'
const privacy = document.querySelector('#private')
const optOut = navigator.doNotTrack === '1' || navigator.globalPrivacyControl
if (privacy && optOut) privacy.checked = true
if (!optOut) {
  fetch(endpoint+'/view', {
    method:'POST', credentials:'omit', referrerPolicy:'no-referrer'
  }).catch(()=>{})
}
const form = document.querySelector('form')
const fields = [...form.querySelectorAll('input[required]')]
const example = form.querySelector('.heading button')
const statusLine = document.querySelector('#status')
const results = document.querySelector('section')
const examples = [
  ['有劳动能力的人找不到工作。','眼睛看到的空间范围。'],
  ['烤好的饼凉了，再放进烤箱热一次','给办事的人塞钱让他帮忙开后门'],
  ['偷偷拿假的换走真货','结实的防御工事，有射击孔']
]
let next = 0
example.onclick = () => {
  fields.forEach((field,i) => field.value = examples[next][i])
  next = (next+1) % examples.length
  example.querySelector('span').textContent = '换道例题'
  refreshBook()
  form.requestSubmit()
}
form.oninput = event => {
  if (event && !fields.includes(event.target)) return
  results.replaceChildren()
  statusLine.textContent = ''
}
function busy(value) {
  for (const el of form.elements) el.disabled = value
}
function finish(data) {
  busy(false)
  statusLine.textContent = data.rows.length ? '左边对应 A，右边对应 B' : '没有匹配的词对，请换个说法。'
  data.rows.forEach((pair,i) => {
    const row = document.createElement('article')
    row.append('0'+(i+1))
    for (const [word,py] of pair) {
      const cell = document.createElement('div')
      const name = document.createElement('b')
      name.textContent = word
      cell.append(py,name)
      row.append(cell)
      if (row.children.length === 1) row.append('↔')
    }
    results.append(row)
  })
}
form.onsubmit = async event => {
  event.preventDefault()
  const clues = fields.map(f => f.value.trim().replace(/\s+/g,' '))
  results.replaceChildren()
  if (clues.some(s => s.length>100 || !/\p{Script=Han}/u.test(s))) {
    statusLine.textContent = '每条提示需含汉字，最多 100 字。'
    return
  }
  busy(true)
  statusLine.textContent = '正在猜词…'
  try {
    const record = privacy && !privacy.checked && !optOut
    const response = await fetch(endpoint+(record ? '/solve?record=1' : '/solve'),{
      credentials:'omit',referrerPolicy:'no-referrer',
      method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify(clues),signal:AbortSignal.timeout(30000)
    })
    if(response.status===429) {
      statusLine.textContent = '请求太频繁，请稍等一分钟再试。'
      return
    }
    if(!response.ok) throw Error('unavailable')
    finish(await response.json())
  } catch {
    statusLine.textContent = '在线服务暂时无法连接，请重试或使用下方本地版。'
  } finally {busy(false)}
}
