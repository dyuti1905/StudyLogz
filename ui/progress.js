'use strict'
// Only this allow-list crosses the Bluetooth link. Local IDs, timers, preferences
// and syllabus files stay on their original device.
const SYNC_LIMIT=4194304
const subjectKey=name=>name.trim().normalize('NFC').toLowerCase()
const syncKeyOK=key=>typeof key==='string' && /^[0-9a-f.-]{1,100}$/.test(key)
const editTime=t=>Number.isSafeInteger(t)&&t>=0?t:0

function identifyLogs(s){
 // Older backups regenerated IDs on restore. Use immutable time fields and an
 // occurrence number to recognise those copies, even after notes were edited.
 const taken=new Set([...(s.removed||[]),...s.logs.map(l=>l.syncId).filter(Boolean)])
 const count=new Map()
 for(const l of s.logs){
  if(l.syncId)continue
  const base=[l.start,l.end,l.seconds].join('-')
  let n=count.get(base)||0
  while(taken.has(base+'-'+n))n++
  l.syncId=base+'-'+n
  taken.add(l.syncId);count.set(base,n+1)
 }
}
function deleteSession(s,l){
 identifyLogs(s)
 s.removed=[...new Set([...(s.removed||[]),l.syncId])]
 s.logs=s.logs.filter(x=>x!==l)
}
function snapshot(data){
 return {version:1,subjects:data.subjects.map(s=>{
  const copy={...s,logs:s.logs.map(l=>({...l}))}
  identifyLogs(copy)
  return {name:s.name,i:s.i,removed:s.removed||[],logs:copy.logs.map(l=>({
    syncId:l.syncId,start:l.start,end:l.end,seconds:l.seconds,topic:l.topic,
    rating:l.rating,note:l.note,ratedAt:editTime(l.ratedAt),notedAt:editTime(l.notedAt)
  }))}
 })}
}
function validateProgress(data){
 const check=ok=>{if(!ok)throw Error('Invalid progress data. Check both app versions.')}
 const names=new Set()
 check(data?.version===1 && Array.isArray(data.subjects)&&data.subjects.length>0&&data.subjects.length<=15)
 for(const s of data.subjects){
  check(typeof s?.name==='string'&&s.name.trim()&&s.name.length<=38&&!names.has(subjectKey(s.name)))
  names.add(subjectKey(s.name))
  check(Number.isInteger(s.i)&&s.i>=0&&s.i<symbols.length&&Array.isArray(s.logs)&&Array.isArray(s.removed)&&s.removed.every(syncKeyOK))
  const keys=new Set(s.removed)
  for(const l of s.logs){
   check(syncKeyOK(l?.syncId)&&!keys.has(l.syncId))
   keys.add(l.syncId)
   check([l.start,l.end].every(v=>Number.isFinite(v)&&Math.abs(v)<8e15)&&Number.isFinite(l.seconds)&&l.seconds>0&&l.seconds<8e12)
   check(typeof l.topic==='string'&&l.topic.length<=100&&typeof l.note==='string'&&l.note.length<=5000)
   check(Number.isInteger(l.rating)&&l.rating>=0&&l.rating<=10&&editTime(l.notedAt)===l.notedAt&&editTime(l.ratedAt)===l.ratedAt)
  }
 }
 return data
}
function mergeProgress(local,remote){
 validateProgress(remote)
 const next=JSON.parse(JSON.stringify(local))
 const byName=new Map(next.subjects.map(s=>[subjectKey(s.name),s]))
 for(const other of remote.subjects){
  let s=byName.get(subjectKey(other.name))
  if(!s){
   if(next.subjects.length>=15)throw Error('Together you have more than 15 subjects. Match subject names and try again.')
   s=makeSubject(other.name,other.i)
   next.subjects.push(s)
  }
  identifyLogs(s)
  const removed=new Set([...(s.removed||[]),...other.removed])
  s.removed=[...removed].sort()
  const logs=new Map(s.logs.filter(l=>!removed.has(l.syncId)).map(l=>[l.syncId,l]))
  for(const r of other.logs){
   if(removed.has(r.syncId))continue
   const l=logs.get(r.syncId)
   if(!l){
    logs.set(r.syncId,{id:id(),syncId:r.syncId,start:r.start,end:r.end,seconds:r.seconds,
     topic:r.topic,rating:r.rating,note:r.note,ratedAt:r.ratedAt,notedAt:r.notedAt})
    continue
   }
   if(['start','end','seconds','topic'].some(k=>l[k]!==r[k]))
    throw Error('Two sessions share an ID but differ in content. Review your backups before syncing.')
   // Ratings and notes are edited independently. The tie-break is independent
   // of which device initiated the sync, including for unversioned 2.1 data.
   for(const [k,t] of [['rating','ratedAt'],['note','notedAt']]){
    if(r[t]>editTime(l[t])||(r[t]===editTime(l[t])&&r[k]>l[k])){l[k]=r[k];l[t]=r[t]}
   }
  }
  s.logs=[...logs.values()].sort((a,b)=>b.start-a.start||a.syncId.localeCompare(b.syncId))
 }
 return next
}
function encodeProgress(data){
 const bytes=new TextEncoder().encode(JSON.stringify(validateProgress(snapshot(data))))
 if(bytes.length>SYNC_LIMIT*3/4)throw Error('Progress exceeds 3 MiB. Use Export backup instead.')
 let raw=''
 for(let i=0;i<bytes.length;i+=8192)raw+=String.fromCharCode(...bytes.subarray(i,i+8192))
 return btoa(raw)
}
function decodeProgress(payload){
 if(!payload || payload.length>SYNC_LIMIT)throw Error('Invalid transfer size.')
 const bytes=Uint8Array.from(atob(payload),c=>c.charCodeAt(0))
 return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes))
}
