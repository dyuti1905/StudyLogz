'use strict'
const slides = [
  ['timer', 'Focus timer', 'Set a countdown or start the stopwatch for any subject.', 'A 25-minute trigonometry timer, daily totals and a seven-day streak.'],
  ['journal', 'Session history', 'Look back at your study time, ratings and notes for each topic.', 'Maths sessions with durations, star ratings and a revision note.'],
  ['syllabus', 'Syllabus', 'Upload a syllabus image and mark off topics as you go.', 'A mathematics syllabus with highlights, check marks and a circled date.'],
  ['calendar', 'Calendar', 'Pick a day to see what you studied and how long you spent on it.', 'A monthly calendar with daily study totals and the selected day’s sessions.'],
  ['themes', 'Appearance', 'Choose from six themes, including Dusk for late study sessions.', 'The Appearance panel with Dusk selected and five other gradient themes.'],
  ['sync', 'Bluetooth sync', 'Sync sessions, ratings and notes directly between your Mac and Android phone.', 'Bluetooth sync in StudyLogz with a phone and Mac connected by Bluetooth.'],
  ['updates', 'Update alerts', 'Read the changes in every version and choose how to hear about new releases.', 'Updates panel with release notes, a manual check and notification preferences.'],
  ['settings', 'Settings', 'Export your progress or restore a backup on another device.', 'Settings showing holiday wishes and separate Export backup and Restore buttons.']
]
const $ = selector => document.querySelector(selector)
const gallery = $('.gallery')
const zoom = $('#zoom')
const screenButton = $('.screen')
const phoneQuery = matchMedia('(max-width: 620px)')
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)')
let current = 0
let phone = phoneQuery.matches
const frames = $('.frames')
// Use the release stamp from index.html so previously cached screenshots cannot
// hide new features after an upgrade.
const releaseStamp = new URL(document.currentScript.src).search
const path = (name, mobile) => 'site/shots/' + name + (mobile ? '-phone' : '') + '.jpg' + releaseStamp
const dots = slides.map(([,title], i) => {
  const button = document.createElement('button')
  button.type = 'button'
  button.title = title
  button.setAttribute('aria-label', 'Show ' + title)
  button.setAttribute('aria-pressed', String(i === 0))
  button.onclick = () => show(i)
  $('.dots').append(button)
  return button
})
// Decode the adjacent images early. Reuse the exact image elements, with a
// separate cache for each viewer so opening the large view never blanks the page.
const decks = new Map()
function warm(host,index,mobile) {
  const url = path(slides[index][0],mobile)
  if (!decks.has(host)) decks.set(host,new Map())
  const deck = decks.get(host)
  if (!deck.has(url)) {
    const img = new Image()
    img.draggable = false
    img.decoding = 'async'
    img.alt = slides[index][3]
    img.src = url
    const ready = img.decode().catch(() => {
      deck.delete(url)
      return null
    }).then(result => result === null ? null : img)
    deck.set(url,ready)
    // Keep memory bounded when changing viewport or switching platforms.
    for (const key of deck.keys()) {
      if (key.endsWith('-phone.jpg'+releaseStamp) !== mobile) deck.delete(key)
    }
  }
  return deck.get(url)
}
const requests = new WeakMap()
async function paint(host,mobile,direction=0) {
  const index = current
  const request = {}
  requests.set(host,request)
  const img = await warm(host,index,mobile)
  if (requests.get(host) !== request) return
  if (!img) {
    $('.gallery .sr').textContent = 'Could not load this screenshot. Please try again.'
    return
  }
  const old = host.lastElementChild
  if (old !== img) {
    old?.getAnimations().forEach(animation => animation.cancel())
    if (host !== frames) host.classList.toggle('phone',mobile)
    img.removeAttribute('aria-hidden')
    if (direction && old && !reduceMotion.matches && img.animate) {
      old.setAttribute('aria-hidden','true')
      host.replaceChildren(old,img)
      const transition = img.animate([
        {opacity:0,transform:'translate3d(' + (direction*3) + '%,0,0)'},
        {opacity:1,transform:'translate3d(0,0,0)'}
      ],{duration:185,easing:'cubic-bezier(.2,.65,.3,1)'})
      transition.onfinish = () => { if (host.lastElementChild === img && old.parentNode === host) old.remove() }
    } else host.replaceChildren(img)
  }
  for (const step of [1,-1]) warm(host,(index+step+slides.length)%slides.length,mobile)
}
function refreshViewer(direction=0) {
  const [,title,caption] = slides[current]
  $('#slide-name').textContent = title
  $('.caption p').textContent = caption
  for (const button of document.querySelectorAll('.formats button')) {
    button.setAttribute('aria-pressed', String(phone === (button.dataset.format === 'phone')))
  }
  paint($('.large'),phone,direction)
}
function show(index) {
  const direction = Math.sign(index-current)
  current = (index + slides.length) % slides.length
  const [,title,description] = slides[current]
  screenButton.setAttribute('aria-label','Enlarge ' + title.toLowerCase() + ' screenshot')
  dots.forEach((button,i) => button.setAttribute('aria-pressed',String(i === current)))
  $('.gallery .sr').textContent = title + '. ' + description
  if (zoom.open) refreshViewer(direction)
  else paint(frames,phoneQuery.matches,direction)
}
phoneQuery.addEventListener('change',()=>paint(frames,phoneQuery.matches))
paint(frames,phoneQuery.matches)
for(const step of document.querySelectorAll('.step')) {
  step.onclick = () => show(current + (step.classList.contains('next') ? 1 : -1))
}
for (const button of document.querySelectorAll('.formats button')) {
  button.onclick = () => {
    phone = button.dataset.format === 'phone'
    refreshViewer()
  }
}
function openViewer() {
  phone = phoneQuery.matches
  refreshViewer()
  zoom.showModal()
  $('.close').focus({preventScroll:true})
}
$('.close').onclick = () => zoom.close()
zoom.onclick = e => { if (e.target === zoom || e.target === $('.viewer')) zoom.close() }
zoom.onclose = () => {
  paint(frames,phoneQuery.matches)
  screenButton.focus({preventScroll:true})
}
document.addEventListener('keydown', e => {
  if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || !['ArrowLeft','ArrowRight'].includes(e.key)) return
  if (!zoom.open && (gallery.getBoundingClientRect().bottom < 100 || document.activeElement.closest('#download,.faq,footer'))) return
  e.preventDefault()
  show(current + (e.key === 'ArrowRight' ? 1 : -1))
  if (dots.includes(document.activeElement)) dots[current].focus({preventScroll:true})
})
for (const target of [screenButton,$('.large')]) {
  let start, moved = false
  target.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0) return
    start = [e.clientX,e.clientY,e.pointerId]
    moved = false
    target.setPointerCapture(e.pointerId)
  })
  target.addEventListener('pointercancel', () => { start = null })
  target.addEventListener('pointerup', e => {
    if (!start || start[2] !== e.pointerId) return
    const x = e.clientX - start[0], y = e.clientY - start[1]
    start = null
    moved = Math.abs(x) > 10 || Math.abs(y) > 10
    if (Math.abs(x) > 38 && Math.abs(x) > 1.5*Math.abs(y)) show(current + (x<0 ? 1 : -1))
  })
  if (target === screenButton) target.onclick = e => {
    if (!moved || e.detail === 0) openViewer()
  }
}
