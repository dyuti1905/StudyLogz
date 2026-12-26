'use strict'
// Update preferences and cached notes belong to the installation, never the study backup.
const releases=(()=>{
 const installed=bundledReleases.releases[0]
 const bell='<svg viewBox="0 0 24 24" width="21" height="21" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true"><path d="M5.5 10a6.5 6.5 0 1 1 13 0c0 5 2.5 5.5 2.5 7H3c0-1.5 2.5-2 2.5-7M10 20a2.4 2.4 0 0 0 4 0M12 2v1.5"/></svg>'
 const prefs={auto:true,alerts:false,seen:0,later:0,until:0,checked:0,notified:0,cache:null}
 let checking=false,failed=false,lastAttempt=0,authorizing=false
 const hour=3600000
 const versionNumber=v=>v.split('.').reduce((n,x)=>n*10000+Number(x),0)*(v.split('.').length===2?10000:1)
 const latest=()=>prefs.cache?.releases[0]||installed
 const available=()=>latest().build>installed.build
 const label=()=>available()?'v'+latest().version+' available':'v'+installed.version
 function parse(raw){
  if(typeof raw!=='string'||raw.length>65536)throw Error('Invalid size')
  const body=JSON.parse(raw),rows=body?.releases
  if(body?.format!==1||!Array.isArray(rows)||!rows.length||rows.length>100)throw Error('Invalid releases')
  let build=2100000000,number=Infinity
  const text=(s,n)=>typeof s==='string'&&s.trim()&&s.length<=n
  for(const r of rows){
   if(!Number.isInteger(r?.build)||r.build<1||r.build>=build||
     !text(r.version,14)||!/^(0|[1-9]\d{0,3})(\.(0|[1-9]\d{0,3})){1,2}$/.test(r.version)||
     versionNumber(r.version)>=number||!text(r.title,80)||!Array.isArray(r.changes)||
     !r.changes.length||r.changes.length>12||!r.changes.every(s=>text(s,250)))throw Error('Invalid release')
   build=r.build;number=versionNumber(r.version)
   if(Math.sign(build-installed.build)!==Math.sign(number-versionNumber(installed.version)))throw Error('Inconsistent version')
  }
  return body
 }
 async function persist(){
  try{await device('write','updates',JSON.stringify(prefs))}
  catch{if($('#releasePanel'))toast('Could not save update preferences.')}
 }
 function accept(raw){
  const feed=parse(raw)
  if(feed.releases[0].build<latest().build)throw Error('Outdated feed')
  prefs.cache=feed
 }
 function status(){
  if(checking)return 'Checking for updates…'
  if(failed)return 'Couldn’t check. Showing saved release notes.'
  if(available())return 'Installed version '+installed.version
  if(!prefs.checked)return 'Installed on this device'
  return 'Up to date · '+new Date(prefs.checked).toLocaleString(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})
 }
 function draw(){
  const slot=$('#releaseNotice'),r=latest(),newer=available()
  const show=newer?!(prefs.later===r.build&&Date.now()<prefs.until):prefs.seen<installed.build
  if(slot){
   slot.hidden=!show
   slot.innerHTML=show?`<div class="updateBanner"><button type="button" id="seeNotes">${bell}<span><b>${newer?'StudyLogz '+r.version+' is available':'New in StudyLogz '+installed.version}</b><small>${esc(r.title)} · See what’s new</small></span>${ico('chevron-right',17)}</button>
   <button class="icon" type="button" id="hideNotes" title="${newer?'Remind me tomorrow':'Dismiss'}" aria-label="${newer?'Remind me tomorrow':'Dismiss update notice'}">${ico('x',18)}</button></div>`:''
   if(show){
    $('#seeNotes').onclick=open
    $('#hideNotes').onclick=()=>{
     prefs.seen=installed.build
     if(newer){prefs.later=r.build;prefs.until=Date.now()+24*hour;toast('We’ll remind you tomorrow.')}
     persist();draw()
    }
   }
  }
  if($('#openUpdates small'))$('#openUpdates small').textContent=label()
  if(!$('#releasePanel'))return
  const version='StudyLogz '+r.version
  $('#releaseTitle').textContent=newer?version+' available':version
  $('#releaseStatus').textContent=status()
  $('#releaseCheck').disabled=checking
  $('#releaseCheck').textContent=checking?'Checking…':'Check now'
  $('#releaseGet').hidden=!newer
  $('#releaseGet').textContent='Download for '+(android?'Android':'Mac')
  $('#releaseAuto').checked=prefs.auto
  $('#releaseAlerts').checked=prefs.alerts
  $('#releaseAlerts').disabled=authorizing||!prefs.auto
  $('#releaseAuto').disabled=authorizing
  const notes=$('#releaseHistory')
  const rows=prefs.cache?.releases||bundledReleases.releases
  const key=JSON.stringify(rows)
  if(key===notes.releaseList)return
  notes.releaseList=key
  notes.innerHTML=rows.map((row,i)=>`<details ${!i||row.build>installed.build?'open':''}><summary><span>v${esc(row.version)}</span>${esc(row.title)}${ico('chevron-down',16)}</summary><ul>${row.changes.map(note=>'<li>'+esc(note)+'</li>').join('')}</ul></details>`).join('')
 }
 async function check(force=false){
  if(checking||(!force&&!prefs.auto))return
  checking=true;lastAttempt=Date.now();draw()
  try{
   accept(await device('releases'))
   prefs.checked=Date.now();failed=false
   const row=latest()
   if(mac&&prefs.alerts&&available()&&row.build>prefs.notified){
    const sent=await device('updateNotify',row.version,row.changes.join('\n')).catch(()=>'denied')
    if(sent==='ok')prefs.notified=row.build
   }
   await persist()
  }catch{failed=true}
  finally{checking=false;draw()}
 }
 async function setAlerts(wanted){
  if(authorizing)return
  authorizing=true;draw()
  let result
  try{result=await device('updateAlerts',wanted?'on':'off')}catch{}
  authorizing=false
  prefs.alerts=result==='on'
  if(wanted&&!prefs.alerts)toast('Allow StudyLogz notifications in system settings, then try again.')
  if(!wanted&&result!=='off')toast('Could not confirm notification settings. Please try again.')
  await persist();draw()
  if(wanted&&prefs.alerts)check(true)
 }
 function open(){
  prefs.seen=installed.build
  persist()
  pop('Updates',`<section id="releasePanel">
    <div class="releaseHero"><span>${bell}</span><div><h3 id="releaseTitle"></h3><small id="releaseStatus" role="status"></small></div><button id="releaseCheck" type="button"></button></div>
    <button id="releaseGet" type="button" class="primary" hidden></button>
    <h3>What’s new</h3><div id="releaseHistory"></div>
    <label class="toggle"><input id="releaseAuto" type="checkbox">Check automatically</label>
    <label class="toggle"><input id="releaseAlerts" type="checkbox">System notifications</label>
    <p id="releaseInfo">Checks GitHub Pages for release notes. No study data is sent. ${android?'With notifications on, Android can check in the background.':'Mac notifications work while StudyLogz is running.'}</p>
   </section>`)
  dialog.scrollTop=0
  $('#releaseCheck').onclick=()=>check(true)
  $('#releaseAuto').onchange=async e=>{
   prefs.auto=e.target.checked
   if(!prefs.auto){await setAlerts(false);return}
   await persist();draw();check(true)
  }
  $('#releaseAlerts').onchange=e=>setAlerts(e.target.checked)
  $('#releaseGet').onclick=async()=>{
   if(state.active)return toast('Finish your session before updating.')
   try{await device('updateOpen',latest().version)}
   catch{toast('Download at dyuti1905.github.io/StudyLogz/')}
  }
  draw()
 }
 async function tapped(){
  if(await device('updateTap').catch(()=>'')!=='open')return false
  if(android){
   try{accept(await device('updateCache'));await persist()}catch{}
  }
  if(dialog.open&&!$('#releasePanel'))dialog.addEventListener('close',()=>{if(!dialog.open)open()},{once:true})
  else open()
  check(true)
  return true
 }
 async function init(){
  try{
   const saved=JSON.parse((await device('read','updates'))||'{}')
   for(const k of ['auto','alerts'])if(typeof saved[k]==='boolean')prefs[k]=saved[k]
   for(const k of ['seen','later','until','checked','notified'])if(Number.isSafeInteger(saved[k])&&saved[k]>=0)prefs[k]=saved[k]
   if(saved.cache?.releases?.[0]?.build>=installed.build)accept(JSON.stringify(saved.cache))
  }catch{}
  if(android){
   try{
    prefs.alerts=await device('updateAlerts','status')==='on'
    const cached=await device('updateCache')
    if(cached)accept(cached)
   }catch{}
  }
  draw()
  window.onReleaseNotification=tapped
  if(!await tapped())check()
  document.addEventListener('visibilitychange',()=>{
   if(!document.hidden){draw();if(Date.now()-lastAttempt>15*60000)check()}
  })
  window.addEventListener('online',()=>{if(failed)check()})
  setInterval(()=>{draw();if(Date.now()-lastAttempt>=6*hour)check()},15*60000)
 }
 return {bell,init,open,label,check,parse}
})()
