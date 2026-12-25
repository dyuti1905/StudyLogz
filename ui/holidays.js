'use strict'
let holidayRefresh=0,updating=false
const festivalMap=new Map()
function markFestival(k,name){
 const list=festivalMap.get(k)||[]
 if(!list.includes(name))list.push(name)
 festivalMap.set(k,list)
}
function loadFestivals({events,updated}){
 if(!Array.isArray(events)||!events.length)return
 const years=new Set(events.map(e=>e[0].slice(0,4)))
 festivalMap.clear()
 for(const [k,name] of builtInHolidays)if(!years.has(k.slice(0,4)))markFestival(k,name)
 for(const [k,name] of events)markFestival(k,name)
 for(const [k,names] of festivalMap){
 if(names.some(n=>/first day of durga puja/i.test(n))){
 const stop=[2,3,4,5,6].find(i=>festivalMap.get(addDays(k,i))?.some(x=>/Dussehra|Vijayadashami/i.test(x)))
 if(stop)for(let i=1;i<stop;i++){
 const d=addDays(k,i)
 if(!festivalMap.get(d)?.some(x=>/Saptami|Ashtami|Navami/i.test(x)))markFestival(d,'Durga Puja')
 }
 }
 }
 holidayRefresh=updated||0
}
loadFestivals({events:builtInHolidays})
function parseCalendar(text){
 const events=[]
 for(const chunk of text.replace(/\r\n/g,'\n').replace(/\n[ \t]/g,'').split('BEGIN:VEVENT').slice(1)){
 const d=chunk.match(/^DTSTART(?:;[^:\n]+)?:(\d{4})(\d\d)(\d\d)$/m)
 const name=chunk.match(/^SUMMARY(?:;[^:\n]+)?:(.+)$/m)?.[1]?.replace(/\\([,;\\])/g,'$1')
 if(!d||!name||name.length>140||chunk.includes('STATUS:CANCELLED'))continue
 events.push([d.slice(1).join('-'),name.trim()])
 }
 const year=String(new Date().getFullYear())
 if(events.filter(e=>e[0].startsWith(year)).length<20||!events.some(e=>e[1]==='Republic Day'))throw Error('Calendar unavailable')
 return events
}
function syncLabel(){return holidayRefresh?'Updated '+new Date(holidayRefresh).toLocaleDateString('en-GB'):'Offline calendar'}
async function updateHolidays(manual=false){
 if(updating||!onDevice)return
 updating=true
 const status=$('#dateStatus')
 if(status)status.textContent='Checking…'
 try{
 const events=parseCalendar(await device('calendar'))
 const cache={events,updated:Date.now()}
 await device('write','festivals',JSON.stringify(cache))
 loadFestivals(cache);renderWish();$('#mini').innerHTML=calendar(true)
 if(tab==='Calendar')showCalendar()
 if(status)status.textContent=syncLabel()
 }catch{if(status)status.textContent='Using saved dates';if(manual)toast('Could not connect. Your saved dates are still available.')}
 finally{updating=false}
}
function festivals(k){
 if(state.wishes===false)return []
 const names=festivalMap.get(k)
 if(names?.length)return names
 const fixed={'01-01':"New Year's Day",'01-26':'Republic Day','08-15':'Independence Day','10-02':'Mahatma Gandhi Jayanti','12-25':'Christmas'}
 return fixed[k.slice(5)]?[fixed[k.slice(5)]]:[]
}
function festText(k){const f=festivals(k);return f.length?' · '+f.join(' · '):''}
function calendarFest(){
 const list=festivals(selected)
 return list.length?`<div class="festivalRow">${ico('calendar-check-2',19)}<span>${esc(list.join(' · '))}</span></div>`:''
}
const special=[
 [/Dussehra|Vijayadashami/i,'Shubho Bijoya','Wishing you mishti, warm reunions and a happy year ahead.','diya'],
 [/Maha Ashtami/i,'Shubho Ashtami','May your day be filled with dhak, anjali and time with friends.','diya'],
 [/Maha Saptami/i,'Shubho Saptami','Enjoy the pandal lights and the sound of the dhak.','diya'],
 [/Maha Navami/i,'Shubho Navami','Here’s to a wonderful evening of pandal hopping.','diya'],
 [/Durga Puja/i,'Shubho Durga Puja','Enjoy the lights, the bhog and the sound of the dhak.','diya'],
 [/Vasant Panchami|Saraswati Puja/i,'Shubho Saraswati Puja','May this year bring you curiosity and the joy of learning.','diya'],
 [/Vaisakhadi|Pohela|Poila/i,'Shubho Noboborsho','Here’s to a new year of good books and fresh starts.','diya'],
 [/Diwali|Deepavali/i,'Happy Diwali','Wishing you a bright Kali Puja and a home full of light.','diya'],
 [/^Christmas$/i,'Merry Christmas','Wishing you a cosy day with your favourite people.','tree'],
 [/new year.s day/i,'Happy New Year','A new year, a fresh page. What would you like to learn?','stars'],
 [/ramzan id|bakrid|eid.ul/i,'Eid Mubarak','Wishing you and your family peace and joy.','stars'],
 [/^Holi$|Dolyatra/i,'Happy Holi','Wishing you a colourful Dol with family and friends.','stars'],
 [/Independence Day/i,'Happy Independence Day','Celebrating India and all the possibilities ahead.','stars'],
 [/Republic Day/i,'Happy Republic Day','Wishing you a wonderful day of celebration.','stars'],
 [/Raksha Bandhan|Bhai Duj/i,'Happy sibling celebrations','Here’s to the people who always have your back.','stars']
]
function greetingFor(names){
 for(const [pattern,title,body,icon] of special){
  const found=names.find(n=>pattern.test(n))
  if(found)return [title==='Happy sibling celebrations'?'Happy '+found:title,body,icon]
 }
 const name=names[0].replace(' (tentative)','')
 if(/Good Friday|Martyr|Ashura|Muharram|Gandhi|death|remembrance|memorial/i.test(name))return [name,'Wishing you a peaceful day of reflection.','diya',true]
 return [name,'Warm wishes to you and your family today.','stars',true]
}
function renderWish(){
 const root=$('#wish'),names=festivals(today())
 if(!names.length||tab!=='Logz'||state.dismissDay===today()){root.innerHTML='';return}
 const [heading,msg,icon,neutral]=greetingFor(names)
 const salute=neutral?'':(state.user?', '+state.user:'')+'!'
 root.innerHTML=`<div class="wish ${icon}"><svg width="50" height="50" aria-hidden="true"><use href="doodles.svg#${icon}"/></svg><div><h3>${esc(heading+salute)}</h3><p>${esc(msg)}</p></div>${btn('dismissWish','x','Dismiss for today')}</div>`
}
