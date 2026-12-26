'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)]
const ico=(key,size=20)=>`<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${icons[key]||''}</svg>`
const art=(name,size=42)=>`<svg aria-hidden="true" width="${size}" height="${size}"><use href="doodles.svg#${name}"/></svg>`
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const btn=(action,icon,title,cl='icon',extra='')=>`<button class="${cl}" data-do="${action}" aria-label="${esc(title)}" title="${esc(title)}" ${extra}>${ico(icon)}</button>`
const pad=n=>String(n).padStart(2,'0')
const id=()=>crypto.randomUUID()
const local=d=>new Date(d).toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long',year:'numeric'})
const key=d=>{d=new Date(d);return [d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join('-')}
const asDate=k=>new Date(k+'T12:00:00')
const addDays=(k,n)=>{let d=asDate(k);d.setDate(d.getDate()+n);return key(d)}
const today=()=>key(Date.now())
const clock=(n)=>{n=Math.max(0,n);return (n>=3600?pad(Math.floor(n/3600))+':':'')+pad(Math.floor(n/60)%60)+':'+pad(n%60)}
const duration=(n)=>{let h=Math.floor(n/3600),m=Math.floor(n/60)%60;return n>0&&n<60?n+'s':(h?h+'h ':'')+m+'m'}
const time=(t,seconds)=>new Date(t).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit',second:seconds?'2-digit':undefined})
const when=t=>new Date(t).toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short',year:'numeric'})
const symbols=['calculator','atom','book-open','flask-conical','dna','globe-2','landmark','languages','code-xml','music','brain','paintbrush','scale','chart-no-axes-column','graduation-cap']
const symbol=(i)=>`<span class="symbol col${i%5}">${ico(symbols[i],18)}</span>`
const makeSubject=(name,i=0)=>({id:id(),name,i,mode:'timer',length:1500,topic:'',logs:[]})
const dbKey='studylogz.v1', first=makeSubject('Mathematics')
let state,storageError=false
try{state=JSON.parse(localStorage.getItem(dbKey))}catch{storageError=true}
state??={subjects:[first],current:first.id,theme:'peach',sound:true,user:'Dyuti',active:null}
const sub=()=>state.subjects.find(s=>s.id===state.current)
const session=()=>state.active?.subject===state.current?state.active:null
let tab='Logz',day=today(),month=day.slice(0,7),selected=day,range='All time',query='',expanded=false, toastTimer,audio,audioKey,ticks=[]
const dialog=$('#modal')
dialog.addEventListener("close",()=>{if($("#toast"))document.body.append($("#toast"))})
function toast(msg){(dialog.open?dialog:document.body).append($("#toast"));clearTimeout(toastTimer);$('#toast').textContent=msg;$('#toast').classList.add('show');toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),3200)}
function save(){
 try{if(storageError)throw Error();localStorage.setItem(dbKey,JSON.stringify(state));return true}
 catch{toast('Could not save in this browser. Export a backup in Settings.');return false}
}
function pop(title,body,onSubmit=null){
 document.body.append($("#toast"));$("#toast").classList.remove("show")
 if(dialog.open)dialog.close()
 dialog.innerHTML=`<form><div class="modal-head"><h2>${esc(title)}</h2>${btn('close','x','Close','icon','type="button"')}</div>${body}</form>`
 dialog.querySelector('form').onsubmit=e=>{e.preventDefault();onSubmit?.(e.target)}
 dialog.showModal()
}
const footer=(label,danger=false)=>`<div class="footer"><button type="button" class="outline" data-do="close">Cancel</button><button class="primary ${danger?'danger':''}">${label}</button></div>`
function ask(title,body,label,fn){pop(title,`<p>${esc(body)}</p>${footer(label,true)}`,()=>{dialog.close();fn()})}
function init(){
 if(!localStorageSafe())storageError=true
 save();render();tick();setInterval(tick,200)
 setInterval(()=>{if(tab==='Logz')title()},60000)
 document.addEventListener('visibilitychange',tick)
 window.addEventListener('storage',e=>{if(e.key===dbKey&&e.newValue){
   state=JSON.parse(e.newValue);dialog.close();render()
 }})
}
function localStorageSafe(){try{return !!localStorage}catch{return false}}
function title(){
 let h=new Date().getHours(),greeting=h<12?'morning':h<17?'afternoon':'evening'
 $('#heading').innerHTML=`<h1>${tab==='Logz'?`Good ${greeting}${state.user?', '+esc(state.user):''}! ${art('sun',38)}`:tab}</h1>
 <div class="date">${tab==='Logz'?local(Date.now()):esc(sub().name)}</div>`
}
function render(){
 document.body.dataset.theme=state.theme
 document.body.classList.toggle('focus',expanded)
 $('#nav').innerHTML=Object.entries({Logz:'timer',Syllabus:'notebook-text',Calendar:'calendar-days'}).map(([n,i])=>`<button data-tab="${n}" class="${tab===n?'active':''}">${ico(i,22)}${n}</button>`).join('')
 $('#bottom').innerHTML=`<button data-do="appearance">${ico('palette',22)}Appearance<span class="swatch"></span></button><button data-do="settings">${ico('settings',22)}Settings</button>`
 title()
 $('#subjects').innerHTML=`<button data-do="subjects" class="subject" aria-expanded="false">${symbol(sub().i)}<span class="clip">${esc(sub().name)}</span>${ico('chevron-down',17)}</button>`
 $('#mini').innerHTML=calendar(true)
 $('#running').innerHTML=state.active&&(!session()||tab!=='Logz')?`<button data-do="return">${ico('timer')}<span class="clip">${esc(state.subjects.find(s=>s.id===state.active.subject).name)} · ${state.active.since?'In session':'Paused'}</span><b id="runningTime"></b>${ico('chevron-right',17)}</button>`:''
 if(tab==='Logz')logz()
 else if(tab==='Calendar')showCalendar()
 else syllabus()
 paintTime()
}
function subjectMenu(){
 let open=$('#subjectMenu')
 if(open){open.remove();$('.subject').setAttribute('aria-expanded','false');return}
 $('.subject').setAttribute('aria-expanded','true')
 $('#subjects').insertAdjacentHTML('beforeend',`<section class="popover" id="subjectMenu">
 <div class="between"><strong>Subjects</strong><small>${state.subjects.length} / 15</small></div>
 <div class="subjectList">${state.subjects.map(s=>`<div class="srow" data-sid="${s.id}"><button data-do="switch">${symbol(s.i)}<span class="clip">${esc(s.name)}</span>${s===sub()?ico('check',16):''}</button>${btn('rename','pencil','Edit subject') }${btn('remove','trash-2','Delete subject')}</div>`).join('')}</div>
 <button class="add" data-do="new" ${state.subjects.length>=15?'disabled':''}>${ico('plus',18)}Add subject</button></section>`)
}
function switchTo(s,returning=false){
 state.current=s.id;range='All time';query='';month=today().slice(0,7);selected=today()
 if(returning)tab='Logz'
 save();render()
}
function subjectForm(s){
 let i=s?.i??state.subjects.length%15
 pop(s?'Edit subject':'Add subject',`<label>Subject name<input id="subjectName" autofocus required maxlength="38" value="${esc(s?.name)}" placeholder="e.g. Physics"></label><label>Icon</label>
 <div class="symbols">${symbols.map((x,j)=>`<button type="button" title="${x}" data-symbol="${j}" class="${i===j?'chosen':''}">${symbol(j)}</button>`).join('')}</div>${footer(s?'Save changes':'Add subject')}`,()=>{
 const name=$('#subjectName').value.trim()
 if(!name||state.subjects.some(a=>a!==s&&a.name.toLowerCase()===name.toLowerCase()))return toast('Enter a unique subject name.')
 dialog.close()
 if(s){Object.assign(s,{name,i});save();render()}
 else if(state.subjects.length<15){const n=makeSubject(name,i);state.subjects.push(n);switchTo(n)}
 })
 $$('.symbols button').forEach(b=>b.onclick=()=>{i=+b.dataset.symbol;$('.symbols .chosen').classList.remove('chosen');b.classList.add('chosen')})
}
function removeSubject(s){
 if(state.active?.subject===s.id)return toast('Finish or reset the timer for this subject first.')
 ask('Delete '+s.name+'?',`This permanently deletes its syllabus and all ${s.logs.length} sessions.${state.subjects.length===1?' A blank subject will take its place.':''}`,'Delete subject',()=>{
 state.subjects=state.subjects.filter(a=>a!==s)
 if(!state.subjects.length)state.subjects.push(makeSubject('New subject'))
 if(s.id===state.current)switchTo(state.subjects[0]);else{save();render()}
 deleteSheet(s.id).catch(()=>toast('Could not clear the saved image.'))
 })
}
function byDay(){
 let map={}
 for(const l of sub().logs){const k=key(l.start);map[k]=(map[k]||0)+l.seconds}
 return map
}
function calendar(mini){
 let d=asDate(month+'-01'),start=(d.getDay()+6)%7,days=new Date(d.getFullYear(),d.getMonth()+1,0).getDate()
 let map=byDay(),rows=Math.ceil((days+start)/7)*7
 return `<div class="month"><strong>${d.toLocaleDateString('en-GB',{month:'long',year:'numeric'})}</strong><div>${btn('prev','chevron-left','Previous month') }${btn('next','chevron-right','Next month')}</div></div>
 <div class="grid">${(mini?'M T W T F S S':'Mon Tue Wed Thu Fri Sat Sun').split(' ').map(w=>`<span>${w}</span>`).join('')}
 ${Array.from({length:rows},(_,i)=>{
 let n=i-start+1,k=addDays(key(d),n-1)
 return `<button data-day="${k}" title="${local(asDate(k))} · ${duration(map[k]||0)}" class="${n<1||n>days?'off ':''}${k===today()?'today ':''}${tab==='Calendar'&&k===selected?'picked ':''}${map[k]?'studied':''}"><b>${asDate(k).getDate()}</b>${map[k]&&!mini?`<span>${duration(map[k])}</span>`:''}</button>`
 }).join('')}</div>`
}
function showCalendar(){
 $('#page').innerHTML=`<section class="panel bigCal">${calendar(false)}</section><div class="sectionTitle"><h2>${when(asDate(selected))}</h2><div><button data-do="today" class="outline">Today</button>${btn('manual','plus','Add session','outline')}</div></div><div id="history"></div>`
 historyList()
}
function stats(){
 const map=byDay();let k=map[today()]?today():addDays(today(),-1),streak=0
 while(map[k]){streak++;k=addDays(k,-1)}
 let n=map[today()]||0
 return `<section class="stats">${[['clock','Studied today',n<60&&n>0?n+'s':Math.floor(n/3600)+'h '+Math.floor(n/60)%60+'m'],['books','Total sessions',sub().logs.length],['flame','Study streak',streak+(streak===1?' day':' days')]].map(([a,t,v])=>`<div class="panel"><div class="tile">${art(a,35)}</div><div><span>${t}</span><strong>${v}</strong></div></div>`).join('')}</section>`
}
function logz(){
 const a=session(),s=sub(),timer=s.mode==='timer',blocked=state.active&&!a
 $('#page').innerHTML=`<section id="hero">
 <div class="heroTools">${btn('sound',state.sound?'volume-2':'volume-x',state.sound?'Mute final five ticks':'Enable final five ticks') }${btn('expand',expanded?'minimize':'maximize',expanded?'Exit focus view':'Focus view')}</div>
 <img src="tomato.png" alt="A tomato studying with headphones" class="mascot">
 <div class="timerBox">
 <div class="modes"><button data-mode="timer" class="${timer?'chosen':''}" ${a?'disabled':''}>${ico('hourglass',17)}Timer</button><button data-mode="up" class="${timer?'':'chosen'}" ${a?'disabled':''}>${ico('timer',18)}Stopwatch</button></div>
 <div class="digits"><span id="display" role="timer" class="${s.length>=3600&&timer?'long':''}"></span>${timer&&!a?btn('duration','pencil','Edit timer duration'):''}</div>
 <label class="topic">${ico('book-open',20)}<input aria-label="Session topic" maxlength="100" placeholder="What are you studying?" value="${esc(s.topic)}"></label>
 <div class="controls"><button class="primary start" data-do="start" ${blocked?'disabled':''}>${ico(a?.since?'pause':'play',18)}${a?a.since?'Pause':'Resume':'Start session'}</button>
 ${a?`<button class="end" data-do="finish">${ico('square',14)}Finish</button>`:''}
 ${btn('reset','rotate-ccw','Reset timer','round')}</div>
 </div></section>
 ${stats()}
 <div class="sectionTitle"><h2>Session history</h2><div>${btn('search','search','Search sessions','outline')}<button data-do="manual" class="outline addlog" title="Add session">${ico('plus',17)}<span>Add session</span></button><label class="outline filter">${ico('list-filter',17)}<select id="range" aria-label="Filter session history">${['All time','Today','This week','This month'].map(r=>`<option ${range===r?'selected':''}>${r}</option>`).join('')}</select>${ico('chevron-down',15)}</label></div></div>
 <div id="searchBox" ${query?'':'hidden'}><input aria-label="Search topics and notes" placeholder="Search topics and notes" value="${esc(query)}">${btn('search','x','Clear search')}</div>
 <div id="history"></div>`
 $('.topic input').oninput=e=>{s.topic=e.target.value;save()}
 $('#range').onchange=e=>{range=e.target.value;historyList()}
 $('#searchBox input').oninput=e=>{query=e.target.value;historyList()}
 historyList()
}
function historyList(){
 const cal=tab==='Calendar'
 const from={'Today':today(),'This week':addDays(today(),-(new Date().getDay()+6)%7),'This month':today().slice(0,7)+'-01'}[range]
 const items=sub().logs.filter(l=>cal?key(l.start)===selected:(!from||key(l.start)>=from)&&(l.topic+' '+l.note).toLowerCase().includes(query.trim().toLowerCase())).sort((a,b)=>b.start-a.start)
 $('#history').innerHTML=items.length?items.map(l=>`<article class="panel log" data-log="${l.id}">
 <div class="logInfo"><h3>${esc(l.topic)}</h3><div class="meta"><span>${when(l.start)}</span><span>${time(l.start,l.seconds<60)} – ${time(l.end,l.seconds<60)}${key(l.end)!==key(l.start)?' · '+when(l.end):''}</span></div></div>
 <div class="length" title="${clock(l.seconds)}">${ico('clock-3',17)}${duration(l.seconds)}</div>
 <div class="logActions"><button data-do="rate" title="Edit rating" class="rating">${ico('star',17)}${l.rating?l.rating+'/10':'Rate'}</button>${btn('note','sticky-note',l.note?'Edit note':'Add note','icon '+(l.note?'hasnote':''))}${btn('delLog','trash-2','Delete session')}</div>
 ${l.note?`<button class="note" data-do="note">${esc(l.note)}</button>`:''}</article>`).join(''):`<div class="panel empty">${art('empty',83)}<div><h3>${cal?'No sessions on this day':sub().logs.length?'No matching sessions':'No sessions yet'}</h3><p>${cal?'Choose another day or add a session.':sub().logs.length?'Try changing the filter or search.':'Start your first session to see it here.'}</p></div></div>`
}
function setDuration(){
 if(session())return
 const s=sub()
 pop('Set focus timer',`<div class="pair"><label>Minutes<input type="number" min="0" max="720" required autofocus id="min" value="${Math.floor(s.length/60)}"></label><label>Seconds<input type="number" min="0" max="59" required id="sec" value="${s.length%60}"></label></div><div class="presets">${[15,25,45,60].map(m=>`<button class="outline" type="button" data-min="${m}">${m} min</button>`).join('')}</div>${footer('Set timer')}`,()=>{
 const n=+$('#min').value*60 + +$('#sec').value
 if(!n)return toast('Enter at least one second.')
 s.length=n;save();dialog.close();paintTime()
 })
 $$('[data-min]').forEach(b=>b.onclick=()=>{$('#min').value=b.dataset.min;$('#sec').value=0})
}
function enableAudio(){
 try{audio??=new AudioContext();if(audio.state!=='running')audio.resume().then(()=>scheduleTicks(state.active)).catch(()=>{})}catch{}
}
function scheduleTicks(a){
 const end=a?.since&&a.target&&state.sound&&audio?.state==='running'?a.since+a.target-a.ms:0
 if(audioKey===end)return
 audioKey=end
 for(const o of ticks){try{o.stop()}catch{}}
 ticks=[]
 if(!end)return
 const left=(end-Date.now())/1000
 for(let i=5;i>=1;i--){
 if(left-i<-.35)continue
 const t=audio.currentTime+Math.max(0,left-i)
 const o=audio.createOscillator(),v=audio.createGain()
 ticks.push(o)
 o.frequency.setValueAtTime(1160,t);o.frequency.exponentialRampToValueAtTime(650,t+.042)
 v.gain.setValueAtTime(.18,t);v.gain.exponentialRampToValueAtTime(.0001,t+.08)
 o.connect(v).connect(audio.destination);o.start(t);o.stop(t+.09)
 }
}
const elapsed=(a,t=Date.now())=>a.ms+(a.since?Math.max(0,t-a.since):0)
function paintTime(){
 let a=state.active,t=Date.now()
 const secs=a?(a.target?Math.max(0,Math.ceil((a.target-elapsed(a,t))/1000)):Math.floor(elapsed(a,t)/1000)):0
 if($('#runningTime'))$('#runningTime').textContent=clock(secs)
 if($('#display')){
 const value=clock(session()?secs:sub().mode==='timer'?sub().length:0)
 if($('#display').textContent!==value){$('#display').textContent=value;$('#display').classList.toggle('long',value.length>5)}
 }
 const newTitle=a?clock(secs)+' · StudyLogz':'StudyLogz'
 if(document.title!==newTitle)document.title=newTitle
 scheduleTicks(a)
}
function tick(){
 let a=state.active
 if(a?.since&&a.target&&elapsed(a)>=a.target){finish(true);return}
 if(day!==today()){day=today();if(month===addDays(day,-1).slice(0,7))month=day.slice(0,7);render()}
 paintTime()
}
function startPause(){
 enableAudio()
 let a=session(),now=Date.now()
 if(a?.since&&a.target&&elapsed(a)>=a.target)return finish(true)
 if(!a){
 if(state.active)return
 state.active={subject:sub().id,start:now,since:now,ms:0,target:sub().mode==='timer'?sub().length*1000:0}
 }else if(a.since){a.ms=elapsed(a,now);a.pausedBefore=now-a.start-a.ms;a.since=null}
 else a.since=now
 save();render()
}
function finish(auto=false){
 let a=state.active
 if(!a)return
 let s=state.subjects.find(v=>v.id===a.subject),end=Date.now(),ms=elapsed(a,end)
 if(a.target&&ms>=a.target){end-=ms-a.target;ms=a.target}
 else if(!a.since)end=a.start+ms+(a.pausedBefore||0)
 const l={id:id(),start:a.start,end,topic:s.topic.trim()||'Study session',seconds:Math.max(1,Math.floor(ms/1000)),note:'',rating:0}
 s.logs.unshift(l);s.topic='';state.active=null;expanded=false
 if(s===sub()){range='All time';query=''}
 save();render()
 const show=()=>{if(s.logs.includes(l))rate(l,true,s)}
 if(dialog.open&&auto)dialog.addEventListener('close',show,{once:true});else show()
}
function ratingRow(n=0){
 return `<div class="ratings" aria-label="Session rating">${Array.from({length:10},(_,i)=>`<button type="button" class="${n===i+1?'chosen':''}" data-value="${i+1}">${i+1}</button>`).join('')}</div>`
}
function rate(l,fresh=false,s=sub()){
 pop(fresh?'Session complete!':'Rate session',`<div class="summary">${esc(s.name)} · ${duration(l.seconds)}<h3>${esc(l.topic)}</h3></div>
 <strong>How did it go?</strong>${ratingRow(l.rating)}<div class="between"><small>Struggled</small><small>Excellent</small></div>
 <div class="footer"><button type="button" class="outline" data-do="close">${fresh?'Rate later':'Cancel'}</button></div>`)
 $$('.ratings button').forEach(b=>b.onclick=()=>{
 l.rating=+b.dataset.value;save();dialog.close();render()
 if(l.rating>7)confetti()
 })
}
function confetti(){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return toast('Great session!')
 for(let i=0;i<90;i++){
 const p=document.createElement('i');p.className='confetti'
 p.style.background=['#ff6554','#ffbf37','#9b7bef','#53c2ac','#ff86af'][i%5]
 p.style.left=Math.random()*100+'vw';document.body.append(p)
 p.animate([{transform:'translate(0,-5vh)'},{transform:`translate(${Math.random()*400-200}px,108vh) rotate(${Math.random()*1400}deg)`}],{duration:1400+Math.random()*1500,delay:Math.random()*500,easing:'ease-in'}).onfinish=()=>p.remove()
 }
}
function editNote(l){
 pop('Session note',`<label>${esc(l.topic)}<textarea autofocus rows="6" maxlength="5000" placeholder="What did you learn?">${esc(l.note)}</textarea></label>${footer('Save note')}`,()=>{
 l.note=$('textarea').value.trim();save();dialog.close();historyList()
 })
}
function manual(){
 let now=new Date(),ago=new Date(+now-25*60000),hhmm=d=>pad(d.getHours())+':'+pad(d.getMinutes()),r=0
 pop('Add session',`<label>Topic<input autofocus id="manualName" maxlength="100" placeholder="What did you study?"></label><label>Date<input type="date" id="manualDay" required max="${today()}" value="${tab==='Calendar'&&selected<=today()?selected:key(ago)}"></label><div class="pair"><label>Start<input type="time" required id="begin" value="${hhmm(ago)}"></label><label>End<input type="time" required id="end" value="${hhmm(now)}"></label></div><strong>Rating (optional)</strong>${ratingRow()}${footer('Add session')}`,()=>{
 const date=$('#manualDay').value,t1=$('#begin').value,t2=$('#end').value
 let start=+new Date(date+'T'+t1),end=+new Date((t2<t1?addDays(date,1):date)+'T'+t2)
 if(end<=start||end>Date.now())return toast('Choose a finished session with different start and end times.')
 sub().logs.unshift({id:id(),topic:$('#manualName').value.trim()||'Study session',start,end,seconds:Math.floor((end-start)/1000),rating:r,note:''})
 selected=date;month=date.slice(0,7);range='All time';query='';save();dialog.close();render();if(r>7)confetti()
 })
 $$('.ratings button').forEach(b=>b.onclick=()=>{r=+b.dataset.value;$$('.ratings button').forEach(x=>x.classList.toggle('chosen',b===x))})
}
document.addEventListener('contextmenu',e=>{
 const row=e.target.closest('[data-sid],.subject')
 if(row&&!dialog.open){e.preventDefault();const s=state.subjects.find(s=>s.id===row.dataset.sid)||sub();if($('#subjectMenu'))subjectMenu();removeSubject(s)}
})
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!dialog.open){
 if($('#subjectMenu'))subjectMenu()
 else if(expanded){expanded=false;render()}
 }
})
document.addEventListener('pointerdown',()=>{if(state.active)enableAudio()})
document.addEventListener('click',e=>{
 let b=e.target.closest('button')
 if($('#subjectMenu')&&(!e.target.closest('#subjects')||b?.closest('#subjectMenu')))subjectMenu()
 if(!b||b.disabled)return
 const d=b.dataset
 if(d.tab){tab=d.tab;expanded=false;render();window.scrollTo(0,0);return}
 if(d.mode&&!session()){sub().mode=d.mode;save();render();return}
 if(d.day){tab='Calendar';selected=d.day;month=selected.slice(0,7);render();return}
 const s=state.subjects.find(s=>s.id===b.closest('[data-sid]')?.dataset.sid)
 const l=sub().logs.find(l=>l.id===b.closest('[data-log]')?.dataset.log)
 switch(d.do){
 case 'close':dialog.close();break
 case 'subjects':subjectMenu();break
 case 'new':subjectForm();break
 case 'switch':switchTo(s);break
 case 'rename':subjectForm(s);break
 case 'remove':removeSubject(s);break
 case 'settings':settings();break
 case 'appearance':appearance();break
 case 'prev':case 'next':{
 let date=asDate(month+'-01');date.setMonth(date.getMonth()+(d.do==='prev'?-1:1));month=key(date).slice(0,7)
 if(tab==='Calendar'){selected=month===today().slice(0,7)?today():month+'-01';showCalendar()}
 $('#mini').innerHTML=calendar(true);break}
 case 'today':month=today().slice(0,7);selected=today();render();break
 case 'return':switchTo(state.subjects.find(x=>x.id===state.active.subject),true);break
 case 'expand':expanded=!expanded;render();break
 case 'sound':state.sound=!state.sound;if(state.sound)enableAudio();save();render();toast(state.sound?'Final five ticks on':'Final five ticks muted');break
 case 'duration':setDuration();break
 case 'start':startPause();break
 case 'finish':finish();break
 case 'reset':
 if(session())ask('Reset session?','Time spent on this session will be discarded.','Reset',()=>{state.active=null;save();render()})
 else{sub().length=1500;sub().topic='';save();render();toast(sub().mode==='timer'?'Timer reset to 25 minutes':'Stopwatch reset')}
 break
 case 'search':{
 const box=$('#searchBox');box.hidden=!box.hidden
 if(!box.hidden)$('#searchBox input').focus()
 else{query='';$('#searchBox input').value='';historyList()}break}
 case 'manual':manual();break
 case 'rate':rate(l);break
 case 'note':editNote(l);break
 case 'delLog':ask('Delete session?',`Remove “${l.topic}” and its note from your history?`,'Delete',()=>{sub().logs=sub().logs.filter(x=>x!==l);save();render()});break
 }
})
