// Run with node --test flight.test.cjs. The test pilot uses only ordinary input.
const test=require('node:test')
const assert=require('node:assert/strict')
const F=require('./flight.js')
const original=['EMBER','BREEZE','CEDAR','LUNAR','POLAR']
const config=(id=0,mode='Voyage',code=original[id])=>({id,mode,code})
function fly(cfg,hz=60,idle=false,challenge=false){
 const r=F.create(cfg)
 let move={},ticks=0
 // React every 150 ms. The display can request batches of physics ticks.
 while(!r.done&&r.chapter<2&&ticks<18000){
   for(let i=0;i<120/hz&&!r.done&&r.chapter<2;i++){
     if(!idle&&ticks%18===0){
       const g=F.target(r.path.rings[r.n],r.time)
       const x=g.x-r.x-r.vx*.34-r.bank*.95,y=g.y-r.y-r.vy*.38
       move={x:Math.abs(x)>.6?Math.sign(x):0,y:Math.abs(y)>.42?Math.sign(y):0,
         roll:r.path.hazards.some(o=>o.s>r.s&&o.s-r.s<r.speed*.45&&(o.kind==='hawk'||(o.kind==='wing'&&Math.abs(o.x-r.x)<2.8))),
         boost:challenge&&cfg.id===1&&g.s-r.s<7}
     }
     F.tick(r,move);move.roll=false;ticks++
     assert.ok(Number.isFinite(r.x+r.y+r.s+r.speed+r.vx+r.vy))
     assert.ok(r.hp>=0&&r.hp<=3&&r.energy>=0&&r.energy<=100)
     r.events.length=0
   }
 }
 assert.ok(ticks<18000)
 return r
}
test('five launch routes and all mission stars are achievable, idle flights fail',()=>{
 for(let id=0;id<5;id++){
   const cfg=config(id)
   const r=fly(cfg,60,false,true)
   assert.equal(r.hits,16)
   assert.ok(r.won&&F.mission(r),original[id])
   assert.equal(fly(cfg,60,true).won,false)
 }
})
test('300 generated flights across islands, modes and seeds',()=>{
 for(const mode of F.modes)for(let id=0;id<5;id++)for(let code=0;code<12;code++){
   const r=fly(config(id,mode,String(code)))
   if(mode==='Endless')assert.equal(r.chapter,2)
   else assert.ok(r.won,[mode,id,code,r.hits].join('/'))
 }
})
test('30, 60 and 120 Hz batches agree for identical controls',()=>{
 for(const mode of F.modes){
   const a=fly(config(3,mode),30)
   for(const hz of [60,120])assert.deepEqual(fly(config(3,mode),hz),a)
 }
})
test('repeatable routes, new chapters, practice uses the same map',()=>{
 for(let i=0;i<100;i++){
   const c=config(i%5,'Voyage','CODE'+i)
   const g=F.generate(c)
   assert.deepEqual(g,F.generate(c))
   assert.deepEqual(g,F.generate({...c,mode:'Training'}))
   assert.notDeepEqual(g.rings,F.generate(c,1).rings)
   for(const o of g.rings){
     assert.ok(o.y>=o.r&&o.y<=13)
     assert.ok(Math.abs(F.channel(g,o.s)-o.x)<1e-9)
     if(o.fork)assert.ok(Math.abs(o.fork)>o.r+F.bonus(o).r)
   }
 }
})
const advance=(r,p,n)=>{for(let i=0;i<n;i++)F.tick(r,p)}
test('gravity, banked turns, drag, stall and recovery',()=>{
 const bank=F.create(config()),up=F.create(config()),down=F.create(config())
 advance(bank,{x:1},90);advance(up,{y:1},90);advance(down,{y:-1},90)
 assert.ok(bank.x>0&&bank.y<7&&bank.bank>0)
 assert.ok(down.y<7&&up.y>7&&down.speed>up.speed)
 let stalled=false
 for(let i=0;i<200;i++){F.tick(up,{y:1});stalled||=up.stall}
 assert.ok(stalled)
 advance(up,{y:-1},120);assert.ok(!up.stall&&up.vy<0)
})
test('late rolls deflect a committed dive, cooldown blocks a second roll',()=>{
 for(const roll of [false,true]){
   const r=F.create(config())
   r.path.hazards=[{s:16,home:0,originY:7,r:1.8,kind:'hawk',dir:1}]
   F.tick(r,{});const target=r.path.hazards[0].tx
   advance(r,{x:1},20);advance(r,{x:-1},20)
   assert.equal(r.path.hazards[0].tx,target)
   advance(r,{},33);advance(r,{roll},90)
   assert.equal(r.parries,+roll);assert.equal(r.hp,roll?3:2)
   assert.equal(r.roll,0)
 }
})
test('boosted violet fork pays quadruple and counts one ring',()=>{
 const r=F.create(config())
 Object.assign(r.path.rings[0],{fork:5.85,y:7,s:1})
 r.x=5.85
 advance(r,{boost:true},12)
 assert.equal(r.hits,1);assert.equal(r.score,640);assert.equal(r.bonus,1)
})
test('shards restore health, thermals add lift and practice survives impacts',()=>{
 const r=F.create(config())
 r.hp=2;r.energy=0
 r.path.items=[1,2,3,4,5].map(s=>({kind:s===5?'thermal':'shard',x:0,y:7,r:2,s}))
 advance(r,{},45)
 assert.equal(r.hp,3);assert.equal(r.shards,4);assert.ok(r.vy>1&&r.energy>90)
 const training=fly(config(3,'Training'),60,true)
 assert.equal(training.hp,3);assert.ok(training.damage>0);assert.equal(training.n,16)
})
test('endless missed gates cost hearts, results freeze after loss',()=>{
 const r=fly(config(0,'Endless'),60,true)
 assert.equal(r.hp,0);assert.ok(r.done)
 const old=JSON.stringify(r);advance(r,{roll:true,boost:true},120)
 assert.equal(JSON.stringify(r),old)
})
