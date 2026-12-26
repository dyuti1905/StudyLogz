'use strict'
const bluetoothIcon='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 11-6 5V2l6 5L6 18"/></svg>'
const syncArt=`<div class="syncArt" aria-hidden="true">
 <svg viewBox="0 0 340 130" width="340" height="130" fill="none" stroke="#412b31" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
 <ellipse fill="#672c3116" stroke="none" cx="171" cy="109" rx="144" ry="7"/>
 <path stroke="#994d4e" stroke-dasharray="1 7" d="M114 62h120"/>
 <g transform="rotate(-6 71 66)">
 <rect x="46" y="21" width="51" height="86" rx="10" fill="#fff8ef"/>
 <path d="M63 29h16M68 99h7"/>
 <rect x="53" y="37" width="37" height="53" rx="5" fill="#ff8974" stroke="none"/>
 <path stroke="white" stroke-width="4" d="M63 63l6 6 11-12"/></g>
 <g transform="rotate(4 257 72)">
 <rect x="208" y="34" width="102" height="65" rx="7" fill="#fffaf1"/>
 <rect x="215" y="41" width="88" height="51" rx="3" fill="#b7d9cd" stroke="none"/>
 <path fill="#fff" d="M198 97h122q0 10-12 10h-98q-12 0-12-10Z"/>
 <path stroke="white" stroke-width="4" d="M248 66l8 8 15-16"/></g>
 <circle cx="152" cy="63" r="24" fill="#5166ce" stroke="none"/>
 <path d="M145 56l14 13-7 6V51l7 6-14 13" stroke="white"/>
 <path d="M125 36q20-19 49-6l-2-8m2 8-9 3M179 90q-21 19-49 6l2 8m-2-8 9-3" stroke-width="2.4"/>
 <path d="M26 38v12m-6-6h12M313 12v10m-5-5h10M190 16v6m-3-3h6M20 84v5m-2.5-2.5h5" stroke-width="2.5"/>
 </svg></div>`
let runningSync=null
function syncDialog(){
 const phone=!!android
 pop('Bluetooth sync',`${syncArt}<section id="syncPanel" aria-live="polite"></section>
 <button id="syncAction" type="button" class="primary"></button>
 <small class="syncInfo">Sessions, ratings and notes sync both ways. Syllabuses and settings stay on this device.</small>`)
 dialog.scrollTop=0
 displaySync(phone?'Connect to your Mac':'Connect to your phone',
  phone?'Make this phone visible, then open Bluetooth sync in StudyLogz on your Mac and choose Find phone.':'On Android, open StudyLogz → Settings → Bluetooth sync and tap Make discoverable. Keep both apps open.',
  phone?'Make discoverable':'Find phone',startSync)
}
function displaySync(title,description,label,action,code){
 const panel=$('#syncPanel'),button=$('#syncAction')
 panel.innerHTML='<h3></h3><p></p>'
 panel.querySelector('h3').textContent=title
 panel.querySelector('p').textContent=description
 if(code){
  const strong=document.createElement('strong')
  strong.textContent=code;panel.append(strong)
 }
 button.disabled=false
 button.textContent=label||'Cancel'
 button.onclick=action||(()=>dialog.close())
}
function cancelSync(){
 if(!runningSync)return
 runningSync=null
 device('bluetooth','stop').catch(()=>{})
}
dialog.addEventListener('close',()=>{if(!dialog.open||!$('#syncPanel'))cancelSync()})
const pauseSync=ms=>new Promise(resolve=>setTimeout(resolve,ms))
async function startSync(){
 if(runningSync||state.active)return
 const run=runningSync={}
 const guard=()=>{if(runningSync!==run||!dialog.open||!$('#syncPanel'))throw Error('Sync cancelled.')}
 const finish=()=>{
  if(runningSync!==run)return false
  cancelSync()
  return dialog.open && !!$('#syncPanel')
 }
 const fail=e=>{
  if(finish())displaySync('Sync incomplete',e?.message||'Check Bluetooth and retry on both devices.','Try again',startSync)
 }
 let timeout
 const extend=()=>{
  clearTimeout(timeout)
  timeout=setTimeout(()=>fail(Error('Timed out. Keep both devices nearby and try again.')),120000)
 }
 extend()
 const link={
  extend,
  async send(op,data=''){
   guard()
   const reply=await device('bluetooth',op,data)
   guard()
   if(typeof reply==='string'&&reply.startsWith('error:'))throw Error(reply.slice(6))
   if(['write','prepare','saved','approve'].includes(op)||op==='read'&&reply!=='W')extend()
   return reply
  },
  async wait(){await pauseSync(240);guard()},
  show(...args){guard();displaySync(...args)},
  async confirm(code){
   let approved=false
   displaySync('Do the codes match?','Confirm on both screens only if the codes match. Individual session deletions also sync.','Codes match',()=>{approved=true;$('#syncAction').disabled=true},code)
   try{while(!approved)await this.wait()}finally{if(runningSync===run)$('#syncAction').disabled=false}
   guard();extend()
  },
  async store(next){
   guard()
   const previous=state
   state=next
   if(!await save()){
    state=previous
    throw Error('Could not save progress. Check storage, then sync again.')
   }
   render()
  }
 }
 try{
  const payload=encodeProgress(state)
  if(android)await phoneExchange(link,payload)
  else await macExchange(link,payload)
  if(finish())displaySync('Progress synced','Your sessions, ratings and notes are up to date on both devices.','Done',()=>dialog.close())
 }catch(e){fail(e)}finally{clearTimeout(timeout)}
}
async function phoneExchange(link,payload){
 link.show('Starting Bluetooth…','Allow Nearby devices if Android asks.')
 await link.send('start')
 let previous=''
 for(;;){
  const status=await link.send('status')
  if(status!==previous){
   const changedPhase=status.split(':')[0]!==previous.split(':')[0]
   previous=status
   link.extend()
   if(status==='waiting')link.show('Visible to your Mac','Choose Find phone on your Mac. Accept the system pairing prompt if it appears.')
   else if(/^verify:\d{6}$/.test(status)){
    await link.confirm(status.slice(7))
    await link.send('approve')
    link.show('Waiting for your Mac…','Confirm the same code in StudyLogz on your Mac.')
   }else if(changedPhase&&status.startsWith('receiving:'))link.show('Receiving progress…','Keep the devices close and both apps open.')
   else if(status==='incoming'){
    link.next=mergeProgress(state,decodeProgress(await link.send('receive')))
    await link.send('prepare',payload)
    link.show('Sharing progress…','Keep both apps open until sync finishes.')
   }else if(status==='commit'){
    await link.store(link.next)
    await link.send('saved')
   }else if(status==='done')return
   else if(status==='idle')throw Error('Bluetooth stopped. Please try again.')
  }
  await link.wait()
 }
}
async function macExchange(link,payload){
 link.show('Looking for your phone…','Keep the phone discoverable. Allow Bluetooth and accept system pairing if prompted.')
 const chunk=Math.min(480,Number(await link.send('start')))-1
 if(!Number.isInteger(chunk)||chunk<7)throw Error('Incompatible Bluetooth connection.')
 const write=frame=>link.send('write',frame)
 const read=()=>link.send('read')
 const poll=async pattern=>{
  for(;;){
   const reply=await read()
   if(pattern.test(reply))return reply
   if(reply!=='W')throw Error('Unexpected response. Start a new sync.')
   await link.wait()
  }
 }
 const code=String(crypto.getRandomValues(new Uint32Array(1))[0]%1000000).padStart(6,'0')
 await write('H'+code)
 await link.confirm(code)
 link.show('Waiting for your phone…','Confirm the same code in StudyLogz on your phone.')
 await poll(/^Y$/)
 link.show('Sharing progress…','Keep both apps open until sync finishes.')
 for(let offset=0;offset<payload.length;offset+=chunk)await write('D'+payload.slice(offset,offset+chunk))
 await write('F')
 const length=Number((await poll(/^S[1-9]\d{0,6}$/)).slice(1))
 if(length>SYNC_LIMIT)throw Error('Phone progress exceeds the transfer limit.')
 link.show('Receiving progress…','Checking your sessions, ratings and notes.')
 let data=''
 while(data.length<length){
  await write('R'+data.length)
  const block=await read()
  if(!block||block.length>480||data.length+block.length>length)throw Error('Incomplete transfer. Retry sync.')
  data+=block
 }
 const next=mergeProgress(state,decodeProgress(data))
 await link.store(next)
 await write('C')
 await poll(/^A$/)
 await write('K')
}
