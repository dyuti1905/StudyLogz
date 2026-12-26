'use strict'
const android=window.StudyLogzDevice
const mac=window.webkit?.messageHandlers?.studylogz
const onDevice=!!(mac||android)
async function device(op,key='',data=''){
 if(mac)return mac.postMessage([op,key,data])
 if(android){
   if(op==='releases'||op==='updateAlerts'&&key==='on')return new Promise((resolve,reject)=>{
     const checking=op==='releases',callback=checking?'receiveUpdates':'receiveAlerts'
     const timer=setTimeout(()=>{delete window[callback];reject(Error('Timed out'))},checking?23000:120000)
     window[callback]=result=>{
       clearTimeout(timer);delete window[callback]
       if(result)resolve(result)
       else reject(Error('Unavailable'))
     }
     if(checking)android.releaseCheck()
     else android.enableAlerts()
   })
   if(op==='calendar')return new Promise((resolve,reject)=>{
     const t=setTimeout(()=>reject(Error('Timed out')),25000)
     window.receiveCalendar=s=>{clearTimeout(t);s?resolve(s):reject(Error('Offline'))}
     android.calendar()
   })
   const result=android.store(op,key,data)
   if(result==null)throw Error('Device storage failed')
   return result
 }
 throw Error('Unavailable')
}
async function boot(){
 try{
  const raw=await device('read','studylogz')
  if(raw){const saved=JSON.parse(raw);if(!saved.subjects?.length)throw Error('Missing data');state=saved}
 }catch{
  document.querySelector('main').innerHTML='<h2>Could not open study data</h2><p>Your files have not been overwritten. Check available storage and reopen StudyLogz.</p>'
  return
 }
 try{const cached=JSON.parse((await device('read','festivals'))||'null')
 if(cached)loadFestivals(cached)
 }catch{}
 init()
 if(typeof releases!=='undefined')await releases.init()
 if(state.wishes!==false&&Date.now()-holidayRefresh>7*86400000)updateHolidays()
}
const encodeFile=blob=>new Promise((resolve,reject)=>{
 const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(blob)
})
function decodeFile(text){
 const [head,base]=text.split(','),str=atob(base),buf=new Uint8Array(str.length)
 for(let i=0;i<str.length;i++)buf[i]=str.charCodeAt(i)
 return new Blob([buf],{type:head.slice(5).split(';')[0]})
}
async function getSheet(sid){
 const image=await device('read','img-'+sid)
 if(!image)return []
 const marks=JSON.parse((await device('read','ink-'+sid))||'null')||{lines:[],pos:0}
 return [decodeFile(image),marks]
}
function updateInk(sid,m){return device('write','ink-'+sid,JSON.stringify(m))}
async function putSheet(sid,blob,m){
 await updateInk(sid,m)
 await device('write','img-'+sid,await encodeFile(blob))
}
async function deleteSheet(sid){
 await device('erase','img-'+sid);await device('erase','ink-'+sid)
}
async function download(blob,name){
 try{
  if(onDevice){
   const file=await encodeFile(blob)
   const result=await device('export',name,file.slice(file.indexOf(',')+1))
   if(result==='saved')toast('Saved to your device.')
  }else{
   const link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000)
  }
 }catch{toast('Could not export. Check available storage.')}
}
function platformBack(){
 if(dialog.open){dialog.close();return}
 if($('#subjectMenu')){subjectMenu();return}
 if(expanded){expanded=false;render();return}
 if(tab!=='Logz'){tab='Logz';render();return}
 android?.background()
}
