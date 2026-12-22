const dialog = document.querySelector('dialog')
function openInfo(rules) {
  dialog.querySelector('.rules').hidden = !rules
  dialog.querySelector('.details').hidden = rules
  dialog.showModal()
}
document.querySelector('#help').onclick = () => openInfo(true)
document.querySelector('#about').onclick = () => openInfo(false)
document.querySelector('#policy')?.addEventListener('click', () => openInfo(false))
dialog.querySelector('button').onclick = () => dialog.close()
dialog.onclick = event => {
  const rect = dialog.getBoundingClientRect()
  if(event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close()
}
function refreshBook() {
  document.querySelectorAll('.clue').forEach(label=>{
    label.querySelector('small').textContent = label.querySelector('input').value.length+' / 100'
  })
  const show = !!document.querySelector('#status').textContent
  document.querySelector('.intro').hidden = show
  document.querySelector('.output').hidden = !show
}
if(document.querySelector('.clue')) {
new MutationObserver(refreshBook).observe(document.querySelector('#status'),{childList:true})
window.addEventListener('pageshow', refreshBook)
document.querySelector('form').addEventListener('input', refreshBook)
}
