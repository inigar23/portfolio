import './style.css'
import {create} from './scene.js'
import {ease} from './world/book.js'
import {toggle,pageTurn,pageRest} from './sound.js'
import {createIntro} from './intro.js'
import logo from './logo.svg?raw'

const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)]
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches

// Five chapters mapped to Ragini V S's real journey
const chapters=[
 ['Ragini V S · CCE at Amrita','<span>Declare variables,</span><em>not war :)</em>',''],
 ['Origins · Toc H (2019–2025)','<span>Once upon a time,</span><em>math met code.</em>','High school in Mathematics & Computer Science.<br>Where curiosity turned into logic, scripts, and late-night builds.'],
 ['Curiosity & Craft','<span>Everything around me</span><em>was a system.</em>','From Linux terminals and sockets to RF waves and IoT.<br>Learning how things break — and how to harden them.'],
 ['CCE at Amrita (2025–2029)','<span>CCE at</span><em>Amrita.</em>','B.Tech Computer & Communication Engineering · Coimbatore.<br>Intel IoT Club · The Init Club · ACE · Tensor & ECE Editorial.'],
 ['Selected Work','<span>Now I build</span><em>systems & tools.</em>','Hands-on with Python, C/C++, SQL, Linux & hardware.<br>Click a plus sign to inspect each project deck.'],
 ['Coimbatore, India · Open for Internships','<span>Still curious.</span><em>Open to build.</em>','Seeking Software Engineering, Cybersecurity, or IoT/AI internships.<br>Send a letter — or find me on GitHub & LinkedIn.']
]

// Chapter 4 projects — keys match the spread 4 pop-up pieces so 3D pin anchors stay exact
const projects={
 bloom:{
  title:'PHANTOM',
  field:'Cybersecurity · Ongoing',
  repo:'https://github.com/inigar23',
  repoLabel:'github.com/inigar23 ↗',
  text:'A modular attack surface intelligence platform for authorized discovery, service fingerprinting, CVE mapping, and risk scoring.',
  prints:[
   ['works/phantom-1.webp','Reconnaissance pipeline'],
   ['works/phantom-2.webp','Scan-scope allowlisting'],
   ['works/phantom-3.webp','Socket probing engine'],
   ['works/phantom-4.webp','Service fingerprinting'],
   ['works/phantom-5.webp','CVE mapping & risk score'],
   ['works/phantom-6.webp','Automated pytest suite']
  ]
 },
 atlas:{
  title:'Indoor Localization',
  field:'IoT & RF Hardware · Ongoing',
  repo:'https://github.com/inigar23',
  repoLabel:'github.com/inigar23 ↗',
  text:'Researching and prototyping centimetre-scale indoor positioning using Ultra-Wideband (UWB) ranging and hardware-software integration.',
  prints:[
   ['works/uwb-1.webp','UWB positioning overview'],
   ['works/uwb-2.webp','Two-way ranging (TWR)'],
   ['works/uwb-3.webp','Anchor geometry & 3D fix'],
   ['works/uwb-4.webp','Hardware-software stack'],
   ['works/uwb-5.webp','Multipath & noise notes'],
   ['works/uwb-6.webp','Next prototype milestones']
  ]
 },
 mellow:{
  title:'VibeGuard',
  field:'YC26 Stackverse · Open Source (MIT)',
  repo:'https://github.com/inigar23',
  repoLabel:'github.com/inigar23 ↗',
  text:'A deterministic safety and cost-control layer for AI coding agents: 5 guarded tools, 4 decisions, SHA-256 approval locks, and $0.50 session caps.',
  prints:[
   ['works/vibeguard-1.webp','Four problems solved'],
   ['works/vibeguard-2.webp','See, Control, Steer flow'],
   ['works/vibeguard-3.webp','Allow, Detect, Hold, Block'],
   ['works/vibeguard-4.webp','SHA-256 approval lock'],
   ['works/vibeguard-5.webp','FinOps $0.50 hard cap'],
   ['works/vibeguard-6.webp','32 tests & 3 live demos']
  ]
 }
}

// Chapter 3 ("About") resume deck — keeps every detail from Ragini's resume accessible
const bioCards=[
 {
  eyebrow:'01 · Summary & Education',
  title:'Ragini V S',
  html:`
   <div class="bio-item">
    <p class="bio-sub" style="margin-top:0;opacity:.92">B.Tech Computer &amp; Communication Engineering (CCE) student at Amrita Vishwa Vidyapeetham, Coimbatore. Focused on software development, cybersecurity, Linux/networking, and hardware-software integration.</p>
   </div>
   <div class="bio-item">
    <div class="bio-top"><span>Amrita Vishwa Vidyapeetham</span><span class="bio-date">2025 – 2029</span></div>
    <p class="bio-sub">B.Tech, Computer &amp; Communication Engineering<br>Focus: Software Dev, Networking, Digital Logic, Hardware Integration</p>
   </div>
   <div class="bio-item">
    <div class="bio-top"><span>Toc H Public School</span><span class="bio-date">2019 – 2025</span></div>
    <p class="bio-sub">High School Diploma — Mathematics &amp; Computer Science</p>
   </div>
   <div class="bio-item">
    <p class="bio-label">Seeking</p>
    <p class="bio-sub">Software Engineering, Cybersecurity, or IoT / AI Internships · Coimbatore, India</p>
   </div>`
 },
 {
  eyebrow:'02 · Technical Skills',
  title:'Toolkit & Stack',
  html:`
   <div class="bio-item">
    <p class="bio-label">Programming &amp; Query</p>
    <div class="bio-tags"><span class="bio-tag">Python</span><span class="bio-tag">C</span><span class="bio-tag">C++</span><span class="bio-tag">SQL</span></div>
   </div>
   <div class="bio-item">
    <p class="bio-label">Systems &amp; Networking</p>
    <div class="bio-tags"><span class="bio-tag">Linux</span><span class="bio-tag">Computer Networks</span><span class="bio-tag">Network Security</span><span class="bio-tag">Digital Logic</span><span class="bio-tag">Hardware Integration</span></div>
   </div>
   <div class="bio-item">
    <p class="bio-label">Domains &amp; Frameworks</p>
    <div class="bio-tags"><span class="bio-tag">Cybersecurity</span><span class="bio-tag">CTI</span><span class="bio-tag">Web Development</span><span class="bio-tag">IoT</span><span class="bio-tag">AI</span><span class="bio-tag">FastAPI</span><span class="bio-tag">Pytest</span><span class="bio-tag">Technical Research</span></div>
   </div>`
 },
 {
  eyebrow:'03 · Experience & Involvement',
  title:'Campus & Clubs',
  html:`
   <div class="bio-item">
    <div class="bio-top"><span>Intel IoT Club — AI Wing Trainee</span><span class="bio-date">Oct 2026 – Present</span></div>
    <p class="bio-sub">Training and collaborating on applied AI and IoT systems at Amrita.</p>
   </div>
   <div class="bio-item">
    <div class="bio-top"><span>The Init Club — Web Developer</span><span class="bio-date">Sep 2026 – Present</span></div>
    <p class="bio-sub">Developing web apps and contributing to student engineering projects.</p>
   </div>
   <div class="bio-item">
    <div class="bio-top"><span>Amrita Centre for Entrepreneurship</span><span class="bio-date">Oct 2025 – Present</span></div>
    <p class="bio-sub">Product ideation and venture initiatives across the campus ecosystem.</p>
   </div>
   <div class="bio-item">
    <div class="bio-top"><span>ECE Newsletter &amp; Tensor — Member</span><span class="bio-date">Amrita</span></div>
    <p class="bio-sub">Technical writing, editorial support, and peer collaboration.</p>
   </div>`
 },
 {
  eyebrow:'04 · Certifications & Languages',
  title:'Credentials',
  html:`
   <div class="bio-item">
    <div class="bio-top"><span>NPTEL — Python for Data Science</span></div>
    <p class="bio-sub">Data science foundations and Python workflows.</p>
   </div>
   <div class="bio-item">
    <div class="bio-top"><span>Google Cybersecurity Certificate</span></div>
    <p class="bio-sub">Automate Cybersecurity Tasks with Python · Tools of the Trade: Linux &amp; SQL · Connect &amp; Protect: Networks &amp; Network Security · Foundations of Cybersecurity.</p>
   </div>
   <div class="bio-item">
    <p class="bio-label">Spoken Languages</p>
    <div class="bio-tags"><span class="bio-tag">English (Native)</span><span class="bio-tag">Tamil (Native)</span><span class="bio-tag">Malayalam (Native)</span><span class="bio-tag">Hindi (Professional)</span><span class="bio-tag">French (Elementary)</span></div>
   </div>`
 }
]

const address='raginivs007@gmail.com'
const state={progress:0,hot:null,zoomTo:null,mouseX:0,mouseY:0,stillTime:0,pins:[],tabs:[]}
let engine,goal=0,shown=-1,last=0,start=0,stable=-1,auto=true,ready=false,lastInput=0
let metrics=[],locked=true
const modal=()=>$('dialog[open]')

function go(n){
 if(modal()||locked)return
 goal=Math.max(0,Math.min(5,n));auto=Number.isInteger(goal);lastInput=performance.now()
 engine?.load(Math.ceil(goal));engine?.load(Math.floor(goal))
}
function step(d){go(Math.round(goal)+d)}

$('#logo').innerHTML=logo
$$('[data-go]').forEach(b=>b.onclick=()=>go(+b.dataset.go))
$('#sound').onclick=()=>{
 const playing=toggle()
 $('#sound span').textContent=playing?'Sound on':'Sound off'
 $('#sound').setAttribute('aria-pressed',playing);$('#sound').setAttribute('aria-label',playing?'Mute sound':'Play sound')
}

for(let i=1;i<6;i++){
 let b=document.createElement('button')
 b.className='tab';b.setAttribute('aria-label',chapters[i][0])
 b.onclick=()=>go(i)
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);b.dataset.pull=e.clientX;state.hot=i}
 b.onpointerup=e=>{if(e.clientX-Number(b.dataset.pull)>12)go(i);state.hot=null}
 b.onpointerenter=()=>state.hot=i;b.onpointerleave=()=>state.hot=null
 $('#tabs').append(b);state.tabs.push(b)
}

function pin(k){
 let b=document.createElement('button');b.className='pin';b.dataset.name=k
 b.setAttribute('aria-label',projects[k]?.title||'Open letter')
 b.onpointerenter=()=>state.hot=k;b.onpointerleave=()=>state.hot=null
 b.onclick=()=>k==='letter'?letter():project(k)
 $('#hot').append(b);state.pins.push(b)
}

// Folio deck (projects)
let reel=[],print=0
const two=n=>String(n).padStart(2,'0'),art=src=>'./art/'+src
function showPrint(){
 const [k,i]=reel[print],{title,field,text,prints,repo,repoLabel}=projects[k],[src,note]=prints[i]
 state.zoomTo=k
 $('#folio h2').textContent=title;$('#folio small').textContent=field;$('#folio .copy p').textContent=text
 const link=$('#folio .extlink');link.href=repo;link.textContent=repoLabel
 $('#folio .count b').textContent=two(print+1);$('#folio .count i').textContent=two(reel.length)
 $('#folio figure img').src=art(src);$('#folio figure img').alt=title+' — '+note
 $('#folio .note').textContent=note
 for(const d of [1,-1]){const [k2,i2]=reel[(print+d+reel.length)%reel.length];new Image().src=art(projects[k2].prints[i2][0])}
}
function changePrint(d=1){
 const card=$('#folio .card.top'),next=()=>{print=(print+d+reel.length)%reel.length;showPrint()}
 if(reduce){next();return}
 if(card.classList.contains('away'))return
 card.classList.add('away')
 setTimeout(()=>{next();card.classList.remove('away')},300)
}

// Bio / Resume deck
let bioIdx=0
function showBio(){
 const c=bioCards[bioIdx]
 $('#bio small').textContent=c.eyebrow
 $('#bio h2').textContent=c.title
 $('#bio .bio-body').innerHTML=c.html
 $('#bio .count b').textContent=two(bioIdx+1)
 $('#bio .count i').textContent=two(bioCards.length)
}
function changeBio(d=1){
 const card=$('#bio .card.top'),next=()=>{bioIdx=(bioIdx+d+bioCards.length)%bioCards.length;showBio()}
 if(reduce){next();return}
 if(card.classList.contains('away'))return
 card.classList.add('away')
 setTimeout(()=>{next();card.classList.remove('away')},300)
}
function openBio(){bioIdx=0;showBio();$('#bio').showModal()}

function fit(){
 const s=Math.min(1,(innerHeight-204)/600,(innerWidth-32)/480)
 document.documentElement.style.setProperty('--fit',Math.max(.5,s).toFixed(3))
}
fit();addEventListener('resize',fit)

function project(k){
 const keys=k?[k]:Object.keys(projects)
 reel=keys.flatMap(k=>projects[k].prints.map((p,i)=>[k,i]));print=0;showPrint()
 $('#folio').setAttribute('aria-label',k?projects[k].title:'All works')
 $('#folio').showModal()
}
function letter(){
 $('#mailnote').textContent='Opens your email app · '+address
 $('#letter').showModal()
}
$('#copy').onclick=async()=>{
 try{await navigator.clipboard.writeText(address);$('#mailnote').textContent='Copied '+address}
 catch{$('#mailnote').textContent=address}
}
$('form').onsubmit=e=>{
 e.preventDefault();const f=new FormData(e.target)
 location.href='mailto:'+address+'?subject='+encodeURIComponent('Hello Ragini — from '+f.get('name'))+'&body='+encodeURIComponent(f.get('idea')+'\n\n'+f.get('name')+'\n'+f.get('email'))
}

$$('#folio .pager button').forEach((b,i)=>b.onclick=()=>changePrint(i?1:-1))
$$('#bio .pager button').forEach((b,i)=>b.onclick=()=>changeBio(i?1:-1))
$$('dialog').forEach(d=>{
 d.querySelector('.close').onclick=()=>d.close()
 d.onclose=()=>{state.zoomTo=null;state.hot=null}
 d.onclick=e=>{if(e.target===d)d.close()}
})

function thumb(){
 const on=$('nav [aria-current]'),t=$('#thumb')
 t.style.opacity=on?1:0
 if(on){t.style.width=on.offsetWidth+'px';t.style.transform='translateX('+on.offsetLeft+'px)'}
}
addEventListener('resize',thumb);document.fonts?.ready.then(thumb)

function typography(n){
 shown=n
 const [name,line,sub]=chapters[n]
 $('#head').className=n?'c'+n:'cover';headIn=headFresh=false
 $('#chapter').innerHTML=n?'<span>'+name+'</span><span>· 0'+n+' / 05</span>':'<span>'+name+'</span>'
 $('h1').innerHTML=line
 let i=0
 for(const part of $('h1').children)part.innerHTML=part.textContent.split(' ').map(w=>'<span class="w" style="--i:'+i++ +'">'+w+'</span>').join(' ')
 $('#head p').innerHTML=sub?sub.split('<br>').map((l,j)=>'<span class="row" style="--d:'+(i*75+200+j*130)+'ms">'+l.trim()+'</span>').join(''):''
 $('#hot').replaceChildren();state.pins=[]
 if(n===4)Object.keys(projects).forEach(pin)
 if(n===5)pin('letter')
 const section=n===2?1:n
 $$('nav button').forEach(b=>b.toggleAttribute('aria-current',+b.dataset.go===section));thumb()
 $('footer').innerHTML=
  n===0?'<button id="next" class="pill"><span>↓</span>'+(matchMedia('(pointer:coarse)').matches?'Swipe':'Scroll')+' to open</button>':
  n===3?'<button class="bio duo"><span>View resume &amp; skills</span><span class="dot">→</span></button>':
  n===4?'<button class="works duo"><span>View all works</span><span class="dot">→</span></button>':
  n===5?'<button class="contact duo"><span>Let’s build together</span><span class="dot">→</span></button><a class="read glass" href="https://github.com/inigar23" target="_blank" rel="noreferrer">GitHub ↗</a><a class="read glass" href="https://linkedin.com/in/raginivs23" target="_blank" rel="noreferrer">LinkedIn ↗</a><button id="next" class="read glass">Read again</button>':''
 if($('#next'))$('#next').onclick=()=>go(n===5?0:1)
 if($('.bio'))$('.bio').onclick=openBio
 if($('.contact'))$('.contact').onclick=letter
 if($('.works'))$('.works').onclick=()=>project()
 if(!engine){
  $('#still').className=n?'':'closed'
  $('#still').style.backgroundImage='url(./art/'+(n||'cover')+'.webp)'
  if(n===4||n===5)state.pins.forEach((b,i)=>{b.style.cssText='left:'+([55,66,77][i])+'%;top:'+[70,57,70][i]+'%'})
 }
}

let wheelTime=-1e4,wheelDir=0
window.addEventListener('wheel',e=>{
 if(modal()||e.ctrlKey)return
 e.preventDefault()
 let delta=e.deltaY*(e.deltaMode?16:1)
 if(Math.abs(delta)<1)return
 let now=performance.now(),dir=Math.sign(delta)
 if(reduce||Math.abs(delta)>=85){
  if(now-wheelTime>390||dir!==wheelDir)step(dir)
  wheelTime=now;wheelDir=dir
 }else{
  go(goal+delta/550)
 }
},{passive:false})

window.addEventListener('keydown',e=>{
 if(modal()){
  if($('#folio').open&&['ArrowRight','ArrowLeft'].includes(e.key))changePrint(e.key==='ArrowRight'?1:-1)
  if($('#bio').open&&['ArrowRight','ArrowLeft'].includes(e.key))changeBio(e.key==='ArrowRight'?1:-1)
  return
 }
 if(e.key===' '&&document.activeElement.tagName==='BUTTON')return
 if(['ArrowDown','ArrowRight','PageDown',' '].includes(e.key)){step(1);e.preventDefault()}
 if(['ArrowUp','ArrowLeft','PageUp'].includes(e.key))step(-1)
 if(e.key==='Home')go(0)
 if(e.key==='End')go(5)
})

let drag
const stage=$('#stage')
stage.onpointerdown=e=>{
 if(e.target.closest('button, a, h1, p'))return
 drag=[e.clientX,e.clientY,state.progress];stage.setPointerCapture(e.pointerId)
}
stage.onpointermove=e=>{
 state.mouseX=e.clientX/innerWidth-.5;state.mouseY=e.clientY/innerHeight-.5
 if(!drag)return
 const x=drag[0]-e.clientX,y=drag[1]-e.clientY
 const amount=Math.abs(x)>Math.abs(y)?x/(innerWidth*.48):y/(innerHeight*.39)
 go(drag[2]+amount)
}
stage.onpointerup=stage.onpointercancel=e=>{
 if(!drag)return
 const distance=goal-drag[2]
 if(Math.abs(distance)<.012&&shown===0&&e.clientY>innerHeight*.4)go(1)
 else go(Math.abs(distance)>.13 && Math.abs(distance)<.65?Math.round(drag[2])+Math.sign(distance):Math.round(goal))
 drag=null
}

let frozen=false,turnLeaf=-1,rest=null
let headIn=false,headReady=false,headFresh=false,headDist=1
function draw(p,t,dt){
 let n=Math.round(p)
 if(n!==shown)typography(n)
 const d=Math.abs(n-p),alpha=1-ease(.035,.27,d)
 if(d<.27&&!headIn&&headReady){$('#head').classList.add('in');headIn=headFresh=true}
 else if(d>=.27&&headIn){$('#head').classList.remove('in');headIn=headFresh=false}
 if(d>headDist+1e-5)headFresh=false
 headDist=d
 $('#head').style.opacity=headFresh?1:alpha;$('#head').style.transform='translateY('+(n-p)*52+'px)'
 for(let el of [$('#hot'),$('footer')]){
  el.style.opacity=alpha;el.style.visibility=alpha<.7?'hidden':''
 }
 engine?.frame(state,t,dt)
}

function frame(now){
 if(frozen){requestAnimationFrame(frame);return}
 const dt=Math.min(.06,(now-last)*.001)||.016
 if(last&&now-last<500)metrics.push(now-last)
 if(metrics.length>120)metrics.shift()
 if(!start)start=now;last=now
 if(!drag&&!auto&&now-lastInput>580)go(Math.round(goal))
 let p=state.progress
 let to=p+(goal-p)*(reduce?1:1-Math.exp(-dt*(drag?19:auto?5.25:8)))
 if(Math.abs(to-goal)<.001)to=goal
 if(auto&&!reduce&&Math.abs(goal-p)>.1){
  const speed=goal===0&&p>1?2.25:Math.abs(goal-p)>1.02?1.65:p<1?.77:.86
  to=p+Math.sign(goal-p)*Math.min(Math.abs(to-p),dt*speed)
 }
 const next=Math.max(1,Math.round(to))
 if(engine&&!engine.ready(next)){engine.load(next);to=p}
 p=state.progress=to
 const turning=p%1!==0
 if(turning){
  const leaf=Math.min(4,Math.floor(p))
  if(turnLeaf!==leaf){turnLeaf=leaf;pageTurn()}
 }else{
  if(turnLeaf!==-1){turnLeaf=-1;if(p===rest)pageRest()}
  else if(rest!==null&&p!==rest)pageTurn()
  rest=p
 }
 state.stillTime=p===stable?state.stillTime+dt:0
 draw(p,(now-start)*.001,dt);stable=p
 requestAnimationFrame(frame)
}

async function run(){
 const intro=createIntro($('#loader'),reduce)
 try{
  const canvas=$('#book')
  if(canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'high-performance'}))engine=await create(canvas,reduce,f=>intro.progress(f*.94))
 }catch(e){console.warn('Illustrated mode',e)}
 if(!engine){
  $('#book').hidden=true;$('#still').hidden=false
  $('#tabs').className='fallback'
 }
 ready=true;requestAnimationFrame(frame)
 await document.fonts?.ready
 for(let i=0;i<3;i++)await new Promise(r=>requestAnimationFrame(r))
 $('#book').classList.add('intro')
 await intro.finish(()=>{$('#book').classList.remove('intro');headReady=true})
 locked=false;lastInput=performance.now()
}

if(import.meta.env.DEV||/[?&](review|rec)\b/.test(location.search))window.review={
 get ready(){return ready},get p(){return state.progress},
 async seek(n){await Promise.all([engine?.load(Math.floor(n)),engine?.load(Math.ceil(n))]);state.progress=goal=n;auto=true},
 async shot(p,t=12,still=0,frames=40){frozen=true;await Promise.all([engine?.load(Math.floor(p)),engine?.load(Math.ceil(p))]);state.progress=goal=p;state.stillTime=still;for(let i=0;i<frames;i++)draw(p,t+i*.016,.016);return p},
 play(){frozen=false},
 stats(){return {...engine?.stats(),fps:1000*metrics.length/metrics.reduce((a,b)=>a+b,0)}}}

run()
