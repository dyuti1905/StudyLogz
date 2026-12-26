const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict')
// Derive an offline calendar fixture from the application's own snapshot.
const dates=JSON.parse(fs.readFileSync('ui/dates.js','utf8').split('=',2)[1])
const ics=dates.map(([d,name])=>'BEGIN:VEVENT\r\nDTSTART;VALUE=DATE:'+d.replaceAll('-','')+'\r\nSUMMARY:'+name+'\r\nEND:VEVENT').join('\r\n')
class FixtureDate extends Date {
 constructor(...args){if(!args.length)super(2026,11,25);else super(...args)}
}
const img=fs.readFileSync('android/res/drawable-nodpi/study.png').toString('base64')
const src=['icons','app','syllabus','settings','native','dates','holidays','progress','sync'].map(n=>fs.readFileSync('ui/'+n+'.js','utf8')).join('\n;')
class FileReader{async readAsDataURL(blob){this.result='data:'+blob.type+';base64,'+Buffer.from(await blob.arrayBuffer()).toString('base64');this.onload()}}
async function scenario(platform){
 let db={}, store=(op,k,v)=>{if(op==='read')return db[k]||'';if(op==='write')db[k]=v;if(op==='erase')delete db[k];if(op==='export')db.output=Buffer.from(v,'base64').toString('utf8');return 'ok'}
 let web=platform==='mac'?{webkit:{messageHandlers:{studylogz:{postMessage:async a=>store(...a)}}}}:{StudyLogzDevice:{store}}
 let ctx={Date:FixtureDate,crypto:require('crypto'),window:web,document:{addEventListener(){},querySelector(){return {addEventListener(){}}}},assert,db,ics,img,dates,Blob,atob,btoa,FileReader,setTimeout,clearTimeout,console}
 await vm.runInNewContext(src+`
 ;(async()=>{
 let answer,problem
 ask=(a,b,c,ok)=>answer=ok;loadImage=async b=>assert.equal(b.type,'image/png');toast=m=>{problem=m};render=init=()=>{}
 const events=parseCalendar(ics)
 assert(events.length===dates.length)
 loadFestivals({events,updated:Date.now()})
 for(const [d,x] of [['05','Shubho Durga Puja'],['06','Shubho Saptami'],['07','Shubho Ashtami'],['08','Shubho Navami'],['09','Shubho Bijoya']])assert.equal(greetingFor(festivals('2027-10-'+d))[0],x)
 assert.equal(greetingFor(festivals('2026-12-25'))[0],'Merry Christmas')
 const entry=makeSubject('Mathematics')
 entry.logs=[{start:100000,end:200000,seconds:100,note:'Test note',topic:'Fractions',rating:8,syncId:'ab-12',notedAt:4,ratedAt:3}]
 let data={current:entry.id,subjects:[entry,makeSubject('Physics',1)],sound:true,user:'Alex',theme:'peach',active:null}
 const marks={lines:[{color:inks.Blue,width:2,alpha:1,points:[[2,2],[20,30]]}],pos:1}
 const backup={version:'StudyLogz1',data,sheets:[{image:'data:image/png;base64,'+img,marks},null]}
 await restoreBackup(new Blob([JSON.stringify(backup)]));assert(answer,problem);await answer()
 assert.equal(sub().logs[0].note,'Test note')
 assert.equal(state.subjects.length,2);assert.deepEqual((await getSheet(sub().id))[1],marks)
 assert.equal((await getSheet(state.subjects[1].id)).length,0)
 const oldid=sub().id;sub().removed=['ab-13']
 await exportBackup()
 for(let i=0;i<5;i++)await Promise.resolve()
 const out=JSON.parse(db.output);assert.deepEqual(out.sheets,backup.sheets)
 await restoreBackup(new Blob([db.output]));await answer()
 assert.equal(sub().logs[0].rating,8);assert.equal(sub().logs[0].syncId,'ab-12');assert.equal(sub().removed[0],'ab-13')
 assert.equal((await getSheet(oldid)).length,0)
 state=null;await boot();assert.equal(sub().logs[0].note,'Test note')
 assert.deepEqual((await getSheet(sub().id))[1],marks)
 })()`,ctx)
 console.log(platform,'mock bridge: test backup restore, export and reimport, study data on relaunch and holiday parsing passed')
}
scenario('mac').then(()=>scenario('android')).catch(e=>{console.error(e);process.exit(1)})
