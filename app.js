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
const bar = document.querySelector('progress')
const phase = document.querySelector('#phase')
const amount = document.querySelector('#amount')
const retry = document.querySelector('#retry')
let next = 0, worker, timer, pending, ready = false
function watchdog() {
  clearTimeout(timer)
  timer = setTimeout(fail, 180000)
}
function preload() {
  retry.hidden = true
  bar.value = 0
  amount.textContent = '0%'
  phase.textContent = '正在加载模型'
  try {
    worker = new Worker('center.js?v=2',{type:'module'})
    worker.onmessage = finish
    worker.onerror = fail
    watchdog()
    worker.postMessage('init')
  } catch { fail() }
}
retry.onclick = preload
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
function fail() {
  clearTimeout(timer)
  worker?.terminate()
  worker = null
  pending = null
  ready = false
  retry.hidden = false
  phase.textContent = '加载中断'
  amount.textContent = ''
  busy(false)
  statusLine.textContent = '加载或计算失败，请检查网络，或用新版浏览器重试。'
}
function finish({data}) {
  watchdog()
  if (data.loaded) {
    bar.value = data.loaded
    amount.textContent = Math.floor(bar.position*100)+'% · '+Math.floor(bar.value/1e6)+' / 639 MB'
    return
  }
  if (data.ready) {
    clearTimeout(timer)
    ready = true
    phase.textContent = '模型已就绪'
    amount.textContent = '100%'
    if (pending) {
      watchdog()
      worker.postMessage(pending)
      pending = null
    } else form.oninput()
    return
  }
  if (data.progress) {
    if (ready) statusLine.textContent = data.progress
    else phase.textContent = data.progress
    return
  }
  if (data.error) return fail()
  clearTimeout(timer)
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
form.onsubmit = event => {
  event.preventDefault()
  const clues = fields.map(f => f.value.trim().replace(/\s+/g,' '))
  results.replaceChildren()
  if (clues.some(s => !/\p{Script=Han}/u.test(s))) {
    statusLine.textContent = '两条提示都需要汉字。'
    return
  }
  busy(true)
  if (!ready) {
    pending = clues
    statusLine.textContent = '模型就绪后会自动猜词。'
    if (!worker) preload()
    return
  }
  statusLine.textContent = '正在猜词…'
  watchdog()
  worker.postMessage(clues)
}
preload()
