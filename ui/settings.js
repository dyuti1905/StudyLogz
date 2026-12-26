'use strict';
const themes={peach:'Peach',lilac:'Lilac',sage:'Mint',sky:'Sky',lemon:'Honey',night:'Dusk'}
function appearance(){
 pop('Appearance',`<div class="themes">${Object.entries(themes).map(([k,v])=>`<button type="button" data-theme="${k}" class="${state.theme===k?'chosen':''}"><span></span>${v}${k==='night'?' · Dark':''}</button>`).join('')}</div><div class="footer"><button class="primary" type="button" data-do="close">Done</button></div>`)
 $$('.themes button').forEach(b=>b.onclick=()=>{
 state.theme=b.dataset.theme;save();document.body.dataset.theme=state.theme
 $$('.themes button').forEach(c=>c.classList.toggle('chosen',c===b))
 })
}
function settings(){
 const apply=()=>{
  state.wishes=$('#wishes').checked;state.user=$('#name').value.trim();state.sound=$('#tick').checked
  return save()
 }
 pop('Settings',`<button id="openUpdates" class="updatesLink" type="button">${releases.bell}<span>Updates</span><small>${releases.label()}</small>${ico('chevron-right',17)}</button>
 <label>Greeting name<input id="name" maxlength="26" value="${esc(state.user)}" placeholder="Your name"></label>
 <label class="toggle"><input type="checkbox" id="tick" ${state.sound?'checked':''}>Tick during the last 5 seconds</label>
 <label class="toggle"><input type="checkbox" id="wishes" ${state.wishes!==false?'checked':''}>Holiday wishes &amp; calendar updates</label>
 <div class="holidayPref"><p>Checks Google Calendar’s public Indian holidays weekly and saves dates offline.</p>
 <button class="outline" type="button" id="refreshDates">Refresh dates</button> <small id="dateStatus">${syncLabel()}</small></div>
 <div class="backup"><h3>Study data</h3><p>Back up sessions and syllabuses. Restore replaces all local study data.</p>
 <div class="backup-actions"><button type="button" id="export" class="outline">${ico('download',18)}<span>Export backup</span></button><button type="button" class="outline" id="import">${ico('upload',18)}<span>Restore</span></button></div>
 <button type="button" class="syncLink" id="openSync">${bluetoothIcon} Bluetooth sync ${ico('chevron-right',18)}</button>
 <input hidden type="file" accept="application/json,.json" id="restore"></div>
 ${footer('Save changes')}`,()=>{
 apply();dialog.close();render()
 })
 $('#openUpdates').onclick=async()=>{
  if(await apply()&&dialog.open&&$('#openUpdates')){render();releases.open()}
 }
 $('#openSync').onclick=async()=>{
  if(state.active)return toast('Finish your session before syncing.')
  if(await apply()&&dialog.open&&$('#openSync')){render();syncDialog()}
 }
 $('#refreshDates').onclick=()=>updateHolidays(true);$('#export').onclick=exportBackup
 $('#import').onclick=()=>state.active?toast('Finish the running session before restoring a backup.') : $('#restore').click()
 $('#restore').onchange=e=>restoreBackup(e.target.files[0])
}
async function exportBackup(){
 const b=$('#export');b.disabled=true
 try{
 const data=JSON.parse(JSON.stringify(state));data.active=null
 const sheets=await Promise.all(data.subjects.map(async s=>{
 const [f,m]=await getSheet(s.id)
 return f?{image:await encodeFile(f),marks:m}:null
 }))
 download(new Blob([JSON.stringify({version:'StudyLogz1',data,sheets})],{type:'application/json'}),'StudyLogz-'+today()+'.json')
 }catch{toast('Backup failed. Check your device storage.')}
 finally{b.disabled=false}
}
function checked(v){if(!v)throw Error('Invalid backup')}
async function restoreBackup(file){
 if(!file)return
 try{
 const {version,data,sheets}=JSON.parse(await file.text())
 checked(version==='StudyLogz1'&&Array.isArray(data.subjects)&&data.subjects.length>=1&&data.subjects.length<=15&&data.subjects.length===sheets.length&&Object.hasOwn(themes,data.theme)&&typeof data.user==='string'&&typeof data.sound==='boolean')
 const str=v=>typeof v==='string',num=Number.isFinite,int=Number.isInteger
 const fresh={wishes:data.wishes!==false,theme:data.theme,user:data.user,sound:data.sound,active:null,subjects:[]},images=[]
 for(const [j,s] of data.subjects.entries()){
 checked(str(s.name)&&str(s.topic)&&int(s.i)&&symbols[s.i]&&int(s.length)&&s.length>0&&s.length<=43259&&['timer','up'].includes(s.mode)&&Array.isArray(s.logs))
 const n=makeSubject(s.name,s.i);if(s.id===data.current)fresh.current=n.id
 n.topic=s.topic;n.length=s.length;n.mode=s.mode
 if(s.removed!==undefined){
  checked(Array.isArray(s.removed)&&s.removed.every(syncKeyOK));n.removed=s.removed
 }
 for(const l of s.logs){
 checked(num(l.start)&&num(l.end)&&Math.abs(l.start)<8e15&&Math.abs(l.end)<8e15&&str(l.note)&&str(l.topic)&&num(l.seconds)&&l.seconds>0&&int(l.rating)&&l.rating>=0&&l.rating<=10)
 const meta={}
 if(l.syncId!==undefined){checked(syncKeyOK(l.syncId));meta.syncId=l.syncId}
 if(l.ratedAt!==undefined)meta.ratedAt=editTime(l.ratedAt)
 if(l.notedAt!==undefined)meta.notedAt=editTime(l.notedAt)
 n.logs.push({id:id(),...meta,start:l.start,end:l.end,seconds:l.seconds,note:l.note,topic:l.topic,rating:l.rating})
 }
 fresh.subjects.push(n)
 if(!sheets[j])continue
 const {image,marks}=sheets[j]
 checked(/^data:image\/(png|jpeg|webp);base64,/.test(image)&&Array.isArray(marks.lines)&&int(marks.pos)&&marks.pos>=0&&marks.pos<=marks.lines.length)
 for(const line of marks.lines)checked(Object.values(inks).includes(line.color)&&num(line.alpha)&&num(line.width)&&Array.isArray(line.points)&&line.points.length&&line.points.every(p=>Array.isArray(p)&&p.length===2&&p.every(num)))
 const blob=decodeFile(image);await loadImage(blob);images.push([n.id,blob,marks])
 }
 checked(fresh.current)
 ask('Restore backup?',`Replace all study data on this device with ${fresh.subjects.length} subject(s) from this backup? This cannot be undone.`,'Restore',async()=>{
 const old=state
 try{
 for(const [sid,b,marks] of images)await putSheet(sid,b,marks)
 state=fresh
 if(!await save()){state=old;throw Error()}
 for(const s of old.subjects)deleteSheet(s.id).catch(()=>{})
 switchTo(sub(),true);toast('Backup restored.')
 }catch{toast('Restore failed. Check your available storage.')}
 })
 }catch{toast('Could not read this StudyLogz backup.')}
}
