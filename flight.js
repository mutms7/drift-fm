// Paperwake flight model. Distances in metres. Positive s travels down the channel.
'use strict'
const Flight = (() => {
 const {sin,cos,PI,abs,min,max,hypot,exp}=Math
 const clamp=(v,a,b)=>min(b,max(a,v))
 const lerp=(a,b,k)=>a+(b-a)*k
 const ease=(v,to,rate,h)=>lerp(v,to,1-exp(-rate*h))
 const step=1/120
 // Wings clear a ring after the glider's origin crosses it. Keep the
 // scoring plane identical across aspect ratios and camera settings.
 const tail=.61, cueWindow=.68
 const cruiseSpeed=path=>20+path.difficulty*1.04
 const gateDistance=(r,g)=>g.s+tail-r.s
 const gateETA=(r,g)=>gateDistance(r,g)/(r.speed*cos(r.pitch*.64))
 function aligned(r,g){
   return (r.x-g.x)**2+(r.y-g.y)**2<=g.r*g.r
 }
 const islands=['Afterglow','Daybreak','Evergreen','Blue Hour','Orbit']
 const modes=['Voyage','Gale','Daily','Endless','Training']
 const objectives=['Center 5 rings','Boost through 6 rings','Deflect 2 hunters','Chain 10 rings','Finish without damage']
 function rng(key){
   let n=2166136261
   for(const c of String(key)) n=Math.imul(n^c.charCodeAt(0),16777619)
   return ()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
 }
 // Each chapter has the same entry and exit so Endless can stream the next one.
 function generate(config,chapter=0){
   const {mode,id,code}=config
   const gale=mode==='Gale',daily=mode==='Daily',endless=mode==='Endless'
   const difficulty=min(7,id+(gale?2:daily?1:0)+chapter*.7)
   const count=gale?20:daily?18:16
   const rand=rng([id,code,chapter,mode==='Training'?'Voyage':mode].join('/'))
   const sign=()=>rand()<.5?-1:1
   let s=0,x=0,y=7,dx=0
   const rings=[],hazards=[],items=[],nodes=[{x,y,s}]
   const width=2.95-.19*difficulty,initial=sign()
   const gap=54-difficulty*1.9
   const style=Math.floor(rand()*3)
   for(let i=0;i<count;i++){
     const last=i===count-1
     const wave=initial*sin((i-1)*(.73+style*.3))
     const side=style===1?(i%4<2?initial:-initial):wave
     const reach=min(1.1,(i+1)*.32)
     dx=clamp(dx*.36+(side*5.7+(rand()-.5)*6.5-x*.36)*reach,-8,8)
     x=i===0?0:clamp(x+dx,-13,13)
     if(i>=count-3)x=last?0:clamp(x,-(count-1-i)*5,(count-1-i)*5)
     const floor=3.7,ceiling=12.6
     y=i===0?6.7:last?7:clamp(y+clamp(2.6*cos(i*.97+style)+rand()*4-2+(7-y)*.28,-3.6,3.6),floor,ceiling)
     s+=i===0?52:gap*(.94+rand()*.18)
     const prev=nodes[i],g={x,y,s,r:width+(i<2?.42:0),sway:gale&&!last?.8:0,phase:rand()*PI*2}
     nodes.push(g);rings.push(g)
     const mid={s:lerp(prev.s,s,.51),x:lerp(prev.x,x,.51),y:lerp(prev.y,y,.51)}
     const sideSign=sign()
     const attack=i>=4&&(i-4)%(difficulty>=3?3:4)===0
     if(attack){
       hazards.push({...mid,kind:'hawk',dir:sideSign,home:mid.x,originY:mid.y,r:1.8,locked:false})
     }else if(i===count-2||i===6&&difficulty===2){
       // A fixed-width formation moves as one, leaving a visible central gap.
       for(const dir of [-1,1])hazards.push({...mid,kind:'wing',dir,home:mid.x,r:2.32,phase:g.phase})
     }else if(i>=2){
       const kind=(i+style+id)%5
       if(kind===0||kind===3){
         // Leave a protected opening, even at the high and low extremes.
         const high=mid.y<6||(mid.y<9&&rand()<.5)
         hazards.push({...mid,kind:'beam',y:mid.y+(high?3.35:-3.35),r:.64,span:8})
       }else if(kind===1){
         hazards.push({...mid,kind:'mine',x:mid.x+sideSign*3.8,home:mid.x+sideSign*3.8,r:1.46,phase:rand()*6})
       }else{
         for(const dir of [-1,1]){
           hazards.push({...mid,kind:'spire',x:mid.x+dir*(5.7+rand()*1.3),y:mid.y+2+rand()*3,r:2.35})
         }
       }
     }
     if(!attack&&i>=1){
       const thermal=i%5===2
       items.push({...mid,y:mid.y-(thermal?.65:0),kind:thermal?'thermal':'shard',r:thermal?2.05:1.45})
     }
   }
   for(let i=3;i<count-1;i+=5){
     const g=rings[i],a=rings[i-1],b=rings[i+1]
     // Place the optional line toward the inside of a bend.
     g.fork=(a.x+b.x>=2*g.x?1:-1)*5.85
   }
   return {rings,nodes,items,hazards,length:s,count,difficulty,phase:rand()*6,goal:Math.ceil(count*.625)}
 }
 function channel(path,s){
   const ns=path.nodes
   if(s<=0)return 0
   for(let j=1;j<ns.length;j++){
     const a=ns[j-1],b=ns[j]
     if(s<=b.s){const t=(s-a.s)/(b.s-a.s);return lerp(a.x,b.x,t*t*(3-2*t))}
   }
   return 0
 }
 function target(g,t){
   return {...g,x:g.x+g.sway*sin(t*1.63+g.phase),y:g.y+.68*g.sway*cos(t*1.8+g.phase)}
 }
 function bonus(g){return {...g,x:g.x+g.fork,r:g.r*.61,bonus:true}}
 function mission(r){
   return [r.perfect>=5,r.doubles>=6,r.parries>=2,r.bestChain>=10,r.damage===0][r.config.id]
 }
 function create(config){
   const path=generate(config)
   return {config,path,s:0,x:0,y:7,vx:0,vy:0,speed:config.mode==='Training'?16.4:cruiseSpeed(path),bank:0,pitch:0,wind:0,
     time:0,chapter:0,cleared:0,localHits:0,n:0,hits:0,score:0,chain:0,bestChain:0,perfect:0,parries:0,doubles:0,
     bonus:0,hp:3,damage:0,shards:0,energy:75,cool:0,roll:0,spin:1,invul:0,events:[],marks:[],ghost:[],
     done:false,won:false,stall:false,boost:false,spent:false,closeCalls:0}
 }
 function event(r,kind,text,obj=r){r.events.push({kind,text,x:obj.x,y:obj.y,s:obj.s})}
 function damage(r,reason){
   if(r.invul>0)return
   r.invul=1.9;r.damage++;r.chain=0
   if(r.config.mode!=='Training')r.hp--
   r.speed=max(14,r.speed*.9)
   event(r,'damage',reason)
   if(r.hp<=0)r.done=true
 }
 function encounter(r,o){
   const d=o.s-r.s
   if(o.used||d>90)return
   if(o.kind==='wing')o.x=o.home+o.dir*4.68+1.58*sin(o.phase+r.time*1.65)
   if(o.kind==='mine')o.x=o.home+sin(o.phase+r.time*2.1)*1.25
   if(o.kind==='hawk'){
     // A hunter commits to the predicted interception point. Once marked it cannot turn.
     if(!o.locked&&d<=r.speed*1.52+3){
       o.locked=true;o.lockS=d
       o.tx=clamp(r.x+r.vx*.28,o.home-7,o.home+7);o.ty=clamp(r.y+r.vy*.2,1.8,15)
       event(r,'warn','Hunter locked')
     }
     const f=o.locked?clamp(d/o.lockS,0,1):1
     o.x=lerp(o.tx??o.home,o.home+o.dir*8,f*f);o.y=lerp(o.ty??o.originY,o.originY+5,f*f)
   }
   if(d>0)return
   o.used=true
   const dx=abs(r.x-o.x),dy=abs(r.y-o.y)
   const delta=o.kind==='spire'?max(dx-o.r,r.y-o.y):
       o.kind==='beam'?max(dx-o.span,dy-o.r):hypot(dx,dy)-o.r
   const enemy=o.kind==='hawk'||o.kind==='wing'
   if(delta<.42||(enemy&&r.roll>0&&delta<3.6)){
     if(r.roll>0){
       if(enemy)r.parries++
       const pts=enemy?450:175
       r.score+=pts;r.energy=min(100,r.energy+25)
       event(r,'parry',enemy?'Deflected +450':'Slip roll +175',o)
     }else damage(r,enemy?'Hunter strike':'Wing clipped')
   }else if(delta<1.18){
     r.closeCalls++;r.score+=80;event(r,'parry','Near miss +80',o)
   }
 }
 function gate(r,g,at){
   const split=g.fork&&bonus(g)
   if(split&&aligned(at,split)){g=split;r.bonus++}
   const hit=hypot(at.x-g.x,at.y-g.y)/g.r
   if(hit<=1){
     const perfect=hit<=.43
     r.hits++;r.localHits++;r.chain++;r.bestChain=max(r.bestChain,r.chain)
     if(perfect)r.perfect++
     if(r.boost)r.doubles++
     const points=((perfect?160:100)+min(5,r.chain-1)*20)*(r.boost?2:1)*(g.bonus?2:1)
     r.score+=points;r.energy=min(100,r.energy+(perfect?17:8))
     r.marks.push(perfect?'perfect':'hit')
     event(r,'hit',(g.bonus?'Violet  ':'')+(perfect?'Perfect  ':'')+(r.boost?'×2  ':'')+'+'+points,g)
   }else{
     r.chain=0;r.marks.push('miss')
     if(r.config.mode==='Endless'){r.invul=0;damage(r,'Ring missed')}
     else event(r,'miss','Miss')
   }
   r.exitRing={...g,c:hit<=1?[.4,1,.86]:[1,.48,.44]}
   r.n++
   if(r.n===r.path.count&&!r.done){
     if(r.config.mode==='Endless'){
       r.cleared+=r.n;r.chapter++;r.s-=r.path.length+tail
       r.path=generate(r.config,r.chapter);r.exitRing=null;r.n=0;r.marks=[]
       if(r.localHits===r.path.count)r.hp=min(3,r.hp+1)
       r.localHits=0;event(r,'chapter','Sector '+(r.chapter+1))
     }else{r.done=true;r.won=r.hits>=r.path.goal}
   }
 }
 function tick(r,input,h=step){
   if(r.done)return
   r.time+=h
   const {path}=r
   const prevS=r.s,prevX=r.x,prevY=r.y
   const training=r.config.mode==='Training',gale=r.config.mode==='Gale'
   const steer=clamp(input.x||0,-1,1),pull=clamp(input.y||0,-1,1)
   r.invul=max(0,r.invul-h);r.cool=max(0,r.cool-h);r.roll=max(0,r.roll-h)
   if(input.roll&&r.cool===0){
     r.roll=.68;r.cool=2.25;r.spin=steer<0?-1:steer>0?1:r.bank<0?-1:1
     event(r,'roll','')
   }
   if(!input.boost||r.energy>20)r.spent=false
   r.boost=!!input.boost&&!r.spent&&r.energy>0
   r.energy=clamp(r.energy+h*(r.boost?-27:2.6),0,100)
   if(!r.energy)r.spent=true
   // Neutral trim supports only 79% of weight. With no pitch input the
   // glider sinks even in ground effect. Lift scales with airspeed
   // squared and tilts into the turn. Induced drag rises in steep banks.
   r.bank=ease(r.bank,steer*.99,steer?6.7:9,h)
   r.pitch=ease(r.pitch,pull*.56,pull?7:11,h)
   const cruise=(training?16.4:cruiseSpeed(path))
   const pressure=(r.speed/cruise)**2
   const trim=clamp(.79/max(.1,pressure),.2,1.4)
   const lift=9.81*pressure*(trim+r.pitch*2.52/max(.55,pressure))
   const drag=(pressure-1)*5.9+1.08*r.bank*r.bank+1.4*r.pitch*r.pitch
   r.speed=clamp(r.speed+h*((r.boost?16:0)-drag-6.9*sin(r.pitch)-r.vy*.11+(r.stall?7:0)),cruise*.60,cruise*1.87)
   r.stall=r.speed<cruise*(r.stall?.88:.755)&&!r.boost
   const cushion=max(0,1.8-r.y)*.56
   // Let go after a climb and the rising wing sheds its excess lift quickly.
   const damping=1.57+(r.vy>0?1.8*(1-abs(pull)):0)
   const vert=lift*(.56+.44*cos(r.bank))*(r.stall?.26:1)-9.81-damping*r.vy+cushion
   r.vy=clamp(r.vy+vert*h,-9,8)
   const gust=gale?5.4:r.config.id===1?2.1:0
   r.wind=gust*sin(r.s*.055+path.phase)*sin(r.time*.65)
   const lateral=sin(r.bank)*(18+pressure*4)+r.wind
   r.vx=clamp(r.vx+(lateral-(steer?1.68:3.65)*r.vx)*h,-13,13)
   r.s+=h*r.speed*cos(r.pitch*.64)
   r.x+=r.vx*h;r.y+=r.vy*h
   const center=channel(path,r.s)
   if(abs(r.x-center)>11.8){
     const dir=Math.sign(r.x-center);r.x=center+dir*11.8;r.vx=-dir*4
     damage(r,'Off course')
   }
   if(r.y<.55){r.y=.56;r.vy=4.65;damage(r,'Water impact')}
   if(r.y>17){r.y=17;r.vy=min(0,r.vy)}
   if(r.done)return
   for(const o of path.hazards){encounter(r,o);if(r.done)return}
   for(const p of path.items){
     if(p.used||p.s>r.s)continue
     p.used=true
     if(hypot(r.x-p.x,r.y-p.y)>p.r)continue
     if(p.kind==='thermal'){
       r.vy=max(3.6,r.vy);r.speed=max(r.speed,cruise);r.energy=min(100,r.energy+32)
       event(r,'thermal','Updraft',p)
     }else{
       r.shards++;r.score+=75;r.energy=min(100,r.energy+22)
       const heal=r.shards%4===0&&r.hp<3
       if(heal)r.hp++
       event(r,'pickup',heal?'Wing repaired':'Shard +75',p)
     }
   }
   if(r.config.mode!=='Endless'&&r.ghost.length<=Math.floor(r.s/2))r.ghost.push([Math.round(r.x*100),Math.round(r.y*100)])
   const g=path.rings[r.n]
   if(gateDistance(r,g)<=0){
     // Sample the crossing, not a later position on the far side of the rim.
     const f=clamp((g.s+tail-prevS)/(r.s-prevS),0,1)
     const at={x:lerp(prevX,r.x,f),y:lerp(prevY,r.y,f)}
     gate(r,target(g,r.time-h*(1-f)),at)
   }
 }
 return {rng,create,generate,channel,step,tick,target,bonus,mission,gateDistance,gateETA,cueWindow,aligned,tail,islands,modes,objectives}
})()
if(typeof module!=='undefined')module.exports=Flight
