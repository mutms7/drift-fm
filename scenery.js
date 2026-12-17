'use strict'
const $=id=>document.getElementById(id),{sin,cos,PI,sqrt,abs,max,min,pow}=Math,TAU=PI*2,clamp=(x,l,h)=>max(l,min(h,x))
function random(s){return ()=>((s=Math.imul(1664525,s)+1013904223>>>0)/4294967296)}

const palettes=[
 '426fa0 ffc69c fff6cf 619ba3 d7a569 647943 325742 765344 ffa24a',
 '1e4759 99ccc0 f8ffe8 285a60 517460 256052 103d3d 374448 ffa55b',
 '613f82 ffaa65 fff3b2 54395d c77552 9c5141 432744 613349 ff7046',
 '102355 958cca fffbd8 173466 64598b 343971 18274c 383559 ffb05c',
 '080e32 5760a5 c9fbff 172656 695b97 415483 1a2352 393362 71ffdc']
let magic=0,index=2,seed=random(1),colors
const rgb=s=>s.match(/../g).map(x=>parseInt(x,16)/255),mul=(v,k)=>v.map(x=>x*k),add=(a,b)=>a.map((x,i)=>x+b[i]),mix=(a,b,t)=>add(mul(a,1-t),mul(b,t)),cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x],unit=v=>mul(v,1/(Math.hypot(...v)||1))
const gl=$('world').getContext('webgl',{alpha:false,antialias:true})
const paper=gl?null:$('world').getContext('2d')

// All geometry is in world units. The mirrored pass flips the camera across sea level.
function program(v,f){
 if(!gl)return null
 const p=gl.createProgram()
 for(const [type,src] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){
 const sh=gl.createShader(type);gl.shaderSource(sh,'precision highp float;\n'+src);gl.compileShader(sh)
 if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh))
 gl.attachShader(p,sh)}
 gl.bindAttribLocation(p,0,'pos');gl.linkProgram(p)
 if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p))
 return p
}
const camera=`uniform vec3 eye,forward,right,up;
uniform float aspect,lens,clock,region,magic;
uniform vec3 zenith,horizon,sun,ocean;
uniform vec3 light;
`
const landscape=program(camera+`
attribute vec3 pos,col;
varying vec3 tint;
varying float elevation;
uniform float flip, racing;
void main(){
 vec3 p=pos;p.y*=flip;
 vec3 v=p-eye;float z=dot(forward,v);
 gl_Position=vec4(dot(right,v)*lens/aspect,dot(up,v)*lens,z*1.0007-0.16,z);
 float fog=1.-exp(-max(0.,length(v)-10.)*(region==1.?0.032:0.016));
 if(racing>.5)fog=smoothstep(18.,148.,length(v));
 tint=mix(col,horizon,fog*.94);
 elevation=pos.y;
}`,`varying vec3 tint;varying float elevation;
void main(){if(elevation<0.)discard;gl_FragColor=vec4(tint,1.);}`)
const sky=program(`attribute vec2 pos;varying vec2 uv;void main(){uv=pos;gl_Position=vec4(pos,1.,1.);}`,camera+`
varying vec2 uv;uniform sampler2D mirror;
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float fb(vec2 p){return .55*noise(p)+.28*noise(p*2.1)+.12*noise(p*4.3)+.05*noise(p*9.);}
vec3 skyColor(vec3 d){
 float h=max(d.y,0.);
 float dist=length(d-light);
 vec3 color=mix(horizon,zenith,smoothstep(-.08,.64,h));
 vec2 plane=d.xz/(h+.12);
 float clouds=fb(plane*1.35+clock*.009);
 color=mix(color,mix(horizon,sun,.42),smoothstep(.53,.77,clouds)*.44*smoothstep(.01,.18,h));
 if(region>2.5){
 vec2 st=plane*48.;float point=hash(floor(st));
 color+=smoothstep(.986,1.,point)*(1.-smoothstep(.015,.15,length(fract(st)-.5)))*(.68+.32*sin(clock*1.2+point*700.));
 if(region>3.5){
 float wave=.32+.12*magic*sin(d.z*3.+clock*.4)+.13*sin(d.x*7.+clock*.11+d.z*3.)+.025*sin(d.x*19.+clock*.18);
 float a=h-wave;
 color+=(1.+magic*1.75)*mix(vec3(.04,.8,.57),vec3(.45,.14,.8),smoothstep(0.,.29,a))*exp(-abs(a)*8.)*smoothstep(-.04,.012,a)*(.32+.68*noise(vec2(d.x*65.+clock*.45,d.z*4.)));
 }}
 float radius=region==2.?.098:.075;
 color+=sun*(.32*exp(-dist*4.)+.25*exp(-dist*10.));
 color=mix(color,sun,1.-smoothstep(radius-.001,radius+.001,dist));
 if(region==1.)color=mix(color,horizon,(.28+clouds*.45)*(1.-magic*.94));
 for(int k=0;k<3;k++){
 float l=float(k);
 float ridge=.018+(.23-l*.042)*fb(d.xz*(5.+l*2.)+l*7.)-l*.017;
 color=mix(color,mix(horizon,zenith,.25+l*.175),1.-smoothstep(ridge-.002,ridge,h));}
 return mix(horizon,color,smoothstep(0.,.032,h));
}
void main(){
 vec3 d=normalize(forward*lens+right*uv.x*aspect+up*uv.y);
 vec3 color;
 if(d.y>=-.0001)color=skyColor(d);
 else{
 float depth=-eye.y/d.y;vec2 w=eye.xz+depth*d.xz;
 float t=clock*.35;
 float rip=noise(w*vec2(1.,6.)+vec2(t*.3,t))+noise(w*vec2(2.,14.)-t)*.45-.72;
 vec3 refl=vec3(d.x,-d.y,d.z);
 vec2 offset=vec2(.008,.028)*rip*min(1.,depth/9.);
 vec4 land=texture2D(mirror,clamp(uv*.5+.5+offset,.001,.999));
 vec3 waterSky=mix(horizon,zenith,smoothstep(.02,.52,-d.y+rip*.035));
 float streak=abs(dot(normalize(d.xz),vec2(light.z,-light.x))+.16*rip);
 float shine=(1.-smoothstep(.02,.17,streak))*smoothstep(.58,.95,dot(normalize(d.xz),normalize(light.xz)));
 float glint=smoothstep(.09,.34,rip)*shine;
 waterSky+=sun*(shine*.37+glint*1.65)*exp(-abs(d.y+light.y)*2.);
 color=mix(ocean,mix(waterSky,land.rgb,land.a),.73-.38*min(1.,-d.y*1.5));
 color+=rip*.063+smoothstep(.53,.67,rip)*.21;
 color=mix(color,horizon,smoothstep(50.,175.,depth)*.86);
 }
 color+=(hash(gl_FragCoord.xy)-.5)*.028;
 gl_FragColor=vec4(color,1.);
}`)
const mesh=gl?.createBuffer()||{},moving=gl?.createBuffer()||{},quad=gl?.createBuffer()||{},mirror=gl?.createTexture(),fb=gl?.createFramebuffer(),depth=gl?.createRenderbuffer()
if(gl){gl.bindTexture(gl.TEXTURE_2D,mirror)
for(const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,key,gl.CLAMP_TO_EDGE)
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)}
function upload(buffer,data){
 if(!gl){buffer.points=data;return}
 gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),buffer===moving?gl.DYNAMIC_DRAW:gl.STATIC_DRAW);buffer.count=data.length/6
}
upload(quad,[-1,-1,3,-1,-1,3])
let rw,rh,aspect,lens,quality=1
const chunks=[]
function visibleChunks(mirror=false){
 const s=run.s
 return chunks.filter(c=>c.s>=s-25&&c.s<=s+(mirror?95:153))
}
function resize(){
 const d=min(devicePixelRatio,1.65,sqrt(1650000/(innerWidth*innerHeight)))*(run?quality:1)
 const w=$('world').width=Math.floor(innerWidth*d),h=$('world').height=Math.floor(innerHeight*d)
 $('weather').width=innerWidth;$('weather').height=innerHeight
 aspect=w/h;lens=aspect<.9?1.42:1.75
 if(!gl)return
 rw=Math.ceil(w*.5);rh=Math.ceil(h*.5)
 gl.bindTexture(gl.TEXTURE_2D,mirror);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,rw,rh,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
 gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,mirror,0)
 gl.bindRenderbuffer(gl.RENDERBUFFER,depth);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,rw,rh)
 gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);gl.bindFramebuffer(gl.FRAMEBUFFER,null)
}
const attr=gl?.getAttribLocation(landscape,'col')
const loc=(p,n)=>gl.getUniformLocation(p,n)
function draw(t,cam){
 let [x,y,z,yaw,pitch,roll=0]=cam
 const eye=[x,y,z],forward=[sin(yaw)*cos(pitch),sin(pitch),-cos(yaw)*cos(pitch)],base=[cos(yaw),0,sin(yaw)],right=add(mul(base,cos(roll)),mul(cross(base,forward),-sin(roll))),up=cross(right,forward)
 const light=unit([run?(aspect<.9?-.21:-.46):aspect<.9?-.15:.24,run?.193:.164,-1])
 if(!gl)return paint(eye,forward,right,up,light)
 function setup(p){
 gl.useProgram(p)
 let [zenith,horizon,sun,ocean]=colors
 for(const [n,v] of Object.entries({eye,forward,right,up,light,zenith,horizon,sun,ocean}))gl.uniform3fv(loc(p,n),v)
 for(const [n,v] of Object.entries({clock:t,aspect,lens,region:index,magic}))gl.uniform1f(loc(p,n),v)
 gl.enableVertexAttribArray(0)
 }
 function land(flip){
 setup(landscape);gl.uniform1f(loc(landscape,"racing"),run?1:0);gl.uniform1f(loc(landscape,'flip'),flip);gl.enable(gl.DEPTH_TEST);gl.enableVertexAttribArray(attr)
 for(let buf of [mesh,moving]){
 gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.vertexAttribPointer(0,3,gl.FLOAT,false,24,0);gl.vertexAttribPointer(attr,3,gl.FLOAT,false,24,12)
 if(run&&buf===mesh){
   for(const c of visibleChunks(flip<0))gl.drawArrays(gl.TRIANGLES,c.first,c.size)
 }else gl.drawArrays(gl.TRIANGLES,0,buf.count)}
 gl.disableVertexAttribArray(attr)
 }
 gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.viewport(0,0,rw,rh);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);land(-1)
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,gl.canvas.width,gl.canvas.height)
 gl.clear(gl.DEPTH_BUFFER_BIT);gl.disable(gl.DEPTH_TEST);setup(sky);gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);gl.drawArrays(gl.TRIANGLES,0,3);land(1)
}

// Low-poly model kit. Build static triangles once and stream just the moving parts.
let data=[],C,white,ink,roof,amber,wood,leaf,grass
function tri(a,b,c,color,lit=true){
 let m=1
 if(lit){
 const n=unit(cross(add(b,mul(a,-1)),add(c,mul(a,-1))))
 m=.63+.28*abs(n[1])+.16*n[0]-.10*n[2]
 }
 const [r,g,l]=mul(color,m)
 data.push(...a,r,g,l,...b,r,g,l,...c,r,g,l)
}
function face(a,b,c,d,col,lit=true){tri(a,b,c,col,lit);tri(a,c,d,col,lit)}
function box(x,y,z,w,h,d,col,glow=false){
 let a=x-w/2,b=x+w/2,l=y-h/2,u=y+h/2,f=z+d/2,k=z-d/2
 face([a,l,f],[b,l,f],[b,u,f],[a,u,f],col,!glow)
 face([b,l,k],[a,l,k],[a,u,k],[b,u,k],col,!glow)
 face([b,l,f],[b,l,k],[b,u,k],[b,u,f],col,!glow)
 face([a,l,k],[a,l,f],[a,u,f],[a,u,k],col,!glow)
 face([a,u,f],[b,u,f],[b,u,k],[a,u,k],col,!glow)
 face([a,l,f],[b,l,f],[b,l,k],[a,l,k],col,!glow)
}
function cone(x,y,z,r,s,h,col,n=8,twist=0){
 const point=(i,d,v)=>[x+sin(i*TAU/n+twist)*d,y+v,z+cos(i*TAU/n+twist)*d]
 for(let i=0;i<n;i++){
 const a=point(i,r,0),b=point(i+1,r,0),c=point(i+1,s,h),d=point(i,s,h)
 tri(a,b,d,col);if(s){tri(b,c,d,col);tri(d,c,[x,y+h,z],col)}
 }}
function rod(a,b,r,col,n=5){
 const axis=unit(add(b,mul(a,-1))),e=unit(cross(axis,abs(axis[1])>.95?[1,0,0]:[0,1,0])),f=cross(axis,e)
 const q=i=>add(mul(e,r*sin(i*TAU/n)),mul(f,r*cos(i*TAU/n)))
 for(let i=0;i<n;i++){let u=q(i),v=q(i+1);face(add(a,u),add(a,v),add(b,v),add(b,u),col)}
}
function pine(x,y,z,h){
 const shade=mul(leaf,.74+seed()*.58)
 if(run){cone(x,y,z,h*.25,0,h,shade,6);cone(x,y+h*.34,z,h*.20,0,h*.78,mul(shade,1.1),6);return}
 cone(x,y,z,h*.045,h*.024,h*.67,wood,5)
 for(let k=0;k<3;k++)cone(x,y+h*(.16+k*.19),z,h*(.235-k*.041),0,h*.49,mix(shade,grass,k*.13),7,seed())
}
function island(x,y,z,r,d,trees,main=false){
 const n=run?12:main?37:18,pts=[]
 for(let j=0;j<n;j++){
 const a=j*TAU/n,u=.89+seed()*.19
 pts.push([x+sin(a)*u*r,y,z+cos(a)*u*d])}
 for(let j=0;j<n;j++){
 let p=pts[j],q=pts[(j+1)%n]
 const edge=(p,l,b)=>[x+(p[0]-x)*l,b,z+(p[2]-z)*l]
 const a=edge(p,1.08,y*.68),b=edge(q,1.08,y*.68),c=edge(p,1.23,-.65),e=edge(q,1.23,-.65)
 tri([x,y,z],p,q,mul(grass,.94+seed()*.13));face(p,a,b,q,mul(grass,.84));face(a,c,e,b,mul(C[7],.77+seed()*.4))
 if(run)continue
 const h=.22+seed()*.88
 cone(c[0],-.22,c[2],h*1.45,h*.63,h,mix(C[7],grass,seed()*.26),6,j)
 }
 for(let j=0;j<(gl?trees:trees*.4);j++){
 let a=seed()*TAU,u=.35+seed()*.52,dx=r*sin(a)*u,dz=d*cos(a)*u
 if(main&&((dz>-.9&&abs(dx)<3.3)||(dz>0&&dx>0)||Math.hypot(dx,dz)<2.9))continue
 pine(x+dx,y,z+dz,(.9+pow(seed(),2)*4.7)*(main?.95:.89))
 }
 if(!main||run)return
 for(let j=0;j<310;j++){
 let a=seed()*TAU,u=.32+seed()*.55,dx=x+r*sin(a)*u,dz=z+d*cos(a)*u
 const h=.06+seed()*.22
 tri([dx-.07,y,dz],[dx+.07,y,dz],[dx+.05,y+h,dz],mul(grass,1.5))
 if(j%4===0)cone(dx,y+h,dz,.068,0,.095,j%8?amber:white,4)
 }}
function lodge(x,y,z,s){
 box(x,y+s*.77,z,2.5*s,1.56*s,1.9*s,mix(wood,roof,.35))
 for(let k of [-1,1]){
 let a=x+1.52*s*k
 face([a,y+1.38*s,z+1.19*s],[a,y+1.38*s,z-1.19*s],[x,y+2.65*s,z-1.19*s],[x,y+2.65*s,z+1.19*s],roof)
 tri([x-1.25*s,y+1.53*s,z+.95*s*k],[x+1.25*s,y+1.53*s,z+.95*s*k],[x,y+2.65*s,z+.95*s*k],wood)
 box(x+k*.85*s,y+.87*s,z,.55*s,.59*s,1.945*s,amber,true)
 box(x+k*.85*s,y+.87*s,z,.05*s,.6*s,1.99*s,ink)
 box(x,y+.92*s,z+.5*s*k,2.51*s,.59*s,.45*s,amber,true)
 }
 box(x,y+.55*s,z+.96*s,.58*s,1.12*s,.1*s,ink)
 box(x+.71*s,y+2.15*s,z-.24*s,.34*s,1.18*s,.39*s,C[7])
 box(x,y+1.91*s,z+.96*s,.32*s,.32*s,.05*s,amber,true)
}
function tower(){
 const x=1,y=2,z=0
 for(let k=0;k<5;k++)cone(x,y+k*1.53,z,1.46-k*.12,1.34-k*.12,1.53,k%2?roof:white,16,PI/16)
 for(let k=0;k<4;k++) box(x,y+.88+k*1.87,1.42-k*.15,.32,k?.58:1.73,.15,ink)
 cone(x,9.65,z,1.05,1.55,.39,ink,16);cone(x,10.04,z,1.55,1.55,.15,ink,16)
 cone(x,10.18,z,.94,.94,1.57,mul(amber,1.8),12)
 for(let i=0;i<12;i++){
 let p=[x+sin(i*PI/6)*1.48,10.88,cos(i*PI/6)*1.48]
 rod([p[0],10.16,p[2]],p,.035,ink)
 rod(p,[x+sin((i+1)*PI/6)*1.48,10.88,cos((i+1)*PI/6)*1.48],.043,ink)
 if(i%2===0)cone(x+sin(i*PI/6)*.95,10.19,cos(i*PI/6)*.95,.066,.066,1.65,ink,5)
 }
 cone(x,11.75,0,1.28,.25,.96,roof,12);cone(x,12.7,0,.13,.04,1.14,ink)
 lodge(3.12,2,.58,.96)
}
function mill(){
 cone(1,2,0,1.85,1.16,5.54,white,12);cone(1,7.53,0,1.55,0,1.96,roof,12)
 box(1,3,1.8,.8,2,.14,wood)
 for(let k of [-1,1])box(1+k*1.03,4.15,1.12,.42,.65,.24,ink)
}
function gate(x,y,z,s){
 for(const k of [-1,1]){
 cone(x+k*1.63*s,y,z,.23*s,.18*s,4.6*s,roof)
 cone(x+k*1.63*s,y,z,.34*s,.31*s,.71*s,ink)
 box(x+k*2.15*s,y+3.26*s,z,.32*s,.64*s,.32*s,amber,true)
 box(x+k*2.15*s,y+3.64*s,z,.46*s,.12*s,.46*s,ink)}
 box(x,y+3.8*s,z,4.96*s,.26*s,.28*s,roof);box(x,y+4.61*s,z,5.67*s,.39*s,.49*s,roof)
 for(let k=-6;k<=6;k++)box(x+k*.48*s,y+(4.86+.009*k*k)*s,z,.51*s,.22*s,.74*s,ink)
 box(x,y+4.14*s,z,.48*s,.88*s,.4*s,amber,true)
}
function boat(x,y,z,s){
 for(let sign of [-1,1]){
 let a=[x-1.88*s,y+.76*s,z],b=[x+1.88*s,y+.76*s,z],c=[x+.86*s,y+.57*s,z+.61*s*sign],d=[x-.86*s,y+.57*s,z+.61*s*sign]
 let e=[x-.75*s,y-.12*s,z+.4*s*sign],f=[x+.75*s,y-.12*s,z+.4*s*sign]
 face(d,c,f,e,wood);tri(a,d,e,wood);tri(b,c,f,wood)
 tri(a,e,[x-1.03*s,y-.1*s,z],wood);tri(b,f,[x+1.03*s,y-.1*s,z],wood)
 rod(a,d,.04*s,amber);rod(d,c,.04*s,amber);rod(c,b,.04*s,amber)
 face(a,d,c,b,ink)
 }
 cone(x,y,z,.08*s,.06*s,5.86*s,ink)
 for(let k of [-1,1]){
 let a=[x+k*.09*s,y+5.5*s,z],b=[x+k*1.64*s,y+.94*s,z],c=[x+k*.09*s,y+.94*s,z]
 let mid=[x+k*.56*s,y+2*s,z+.49*s]
 for(let [u,v] of [[a,b],[b,c],[c,a]])tri(u,v,mid,k===1?white:mix(white,C[4],.38))
 }
}
function build(){
 data=[];seed=random(233+index*183);C=colors;white=mix(C[2],rgb('fff8df'),.56);ink=mul(C[6],.57);roof=index===4?rgb('da5575'):index===1?rgb('984e3b'):rgb('d84331');amber=C[8];wood=mix(C[7],rgb('743e23'),.48);leaf=C[6];grass=C[5]

 if(run){buildChannel();upload(mesh,data);data=[];return}
 for(let i=0;i<(gl?25:11);i++){
 let a=i*2.4,r=36+seed()*38
 island(sin(a)*r,1+seed()*3.7,cos(a)*r,5+seed()*9,5+seed()*9,15)}
 const span=1
 island(-15*span,2.6,-9*span,6,5,40);island(14*span,3.2,-13*span,6,7,34)
 island(-14*span,1,14*span,5,6,31);island(17*span,1.4,13*span,6,6,40)
 island(1,2,0,6.4,4.1,43,true)
 if(index===0)mill()
 if(index===1){lodge(1,2,0,2.35);pine(5,2,-.72,8);pine(-2.53,2,1,6.3)}
 if(index===2)tower()
 if(index===3){lodge(1,2,0,1.45);}
 if(index===4){gate(1,2,0,1.9);gate(-15*span,2.6,-9*span,1.2);gate(14*span,3.2,-13*span,1.42)}
 for(let i=0;i<22;i++)box(1,2.05-min(1.29,i*.136),3+i*.31,1.76,.15,.29,mul(wood,.85+seed()*.3))
 for(let i=0;i<=4;i++)for(let k of [-1,1]){
 let z=5.16+i*1.08
 cone(1+k*.86,-.1,z,.09,.09,1.48,ink)
 if(i%2===0){box(1+k*.86,1.54,z,.2,.31,.2,amber,true);cone(1+k*.86,1.7,z,.21,0,.18,ink)}
 }
 for(let j=0;j<46;j++){
 let x=seed()*46-23,z=seed()*40-20
 if(abs(x)<7&&z>0)continue
 cone(x,-.37,z,1.2,.46,.5+seed()*.9,C[7],6,seed())}
 upload(mesh,data)
}
let wind=0
function animate(t){
 data=[]

 if(run){raceObjects(t);upload(moving,data);return}
 if(index===0){
 for(let j=0;j<4;j++){
 let a=t*.26+wind+j*PI/2,p=(r,w)=>[1+r*sin(a)+w*cos(a),6.88+r*cos(a)-w*sin(a),1.93]
 rod(p(0,0),p(3.93,0),.063,wood)
 face(p(.86,0),p(3.93,0),p(3.93,.87),p(.86,.42),white)
 }
 for(let j=0;j<4;j++){
 let x=j*11-17+sin(t*.07+j)*2,y=10+sin(t*.24+j)+j*1.85+magic*(2+j*.74),z=-9-j*5
 cone(x,y,z,.46,1.91,2.25,j%2?roof:amber,12);cone(x,y+2.25,z,1.91,1.73,1.24,white,12);cone(x,y+3.49,z,1.73,.72,1.04,j%2?roof:amber,12)
 box(x,y-.51,z,.69,.59,.69,wood)
 }}
 if(index===2){
 let u=t*.45
 box(1+sin(u)*.94,10.99,cos(u)*.94,.32,.55,.32,[2,1.8,1.1],true)
 }
 if(index===3){
 boat(5+magic*5,.09*sin(t),7+magic*6,1.45);boat(-8-magic*2,.07*cos(t),-4+magic*11,1.28)
 }
 if(index===4)for(let j=0;j<28;j++){
 let x=sin(j*37)*17,z=cos(j*23)*15,y=6+sin(t*.4+j)*(1.3+magic*4)+cos(j*5)*4
 cone(x,y,z,0,.18,.49,amber,5,t);cone(x,y+.49,z,.18,0,.42,white,5,t)
 }
 for(let j=0;j<10;j++){
 let a=t*.115+j*.165,r=10+j%4*1.3,x=cos(a)*r,y=8+sin(j*34)*1.9+sin(a*3),z=sin(a)*r-5
 let at=(u,v,w)=>[x+cos(a)*u-sin(a)*w,y+v,z+sin(a)*u+cos(a)*w]
 for(let k of [-1,1]){
 let elbow=at(.35*k,.14+.09*sin(t*4+j),0),tip=at(.83*k,.07+.25*sin(t*4+j),-.18)
 tri(at(0,0,.21),at(0,0,-.22),elbow,ink);tri(elbow,tip,at(.24*k,0,-.16),ink)}
 }

 const mid=aspect>=.9&&aspect<1.58
 const height=mid?9.55:aspect<.9?7.7:7.65
 airframe((x,y,z)=>[(aspect<.9?-2:-4.8)+x*.72+z*.69,height+y+sin(t*.9)*.18,10+x*.69-z*.72],-.28+.09*sin(t),.14,aspect<.9?.67:1.12)
 upload(moving,data)
}
// Painter's algorithm for devices where WebGL is disabled.
function paint(eye,f,r,u,light){
 const w=paper.canvas.width,h=paper.canvas.height,k=h*lens*.5
 const css=color=>'rgb('+color.map(v=>Math.round(clamp(v,0,1)*255)).join(',')+')'
 const horizon=h*.5+k*f[1]/max(.1,u[1])
 const sky=paper.createLinearGradient(0,horizon-h*.62,0,horizon)
 sky.addColorStop(0,css(C[0]));sky.addColorStop(1,css(C[1]))
 paper.fillStyle=sky;paper.fillRect(0,0,w,h)
 const dot=(v,a)=>v[0]*a[0]+v[1]*a[1]+v[2]*a[2]
 if(dot(light,f)>.1){
 let q=k/dot(light,f)
 paper.fillStyle=css(C[2]);paper.beginPath();paper.arc(w*.5+q*dot(light,r),h*.5-q*dot(light,u),q*.09,0,TAU);paper.fill()}
 const sea=paper.createLinearGradient(0,horizon,0,horizon+h*.52)
 sea.addColorStop(0,css(mix(C[3],C[1],.72)));sea.addColorStop(1,css(C[3]))
 paper.fillStyle=sea;paper.fillRect(0,horizon,w,h)
 let rnd=random(942)
 paper.fillStyle='#fff4d13a'
 for(let i=0;i<540;i++)paper.fillRect(rnd()*w,horizon+rnd()*h*.61,rnd()*w*.023,1.4)
 let faces=[]
 const visible=run?visibleChunks().map(c=>mesh.points.slice(c.first*6,(c.first+c.size)*6)):[mesh.points]
 for(let points of [...visible,moving.points])for(let i=0;i<points.length;i+=18){
 let q=[],z=0
 for(let j=i;j<i+18;j+=6){
 let x=points[j]-eye[0],y=max(0,points[j+1])-eye[1],v=points[j+2]-eye[2],d=x*f[0]+y*f[1]+v*f[2]
 if(d<.1)break
 q.push(w*.5+k*(x*r[0]+y*r[1]+v*r[2])/d,h*.5-k*(x*u[0]+y*u[1]+v*u[2])/d);z+=d
 }
 if(q.length<6||max(q[0],q[2],q[4])<0||min(q[0],q[2],q[4])>w||max(q[1],q[3],q[5])<0||min(q[1],q[3],q[5])>h)continue
 faces.push([z,q,css(mix(points.slice(i+3,i+6),C[1],clamp((z/3-9)/84,0,.87)))])
 }
 faces.sort((a,b)=>b[0]-a[0]);paper.lineWidth=.6
 for(let [,v,c] of faces){
 paper.fillStyle=paper.strokeStyle=c;paper.beginPath();paper.moveTo(v[0],v[1]);paper.lineTo(v[2],v[3]);paper.lineTo(v[4],v[5]);paper.closePath();paper.fill();paper.stroke()
 }
}
const ctx=$('weather').getContext('2d')
function effects(t,cam){
 const w=innerWidth,h=innerHeight
 ctx.clearRect(0,0,w,h)
 let [x,y,z,a,b]=cam
 function glow(X,Y,Z,size,color){
 let dx=X-x,dy=Y-y,dz=Z-z,f=dx*sin(a)-dz*cos(a),l=f*cos(b)+dy*sin(b)
 if(l<2)return
 let u=w*.5+h*.5*lens*(dx*cos(a)+dz*sin(a))/l,v=h*.5-h*.5*lens*(dy*cos(b)-f*sin(b))/l,r=size*h/l
 let g=ctx.createRadialGradient(u,v,0,u,v,r)
 g.addColorStop(0,color+'cc');g.addColorStop(.15,color+'66');g.addColorStop(1,color+'00')
 ctx.fillStyle=g;ctx.fillRect(u-r,v-r,r*2,r*2)
 }
 ctx.globalCompositeOperation='lighter'
 if(!run&&index===2){
 if(magic>.01){
 for(let j=0;j<48;j++){
 ctx.globalAlpha=magic*(1-j/48)*.18
 glow(1+sin(t*.45)*j*.42,10.95,cos(t*.45)*j*.42,.5+j*.035,'#ffce76')
 }
 ctx.globalAlpha=1
 }
 glow(1,10.92,0,2.55+sin(t*.9)*.38+magic,'#ffb84d')
 }
 if(!run&&z>4)for(let k of [-1,1])for(let i=0;i<5;i+=2)glow(1+k*.86,1.54,5.16+i*1.08,.66,'#ffab4b')
 if(!run&&index===4)for(let k of [-1,1])glow(1+k*4.09,8.21,0,1.8,'#65ffbb')
 if(index===1){
 ctx.strokeStyle='#cbf6ff4d';ctx.lineWidth=.9;ctx.beginPath()
 for(let j=0;j<Math.floor(w*.55*(1-magic));j++){
 let u=(j*138.89+w-(t*88)%w)%w,v=(j*j*7.31+t*(464+j%4*52))%h
 ctx.moveTo(u,v);ctx.lineTo(u-2,v+13)}
 ctx.stroke()
 }else{
 for(let i=0;i<64;i++){
 let u=((i*137+t*(1+i%5)-a*h*.7)%w+w)%w,v=((i*i*4.11+sin(i+t*.3)*17+b*h*.6)%h+h)%h
 ctx.globalAlpha=.29+.27*sin(i*34+t*1.29);ctx.fillStyle=index===4?'#abfff1':'#ffe3a1'
 ctx.beginPath();ctx.arc(u,v,i%3*.53+.45,0,TAU);ctx.fill()}
 ctx.globalAlpha=1
 }
}
function homeCam(){
 return aspect<.9?[0,5.8,31,-.035,-.21]:[0,6.8,26,-min(.35,aspect*.17),-.085]
}
function airframe(at,bank,tilt,scale){
 const [paint,ivory,blue,shade]=livery().slice(1,5).map(rgb)
 function p(x,y,z){return at((x*cos(bank)+y*sin(bank))*scale,(y*cos(bank)-x*sin(bank)+tilt*z)*scale,z*scale)}
 for(let k of [-1,1]){
 const nose=p(0,.06,1.38),tip=p(k*1.52,.23,-.6),tail=p(k*.17,.06,-.42),base=p(0,-.22,-.61)
 tri(nose,tip,tail,k>0?ivory:shade,false)
 tri(nose,tail,base,blue,false)
 tri(tip,p(k*1.24,.206,-.24),p(k*1.16,.187,-.56),paint,false)
 tri(p(k*.19,.07,-.41),p(k*.46,.114,-.451),p(k*.22,.105,.5),paint,false)
 tri(tip,p(k*1.41,.24,-.5),p(k*1.5,.53,-.78),paint,false)
 tri(base,tail,p(0,.05,-.46),paint,false)
 }
}

// Channel scenery stays outside the flyable corridor. Mesh coordinates use -s as forward.
const snow=[1,1,.94],gold=rgb('ffb92f'),cyan=rgb('69ffed'),danger=rgb('ff3445'),deep=rgb('280f2e')
function buildChannel(){
 chunks.length=0
 let first=0
 function endChunk(s){const end=data.length/6;chunks.push({s,first,size:end-first});first=end}
 const path=run.path
 seed=Flight.rng('land/'+run.config.code+'/'+run.chapter)
 const side=(s,k,n)=>Flight.channel(path,s)+k*n
 for(let s=-18,j=0;s<path.length+110;s+=gl?16:32,j++){
   for(const k of [-1,1]){
     const center=side(s,k,25+seed()*8),top=1+seed()*(index===1?11:6)
     const w=5+seed()*3
     if(gl){
       const peak=top+8+seed()*25
       const x=side(s,k,55+seed()*33)
       cone(x,-1,-s,22,6,peak,C[7],7,j)
       cone(x,peak-1,-s,6,0,peak*.28,index===4?white:leaf,7,j)
     }
     if(j%6===0&&k===1||j%7===2&&k===-1){
       const base=data.length
       island(1,2,0,6.1,5,gl?9:0,true)
       if(index===2)tower()
       if(index===0){
         mill()
         for(let a=.5;a<TAU;a+=PI/2){
           const p=(r,t)=>[1+sin(a)*r+t*cos(a),6.9+cos(a)*r-t*sin(a),2]
           face(p(.4,0),p(4,0),p(4,.8),p(.4,.3),white)
         }
       }
       if(index===4)gate(1,2,0,1.85)
       if(index===3||index===1)lodge(1,2,0,1.7)
       for(let i=base;i<data.length;i+=6){data[i]+=side(s,k,21)-1;data[i+2]-=s}
     }else{
       cone(center,-1,-s,w*1.3,w,top+1,C[7],8,j)
       cone(center,top,-s,w,w*.88,.7,grass,8,j)
       if(j%3===1)lodge(center,top+.7,-s,1.15)
       for(let i=0;i<(gl?6:2);i++)pine(center+(seed()-.5)*w,top+.58,-s+(seed()-.5)*w,1.5+seed()*6)
     }
     if(index===3&&j%4===1)boat(side(s,k,16),0,-s,1.1)
     if(index===0&&j%4===0){
       const x=side(s,k,23),y=13+seed()*6
       cone(x,y,-s,.6,2.45,3,roof,12);cone(x,y+3,-s,2.45,2.15,1.62,white,12)
       cone(x,y+4.62,-s,2.15,.8,1.2,roof,12);box(x,y-.66,-s,1,.8,1,wood)
     }
   }
   endChunk(s)
 }
 for(let s=0;s<path.length+8;s+=7){for(const k of [-1,1]){
   const x=side(s,k,11.8)
   cone(x,-.1,-s,.25,.12,1.1,ink,5)
   box(x,1,-s,.29,.35,.29,[1,.6,.24],true)
 }endChunk(s)}
 for(const g of path.rings){
   for(const k of [-1,1]){
     const x=side(g.s,k,12.2)
     cone(x,-.1,-g.s,.18,.08,10,wood,6)
     for(let j=0;j<3;j++)box(x,8+j*.56,-g.s,.29,.3,.29,snow,true)
     for(let j=0;j<2;j++)tri([x,9.9-j*.9,-g.s],[x+k*2,9.55-j*.9,-g.s-.7],[x,9.2-j*.9,-g.s],j?white:roof,false)
   }
   endChunk(g.s)
 }
}
function ringMesh(g,first,last,passed=false){
 const n=first?36:20,r=g.r
 const p=(i,d,offset=0)=>[g.x+d*sin(i*TAU/n),g.y+d*cos(i*TAU/n),-g.s+offset]
 const remaining=Flight.gateDistance(run,g)
 const approach=clamp(1-Flight.gateETA(run,g)/Flight.cueWindow,0,1)
 const ready=first&&Flight.aligned(run,g)
 const bright=passed?g.c:ready&&approach>0?cyan:g.bonus?[1.08,.41,1.4]:first?gold:last?cyan:rgb('9acfee'),dark=g.bonus?rgb('70289d'):first?rgb('a54b23'):rgb('335679')
 for(let i=0;i<n;i++){
   const band=(a,b,c)=>face(p(i,a),p(i,b),p(i+1,b),p(i+1,a),c,false)
   if(passed){if(i%4!==0)band(r-.04,r+.115,bright);continue}
   if(!first){band(r-.06,r+.15,bright);continue}
   band(r-.105,r-.03,i%9<6?snow:dark)
   band(r-.03,r+.17,bright);band(r+.17,r+.23,dark)
   if(approach>0&&i<36*approach)band(r+.25,r+.34,ready?cyan:snow)
   face(p(i,r-.105),p(i+1,r-.105),p(i+1,r-.105,-.29),p(i,r-.105,-.29),dark)
   if(first&&i%9===0)tri(p(i-.7,r+.27),p(i+.7,r+.27),p(i,r+.65),snow,false)
 }
 if(first&&remaining>2.8){
   for(let i=0;i<36;i+=9)face(p(i,.43),p(i+9,.43),p(i+9,.25),p(i,.25),snow,false)
 }
}
function hazardMesh(o,t){
 const {x,y,r}=o,z=-o.s
 if(o.kind==='spire'){
   cone(x,-.15,z,r+.28,r-.15,y+.15,C[7],8)
   for(let j=0;j<3;j++)cone(x,y-1.6+j*.5,z,r+.1,r+.14,.49,j===1?white:danger,8)
   cone(x,y-.11,z,r+.14,r-.55,.24,ink,8)
   cone(x,y+.11,z,.36,.13,.9,[2,.25,.14],6)
 }else if(o.kind==='beam'){
   box(x,y,z,16,1.09,.64,deep)
   for(let j of [-1,1])box(x,y+j*.55,z,16,.16,.76,danger,true)
   for(let i=-8;i<8;i++){
     const u=x+i
     face([u,y-.41,z+.34],[u+.36,y-.41,z+.34],[u+.9,y+.41,z+.34],[u+.54,y+.41,z+.34],i%4===0?snow:danger,false)
   }
 }else if(o.kind==='mine'){
   cone(x,y-1.44,z,0,1.29,1.44,deep,6,t)
   cone(x,y,z,1.29,0,1.44,danger,6,t)
   cone(x,y-.08,z,1.45,1.45,.17,[1.9,.48,.16],10)
   for(let k=0;k<6;k++){
     const a=k*PI/3+t
     tri([x+cos(a),y-.45,z+sin(a)],[x+cos(a)*1.9,y,z+sin(a)*1.9],[x+cos(a),y+.45,z+sin(a)],danger,false)
   }
 }else{
   // Crimson paper hawk. Two folds per wing and a sharp diving beak.
   const p=(u,v,w)=>[x+u,y+v+u*o.dir*.21,z+w]
   const plumage=o.kind==='wing'?rgb('64122c'):deep
   for(let k of [-1,1]){
     const shoulder=p(.3*k,.3,0),nose=p(0,-.3,1.26),tail=p(.45*k,0,-1.1)
     const elbow=p(1.36*k,.64+.29*sin(t*8),.07),tip=p(2.55*k,.25+.75*sin(t*8),-.95)
     tri(nose,shoulder,tail,deep,false);tri(nose,p(0,-.45,-.72),tail,danger,false)
     tri(nose,shoulder,p(0,.4,-.86),danger,false)
     tri(shoulder,elbow,tail,plumage,false);tri(elbow,tail,tip,plumage,false)
     tri(tip,elbow,p(1.72*k,.46,.18),danger,false)
     tri(nose,p(.1*k,.14,.76),p(.34*k,.18,.28),[2,1,.45],false)
     tri(tail,p(.88*k,.42,-1.84),p(0,0,-.47),danger,false)
   }
 }
}
const trail=[],particles=[]
function planeBank(){
 const p=run.roll/.68
 return run.bank*.86-(reduced.matches?0:run.spin*TAU*p*p*(3-2*p))
}
function sampleTrail(){
 const {x,y,s,pitch,time}=run,b=planeBank(),scale=aspect<.8?.78:1
 const pair=[-1,1].map(k=>[x+scale*(k*1.52*cos(b)+.23*sin(b)),y+scale*(.23*cos(b)-k*1.52*sin(b)-pitch*.38),-s+scale*.6])
 trail.push({pair,time})
 while(trail.length&&time-trail[0].time>.64)trail.shift()
}
function burst(evt){
 if(reduced.matches||!['damage','hit','parry','pickup','thermal'].includes(evt.kind))return
 for(let j=0;j<20;j++){
   const a=TAU*j/20,d=2+Math.random()*6
   particles.push({x:run.x,y:run.y,s:run.s,t:run.time,vx:sin(a)*d,vy:cos(a)*d,vz:run.speed*(.58+.64*Math.random()),c:evt.kind==='damage'?danger:evt.kind==='hit'?gold:cyan})
 }
}
function raceObjects(){
 const r=run,t=r.time
 // Leave the scored hoop behind the wings for the camera to fly through.
 const exit=r.exitRing
 if(exit&&r.s-exit.s<5.2)ringMesh(exit,false,false,true)
 for(let i=r.n;i<min(r.n+3,r.path.count);i++){
   const g=Flight.target(r.path.rings[i],t)
   ringMesh(g,i===r.n,i===r.path.count-1&&r.config.mode!=='Endless')
   if(g.fork)ringMesh(Flight.bonus(g),i===r.n,false)
 }
 for(const o of r.path.hazards)if(!o.used&&o.s-r.s<105)hazardMesh(o,t)
 for(const p of r.path.items){
   if(p.used||p.s-r.s>90)continue
   const {x,y,s}=p
   if(p.kind==='thermal'){
     for(let i=0;i<3;i++){
       const a=(i/3+t*.63)%1,h=y-1.8+a*3.25,w=1-a*.5
       for(const k of [-1,1])face([x,h+.55,-s],[x+k*w,h,-s],[x+k*w,h+.24,-s],[x,h+.79,-s],cyan,false)
     }
     for(let i=0;i<14;i++){
       const u=x+1.65*sin(i*2.4+t),v=y-2+4*((i*.38+t*.53)%1),z=-s+cos(i*2.4+t)
       tri([u-.04,v,z],[u+.04,v,z],[u,v+.62,z],cyan,false)
     }
   }else{
     cone(x,y-.78,-s,0,.54,.78,rgb('1696bc'),5,t*2.6)
     cone(x,y,-s,.54,0,.84,[.46,1.5,1.35],5,t*2.6)
     for(let j=0;j<4;j++){
       const a=j*PI/2+t*1.6
       tri([x+.85*cos(a),y+.85*sin(a),-s],[x+.76*cos(a+.22),y+.76*sin(a+.22),-s],[x+.87*cos(a+.46),y+.87*sin(a+.46),-s],snow,false)
     }
   }
 }
 const tint=r.roll?cyan:r.boost?rgb(livery()[1]):[.93,1,1]
 for(let j=1;j<trail.length;j++)for(let k=0;k<2;k++){
   const w=(r.boost||r.roll?.115:.045)*j/trail.length
   const a=trail[j-1].pair[k],b=trail[j].pair[k]
   face(add(a,[-w,-w,0]),add(a,[w,w,0]),add(b,[w,w,0]),add(b,[-w,-w,0]),tint,false)
 }
 for(let i=particles.length-1;i>=0;i--){
   const p=particles[i],d=t-p.t
   if(d>.58){particles.splice(i,1);continue}
   const x=p.x+p.vx*d,y=p.y+p.vy*d-4*d*d,z=-p.s-p.vz*d,w=.105*(1-d/.58)
   tri([x-w,y,z],[x+w,y,z],[x,y+w*2,z-.24],p.c,false)
 }
 if(r.roll)for(let j=0;j<20;j++){
   const a=t*10+j*.62,spread=1.72+sin(r.roll/.68*PI)*2.35
   const p=b=>[r.x+spread*sin(a+b),r.y+spread*cos(a+b),-r.s+j*.11]
   tri(p(0),p(.24),add(p(.12),[0,0,.24]),j%2?cyan:snow,false)
 }
 airframe((x,y,z)=>[r.x+x,r.y+y,-r.s-z],planeBank(),r.pitch*.64+r.vy*.024,aspect<.8?.78:1)
}
function chaseCamera(){
 const r=run,mobile=aspect<.8,back=mobile?8.05:6.05
 const lightMotion=reduced.matches?0:1
 const yaw=.014*r.vx*lightMotion
 lens=(mobile?1.29:1.66)-lightMotion*clamp((r.speed-21)*.009,0,.19)
 return [r.x-yaw*back,r.y+(mobile?2.89:2.37),-r.s+back,yaw,-.147+lightMotion*clamp(r.vy*.008,-.05,.05),lightMotion*r.bank*.079]
}
