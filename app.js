'use strict'
const {islands,modes,objectives}=Flight, order=[2,0,1,3,4]
const utc=()=>new Date().toISOString().slice(0,10)
const launchCodes=['EMBER','BREEZE','CEDAR','LUNAR','POLAR']
const specs={
 Voyage:'Weave through 10 of 16 rings. Keep your wings intact.',
 Gale:'Moving gates and crosswinds. Catch 13 of 20 rings.',
 Daily:'One new route every day at midnight UTC. Catch 12 of 18 rings.',
 Endless:'Survive shifting sectors. Miss a ring and lose a heart.',
 Training:'Learn the Voyage course at lower speed with unlimited lives.'
}
const sec=$('section'),panel=$('panel'),content=$('content'),hud=$('hud')
const motion=matchMedia('(prefers-reduced-motion: reduce)')
const read=k=>{try{return JSON.parse(localStorage.getItem(k))||{}}catch{return {}}}
const previous=read('paperwake-1'),classic=read('signal-run-v1')
let pilot={points:0,flights:previous.flights||0,rings:previous.rings||0,centers:previous.centers||0,boosts:previous.doubles||0,
 chain:previous.chain||0,skin:previous.skin??0,parries:0,streak:previous.streak||0,lastDay:previous.lastDay,
 days:previous.days||0,shards:0,violet:0,still:motion.matches,invert:false,guide:true,echo:true,sensitivity:1,stars:{},best:{},records:{},...read('paperwake-2')}
const reduced={get matches(){return pilot.still}}
let config={id:0,mode:'Voyage',code:launchCodes[0]},run=null,phase='menu',countdown=0,elapsed=0,dirty=true,last=0,lag=0,finishDelay=0
let slow=0,bestGhost=[],feedback=0,toastTimer,rollQueued=false,touchBoost=false,stick=null,padBoost=false,padRoll=false,padPause=false
const held=new Set(), fmt=v=>v.toLocaleString('en-US'), missionKey=c=>'glide-'+c.mode+'-'+c.id+'-'+c.code
const daily=()=>({mode:'Daily',id:Math.floor(Date.parse(utc())/86400000)%5,code:utc().replaceAll('-','')})
const classics=()=>order.filter(id=>classic[id]?.hits>=8).length
const charted=()=>islands.filter((_,i)=>pilot.stars[i]?.[0]).length
const allGold=()=>islands.every((_,i)=>pilot.stars[i]?.every(Boolean))
const skins=[
 ['Postcard','ff6640','fff9dc','213952','ffe4ae','Original wings',()=>true],
 ['Kingfisher','ffae35','72dcff','152759','29a6c7','Finish your first run',()=>pilot.flights>0],
 ['Wild rose','eb3866','fff2e8','711845','ffa1bb','Six rings in a row',()=>pilot.chain>=6],
 ['Sunspot','ffe953','ff9749','7e2535','ff593b','25 boosted rings',()=>pilot.boosts>=25],
 ['Moonstone','a488ff','eee7ff','42306b','aba9f9','Finish a daily route',()=>pilot.days>0],
 ['Aurora','65ffe2','dffffb','244582','70bffc','Clear all five islands in Voyage',()=>charted()===5||classics()===5],
 ['Monarch','ffcb38','262947','ffa036','545373','Earn all 15 Voyage stars',()=>allGold()||order.every(id=>classic[id]?.hits===12)],
 ['Stormbird','fff9b3','7259d8','201736','433c8d','Clear a Gale route',()=>pilot.gale||order.some(id=>previous.bests?.['Gale'+id]?.hits>=8)],
 ['Jade','9eff96','1ccda1','092e42','129978','24 rings in one Endless flight',()=>pilot.survival>=24||order.some(id=>previous.bests?.['Endless'+id]?.hits>=24)],
 ['Seafarer','ff9972','83ffee','115076','3599bd','Collect 40 shards',()=>pilot.shards>=40||previous.stamps?.length===15],
 ['Porcelain','f3cc76','ffffff','133ea4','afc8ff','100 perfect centers',()=>pilot.centers>=100],
 ['Red kite','ff193c','391639','ffebb5','8c193d','Deflect 8 hunters',()=>pilot.parries>=8],
 ['Orchid','ed92ff','9235df','31056d','cf6bd9','Take 15 violet rings',()=>pilot.violet>=15],
 ['Sunfall','fca33c','ffd3df','02446d','767adb','Reach 50,000 total points',()=>pilot.points>=50000]
]
const livery=()=>skins[pilot.skin]||skins[0]
function save(){
 try{localStorage.setItem('paperwake-2',JSON.stringify(pilot));return true}catch{return false}
}
function notify(text){
 clearTimeout(toastTimer);$('toast').textContent=text
 toastTimer=setTimeout(()=>$('toast').textContent='',2400)
}
function vignette(i){
 const [a,b,c,d,,,e]=palettes[order[i]].split(' ')
 const names=['<path d="M145 48l4-27h7l4 27M146 21l6-6 7 6Z"/><path fill="#fff4bd" d="M150 22h5v4h-5z"/>',
 '<path d="M144 48l4-19 4-5 4 5 4 19Z"/><path stroke="#422f49" stroke-width="3" d="M142 19l20 21m1-20-22 19"/>',
 '<path d="M130 47V35l14-10 14 10v12M158 46V30l7-13 8 14h-5v15"/><path fill="#ffce70" d="M142 37h5v6h-5z"/>',
 '<path d="M131 54h36l-7 6h-21zM149 50h-16l16-28zM152 33l11 17h-11Z"/>',
 '<path d="M132 24l18 2 20-2-2 5h-34zM138 28h5v21h-5zM159 28h5v21h-5zM134 33h33v3h-33z"/>']
 return '<svg aria-hidden="true" viewBox="0 0 200 80" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="sky'+i+'" x2="0" y2="1"><stop stop-color="#'+a+'"/><stop offset=".66" stop-color="#'+b+'"/><stop offset="1" stop-color="#'+d+'"/></linearGradient></defs><rect width="200" height="80" fill="url(#sky'+i+')"/><circle cx="129" cy="28" r="13" fill="#'+c+'"/><path fill="#'+a+'" opacity=".65" d="M0 50V20L58 9 99 40 120 31 144 45 183 19 200 28V51Z"/><path fill="#'+e+'" d="M0 50V37L69 25 104 43 128 49 183 37 200 27V50Z"/><path fill="#fff" opacity=".42" d="M109 54h30v1h-30zM125 58h20v1h-20zM119 65h24v1h-24z"/><g fill="#152038">'+(i===3?'':'<path d="M116 51L139 44 172 44 200 56H126Z"/>')+names[i]+'</g></svg>'
}
function stars(a=[]){return '<span class="stars">'+[0,1,2].map(i=>a[i]?'<em>★</em>':'☆').join('')+'</span>'}
function rank(){
 const n=Math.floor(Math.sqrt(pilot.points/1400))
 $('level').textContent='Pilot '+String(n+1).padStart(2,'0')
 $('callsign').textContent=['Rookie','Skipper','Swift','Falcon','Ace','Sky captain','Wayfinder','Legend'][min(7,n)]
 $('xp').style.width=100*(pilot.points-1400*n*n)/(1400*(2*n+1))+'%'
}
function menu(){
 phase='menu';if(run){run=null;resize()}clearControls();panel.close();dirty=true
 document.body.classList.remove('race');hud.hidden=true;$('landing').hidden=false
 const {id,mode,code}=config
 index=order[id];colors=palettes[index].split(' ').map(rgb);magic=pilot.stars[id]?.[0]?1:0;wind=0
 build();rank()
 $('location').textContent='0'+(id+1)+'  /  '+islands[id]+'   ·   '+['Coastal cliffs','Wind valley','Cedar gorge','Moonlit strait','Aurora pass'][id]
 $('objective').textContent=mode==='Voyage'?'Clear 10 rings · '+objectives[id]:specs[mode]
 $('modeName').textContent=mode;$('shuffle').disabled=mode==='Daily'
 $('routeName').textContent=(mode==='Daily'?'Daily ':'Route ')+code
 $('maps').replaceChildren()
 islands.forEach((name,i)=>{
   const b=document.createElement('button')
   b.className='map';b.setAttribute('aria-pressed',id===i);b.ariaLabel=name
   b.innerHTML=vignette(i)+'<small>0'+(i+1)+'</small><b>'+name+'</b>'+stars(pilot.stars[i])
   b.onclick=()=>selectIsland(i);$('maps').append(b)
 })
}
function selectIsland(id){
 config={id,mode:config.mode==='Daily'?'Voyage':config.mode,code:launchCodes[id]};menu()
}
function book(title,label,canClose=true){
 held.clear();$('close').hidden=!canClose;sec.textContent=label
 content.replaceChildren()
 if(title)heading(title,'h2')
 if(!panel.open)panel.showModal()
 panel.scrollTop=0
}
function heading(str,tag='h3'){
 const el=document.createElement(tag);el.textContent=str;content.append(el);return el
}
function row(title,desc,value,action,checked,icon=''){
 const el=document.createElement(action?'button':'div')
 el.className=action?'option':'row'
 el.innerHTML=icon+'<span>'+title+'<small>'+desc+'</small></span><b>'+value+'</b>'
 if(action)el.onclick=action
 if(checked!==undefined)el.setAttribute('aria-pressed',checked)
 content.append(el);return el
}
function button(str,action,style='primary',parent=content){
 const el=document.createElement('button');el.className=style;el.textContent=str;el.onclick=action;parent.append(el);return el
}
function pair(){return heading('','div')}
$('close').onclick=()=>panel.close()
panel.oncancel=e=>{if(run){e.preventDefault();if(phase==='paused')resume();else if(phase==='result')menu()}}
panel.onclick=e=>{if(e.target===panel&&!run){const b=panel.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)panel.close()}}
$('mode').onclick=()=>{
 book('Choose a flight','Flight modes')
 for(const mode of modes)row(mode,specs[mode],mode===config.mode?'Active':'→',()=>{
   if(mode==='Daily')config=daily()
   else config={...config,mode,code:config.mode==='Daily'?launchCodes[config.id]:config.code}
   menu()
 },config.mode===mode)
 heading('Daily · '+utc()+' · '+islands[daily().id],'p')
}
$('shuffle').onclick=()=>{
 config.code=crypto.getRandomValues(new Uint32Array(1))[0].toString(36).padStart(6,'0').toUpperCase()
 menu();notify('New route · '+config.code)
}
function routeURL(){
 const url=new URL(location.pathname,location.origin)
 url.search=new URLSearchParams({island:config.id,mode:config.mode,route:config.code})
 return url.href
}
async function copy(text,el){
 try{await navigator.clipboard.writeText(text);el.textContent='Copied!'}catch{window.prompt('Copy this link or scorecard',text)}
}
function chart(cfg,progress=null){
 const path=Flight.generate(cfg)
 const panel=heading('','div')
 panel.className='chart'
 const px=s=>12+s/path.length*376
 const py=x=>52+x*2.85
 const enemy=path.hazards.filter(o=>o.kind==='hawk'||o.kind==='wing'&&o.dir>0)
 panel.innerHTML='<svg viewBox="0 0 400 143" role="img" aria-label="Plan view of route with hunters in red, rings and altitude profile">'+
 '<g stroke="#ffffff18" stroke-width="1">'+Array.from({length:9},(_,i)=>'<path d="M'+(12+47*i)+' 9v126"/>').join('')+'<path d="M12 52H388M12 103H388"/></g>'+
 '<polyline points="'+path.nodes.map(g=>px(g.s)+','+py(g.x)).join(' ')+'" stroke="#ffe6aa" stroke-width="1.5"/>'+
 path.rings.map(g=>'<circle cx="'+px(g.s)+'" cy="'+py(g.x)+'" r="3.45" fill="#ffce67"/>'+(g.fork?'<circle cx="'+px(g.s)+'" cy="'+py(g.x+g.fork)+'" r="2.7" fill="#df8aff"/>':'')).join('')+
 enemy.map(o=>'<path d="M-5 -4L0 0L5 -4 0 6Z" transform="translate('+px(o.s)+' '+(py(o.home)-8)+')" fill="#ff6960"/>').join('')+
 '<polyline points="'+path.nodes.map(g=>px(g.s)+','+(138-g.y*2.35)).join(' ')+'" stroke="#7cefe0" stroke-width="1.6"/>'+
 (progress===null?'':'<path d="M'+px(progress)+' 6v132" stroke="#fff" stroke-width="2"/>')+'</svg>'
 heading(Math.round(path.length)+' m · '+path.count+' gates · '+enemy.length+' hunter encounters','p')
}
$('route').onclick=()=>{
 book(islands[config.id],'Flight plan')
 const b=pilot.records[missionKey(config)]
 heading(config.mode+' · '+(b?fmt(b.score)+' pts  /  '+b.hits+' rings':'No record yet'),'p')
 chart(config)
 heading('Gold shows the route from above. Red marks the hunters. The teal line tracks elevation.','p')
 const share=button('Copy route link',()=>copy(routeURL(),share))
 if(config.mode!=='Daily'){
   heading('Route code');heading('Type up to 10 letters or digits. The same mode, island and code give you the same route.','p')
   const field=heading('','input');field.value=config.code;field.maxLength=10;field.ariaLabel='Route code'
   const apply=button('Set route',()=>{
     if(!/^[a-z0-9]{1,10}$/i.test(field.value)){field.setCustomValidity('Use 1 to 10 letters or digits.');field.reportValidity();return}
     config.code=field.value.toUpperCase();menu()
   },'soft')
   field.oninput=()=>field.setCustomValidity('')
   field.onkeydown=e=>{if(e.key==='Enter')apply.click()}
   button('Restore original route',()=>selectIsland(config.id),'soft')
 }else heading('This link opens the current daily route. It changes at midnight UTC.','p')
}
$('hangar').onclick=()=>{
 book('Hangar',skins.filter(s=>s[6]()).length+' / '+skins.length+' designs')
 skins.forEach(([name,a,b,c,d,task,unlocked],i)=>{
   const icon='<svg viewBox="0 0 60 40"><path fill="#'+b+'" d="M1 28L57 3 35 36 25 23Z"/><path fill="#'+d+'" d="M57 3L25 23 35 36Z"/><path fill="#'+c+'" d="M57 3L25 23 21 33 29 28Z"/><path fill="#'+a+'" d="M1 28L14 22 17 25ZM35 36L39 30 32 32Z"/></svg>'
   row(name,task,!unlocked()?'Locked':pilot.skin===i?'Equipped':'Equip',()=>{
     pilot.skin=i;save();dirty=true;panel.close()
   },pilot.skin===i,icon).disabled=!unlocked()
 })
}
function settings(){
 heading('Flight settings')
 for(const [k,label,desc] of [['guide','Aiming guide','Track each ring relative to your glider'],['echo','Personal ghost','Teal marker for your best route score'],['still','Reduced motion','Steady camera and fewer effects'],['invert','Invert pitch','Pull down to climb'],['sensitivity','Drag sensitivity','Mouse and touch stick']]){
   const val=()=>k==='sensitivity'?({.7:'Low',1:'Normal',1.45:'High'})[pilot[k]]:pilot[k]?'On':'Off'
   const el=row(label,desc,val(),()=>{
     pilot[k]=k==='sensitivity'?(pilot[k]===1?1.45:pilot[k]===1.45?.7:1):!pilot[k]
     save();dirty=true;el.lastElementChild.textContent=val()
   })
 }
}
$('rank').onclick=$('logbook').onclick=()=>{
 book('Pilot logbook',fmt(pilot.points)+' XP · '+pilot.flights+' flights')
 row('Rings',pilot.centers+' perfect centers · '+pilot.boosts+' boosted',fmt(pilot.rings))
 row('Violet rings','Double-value alternate gates',pilot.violet)
 row('Hunters deflected',pilot.shards+' shards collected',pilot.parries)
 row('Best chain','Consecutive rings',pilot.chain)
 row('Daily streak',pilot.days+' daily flights completed',Date.parse(utc())-Date.parse(pilot.lastDay)>86400000?0:pilot.streak)
 heading('Voyage stars')
 heading('Clear a route, catch every ring, and complete the island challenge on a successful flight. Stars accumulate across routes.','p')
 islands.forEach((name,i)=>row(name,objectives[i]+' · Best '+fmt(pilot.best['Voyage'+i]||0),stars(pilot.stars[i]),()=>{config.mode='Voyage';selectIsland(i)}))
 heading('Personal bests')
 for(const m of ['Gale','Daily','Endless'])row(m,m==='Endless'?(pilot.survival||0)+' rings in one run':'Across all islands',fmt(max(...islands.map((_,i)=>pilot.best[m+i]||0))))
 if(Object.keys(classic).length)row('Classic flights','Legacy island records',classics()+' / 5')
 settings()
}
function instructions(){
 heading('Bank with A/D or ←/→. Use W/↑ to climb and S/↓ to dive. Drag anywhere to steer on a phone. Release to glide downward. Tap climb to hold altitude.','p')
 row('Gold rings','Keep the dot inside the ring until the tail passes. On target means you’re lined up. If you see Adjust, steer toward the circle. Chain hits to increase your score.','+100')
 row('Violet rings','Take the smaller violet ring instead of the gold one. Boost through it for four times the base score.','×2')
 row('Boost','Hold Space to trade energy for speed and double ring points. Cyan shards recharge boost. Four repair a heart.','×2')
 row('Barrel roll','Tap Shift or E just before contact. You have 0.68 seconds of cover against red obstacles and hunters.','2.25s')
 row('Paper hawks','Dodge a diving hawk or roll when you see Roll now. Paired hawks move together. Thread their gap or roll through.','+450')
 row('Lift and wind','Diving builds speed. Pulling up spends it. Banked turns lose altitude. Dive to recover from a stall. Teal arrows give lift.','↑')
 heading('Stay between the flags. Water and course edges still damage you during rolls. Esc or P pauses. R restarts. On a standard gamepad use the left stick, A to boost, B to roll and Start to pause.','p')
}
$('guide').onclick=()=>{book('How to fly','Flight school');instructions();button('Start training',()=>{config.mode='Training';start()});settings()}
$('full').hidden=!document.fullscreenEnabled
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{notify('Fullscreen is unavailable')}}


function clearControls(){
 held.clear();touchBoost=rollQueued=padBoost=false;stick=null;$('stick').hidden=true
}
function start(practiceIndex=0){
 if(!Number.isInteger(practiceIndex))practiceIndex=0
 if(config.mode==='Daily')config=daily()
 clearControls();panel.close();document.activeElement?.blur()
 $('landing').hidden=true;hud.hidden=false;document.body.classList.add('race')
 index=order[config.id];colors=palettes[index].split(' ').map(rgb)
 phase='count';countdown=2.25;feedback=lag=0
 run=Flight.create({...config,date:utc()});run.checkpoint=practiceIndex;trail.length=particles.length=0;slow=0;resize()
 if(practiceIndex>0&&config.mode==='Training'){
   const point=run.path.rings[practiceIndex-1]
   Object.assign(run,{s:point.s+Flight.tail+.1,x:point.x,y:point.y,n:practiceIndex,marks:Array(practiceIndex).fill('skipped')})
   for(const obj of [...run.path.hazards,...run.path.items])if(obj.s<=run.s)obj.used=true
 }
 bestGhost=pilot.records[missionKey(config)]?.ghost||[]
 $('toast').textContent='';$('regionName').textContent=islands[config.id]
 $('feedback').textContent='';$('warning').textContent=''
 $('ticks').innerHTML='<i></i>'.repeat(run.path.count)
 magic=index===4?.88:0;build();sampleTrail();last=performance.now();dirty=true
}
function retry(){start(run?.checkpoint||0)}
function pause(){
 if(!run||!['flight','count'].includes(phase))return
 clearControls();phase='paused'
 book('Paused',islands[config.id]+' · '+config.mode,false)
 heading(fmt(run.score)+' pts · '+run.hits+' rings · '+run.time.toFixed(1)+'s','p')
 button('Resume',resume)
 const p=pair();p.className='pair'
 button('Restart',retry,'soft',p);button('Exit flight',menu,'soft',p)
 settings();instructions()
}
function resume(){
 clearControls();panel.close();document.activeElement?.blur()
 phase='count';countdown=1.25;last=performance.now();dirty=true
}
function finish(){
 phase='result';clearControls()
 const r=run,{id,mode}=config,key=missionKey(config),training=mode==='Training',endless=mode==='Endless'
 const before=skins.filter(s=>!s[6]())
 const old=pilot.records[key],pb=r.score>(old?.score||0)
 const starsWon=[r.won,r.won&&r.hits===r.path.count,r.won&&Flight.mission(r)]
 if(!training){
   pilot.flights++;pilot.points+=r.score;pilot.rings+=r.hits;pilot.centers+=r.perfect;pilot.parries+=r.parries
   pilot.chain=max(pilot.chain,r.bestChain);pilot.boosts+=r.doubles;pilot.shards+=r.shards;pilot.violet+=r.bonus
   pilot.best[mode+id]=max(pilot.best[mode+id]||0,r.score)
   if(pb){
     pilot.records[key]={score:r.score,hits:r.hits,ghost:r.ghost}
     const ghosts=Object.keys(pilot.records).filter(k=>pilot.records[k].ghost)
     if(ghosts.length>40)delete pilot.records[ghosts.find(k=>k!==key)].ghost
   }
   if(mode==='Voyage')pilot.stars[id]=starsWon.map((s,i)=>s||!!pilot.stars[id]?.[i])
   if(mode==='Gale'&&r.won)pilot.gale=true
   if(endless)pilot.survival=max(pilot.survival||0,r.hits)
   if(mode==='Daily'&&r.hp&&pilot.lastDay!==r.config.date){
     const day=r.config.date
     pilot.days++;pilot.streak=Date.parse(day)-Date.parse(pilot.lastDay)===86400000?pilot.streak+1:1;pilot.lastDay=day
   }
 }
 const unlock=before.filter(s=>s[6]()).map(s=>s[0])
 const title=training?'Training complete':endless?r.hits+' rings':!r.hp?'Wings down':r.won?r.hits===r.path.count?'Clean sweep':'Route clear':'Almost there'
 book(title,islands[id]+' · '+(pb&&!training?'New route best':mode),false)
 const line=heading('','div');line.className='results'
 line.innerHTML=[[fmt(r.score),'Points'],[r.hits+(endless?'':'/'+(r.path.count-r.checkpoint)),'Rings'],[r.time.toFixed(1)+'s','Time']].map(([v,k])=>'<span><strong>'+v+'</strong><small>'+k+'</small></span>').join('')
 heading(r.perfect+' perfect · '+r.bonus+' violet · '+r.bestChain+' best chain · '+r.parries+' deflected','p')
 if(mode==='Voyage'){
   const labels=['Clear '+r.path.goal+' rings','Catch all '+r.path.count,objectives[id]]
   labels.forEach((label,i)=>row(label,'',starsWon[i]?'★ Earned':'☆'))
 }
 if(!r.hp)heading('Last impact · '+(r.lastDamage||'Obstacle')+'. Try a late roll against red hazards, or ease off boost for more time to turn.','p')
 else if(!r.won&&!training)heading('You needed '+(r.path.goal-r.hits)+' more rings. Keep the gold circle over your white dot.','p')
 if(training)heading('Practice flights leave your records unchanged.','p')
 if(unlock.length)heading('New wings · '+unlock.join(', '))
 if(!training&&!save())heading('Browser storage unavailable. Results will last this session.','p')
 if(training)button('Fly Voyage',()=>{config.mode='Voyage';start()})
 else if(r.won&&mode!=='Daily')button('Fly '+islands[(id+1)%5],()=>{config={mode,id:(id+1)%5,code:launchCodes[(id+1)%5]};start()})
 else button('Try again',start)
 const pairEl=pair();pairEl.className='pair'
 if(training||r.won&&mode!=='Daily')button('Retry',retry,'soft',pairEl)
 else if(mode!=='Daily')button('New route',()=>{config.code=Math.random().toString(36).slice(2,8).toUpperCase();start()},'soft',pairEl)
 button('Main menu',menu,'soft',pairEl)
 if(!r.hp&&mode==='Voyage'&&r.n>=2){
   const checkpoint=r.n-1
   button('Practice from gate '+(checkpoint+1),()=>{config.mode='Training';start(checkpoint)},'soft')
 }
 if(!training){
   const share=button('Copy challenge',()=>copy('Paperwake · '+islands[id]+' · '+mode+' · '+config.code+'\n'+fmt(r.score)+' pts · '+r.hits+' rings · '+r.parries+' deflected\n'+routeURL(),share),'soft')
 }
}
$('launch').onclick=start;$('pause').onclick=pause
window.onkeydown=e=>{
 if(e.ctrlKey||e.metaKey||e.altKey)return
 const k=e.key.toLowerCase()
 if(panel.open){
   if(phase==='paused'&&k==='p'&&!e.repeat)resume()
   if(run&&k==='r'&&!e.repeat)retry()
   return
 }
 if(!run){
   if(k==='enter'&&e.target===document.body&&!e.repeat)start()
   if(/^[1-5]$/.test(k))selectIsland(+k-1)
   return
 }
 if(k==='escape'||k==='p'){e.preventDefault();if(!e.repeat)pause();return}
 if(k==='r'&&!e.repeat){retry();return}
 if(k===' '||k.startsWith('arrow'))e.preventDefault()
 if((k==='shift'||k==='e')&&!e.repeat&&phase==='flight')rollQueued=true
 held.add(k)
}
window.onkeyup=e=>held.delete(e.key.toLowerCase())
window.onblur=()=>{clearControls();pause()}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
const canvas=$('world')
canvas.onpointerdown=e=>{
 if(!run||stick||phase==='result')return
 e.preventDefault();canvas.setPointerCapture(e.pointerId)
 stick={id:e.pointerId,x:0,y:0,u:e.clientX,v:e.clientY}
 $('stick').hidden=false;$('stick').style.left=e.clientX+'px';$('stick').style.top=e.clientY+'px'
 $('stick').firstElementChild.style.transform=''
}
canvas.onpointermove=e=>{
 if(e.pointerId!==stick?.id)return
 const x=e.clientX-stick.u,y=e.clientY-stick.v,m=52/pilot.sensitivity
 stick.x=clamp(x/m,-1,1);stick.y=clamp(-y/m,-1,1)
 if(abs(x)>m)stick.u=e.clientX-Math.sign(x)*m
 if(abs(y)>m)stick.v=e.clientY-Math.sign(y)*m
 $('stick').style.left=stick.u+'px';$('stick').style.top=stick.v+'px'
 $('stick').firstElementChild.style.transform='translate('+stick.x*28+'px,'+(-stick.y*28)+'px)'
}
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
 if(stick?.id===e.pointerId){stick=null;$('stick').hidden=true}
}
$('roll').onpointerdown=e=>{e.preventDefault();if(phase==='flight')rollQueued=true}
$('boost').onpointerdown=e=>{e.preventDefault();$('boost').setPointerCapture(e.pointerId);touchBoost=true}
$('boost').onpointerup=$('boost').onpointercancel=$('boost').onlostpointercapture=()=>touchBoost=false
function input(){
 const key=(a,b)=>Number(held.has(a)||held.has(b))
 let x=key('d','arrowright')-key('a','arrowleft'),y=key('w','arrowup')-key('s','arrowdown')
 const pad=navigator.getGamepads?.()?.[0]
 padBoost=false
 if(pad?.mapping==='standard'){
   if(abs(pad.axes[0])>.14)x=pad.axes[0]
   if(abs(pad.axes[1])>.14)y=-pad.axes[1]
   const roll=pad.buttons[1].pressed,stop=pad.buttons[9].pressed
   if(roll&&!padRoll)rollQueued=true
   if(stop&&!padPause)pause()
   padPause=stop;padRoll=roll;padBoost=pad.buttons[0].pressed
 }
 return {x:stick?.x??x,y:(stick?.y??y)*(pilot.invert?-1:1),roll:rollQueued,boost:touchBoost||held.has(' ')||padBoost}
}
function processEvents(){
 for(const e of run.events){
   if(e.kind==='chapter'){trail.length=particles.length=0;build()}
   if(e.kind==='damage')run.lastDamage=e.text
   if(e.kind==='warn'||e.kind==='roll')continue
   burst(e)
   $('feedback').textContent=e.text;feedback=.94
   $('feedback').style.color=['miss','damage'].includes(e.kind)?'#ffb6ac':e.kind==='hit'?'#fff1b8':'#83ffe5'
 }
 run.events.length=0
}
function drawGuide(){
 const r=run,g=r.path.rings[r.n]
 if(!g||r.done)return
 const w=innerWidth,h=innerHeight
 ctx.save();ctx.globalCompositeOperation='source-over'
 if(!reduced.matches&&r.boost){
   ctx.strokeStyle='#fff7d065';ctx.lineWidth=1.4
   for(let i=0;i<35;i++){
     const a=i*2.4,z=.36+.36*((r.time*1.44+i*.371)%1)
     ctx.beginPath();ctx.moveTo(w*(.5+cos(a)*z),h*(.5+sin(a)*z));ctx.lineTo(w*(.5+cos(a)*(z+.065)),h*(.5+sin(a)*(z+.065)));ctx.stroke()
   }
 }
 if(r.invul>1.1){
   const v=ctx.createRadialGradient(w/2,h/2,h*.22,w/2,h/2,max(w,h)*.62)
   v.addColorStop(0,'#e52e3e00');v.addColorStop(1,'#ff3436')
   ctx.globalAlpha=(r.invul-1.1)*.85;ctx.fillStyle=v;ctx.fillRect(0,0,w,h);ctx.globalAlpha=1
 }
 if(pilot.guide){
   const k=min(6,w/86,h/(h>570?124:95)),cx=w*.5
   const cy=h-(h>570?h*.025+46+6.8*k:w>640?max(44,h*.1):34+6.8*k)
   ctx.translate(cx,cy);ctx.scale(k,k)
   ctx.beginPath();ctx.roundRect(-11,-6.8,22,13.6,3);ctx.fillStyle='#07162db0';ctx.fill()
   ctx.lineWidth=.19;ctx.strokeStyle='#ffffff40';ctx.stroke()
   const ring=Flight.target(g,r.time)
   const circle=(x,y,d,c,solid=false)=>{
     ctx.beginPath();ctx.arc(clamp(x,-10,10),clamp(y,-6,6),d,0,TAU)
     ctx.strokeStyle=ctx.fillStyle=c;ctx.lineWidth=.39;solid?ctx.fill():ctx.stroke()
   }
   const tx=ring.x-r.x,ty=r.y-ring.y,scale=min(1,7.5/max(.01,abs(tx)),3.85/max(.01,abs(ty)))
   circle(tx*scale,ty*scale,ring.r*scale,Flight.aligned(r,ring)?'#78ffdb':'#ffcf63')
   if(ring.fork)circle((tx+ring.fork)*scale,ty*scale,ring.r*.61*scale,Flight.aligned(r,Flight.bonus(ring))?'#78ffdb':'#eb84ff')
   const ghost=bestGhost[Math.floor(r.s/2)]
   if(ghost&&pilot.echo)circle((ghost[0]/100-r.x)*scale,(r.y-ghost[1]/100)*scale,.63,'#6fffd4')
   const next=r.path.hazards.find(o=>!o.used&&o.kind==='hawk'&&o.locked)
   for(const o of r.path.hazards){
     if(o.used||o.kind==='hawk'||o.s>g.s||o.s-r.s>r.speed*1.4)continue
     const dx=(o.x-r.x)*scale,dy=(r.y-o.y)*scale
     ctx.fillStyle='#ff535866'
     if(o.kind==='beam'||o.kind==='spire'){
       const width=(o.span||o.r)*scale,top=o.kind==='beam'?dy-o.r*scale:dy
       ctx.save();ctx.clip(new Path2D('M-10 -6H10V6H-10Z'))
       ctx.fillRect(dx-width,top,width*2,o.kind==='beam'?o.r*scale*2:max(0,6-top));ctx.restore()
     }else if(abs(dx)<10&&abs(dy)<6)circle(dx,dy,o.r*scale,'#ff53587a',true)
   }
   if(next)circle((next.tx-r.x)*scale,(r.y-next.ty)*scale,next.r*scale,'#ff5361')
   circle(0,0,.57,'#fff',true)
 }
 ctx.restore()
}
function display(){
 const r=run
 const nextGate=r.path.rings[r.n]
 const cue=$('approach')
 cue.hidden=!nextGate||r.done||phase==='count'
 if(!cue.hidden){
   const g=Flight.target(nextGate,r.time)
   const distance=Flight.gateDistance(r,g)
   const lined=Flight.aligned(r,g)||(g.fork&&Flight.aligned(r,Flight.bonus(g)))
   const incoming=Flight.gateETA(r,g)
   const close=incoming<Flight.cueWindow
   cue.classList.toggle('locked',!!lined)
   cue.classList.toggle('near',close)
   $('distance').textContent=(close?(lined?'On target':'Adjust'):'Ring '+(r.n+1))+' · '+Math.ceil(distance)+' m'
   $('fill').style.transform='scaleX('+clamp(1-incoming/1.45,0,1)+')'
 }
 $('count').textContent=phase==='count'?Math.ceil(countdown):''
 $('score').textContent=fmt(r.score)
 $('chain').textContent=r.chain>1?r.chain+' chain':''
 $('health').textContent=config.mode==='Training'?'∞':'♥'.repeat(r.hp)+'♡'.repeat(3-r.hp)
 $('speed').textContent=Math.round(r.speed*3.6)
 $('alt').textContent=r.y.toFixed(1)+' m · '+r.time.toFixed(1)+'s'
 $('shards').textContent='◆ '+r.shards%4+'/4'
 $('wind').textContent=abs(r.wind)>1?(r.wind>0?'Wind →':'← Wind'):''
 $('progressLabel').textContent=(config.mode==='Endless'?'Sector '+(r.chapter+1)+' · ':config.mode+' · ')+r.localHits+'/'+(r.path.count-r.checkpoint)+' rings'
 Array.from($('ticks').children).forEach((el,j)=>{
   const mark=r.marks[j]||(r.n===j?'next':'')
   if(el.className!==mark)el.className=mark
 })
 $('task').textContent=config.mode==='Voyage'?[min(5,r.perfect)+'/5 perfect',min(6,r.doubles)+'/6 boosted',min(2,r.parries)+'/2 deflected',min(10,r.bestChain)+'/10 chain',r.damage?'Hull damaged':'No damage'][config.id]:config.mode==='Endless'?r.hits+' total':config.mode==='Training'?'Unlimited lives':r.path.goal+' to clear'
 const hawk=r.path.hazards.find(o=>o.kind==='hawk'&&!o.used&&o.locked)
 const formation=r.path.hazards.find(o=>o.kind==='wing'&&!o.used&&o.s-r.s<r.speed*1.65)
 const side=Flight.channel(r.path,r.s)-r.x
 const hitSoon=hawk&&(hawk.s-r.s)/(r.speed*cos(r.pitch*.64))<.54
 $('warning').textContent=r.done?'':hawk?(hitSoon?(r.roll?'Deflecting':r.cool?'Dodge now':'Roll now!'):'Hunter locked · Dodge'):formation?'Twin hawks · Fly between':r.stall?'Stall · Dive':abs(side)>9?(side>0?'Turn right →':'← Turn left'):r.y<1.9?'Pull up!':''
 $('feedback').style.opacity=min(1,feedback*3)
 $('cool').textContent=r.cool?r.cool.toFixed(1)+'s':innerWidth<700?'Ready':'Shift'
 $('fuel').textContent=Math.floor(r.energy)+'%'
 $('roll').style.setProperty('--charge',100*(1-r.cool/2.25)+'%')
 $('boost').style.setProperty('--charge',r.energy+'%')
 $('boost').classList.toggle('engaged',r.boost);$('roll').classList.toggle('engaged',r.roll>0)
 const touch=matchMedia('(pointer: coarse)').matches||innerWidth<650||stick
 $('tip').textContent=r.done?'':r.checkpoint&&r.time<2?'Practice · Gate '+(r.checkpoint+1):r.time<3.7?(touch?(pilot.invert?'Drag down to climb':'Drag up to climb')+' · Release to descend':pilot.invert?'Tap S or ↓ to climb · Release to descend':'Tap W or ↑ to climb · Release to descend'):r.time<6.4&&pilot.guide?'Keep the white dot inside the circle':r.n===3&&!hawk?'Violet gate · Double points':hawk&&r.n<6?(touch?'Tap Roll just before impact':'Press Shift just before impact'):config.mode==='Training'&&r.time<12?'Dive to build speed · Pull up to climb':''
 drawGuide()
}
function frame(ms){
 if(document.hidden)return
 if(phase==='paused'){
   const pad=navigator.getGamepads?.()?.[0]
   const stop=pad?.mapping==='standard'&&pad.buttons[9]?.pressed
   if(stop&&!padPause)resume()
   padPause=!!stop
 }
 if((phase==='paused'||phase==='result'||(!run&&reduced.matches))&&!dirty)return
 if(ms-last<(gl?(run?8:30):48)&&!dirty)return
 const dt=clamp((ms-last)/1000,0,.16);last=ms;dirty=false
 if(run&&quality>.54&&gl&&phase!=='paused'){
   slow=dt>.054?slow+1:max(0,slow-1)
   if(slow>=6){quality=max(.54,quality*.76);slow=0;resize()}
 }
 if(!reduced.matches){elapsed+=dt;wind+=magic*dt*.9}
 if(run){
   if(phase==='count'){
     countdown-=dt
     if(countdown<=0){phase='flight';lag=0}
   }else if(phase==='flight'){
     const move=input()
     lag+=dt
     while(lag>=Flight.step&&!run.done&&phase==='flight'){
       Flight.tick(run,move);lag-=Flight.step
       rollQueued=move.roll=false
       if(run.events.length)processEvents()
     }
     sampleTrail();feedback=max(0,feedback-dt)
     if(run.done){phase='ending';finishDelay=.68}
   }else if(phase==='ending'&&(finishDelay-=dt)<=0){finish();return}
   if(run.localHits>=run.path.goal)magic=min(1,magic+dt)
 }
 const cameraPose=run?chaseCamera():homeCam()
 if(!run){
   lens=aspect<.9?1.42:1.75
   cameraPose[1]+=sin(elapsed*.47)*.15;cameraPose[3]+=sin(elapsed*.17)*.017
 }
 animate(elapsed);draw(elapsed,cameraPose);effects(elapsed,cameraPose);if(run)display()
}
window.onresize=()=>{resize();dirty=true}
canvas.addEventListener('webglcontextrestored',()=>location.reload())
const query=new URLSearchParams(location.search)
if(modes.includes(query.get('mode'))&&/^[0-4]$/.test(query.get('island'))&&/^[A-Z0-9]{1,10}$/.test(query.get('route')||'')){
 config=query.get('mode')==='Daily'?daily():{id:+query.get('island'),mode:query.get('mode'),code:query.get('route')}
}
// Some embedded browsers throttle animation callbacks even in a visible tab.
let lastPaint=performance.now()
function paintFrame(){
 lastPaint=performance.now()
 frame(lastPaint)
 requestAnimationFrame(paintFrame)
}
setInterval(()=>{
 if(!document.hidden&&run&&phase!=='result'&&performance.now()-lastPaint>105)frame(performance.now())
},1000/30)
resize();menu();requestAnimationFrame(paintFrame)
