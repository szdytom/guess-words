const form = document.querySelector('form')
const fields = [...form.querySelectorAll('input')]
const [example, submit] = form.querySelectorAll('button')
const statusLine = document.querySelector('#status')
const results = document.querySelector('section')
const examples = [
  ['有劳动能力的人找不到工作。','眼睛看到的空间范围。'],
  ['烤好的饼凉了，再放进烤箱热一次','给办事的人塞钱让他帮忙开后门'],
  ['偷偷拿假的换走真货','结实的防御工事，有射击孔']
]
let next = 0, worker, timer
example.onclick = () => {
  fields.forEach((field,i) => field.value = examples[next][i])
  next = (next+1) % examples.length
  example.textContent = '换道例题'
  form.requestSubmit()
}
form.oninput = () => {
  results.replaceChildren()
  statusLine.textContent = '请用简体中文，提示里避开对应答案的字。'
}
function busy(value) {
  for (const el of form.elements) el.disabled = value
}
function fail() {
  clearTimeout(timer)
  worker?.terminate()
  worker = null
  busy(false)
  statusLine.textContent = '加载或计算失败，请检查网络，或用新版浏览器重试。'
}
function finish({data}) {
  if (data.progress) { statusLine.textContent = data.progress; return }
  if (data.error) return fail()
  clearTimeout(timer)
  busy(false)
  statusLine.textContent = data.rows.length ? '候选词对 · 左边对应 A，右边对应 B' : '没有匹配的词对，请换个说法。'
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
form.onsubmit = event => {
  event.preventDefault()
  const clues = fields.map(f => f.value.trim().replace(/\s+/g,' '))
  results.replaceChildren()
  if (clues.some(s => !/\p{Script=Han}/u.test(s))) {
    statusLine.textContent = '两条提示都需要汉字。'
    return
  }
  busy(true)
  statusLine.textContent = worker ? '正在猜词…' : '正在加载本地模型，首次使用可能需要一点时间…'
  try {
    worker ??= new Worker('center.js',{type:'module'})
    worker.onmessage = finish
    worker.onerror = fail
    timer = setTimeout(fail, 1200000)
    worker.postMessage(clues)
  } catch { fail() }
}
