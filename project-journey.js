import * as THREE from './assets/three.module.min.js';

const clamp = value => Math.max(0, Math.min(1, Number.isFinite(Number(value)) ? Number(value) : 0));
const smooth = (a,b,value) => { const t=clamp((value-a)/(b-a));return t*t*(3-2*t); };
const mix = (a,b,t) => a.map((v,i)=>v+(b[i]-v)*t);
const STRIDE=.88, DUTY=.64, FEMUR=.94, TIBIA=1.19;
const hipLocations=[[-1.28,-.81],[0,-.91],[1.28,-.81],[-1.28,.81],[0,.91],[1.28,.81]];

/** Scroll distance, rather than elapsed time, drives a planted-foot tripod gait. */
export function sampleProjectState(progress,aspect=1.6){
  const p=clamp(progress),a=Math.max(.25,Number.isFinite(Number(aspect))?Number(aspect):1.6);
  const portrait=1-smooth(.68,1.12,a);
  const cycles=smooth(0,.34,p)*2.15;
  const bodyX=cycles*STRIDE-.96;
  const bob=Math.sin(cycles*Math.PI*4)*.018;
  const legs=hipLocations.map(([hx,hz],i)=>{
    const side=hz<0?-1:1,tripod=(i%3+(side>0?1:0))%2;
    const phase=((cycles+tripod*.5)%1+1)%1;
    const swing=phase>DUTY;
    const swingT=clamp((phase-DUTY)/(1-DUTY));
    const swingCurve=swingT*swingT*(3-2*swingT),swingTangent=2*swingT*swingT*swingT-3*swingT*swingT+swingT;
    const localStep=swing?STRIDE*(.5-DUTY)+STRIDE*DUTY*swingCurve-STRIDE*(1-DUTY)*swingTangent:STRIDE*(.5-phase);
    const hip=[hx,1.17,hz];
    const foot=[hx+localStep,.075+(swing?Math.pow(Math.sin(Math.PI*swingT),2)*.29:0)-bob,hz+side*1.24];
    const dx=foot[0]-hip[0],dz=foot[2]-hip[2],horizontal=Math.hypot(dx,dz),ux=dx/horizontal,uz=dz/horizontal;
    const coxa=[hip[0]+ux*.43,hip[1],hip[2]+uz*.43];
    const rx=foot[0]-coxa[0],ry=foot[1]-coxa[1],rz=foot[2]-coxa[2],d=Math.min(FEMUR+TIBIA-.002,Math.hypot(rx,ry,rz));
    const along=(FEMUR*FEMUR-TIBIA*TIBIA+d*d)/(2*d),height=Math.sqrt(Math.max(0,FEMUR*FEMUR-along*along));
    const horizontalLeg=Math.hypot(rx,rz),perp=[-ux*ry/d,horizontalLeg/d,-uz*ry/d];
    const knee=coxa.map((v,j)=>v+[rx,ry,rz][j]*along/d+perp[j]*height);
    return {hip,coxa,knee,foot,normal:[-uz,0,ux],swing,phase};
  });
  const wideTarget=mix([-3.3,.75,0],[0,-1.05,0],portrait);
  const wideOffset=mix([7.2,5.9,9.4],[9.6,9.1,16.5],portrait);
  const controlTarget=mix([-.72,1.40,.23],[.1,.86,.23],portrait);
  const controlOffset=mix([1.64,2.15,2.05],[2.5,3.9,4.6],portrait);
  const driverTarget=mix([-.48,1.35,-.42],[.0,.88,-.42],portrait);
  const driverOffset=mix([1.0,2.8,-2.15],[1.2,4.3,-4.8],portrait);
  const focus=legs[5].coxa;
  const actuatorTarget=mix([focus[0]-.65,.94,focus[2]],[focus[0],.20,focus[2]],portrait);
  const actuatorOffset=mix([2.5,1.65,2.7],[3.7,3.0,5.1],portrait);
  let target=wideTarget,offset=wideOffset;
  const controller=smooth(.27,.47,p),driver=smooth(.54,.70,p),actuator=smooth(.76,.94,p);
  target=mix(target,controlTarget,controller);offset=mix(offset,controlOffset,controller);
  target=mix(target,driverTarget,driver);offset=mix(offset,driverOffset,driver);
  target=mix(target,actuatorTarget,actuator);offset=mix(offset,actuatorOffset,actuator);
  // Hold the servo composition, then reveal the assembled machine along the same sightline.
  // This remains a rendered reconstruction, never a substitution for real build footage.
  const reveal=smooth(.92,1,p);
  const narrowLandscape=(1-smooth(1.12,1.5,a))*(1-portrait);
  const revealTarget=mix([-3.15+narrowLandscape*1.2,.70,.0],[.0,-1.05,.0],portrait);
  const revealOffset=mix([7.6,5.5,9.0],[9.6,9.1,16.5],portrait);
  target=mix(target,revealTarget,reveal);offset=mix(offset,revealOffset,reveal);
  target=[target[0]+bodyX,target[1]+bob,target[2]];
  const camera=target.map((v,i)=>v+offset[i]);
  const focusTarget=mix(mix([.02,1.48,.31],[.02,1.46,-.43],driver),[focus[0],1.18,focus[2]],actuator);
  return {progress:p,phase:p<.34?'walk':p<.56?'controller':p<.78?'driver':p<.94?'actuator':'reveal',bodyX,bob,cycles,legs,camera,target,reveal,focusTarget};
}

/** Centered framing for a dedicated demonstration, independent of the homepage story layout. */
export function sampleCenteredProjectShot(progress,aspect=1.6){
  const state=sampleProjectState(progress,aspect),p=state.progress;
  const a=Math.max(.25,Number.isFinite(Number(aspect))?Number(aspect):1.6);
  const portrait=1-smooth(.80,1.40,a);
  const controller=smooth(.27,.45,p),driver=smooth(.54,.67,p),actuator=smooth(.76,.87,p);
  const walkTarget=[0,.76,0],walkOffset=mix([4.7,3.8,6.0],[8.2,6.6,10.5],portrait);
  let target=mix(walkTarget,[.02,1.50,.31],controller);
  let offset=mix(walkOffset,mix([1.45,1.90,1.85],[2.5,3.7,4.0],portrait),controller);
  target=mix(target,[0,1.48,-.43],driver);
  offset=mix(offset,mix([1.0,2.8,-2.15],[1.2,3.7,-3.8],portrait),driver);
  target=mix(target,state.legs[5].coxa,actuator);
  offset=mix(offset,mix([1.5,1.1,1.8],[2.3,1.7,3.2],portrait),actuator);
  const reveal=smooth(.92,1,p);
  target=mix(target,walkTarget,reveal);offset=mix(offset,walkOffset,reveal);
  target=[target[0]+state.bodyX,target[1]+state.bob,target[2]];
  return {...state,target,camera:target.map((value,index)=>value+offset[index])};
}

/** An illustrative reconstruction of Sulav's HexaBot architecture, not project CAD. */
export function initProjectJourney(container,{reducedMotion=false,onReady,onPhase,onOverlay,initialProgress=0,framing='story'}={}){
  let renderer,disposed=false,suspended=false,visible=true,frame=0,previous=0,ready=false,goal=clamp(initialProgress),progress=clamp(initialProgress),lastPhase='',settle=50;
  let resizeObserver,intersectionObserver,environment;
  const textures=new Set();
  const scene=new THREE.Scene();
  const fallback=()=>{
    onReady?.({webgl:false});onPhase?.('walk');
    return {setProgress(value){const s=sampleProjectState(value);onPhase?.(s.phase,s.progress);},setSuspended(){},dispose(){onOverlay?.([]);}};
  };
  try{renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'});}catch{return fallback();}
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));renderer.setClearColor(0x101a14,0);
  renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  const canvas=renderer.domElement;canvas.className='project-webgl';canvas.setAttribute('aria-hidden','true');canvas.style.cssText='display:block;width:100%;height:100%';container.append(canvas);
  const camera=new THREE.PerspectiveCamera(38,1,.04,70);scene.fog=new THREE.FogExp2(0x101a14,.013);
  let seed=218;
  const rand=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};
  function texture(w,h,paint,color=true){const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);if(color)t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;textures.add(t);return t;}
  const matTexture=texture(512,512,(c,w,h)=>{
    c.fillStyle='#233028';c.fillRect(0,0,w,h);
    for(let i=0;i<15000;i++){c.fillStyle=`rgba(173,186,160,${.015+rand()*.05})`;c.fillRect(rand()*w,rand()*h,rand()*1.5+.5,rand()*1.5+.5);}
    c.lineWidth=.5;c.strokeStyle='#77917a12';for(let n=0;n<=16;n++){const v=n*w/16;c.beginPath();c.moveTo(v,0);c.lineTo(v,h);c.moveTo(0,v);c.lineTo(w,v);c.stroke();}
    for(let i=0;i<120;i++){const x=rand()*w,y=rand()*h;c.strokeStyle='#b4bfa412';c.beginPath();c.moveTo(x,y);c.lineTo(x+rand()*60,y+rand()*6);c.stroke();}
  });matTexture.repeat.set(4,4);
  const layers=texture(256,256,(c,w,h)=>{c.fillStyle='#888';c.fillRect(0,0,w,h);for(let y=0;y<h;y+=3){c.fillStyle=`rgba(255,255,255,${rand()*.15})`;c.fillRect(0,y,w,1);}for(let i=0;i<3000;i++){c.fillStyle='#00000008';c.fillRect(rand()*w,rand()*h,1,1);}},false);
  const brush=texture(256,128,(c,w,h)=>{c.fillStyle='#888';c.fillRect(0,0,w,h);for(let y=0;y<h;y++){c.strokeStyle=`rgba(255,255,255,${rand()*.12})`;c.beginPath();c.moveTo(0,y);c.lineTo(w,y+1);c.stroke();}},false);
  const studio=texture(512,256,(c,w,h)=>{const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#74897b');g.addColorStop(.5,'#1f2d24');g.addColorStop(1,'#101a14');c.fillStyle=g;c.fillRect(0,0,w,h);c.fillStyle='#eadac0';c.fillRect(45,24,120,68);c.fillStyle='#9cae9c';c.fillRect(355,38,65,110);});studio.mapping=THREE.EquirectangularReflectionMapping;
  const pmrem=new THREE.PMREMGenerator(renderer);environment=pmrem.fromEquirectangular(studio);scene.environment=environment.texture;pmrem.dispose();
  const ambient=new THREE.HemisphereLight(0xe2e9d8,0x111b14,1.42);scene.add(ambient);
  const key=new THREE.DirectionalLight(0xffdfb5,3.7);key.position.set(-3.5,9,5.5);key.castShadow=true;key.shadow.mapSize.set(2048,2048);Object.assign(key.shadow.camera,{left:-7,right:7,top:7,bottom:-7,near:1,far:25});key.shadow.bias=-.0002;key.shadow.normalBias=.018;key.shadow.radius=3;scene.add(key);
  const rim=new THREE.DirectionalLight(0xb4c7bf,1.45);rim.position.set(3,5,-6);scene.add(rim);
  const fill=new THREE.DirectionalLight(0xdce2d4,.48);fill.position.set(8,3,6);scene.add(fill);
  // A broad, soft desk-lamp pool directs attention without a postprocessing blur pass.
  const focusLamp=new THREE.SpotLight(0xffe1b5,24,24,.48,.88,2);
  focusLamp.position.set(-.8,7.2,4.5);scene.add(focusLamp,focusLamp.target);
  const material=(color,roughness=.7,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
  const pla=material(0x7d8e7c,.8),plaDark=material(0x465e50,.85),plaEdge=material(0xa5b09a,.78);
  pla.bumpMap=plaDark.bumpMap=plaEdge.bumpMap=layers;pla.bumpScale=plaDark.bumpScale=plaEdge.bumpScale=.012;
  const black=material(0x16201b,.86),rubber=material(0x152219,.96),steel=material(0xa7b2a4,.35,.86),gold=material(0xaf8b4e,.4,.85);
  steel.bumpMap=brush;steel.bumpScale=.003;
  const servoBlue=material(0x214b69,.63,.08),servoCap=material(0x132c3a,.78);
  const pcbBlack=material(0x20312a,.8),pcbPurple=material(0x514963,.77),chip=material(0x142019,.82),white=material(0xc8d2bd,.75),terminal=material(0x49794f,.74);
  const wireColors=[material(0x6a4a32,.92),material(0x9f4737,.9),material(0xbb884b,.88)];
  function mesh(g,m,parent,x=0,y=0,z=0){const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;}
  function box(w,h,d,m,parent,x=0,y=0,z=0){return mesh(new THREE.BoxGeometry(w,h,d),m,parent,x,y,z);}
  function cylinder(r,h,m,parent,x=0,y=0,z=0,n=20){return mesh(new THREE.CylinderGeometry(r,r,h,n),m,parent,x,y,z);}
  function tube(points,r,m,parent,n=40){return mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p))),n,r,6,false),m,parent);}
  function screw(parent,x,y,z,r=.045){cylinder(r,.025,steel,parent,x,y,z,16);box(r*1.2,.006,.009,black,parent,x,y+.016,z);}
  function textLabel(text,w,h,parent,x,y,z,color='#cbd5c2',bg=null){const t=texture(512,128,(c,cw,ch)=>{if(bg){c.fillStyle=bg;c.fillRect(0,0,cw,ch);}c.fillStyle=color;c.font='500 49px monospace';c.textAlign='center';c.textBaseline='middle';c.fillText(text,cw/2,ch/2);});const o=mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshStandardMaterial({map:t,transparent:!bg,roughness:.85,depthWrite:false}),parent,x,y,z);o.rotation.x=-Math.PI/2;o.castShadow=false;return o;}
  const floor=mesh(new THREE.PlaneGeometry(65,50),new THREE.MeshStandardMaterial({map:matTexture,color:0xb2bba9,roughness:.98,bumpMap:layers,bumpScale:.008}),scene,0,-.014,0);floor.rotation.x=-Math.PI/2;floor.castShadow=false;
  const robot=new THREE.Group();scene.add(robot);
  function plate(y,depth,mat){const s=new THREE.Shape();const points=[[-1.68,-.52],[-1.28,-.93],[1.28,-.93],[1.68,-.52],[1.68,.52],[1.28,.93],[-1.28,.93],[-1.68,.52]];points.forEach(([x,z],i)=>i?s.lineTo(x,z):s.moveTo(x,z));s.closePath();for(const [x,z]of[[-1.18,-.57],[0,-.61],[1.18,-.57],[-1.18,.57],[0,.61],[1.18,.57]]){const hole=new THREE.Path();hole.absarc(x,z,.10,0,Math.PI*2,true);s.holes.push(hole);}const g=new THREE.ExtrudeGeometry(s,{depth,bevelEnabled:true,bevelSegments:1,steps:1,bevelSize:.02,bevelThickness:.015,curveSegments:20});const o=mesh(g,mat,robot,0,y,0);o.rotation.x=-Math.PI/2;return o;}
  plate(.96,.09,plaDark);plate(1.21,.11,pla);
  for(const x of[-1.42,1.42])for(const z of[-.48,.48]){cylinder(.055,.22,steel,robot,x,1.10,z);screw(robot,x,1.35,z,.053);}
  box(1.3,.17,.54,black,robot,-.1,1.09,.03);textLabel('LiPo',.58,.14,robot,-.1,1.183,.03,'#a7b8a0','#242d29');
  box(.45,.13,.25,black,robot,1.17,1.38,.36);textLabel('5V',.24,.10,robot,1.17,1.452,.36);
  // ESP32 module sits above the plate on four brass spacers.
  const esp=new THREE.Group();esp.position.set(.02,1.42,.31);robot.add(esp);
  for(const x of[-.50,.50])for(const z of[-.25,.25])cylinder(.027,.09,gold,esp,x,-.055,z,12);
  box(1.16,.055,.66,pcbBlack,esp);box(.53,.08,.42,steel,esp,-.12,.064,0);box(.24,.045,.26,chip,esp,.29,.057,0);
  box(.16,.075,.28,steel,esp,-.56,.064,0);box(.09,.045,.16,black,esp,-.644,.06,0);
  for(let i=0;i<16;i++)for(const z of[-.29,.29]){box(.047,.08,.075,black,esp,-.48+i*.064,.06,z);cylinder(.012,.12,gold,esp,-.48+i*.064,.09,z,8);}
  for(let i=0;i<5;i++){box(.017,.006,.14, gold,esp,.43+i*.025,.093,(i%2?-.05:.05));box(.037,.006,.012,gold,esp,.43+i*.025,.093,(i%2?.02:-.02));}
  textLabel('ESP32',.40,.105,esp,-.13,.109,.01,'#4b5e50');textLabel('EN',.075,.05,esp,-.35,.034,-.22);textLabel('21 / 22',.22,.055,esp,.16,.034,.21);
  const driverBoards=[];
  for(const [index,x]of[-.74,.73].entries()){
    const b=new THREE.Group();b.position.set(x,1.405,-.43);robot.add(b);driverBoards.push(b);
    box(1.20,.045,.67,pcbPurple,b);
    for(const sx of[-.54,.54])for(const z of[-.27,.27]){cylinder(.022,.07,gold,b,sx,-.045,z,10);screw(b,sx,.038,z,.028);}
    box(.28,.055,.28,chip,b,0,.05,.045);
    for(let pin=0;pin<8;pin++){box(.012,.012,.055,steel,b,-.115+pin*.033,.047,-.125);box(.012,.012,.055,steel,b,-.115+pin*.033,.047,.215);}
    for(let j=0;j<16;j++){const px=-.49+j*.065;box(.044,.075,.15,black,b,px,.059,-.22);for(let row=0;row<3;row++)cylinder(.008,.105,gold,b,px,.10,-.272+row*.052,6);}
    box(.20,.13,.17,terminal,b,-.43,.08,.19);for(let j=0;j<2;j++)screw(b,-.48+j*.10,.157,.19,.025);
    textLabel('PCA9685',.58,.11,b,.01,.033,.25);textLabel(index?'0x60':'0x40',.27,.07,b,.36,.035,.03);
    for(let j=0;j<4;j++)box(.042,.025,.025,white,b,.29+j*.055,.04,-.025);
  }
  // Short I²C/rail loops join physical board headers rather than floating lines.
  for(const [i,c]of[wireColors[0],wireColors[2]].entries())tube([[.24+i*.045,1.51,.58],[.35+i*.05,1.70,.32],[-.02+i*.05,1.69,-.26],[-.34+i*.04,1.49,-.32]],.014,c,robot,35);
  for(let i=0;i<2;i++)tube([[-.15+i*.05,1.47,-.35],[.08+i*.03,1.65,-.18],[.40+i*.04,1.57,-.34]],.014,wireColors[i?2:0],robot,28);
  for(let i=0;i<2;i++)tube([[.7,1.16,.03],[1.0,1.2,.18],[1.12+i*.06,1.47,.30]],.022,wireColors[i?1:0],robot,32);
  textLabel('HEXA',.52,.15,robot,-1.08,1.337,.27,'#cad1bf');
  function servo(parent){const g=new THREE.Group();parent.add(g);box(.32,.28,.245,servoBlue,g,0,-.05,0);box(.35,.048,.27,servoCap,g,0,.11,0);box(.49,.038,.115,servoBlue,g,0,.066,0);cylinder(.067,.08,black,g,0,.17,-.045,16);cylinder(.048,.095,gold,g,0,.18,-.045,14);for(const x of[-.207,.207]){const s=cylinder(.027,.016,steel,g,x,.094,0,12);s.rotation.z=.02;}textLabel('MG90S',.22,.063,g,0,.139,.072,'#b4c5c8');return g;}
  function link(parent,width=.16){const g=new THREE.Group();parent.add(g);box(width*.32,1,.085,plaEdge,g,-width*.36,.5,0);box(width*.32,1,.085,plaEdge,g,width*.36,.5,0);for(const y of[0,1]){const end=cylinder(width*.67,.09,plaDark,g,0,y,0,18);end.rotation.x=Math.PI/2;const bolt=cylinder(.038,.105,steel,g,0,y,0,12);bolt.rotation.x=Math.PI/2;}box(width,.07,.10,pla,g,0,.26,0);box(width,.07,.10,pla,g,0,.74,0);return g;}
  const legParts=hipLocations.map(([hx,hz],i)=>{
    const group=new THREE.Group();robot.add(group);const hipServo=servo(group);hipServo.position.set(hx,1.17,hz);
    const coxaLink=link(group,.23),upperLink=link(group,.18),lowerLink=link(group,.145);
    const upperServo=servo(group),lowerServo=servo(group);
    const foot=mesh(new THREE.SphereGeometry(.10,16,10),rubber,group);foot.scale.set(1,.60,1);
    const cableGroup=new THREE.Group();upperLink.add(cableGroup);for(let n=0;n<3;n++)tube([[-.08+n*.023,.12,.075],[-.09+n*.025,.40,.09],[-.07+n*.023,.85,.075]],.009,wireColors[n],cableGroup,18);
    const board=driverBoards[i<3?0:1],sx=i<3?-.74:.73;
    for(let n=0;n<3;n++)tube([[sx+(i%3-1)*.15+n*.025,1.51,-.64],[sx+(i%3-1)*.15,1.62,-.85],[hx*.86,1.39,hz*.95],[hx,1.13,hz]],.013,wireColors[n],robot,34);
    return{hipServo,coxaLink,upperLink,lowerLink,upperServo,lowerServo,foot};
  });
  const Y=new THREE.Vector3(0,1,0),v1=new THREE.Vector3(),v2=new THREE.Vector3();
  function poseLink(group,from,to){group.position.fromArray(from);v1.fromArray(to).sub(v2.fromArray(from));group.scale.set(1,v1.length(),1);group.quaternion.setFromUnitVectors(Y,v1.normalize());}
  const look=new THREE.Vector3(),projection=new THREE.Vector3();
  function applyState(state){
    robot.position.set(state.bodyX,state.bob,0);
    state.legs.forEach((leg,i)=>{const part=legParts[i];poseLink(part.coxaLink,leg.hip,leg.coxa);poseLink(part.upperLink,leg.coxa,leg.knee);poseLink(part.lowerLink,leg.knee,leg.foot);part.upperServo.position.fromArray(leg.coxa);part.lowerServo.position.fromArray(leg.knee);v1.fromArray(leg.normal);part.upperServo.quaternion.setFromUnitVectors(Y,v1);part.lowerServo.quaternion.copy(part.upperServo.quaternion);part.foot.position.fromArray(leg.foot);});
    const shot=reducedMotion?sampleProjectState(0,camera.aspect):state;
    const framedShot=framing==='centered'?sampleCenteredProjectShot(shot.progress,camera.aspect):shot;
    camera.position.fromArray(framedShot.camera);look.fromArray(framedShot.target);camera.lookAt(look);camera.updateMatrixWorld();
    focusLamp.target.position.set(state.focusTarget[0]+state.bodyX,state.focusTarget[1]+state.bob,state.focusTarget[2]);
    focusLamp.position.x=state.bodyX-.8;
    const inspection=smooth(.27,.44,state.progress)*(1-state.reveal);
    focusLamp.intensity=14+inspection*16+state.reveal*9;
    focusLamp.angle=.48+state.reveal*.24;
    ambient.intensity=1.42-state.reveal*.10;
    rim.intensity=1.45+state.reveal*.45;
    if(state.phase!==lastPhase){lastPhase=state.phase;onPhase?.(state.phase,state.progress);}
    if(onOverlay){
      const definitions={controller:[{id:'esp32',point:[.02,1.55,.31],title:'ESP32',detail:'GPIO 21 / 22 · I²C'}],driver:[{id:'pwm',point:[.05,1.56,-.43],title:'DUAL PCA9685',detail:'0x40 + 0x60 · 50 Hz'}],actuator:[{id:'servo',point:state.legs[5].coxa,title:'MG90S',detail:'3 joints per leg'}]};
      const labels=(definitions[state.phase]||[]).map(d=>{projection.fromArray(d.point);projection.x+=state.bodyX;projection.y+=state.bob;projection.project(camera);return{id:d.id,title:d.title,detail:d.detail,x:(projection.x+1)/2,y:(1-projection.y)/2,visible:projection.z>-1&&projection.z<1&&Math.abs(projection.x)<.95&&Math.abs(projection.y)<.95};});onOverlay(labels);
    }
  }
  function invalidate(){settle=28;if(!frame&&!disposed&&!suspended&&visible&&!document.hidden)frame=requestAnimationFrame(tick);}
  function setProgress(value){if(disposed)return;const next=clamp(value);if(Math.abs(next-goal)<.00001)return;goal=next;invalidate();}
  function setSuspended(value){suspended=Boolean(value);if(suspended){cancelAnimationFrame(frame);frame=0;previous=0;}else invalidate();}
  function resize(){const w=Math.max(1,container.clientWidth),h=Math.max(1,container.clientHeight);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();invalidate();}
  function tick(now){frame=0;if(disposed||suspended||!visible||document.hidden)return;const dt=previous?Math.min((now-previous)/1000,.05):.016;previous=now;progress=reducedMotion?goal:THREE.MathUtils.lerp(progress,goal,1-Math.exp(-dt*9));if(Math.abs(goal-progress)<.00005)progress=goal;applyState(sampleProjectState(progress,camera.aspect));try{renderer.render(scene,camera);}catch{contextLost();return;}if(!ready){ready=true;onReady?.({webgl:true});}settle--;if(progress!==goal||settle>0)frame=requestAnimationFrame(tick);}
  resizeObserver=new ResizeObserver(resize);resizeObserver.observe(container);
  intersectionObserver=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(visible)invalidate();else{cancelAnimationFrame(frame);frame=0;previous=0;}},{rootMargin:'100px'});intersectionObserver.observe(container);
  function visibilityChange(){if(document.hidden){cancelAnimationFrame(frame);frame=0;previous=0;}else invalidate();}
  function contextLost(){if(disposed)return;dispose();onReady?.({webgl:false});}
  document.addEventListener('visibilitychange',visibilityChange);canvas.addEventListener('webglcontextlost',contextLost,{once:true});
  function dispose(){if(disposed)return;disposed=true;cancelAnimationFrame(frame);resizeObserver?.disconnect();intersectionObserver?.disconnect();document.removeEventListener('visibilitychange',visibilityChange);canvas.removeEventListener('webglcontextlost',contextLost);onOverlay?.([]);const geometries=new Set(),materials=new Set();scene.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.material)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>materials.add(m));});geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());environment?.dispose();renderer.dispose();try{renderer.forceContextLoss();}catch{}canvas.remove();}
  resize();invalidate();return{setProgress,setSuspended,dispose};
}
