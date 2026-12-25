'use strict';
async function loadImage(blob){
 const url=URL.createObjectURL(blob),img=new Image()
 try{
 img.src=url;await img.decode()
 if(img.naturalWidth*img.naturalHeight>40000000||Math.max(img.naturalWidth,img.naturalHeight)>15000)throw Error()
 return img
 }finally{URL.revokeObjectURL(url)}
}
async function syllabus(){
 const sid=sub().id
 $('#page').innerHTML='<div id="workspace"></div>'
 const root=$('#workspace')
 try{
 const [file,marks]=await getSheet(sid)
 if(!root.isConnected)return
 if(file){const img=await loadImage(file);if(root.isConnected)editor(root,sid,img,marks);return}
 root.innerHTML=`<div class="panel upload"><div class="uploadIcon">${ico('image-up',36)}</div>
 <h2>Add your syllabus</h2><p>Drop an image here or choose a file to start annotating.</p>
 <button class="primary">${ico('upload',18)}Upload image</button><small>PNG, JPG or WebP · up to 20 MB</small><input type="file" hidden accept="image/jpeg,image/png,image/webp"></div>`
 const zone=root.querySelector('.upload'),input=zone.querySelector('input')
 zone.querySelector('button').onclick=()=>input.click()
 zone.ondragover=e=>{e.preventDefault();zone.classList.add('over')}
 zone.ondragleave=()=>zone.classList.remove('over')
 zone.ondrop=e=>{e.preventDefault();zone.classList.remove('over');upload(e.dataTransfer.files[0])}
 input.onchange=()=>upload(input.files[0])
 async function upload(file){
 input.value=''
 if(!file)return
 if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>20*1024*1024)return toast('Choose a PNG, JPG or WebP up to 20 MB.')
 let img
 try{img=await loadImage(file)}catch{return toast('Try a smaller or different image, up to 40 megapixels.')}
 if(file.size>2400000){
 const scale=Math.min(1,3500/Math.max(img.naturalWidth,img.naturalHeight)),c=document.createElement('canvas')
 c.width=Math.max(1,Math.round(img.naturalWidth*scale));c.height=Math.max(1,Math.round(img.naturalHeight*scale))
 const ctx=c.getContext('2d')
 ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(img,0,0,c.width,c.height)
 const small=await new Promise(r=>c.toBlob(r,'image/jpeg',.93))
 if(small&&small.size<file.size){file=small;img=await loadImage(file)}
 }
 const m={lines:[],pos:0}
 if(!root.isConnected)return
 try{
 await putSheet(sid,file,m)
 if(root.isConnected)editor(root,sid,img,m)
 }catch{toast('Could not store this image. Check available device space.')}
 }
 }catch{
 root.innerHTML='<p>Unable to open the syllabus. Check device storage and try again.</p>'
 }
}
const inks={'Red':'#ff4038','Gold':'#ffbf00','Green':'#00af64','Blue':'#2269fc','Purple':'#8b42eb','Black':'#201e25'}
function editor(root,sid,img,marks){
 root.innerHTML=`<div class="sheetbar"><div>${btn('pen','pen-line','Pen') }${btn('highlight','highlighter','Highlighter') }${btn('pan','hand','Pan image')}</div>
 <div class="inks">${Object.entries(inks).map(([name,c])=>`<button data-ink="${c}" title="${name}" aria-label="${name}" style="background:${c}"></button>`).join('')}</div>
 <div>${btn('undo','undo-2','Undo') }${btn('redo','redo-2','Redo')}</div>
 <div>${btn('out','zoom-out','Zoom out')}<button data-do="fit" title="Reset zoom" id="zoom"></button>${btn('in','zoom-in','Zoom in')}</div>
 <div>${btn('exportSheet','download','Download annotated image') }${btn('deleteSheet','trash-2','Delete syllabus')}</div></div>
 <div class="sheetMeta"><small>Draw on the image or use the hand to scroll.</small><small id="autosave" role="status">Saved</small></div>
 <div class="paper"><div class="layers"><canvas id="sheet" aria-label="Syllabus image"></canvas><canvas id="ink" aria-label="Draw annotations here"></canvas></div></div>`
 const paper=root.querySelector('.paper'),layers=$('.layers'),canvas=$('#sheet'),overlay=$('#ink'),ctx=canvas.getContext('2d'),draft=overlay.getContext('2d'),status=$('#autosave')
 const tool=n=>root.querySelector('[data-do="'+n+'"]')
 let mode='pen',color=inks.Red,zoom=100,path=null,drag=null,pointer=null,seq=0
 const w=img.naturalWidth,h=img.naturalHeight
 overlay.width=canvas.width=w;overlay.height=canvas.height=h
 function update(){
 for(const n of ['pen','highlight','pan'])tool(n).classList.toggle('picked',mode===n)
 root.querySelectorAll('[data-ink]').forEach(b=>b.classList.toggle('picked',b.dataset.ink===color))
 tool('undo').disabled=!marks.pos;tool('redo').disabled=marks.pos===marks.lines.length
 tool('out').disabled=zoom===50;tool('in').disabled=zoom===400
 tool('fit').textContent=zoom+'%'
 layers.style.width=zoom+'%';overlay.style.cursor=mode==='pan'?'grab':'crosshair'
 }
 function draw(c,line){
 c.save();c.globalAlpha=line.alpha;c.strokeStyle=line.color;c.lineCap=c.lineJoin='round';c.lineWidth=line.width
 c.beginPath();c.moveTo(...line.points[0]);for(let pt of line.points)c.lineTo(...pt)
 c.stroke();c.restore()
 }
 function redraw(){
 ctx.clearRect(0,0,w,h);ctx.drawImage(img,0,0)
 for(let i=0;i<marks.pos;i++)draw(ctx,marks.lines[i])
 }
 async function persist(){
 update();status.textContent='Saving…'
 const rev=++seq
 try{await updateInk(sid,marks);if(rev===seq)status.textContent='Saved'}
 catch{status.textContent='Unsaved';toast('Could not save. Download the image before leaving.')}
 }
 root.querySelector('.sheetbar').onclick=e=>{
 let b=e.target.closest('button')
 if(!b||b.disabled||pointer!==null)return
 if(b.dataset.ink){color=b.dataset.ink;if(mode==='pan')mode='pen'}
 switch(b.dataset.do){
 case 'pan':case 'pen':case 'highlight':mode=b.dataset.do;break
 case 'undo':marks.pos--;redraw();persist();break
 case 'redo':marks.pos++;redraw();persist();break
 case 'in':zoom+=25;break
 case 'out':zoom-=25;break
 case 'fit':zoom=100;break
 case 'exportSheet':canvas.toBlob(blob=>blob?download(blob,'StudyLogz-syllabus.png'):toast('Could not export image.'));break
 case 'deleteSheet':ask('Delete syllabus?','The image and all its annotations will be deleted. Your study history will stay.','Delete image',async()=>{
 try{await deleteSheet(sid);if(root.isConnected)syllabus()}catch{toast('Could not delete syllabus.')}
 });break
 }
 update()
 }
 function point(e){let r=overlay.getBoundingClientRect();return [Math.round((e.clientX-r.left)*w/r.width*10)/10,Math.round((e.clientY-r.top)*h/r.height*10)/10]}
 overlay.onpointerdown=e=>{
 if(pointer!==null||e.button!==0)return
 overlay.setPointerCapture(e.pointerId);pointer=e.pointerId
 if(mode==='pan'){drag=[paper.scrollLeft+e.clientX,paper.scrollTop+e.clientY];return}
 path={points:[point(e)],color,alpha:mode==='pen'?1:.35,width:(mode==='pen'?3:20)*w/overlay.getBoundingClientRect().width}
 draw(draft,path)
 }
 overlay.onpointermove=e=>{
 if(e.pointerId!==pointer)return
 if(drag){paper.scrollLeft=drag[0]-e.clientX;paper.scrollTop=drag[1]-e.clientY;return}
 path.points.push(point(e));draft.clearRect(0,0,w,h);draw(draft,path)
 }
 overlay.onpointerup=overlay.onlostpointercapture=overlay.onpointercancel=e=>{
 if(e.pointerId!==pointer)return
 pointer=null;drag=null;if(!path)return
 if(e.type==='pointerup')path.points.push(point(e))
 marks.lines.splice(marks.pos);marks.lines.push(path);marks.pos++
 draw(ctx,path);draft.clearRect(0,0,w,h);path=null;persist()
 }
 redraw();update()
}
