const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict')
const source=['releases','updates'].map(n=>fs.readFileSync('ui/'+n+'.js','utf8')).join('\n;')
const publicFeed=JSON.parse(fs.readFileSync('updates.json'))
const installed=publicFeed.releases[0]
const tick=()=>new Promise(resolve=>setImmediate(resolve))
function client(platform,settings={},initial=publicFeed){
 const nodes={},events={},commands=[]
 let feed=initial,prefs={...settings},now=Date.now(),pending=false
 const $=k=>nodes[k]??=(k==='#releasePanel'&&!nodes['#releaseHistory']?null:{})
 const context={
  android:platform==='android',mac:platform==='mac',state:{},dialog:{open:false},$,ico:()=>'',toast:()=>{},
  pop:()=>{nodes['#releasePanel']={};nodes['#releaseHistory']={}},
  esc:s=>String(s).replaceAll('<','&lt;').replaceAll('>','&gt;'),
  setInterval:f=>{events.periodic=f},Date:class extends Date{static now(){return now}},
  window:{addEventListener:(n,f)=>events[n]=f},document:{addEventListener:(n,f)=>events[n]=f},
  device:async(op,key,value)=>{
   commands.push({op,key,value})
   if(op==='read')return JSON.stringify(prefs)
   if(op==='write'){prefs=JSON.parse(value);assert.equal(key,'updates');return 'ok'}
   if(op==='updateTap')return pending?'open':''
   if(op==='updateCache')return ''
   if(op==='updateAlerts')return key==='status'?prefs.alerts?'on':'off':key
   if(op==='releases'){if(!feed)throw Error('Offline');return JSON.stringify(feed)}
   if(op==='updateNotify'||op==='updateOpen')return 'ok'
   throw Error('Unexpected command '+op)
  }
 }
 const app=vm.runInNewContext(source+'\n;releases',context)
 return {app,$,prefs:()=>prefs,calls:op=>commands.filter(c=>c.op===op),
  events,feed:f=>feed=f,pass:ms=>{now+=ms;events.periodic()},tap:()=>{pending=true;return context.window.onReleaseNotification()}}
}
const future=structuredClone(publicFeed)
future.releases.unshift({version:'900.7',build:installed.build+1,title:'Missed version',changes:['New colours']})
future.releases.unshift({version:'900.10',build:installed.build+2,title:'Example',changes:['<b>Text</b>']})
async function test(platform){
 const a=client(platform,{alerts:true})
 await a.app.init();await tick()
 assert.equal(a.calls('releases').length,1)
 assert.equal(a.calls('updateNotify').length,0)
 assert.match(a.$('#releaseNotice').innerHTML,/New in StudyLogz/)
 a.app.open()
 assert(a.$('#releaseNotice').hidden)
 assert(a.$('#releaseGet').hidden)
 assert.match(a.$('#releaseHistory').innerHTML,/Bluetooth sync/)
 a.feed(future)
 await Promise.all([a.app.check(true),a.app.check(true)])
 assert.equal(a.calls('releases').length,2)
 assert.match(a.app.label(),/900.10 available/)
 assert.match(a.$('#releaseHistory').innerHTML,/Missed version/)
 assert.match(a.$('#releaseHistory').innerHTML,/&lt;b&gt;Text/)
 assert(!a.$('#releaseGet').hidden)
 await a.$('#releaseGet').onclick()
 assert.equal(a.calls('updateOpen')[0].key,'900.10')
 await a.app.check(true)
 assert.equal(a.calls('updateNotify').length,platform==='mac'?1:0)
 a.$('#hideNotes').onclick()
 assert(a.$('#releaseNotice').hidden)
 a.pass(86400001);await tick()
 assert(!a.$('#releaseNotice').hidden)
 const b=client(platform,a.prefs(),null)
 await b.app.init();await tick();b.app.open()
 assert.match(b.$('#releaseStatus').textContent,/Couldn’t check/)
 assert(!b.$('#releaseGet').hidden)
 b.feed(publicFeed);await b.app.check(true)
 assert.match(b.app.label(),/900.10 available/)
 b.feed(future);b.events.online();await tick()
 assert.equal(b.calls('updateNotify').length,0)
 assert.match(b.$('#releaseTitle').textContent,/900.10/)
 for(const version of ['https://example.org','1.0','1e6','3.4?','2.9/../3','00.1']){
  const malformed=structuredClone(future);malformed.releases[0].version=version
  assert.throws(()=>b.app.parse(JSON.stringify(malformed)))
 }
 for(const raw of ['{}','0','{"format":1,"releases":[]}','x'.repeat(65537),'oops'])assert.throws(()=>b.app.parse(raw))
 const c=client(platform,{auto:false},future)
 await c.app.init();c.pass(86400000);await tick()
 assert.equal(c.calls('releases').length,0)
 await c.tap();await tick()
 assert.equal(c.calls('releases').length,1)
 assert.match(c.$('#releaseHistory').innerHTML,/900.10/)
 await c.$('#releaseAuto').onchange({target:{checked:false}})
 assert.equal(c.prefs().alerts,false)
 console.log(platform,'release UI simulation passed: offline startup, missed versions, notification tap, deduplication, snooze, opt-out, manual download, stale and invalid feeds')
}
test('mac').then(()=>test('android')).catch(e=>{console.error(e);process.exitCode=1})
