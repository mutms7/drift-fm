// Integration smoke tests for the game state and generated geometry using a minimal DOM.
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict')
const map={},store={}
class El{
 constructor(){this.style={setProperty(){}};this.children=[];this.classList={remove(){},add(){},toggle(){}};this.open=false}
 getContext(kind){return kind==='webgl'?null:{canvas:this}}
 set innerHTML(v){this._html=v;this.children=Array.from(v.matchAll(/<i><\/i>/g),()=>new El())}
 get innerHTML(){return this._html}
 append(el){this.children.push(el)}
 replaceChildren(){this.children=[]}
 setAttribute(){}
 showModal(){this.open=true}
 close(){this.open=false}
 addEventListener(){}
}
const env={console,assert,Date,navigator:{},URLSearchParams,URL,location:{search:'',origin:'https://example.com',pathname:'/'},innerWidth:390,innerHeight:844,devicePixelRatio:1,performance,localStorage:{getItem:k=>store[k],setItem:(k,v)=>store[k]=v},document:{createElement:()=>new El(),body:new El(),getElementById:id=>map[id]??=new El(),addEventListener(){}},store,matchMedia:()=>({matches:false}),setInterval:()=>{},clearTimeout(){},requestAnimationFrame(){}}
env.window=env
const js=['flight.js','scenery.js','app.js'].map(file=>fs.readFileSync(require('node:path').join(__dirname,file),'utf8')).join('\n;\n')
vm.runInNewContext(js+`
for(const id of [0,1,2,3,4]){
 config.mode="Voyage";selectIsland(id);animate(1);assert(moving.points.every(Number.isFinite));assert(mesh.points.every(Number.isFinite))
 start();phase='flight';pause();assert.equal(phase,'paused');resume();assert.equal(phase,'count')
 animate(1);assert(moving.points.every(Number.isFinite));assert(mesh.points.every(Number.isFinite))
 let r=run
 while(!r.done){Flight.tick(r,{});processEvents()}
 finish();assert.equal(phase,'result')
 const checkpoint=content.children.find(el=>el.textContent?.includes('Practice from'))
 if(checkpoint){
 const old=JSON.stringify(pilot)
 checkpoint.onclick()
 assert.equal(config.mode,'Training');assert(run.checkpoint>0)
 const entry=run.s;retry();assert.equal(run.s,entry)
 while(!run.done){Flight.tick(run,{});processEvents()}
 finish();assert.equal(JSON.stringify(pilot),old)
 }
 menu()
}
assert.equal(pilot.flights,5)
assert.equal(JSON.parse(store['paperwake-2']).flights,5)
config=daily();menu();start()
run.hp=3;run.won=true;run.hits=14;run.score=2400;finish()
assert.equal(pilot.days,1)
menu();start();run.hits=16;run.score=2800;finish();assert.equal(pilot.days,1)
assert.equal(pilot.records[missionKey(config)].score,2800)
console.log('Scene and UI checks passed for all islands. Verified retry, pause, practice, persistence and daily streaks.')
`,env)
