// Exercise both native clients' production JS with an in-memory GATT transport.
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict')
const source=['app','progress','sync'].map(file=>fs.readFileSync('ui/'+file+'.js','utf8')).join('\n;')
const session=(start,note='',rating=0)=>({id:String(start),topic:'অঙ্ক 📚',start,end:start+1000,seconds:1,note,rating})
const subject=(name,...logs)=>({id:'local-'+name,name,logs,i:0})
const data=(...subjects)=>({subjects,theme:'sage',user:'private',active:null})
function client(state){
 const host={initial:state,crypto:require('crypto'),TextEncoder,TextDecoder,btoa,atob,
   document:{addEventListener(){},querySelector(){return {addEventListener(){}}}}}
 return vm.runInNewContext(source+`
  state=initial
  ;({run:phone=> (phone?phoneExchange:macExchange),get:()=>state,set:v=>state=v,
    packet:()=>encodeProgress(state),decodeProgress,snapshot,mergeProgress,deleteSession})
 `,host)
}
async function exchange(mac,phone,mtu,interrupt){
 let status='waiting',input='',output='',offset=-1,code,approved=false,stopped=false,tries=0
 const link=(local,isPhone)=>({
  show(){},extend(){},
  async wait(){await new Promise(resolve=>setImmediate(resolve));if(stopped||++tries>2000)throw Error('Stopped')},
  async confirm(visible){
   assert.match(visible,/^\d{6}$/);assert.equal(visible,code)
   if(!isPhone)approved=true
  },
  async store(next){local.set(next)},
  async send(op,arg){
   if(stopped)throw Error('Stopped')
   if(isPhone){
    if(op==='status')return status
    if(op==='approve'){assert(status.startsWith('verify:'));status='ready'}
    if(op==='receive'){assert.equal(status,'incoming');return input}
    if(op==='prepare'){output=arg;status='prepared:-1'}
    if(op==='saved'){assert.equal(status,'commit');status='saved'}
    return 'ok'
   }
   if(op==='start')return String(mtu-3)
   if(op==='read'){
    if(status==='ready')return 'Y'
    if(status==='saved')return 'A'
    if(status.startsWith('prepared:'))return offset<0?'S'+output.length:output.slice(offset,offset+Math.min(480,mtu-2))
    return 'W'
   }
   assert.equal(op,'write');assert(arg.length<=mtu-3)
   if(arg[0]==='H'){code=arg.slice(1);status='verify:'+code;return 'ok'}
   assert(approved)
   switch(arg[0]){
    case 'D':
     assert(status==='ready'||status.startsWith('receiving:'))
     input+=arg.slice(1);status='receiving:'+input.length;break
    case 'F':status='incoming';break
    case 'R':offset=Number(arg.slice(1));status='prepared:'+offset;break
    case 'C':assert(offset>=0);status='commit';break
    case 'K':assert.equal(status,'saved');status='done';break
    default:assert.fail(arg)
   }
   if(interrupt===arg[0])throw Error('Connection lost')
   return 'ok'
  }
 })
 try{await Promise.all([phone.run(true)(link(phone,true),phone.packet()),mac.run(false)(link(mac,false),mac.packet())])}
 finally{stopped=true}
 assert.equal(status,'done')
}
async function test(){
 const a=client(data(subject('Math',session(5,'stale',9),session(1,'Mac')),subject('Music')))
 const b=client(data(subject('math',session(5,'New note',3),session(2,'Android')),subject('Biology')))
 const logs=x=>x.get().subjects[0].logs
 logs(a)[0].ratedAt=7;logs(b)[0].notedAt=8
 logs(b)[0].id='regenerated'
 const before=a.packet()
 assert(!JSON.stringify(a.decodeProgress(before)).includes('private'))
 await assert.rejects(exchange(a,b,23,'D'),/Connection lost/)
 assert.equal(a.packet(),before)
 await exchange(a,b,23)
 for(const x of [a,b]){
  assert.equal(logs(x).length,3)
  assert.equal(logs(x)[0].note,'New note')
  assert.equal(logs(x)[0].rating,9)
  assert.equal(x.get().subjects.length,3)
  assert.equal(x.get().theme,'sage')
 }
 assert.equal(a.get().subjects[0].id,'local-Math')
 assert.equal(b.get().subjects[0].id,'local-math')
 const once=a.packet()
 await exchange(a,b,185);assert.equal(a.packet(),once)
 logs(a)[0].note='';logs(a)[0].notedAt=20
 b.deleteSession(b.get().subjects[0],logs(b)[1])
 logs(b).push({...session(12,'নোট'.repeat(1000)),syncId:'ab-2-8-1'})
 await assert.rejects(exchange(a,b,247,'C'),/Connection lost/)
 await exchange(a,b,517)
 for(const x of [a,b]){
  assert.deepEqual(Array.from(logs(x),l=>l.start),[12,5,1])
  assert.equal(logs(x)[1].note,'')
  assert.equal(logs(x)[0].note.length,3000)
 }
 const bad=b.snapshot(b.get());bad.subjects[0].logs[0].rating=99
 assert.throws(()=>a.mergeProgress(a.get(),bad),/Invalid progress/)
 const full=data(...Array.from({length:15},(_,i)=>subject('Class'+i)))
 assert.throws(()=>a.mergeProgress(full,b.snapshot(b.get())),/15 subjects/)
 assert.equal(full.subjects.length,15)
 assert.throws(()=>a.decodeProgress('abc!'))
 console.log('Bluetooth simulation passed: approvals, 4 packet sizes, Unicode, repeat sync, edits, deletion, interrupted transfer and retry, invalid data and subject limits')
}
test().catch(e=>{console.error(e);process.exitCode=1})
