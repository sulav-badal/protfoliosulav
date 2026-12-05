import * as THREE from './assets/three.module.min.js';

const TAU=Math.PI*2, DEGREES=180/Math.PI;
const finite=(value,fallback=0)=>Number.isFinite(Number(value))?Number(value):fallback;
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));

/** An illustrative, bounded feedback model. These are not measured robot results. */
export function createBalanceSimulation(){
  let angle=0,velocity=0,position=0,speed=0,correction=0,time=0,quiet=1.1,fallen=false,settled=true;
  let fallDirection=1;
  function getState(){return{
    angle:angle*DEGREES,velocity:velocity*DEGREES,correction,
    position,speed,wheelRotation:-position/.49,time,settled,fallen
  };}
  function reset(){angle=velocity=position=speed=correction=time=0;quiet=1.1;fallen=false;settled=true;fallDirection=1;return getState();}
  function nudge(amount){
    if(fallen)return getState();
    const force=clamp(finite(amount),-1,1);
    if(Math.abs(force)<.0001)return getState();
    angle=clamp(angle+force*.035,-.9,.9);
    velocity=clamp(velocity+force*1.90,-5,5);
    quiet=0;settled=false;
    if(Math.abs(angle)>.72){fallen=true;fallDirection=Math.sign(angle)||1;}
    return getState();
  }
  function advance(dt){
    if(settled){time+=dt;return;}
    if(fallen){
      const target=fallDirection*1.47;
      const acceleration=(target-angle)*19-velocity*7.4;
      velocity=clamp(velocity+acceleration*dt,-4,4);
      angle=clamp(angle+velocity*dt,-1.49,1.49);
      speed*=Math.exp(-dt*4.2);position=clamp(position+speed*dt,-1.35,1.35);correction=0;
    }else{
      // Gravity destabilizes the pendulum; a saturated PD correction opposes it.
      const command=clamp(35*angle+7.25*velocity,-10.5,10.5);
      const acceleration=12*Math.sin(angle)-command-.25*velocity;
      velocity=clamp(velocity+acceleration*dt,-5,5);
      angle=clamp(angle+velocity*dt,-1.49,1.49);
      correction=command/10.5;
      // The wheels roll under the lean, then return softly toward their starting point.
      const desiredSpeed=clamp(angle*1.65+velocity*.18-position*.85,-1.1,1.1);
      speed+=(desiredSpeed-speed)*(1-Math.exp(-dt*7));
      position=clamp(position+speed*dt,-1.35,1.35);
      if(Math.abs(angle)>.72){fallen=true;fallDirection=Math.sign(angle)||Math.sign(velocity)||1;quiet=0;}
    }
    const angularError=fallen?Math.abs(angle-fallDirection*1.47):Math.abs(angle);
    if(angularError<.0028&&Math.abs(velocity)<.009&&Math.abs(speed)<.007&&(fallen||Math.abs(position)<.008))quiet+=dt;else quiet=0;
    if(quiet>1.0){settled=true;velocity=speed=correction=0;angle=fallen?fallDirection*1.47:0;if(!fallen)position=0;}
    time+=dt;
  }
  function step(delta){
    // Fixed-size substeps keep pointer bursts and slow frames numerically consistent.
    const duration=clamp(finite(delta),0,.25),steps=Math.max(1,Math.ceil(duration/(1/240))),dt=duration/steps;
    for(let n=0;n<steps;n++)advance(dt);
    return getState();
  }
  return{nudge,reset,step,getState};
}

/** A tactile reconstruction for a visitor-initiated balance challenge. */
export function initBalanceLab(container,{reducedMotion=false,onReady,onUpdate,onSound}={}){
  const simulation=createBalanceSimulation();
  let renderer,scene,camera,robot,body,wheelGroups=[],environment,fallbackImage;
  let disposed=false,suspended=false,visible=true,frame=0,previous=0,lastUpdate=-1,settleFrames=45,ready=false;
  let resizeObserver,intersectionObserver,drag=null,dragging=false;
  const textures=new Set(),materials=new Set(),geometries=new Set();
  const documentHidden=()=>typeof document!=='undefined'&&document.hidden;
  let canvas;
  const active=()=>!disposed&&!suspended&&visible&&!documentHidden();
  function emit(state,force=false){
    if(force||state.time-lastUpdate>=1/30){
      lastUpdate=state.time;onUpdate?.(state);
      onSound?.({kind:'motor',intensity:state.fallen?0:clamp(Math.abs(state.correction)*.7+Math.abs(state.speed)*.55,0,1)});
    }
  }
  function fallback(){
    fallbackImage=document.createElement('img');fallbackImage.src=new URL('./assets/balance-study.svg',import.meta.url).href;
    fallbackImage.alt='Illustrative two-wheel balancing robot with controller, sensor, and motor driver';
    fallbackImage.className='balance-fallback-image';fallbackImage.style.cssText='display:block;width:100%;height:100%;object-fit:contain;pointer-events:none';container.append(fallbackImage);
    onReady?.({webgl:false});ready=true;
  }
  try{
    renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'});
  }catch{fallback();}
  if(renderer){
    canvas=renderer.domElement;canvas.className='balance-webgl';canvas.setAttribute('aria-hidden','true');
    canvas.style.cssText='display:block;width:100%;height:100%;touch-action:pan-y;cursor:grab';container.append(canvas);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.6));renderer.setClearColor(0x101a14,0);
    renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
    renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
    scene=new THREE.Scene();scene.fog=new THREE.FogExp2(0x101a14,.021);
    camera=new THREE.PerspectiveCamera(36,1,.04,60);
    let seed=603;
    const random=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};
    function texture(width,height,paint,color=true){
      const c=document.createElement('canvas');c.width=width;c.height=height;paint(c.getContext('2d'),width,height);
      const t=new THREE.CanvasTexture(c);if(color)t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;textures.add(t);return t;
    }
    const grain=texture(256,256,(ctx,w,h)=>{
      ctx.fillStyle='#888';ctx.fillRect(0,0,w,h);
      for(let n=0;n<8500;n++){const c=90+Math.floor(random()*75);ctx.fillStyle=`rgb(${c},${c},${c})`;ctx.fillRect(random()*w,random()*h,1,1);}
    },false);grain.repeat.set(4,4);
    const floorTexture=texture(512,512,(ctx,w,h)=>{
      ctx.fillStyle='#243229';ctx.fillRect(0,0,w,h);
      for(let n=0;n<12000;n++){ctx.fillStyle=`rgba(165,177,148,${.02+random()*.07})`;ctx.fillRect(random()*w,random()*h,1,1);}
      ctx.strokeStyle='#8d9b7c13';ctx.lineWidth=.6;
      for(let n=0;n<17;n++){const v=n*w/16;ctx.beginPath();ctx.moveTo(v,0);ctx.lineTo(v,h);ctx.moveTo(0,v);ctx.lineTo(w,v);ctx.stroke();}
      for(let n=0;n<120;n++){const x=random()*w,y=random()*h;ctx.strokeStyle='#b6bca414';ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+random()*70,y+random()*5);ctx.stroke();}
    });floorTexture.repeat.set(4,4);
    const studio=texture(512,256,(ctx,w,h)=>{
      const g=ctx.createLinearGradient(0,0,0,h);g.addColorStop(0,'#7c8e7f');g.addColorStop(.5,'#25342a');g.addColorStop(1,'#101a14');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
      ctx.fillStyle='#f0dfbd';ctx.fillRect(35,25,140,70);ctx.fillStyle='#a8b7a2';ctx.fillRect(360,60,80,80);
    });studio.mapping=THREE.EquirectangularReflectionMapping;
    const pmrem=new THREE.PMREMGenerator(renderer);environment=pmrem.fromEquirectangular(studio);scene.environment=environment.texture;pmrem.dispose();
    scene.add(new THREE.HemisphereLight(0xdfe6d5,0x122017,1.4));
    const key=new THREE.DirectionalLight(0xffdfad,4.5);key.position.set(-3.4,7.0,5.4);key.castShadow=true;key.shadow.mapSize.set(1536,1536);
    Object.assign(key.shadow.camera,{left:-4.5,right:5.5,top:5,bottom:-4,near:.5,far:20});key.shadow.bias=-.00025;key.shadow.normalBias=.018;key.shadow.radius=3;scene.add(key);
    const rim=new THREE.DirectionalLight(0xb2ccbf,1.6);rim.position.set(3.5,4,-5);scene.add(rim);
    const front=new THREE.DirectionalLight(0xd7d8bd,.65);front.position.set(7,2,5);scene.add(front);
    const material=(color,roughness=.75,metalness=0)=>{const m=new THREE.MeshStandardMaterial({color,roughness,metalness});materials.add(m);return m;};
    const rubber=material(0x17211b,.96),black=material(0x142019,.86),steel=material(0xa8b2a5,.37,.87),brass=material(0xad8750,.42,.83);
    const frameMat=material(0x718575,.82),edgeMat=material(0x354f41,.88),white=material(0xbac2ad,.75),pcb=material(0x275d4a,.8),arduinoBlue=material(0x24576a,.72),chip=material(0x152119,.83);
    const red=material(0x954836,.9),brown=material(0x5a4633,.94),cream=material(0xbbad73,.9),yellow=material(0x9e854e,.8),motorSteel=material(0x828e82,.49,.70);
    for(const m of[rubber,frameMat,edgeMat,red,brown,cream]){m.bumpMap=grain;m.bumpScale=.008;}
    function mesh(g,m,parent,x=0,y=0,z=0){geometries.add(g);const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;}
    const box=(w,h,d,m,parent,x=0,y=0,z=0)=>mesh(new THREE.BoxGeometry(w,h,d),m,parent,x,y,z);
    const cylinder=(r,h,m,parent,x=0,y=0,z=0,segments=24)=>mesh(new THREE.CylinderGeometry(r,r,h,segments),m,parent,x,y,z);
    const tube=(points,r,m,parent,segments=35)=>mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p))),segments,r,7,false),m,parent);
    function screw(parent,x,y,z,r=.028){cylinder(r,.022,steel,parent,x,y,z,14);box(r*1.3,.006,.009,black,parent,x,y+.015,z);}
    function label(text,w,h,parent,x,y,z,color='#c4cfba',background=null){
      const t=texture(512,128,(ctx,cw,ch)=>{if(background){ctx.fillStyle=background;ctx.fillRect(0,0,cw,ch);}ctx.fillStyle=color;ctx.font='500 48px monospace';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,cw/2,ch/2);});
      const m=new THREE.MeshStandardMaterial({map:t,transparent:!background,roughness:.85,depthWrite:false});materials.add(m);
      const o=mesh(new THREE.PlaneGeometry(w,h),m,parent,x,y,z);o.rotation.x=-Math.PI/2;o.castShadow=false;return o;
    }
    const floorMat=material(0xacb5a1,.98);floorMat.map=floorTexture;floorMat.bumpMap=grain;floorMat.bumpScale=.009;
    const floor=mesh(new THREE.PlaneGeometry(40,32),floorMat,scene,0,-.012,0);floor.rotation.x=-Math.PI/2;floor.castShadow=false;
    robot=new THREE.Group();scene.add(robot);
    body=new THREE.Group();body.position.y=.49;robot.add(body);
    // Two broad, treaded rubber wheels share a physical axle.
    for(const side of[-1,1]){
      const wheel=new THREE.Group();wheel.position.set(0,.49,side*.71);robot.add(wheel);wheelGroups.push(wheel);
      mesh(new THREE.TorusGeometry(.382,.108,12,52),rubber,wheel);
      const inset=cylinder(.345,.19,black,wheel,0,0,0,48);inset.rotation.x=Math.PI/2;
      for(let spoke=0;spoke<6;spoke++){
        const g=new THREE.Group();g.rotation.z=spoke/6*TAU;wheel.add(g);box(.075,.50,.035,white,g,0,.04,side*.112);
      }
      const hub=cylinder(.126,.25,white,wheel,0,0,0,36);hub.rotation.x=Math.PI/2;
      const nut=cylinder(.052,.275,brass,wheel,0,0,0,6);nut.rotation.x=Math.PI/2;
      for(let tread=0;tread<44;tread++){
        const a=tread/44*TAU;const o=box(.063,.028,.17,rubber,wheel,Math.sin(a)*.485,Math.cos(a)*.485,0);o.rotation.z=-a;
      }
    }
    const axle=cylinder(.034,1.35,steel,body,0,0,0,16);axle.rotation.x=Math.PI/2;
    // DC gear motors and brackets, below two open structural decks.
    for(const side of[-1,1]){
      const motor=cylinder(.13,.31,motorSteel,body,0,.04,side*.34,32);motor.rotation.x=Math.PI/2;
      box(.25,.25,.22,yellow,body,0,.04,side*.53);
      box(.34,.04,.18,steel,body,0,-.105,side*.43);screw(body,-.11,-.077,side*.43);screw(body,.11,-.077,side*.43);
    }
    box(.79,.09,1.02,frameMat,body,0,.22,0);box(.78,.075,.96,frameMat,body,0,1.08,0);
    for(const x of[-.28,.28])for(const z of[-.41,.41]){
      cylinder(.033,.82,steel,body,x,.65,z,16);cylinder(.057,.06,brass,body,x,.28,z,18);screw(body,x,1.13,z,.035);
    }
    box(.33,.56,.56,black,body,-.08,.58,.03);box(.35,.035,.59,edgeMat,body,-.08,.87,.03);
    // Lower motor-driver board with separate logic and motor connections.
    const driver=new THREE.Group();driver.position.set(.15,.31,-.23);body.add(driver);
    box(.41,.038,.34,pcb,driver);box(.17,.045,.15,chip,driver,.02,.04,0);
    for(let i=0;i<8;i++)for(const z of[-.12,.12]){box(.028,.052,.045,black,driver,-.14+i*.04,.05,z);cylinder(.007,.072,brass,driver,-.14+i*.04,.071,z,6);}
    for(let i=0;i<4;i++){box(.013,.012,.027,steel,driver,-.04+i*.037,.049,-.09);box(.013,.012,.027,steel,driver,-.04+i*.037,.049,.09);}
    label('TB6612',.30,.075,driver,0,.025,.19);
    // Arduino-style controller, metal USB socket, headers, crystal, and ATmega.
    const control=new THREE.Group();control.position.set(0,1.17,0);body.add(control);
    box(.78,.042,.65,arduinoBlue,control);box(.28,.045,.22,chip,control,.03,.045,0);
    for(let n=0;n<10;n++)for(const side of[-1,1]){box(.043,.083,.062,black,control,-.30+n*.066,.065,side*.274);cylinder(.009,.063,brass,control,-.30+n*.066,.111,side*.274,6);}
    box(.16,.14,.20,steel,control,-.36,.085,.10);box(.026,.09,.14,black,control,-.448,.084,.10);
    box(.14,.12,.15,black,control,-.33,.073,-.17);const crystal=cylinder(.034,.08,steel,control,.19,.057,.08,16);crystal.rotation.z=Math.PI/2;
    for(let n=0;n<8;n++)for(const z of[-.12,.12])box(.014,.012,.04,steel,control,-.095+n*.036,.047,z);
    label('ARDUINO',.44,.10,control,.02,.024,.18,'#c5d4c4');
    // Small IMU board is rigidly mounted with the controller.
    const imu=new THREE.Group();imu.position.set(.19,1.30,-.14);body.add(imu);
    box(.24,.025,.20,pcb,imu);box(.08,.036,.08,chip,imu,0,.029,0);
    for(let n=0;n<4;n++){cylinder(.008,.055,brass,imu,-.075+n*.048,.042,.075,6);box(.021,.025,.028,black,imu,-.075+n*.048,.018,.075);}
    label('IMU',.13,.06,imu,0,.018,-.08);
    // Front ultrasonic module: two recessed metal transducers with dark mesh faces.
    const sensor=new THREE.Group();sensor.position.set(.26,1.49,0);body.add(sensor);
    box(.045,.32,.68,pcb,sensor);
    for(const side of[-1,1]){
      const can=cylinder(.125,.115,steel,sensor,.071,.01,side*.19,36);can.rotation.z=Math.PI/2;
      const face=mesh(new THREE.CircleGeometry(.103,32),black,sensor,.132,.01,side*.19);face.rotation.y=Math.PI/2;
      const rimMesh=mesh(new THREE.TorusGeometry(.109,.009,7,36),steel,sensor,.134,.01,side*.19);rimMesh.rotation.y=Math.PI/2;
      for(let row=-3;row<=3;row++){
        const width=Math.sqrt(Math.max(0,.095*.095-(row*.023)**2))*2;
        box(.004,.005,width,motorSteel,sensor,.134,.01+row*.023,side*.19);
      }
    }
    for(const z of[-.26,.26]){const support=cylinder(.023,.32,steel,body,.25,1.28,z,12);screw(body,.25,1.455,z,.027);}
    // Real insulated harnesses, held near the frame rather than floating signal lines.
    for(let n=0;n<4;n++)tube([[.12+n*.035,1.34,-.065],[.28+n*.027,1.40,.06],[.30+n*.021,1.24,.22],[.14+n*.034,1.29,.275]],.009,[cream,brown,red,cream][n],body,28);
    for(let n=0;n<3;n++)tube([[-.18+n*.04,1.28,-.27],[-.40-n*.012,1.13,-.23],[-.41-n*.012,.60,-.27],[.05+n*.05,.38,-.34]],.011,[brown,red,cream][n],body,40);
    for(const side of[-1,1])for(let n=0;n<2;n++)tube([[.26+n*.036,.36,-.18],[.38+n*.025,.29,side*.20],[.25+n*.022,.08,side*.40]],.015,n?red:brown,body,30);
    for(let n=0;n<2;n++)tube([[.10+n*.045,.88,.24],[.29+n*.02,.76,.35],[.32+n*.025,.43,.26],[.19+n*.035,.36,-.17]],.017,n?red:brown,body,34);
    function resize(){
      const w=Math.max(1,container.clientWidth),h=Math.max(1,container.clientHeight);renderer.setSize(w,h,false);camera.aspect=w/h;
      const portrait=clamp((1.10-camera.aspect)/.60,0,1);
      camera.position.set(3.7+portrait*1.5,2.6+portrait*.9,4.9+portrait*1.8);camera.lookAt(0,1.13,0);camera.updateProjectionMatrix();invalidate();
    }
    resizeObserver=new ResizeObserver(resize);resizeObserver.observe(container);resize();
    function pointerDown(event){if(!event.isPrimary||event.button>0)return;drag={id:event.pointerId,x:event.clientX,y:event.clientY,lastX:event.clientX};dragging=false;}
    function pointerMove(event){
      if(!drag||drag.id!==event.pointerId)return;
      const dx=event.clientX-drag.x,dy=event.clientY-drag.y;
      if(!dragging){if(Math.abs(dy)>Math.abs(dx)&&Math.abs(dy)>8){drag=null;return;}if(Math.abs(dx)<7)return;dragging=true;canvas.style.cursor='grabbing';try{canvas.setPointerCapture(event.pointerId);}catch{}}
      const impulse=clamp((event.clientX-drag.lastX)/Math.max(240,container.clientWidth)*3.3,-.40,.40);drag.lastX=event.clientX;
      if(Math.abs(impulse)>.001){event.preventDefault();nudge(impulse);}
    }
    function pointerEnd(event){if(drag?.id!==event.pointerId)return;drag=null;dragging=false;canvas.style.cursor='grab';try{canvas.releasePointerCapture(event.pointerId);}catch{}}
    canvas.addEventListener('pointerdown',pointerDown);canvas.addEventListener('pointermove',pointerMove,{passive:false});canvas.addEventListener('pointerup',pointerEnd);canvas.addEventListener('pointercancel',pointerEnd);
    canvas._balanceRemovePointers=()=>{canvas.removeEventListener('pointerdown',pointerDown);canvas.removeEventListener('pointermove',pointerMove);canvas.removeEventListener('pointerup',pointerEnd);canvas.removeEventListener('pointercancel',pointerEnd);};
    canvas.addEventListener('webglcontextlost',contextLost,{once:true});
  }
  function invalidate(){settleFrames=Math.max(settleFrames,2);if(active()&&!frame)frame=requestAnimationFrame(tick);}
  function nudge(amount){if(disposed)return;const state=simulation.nudge(amount);emit(state,true);settleFrames=35;invalidate();}
  function reset(){if(disposed)return;const state=simulation.reset();lastUpdate=-1;emit(state,true);settleFrames=35;invalidate();}
  function setSuspended(value){
    if(disposed)return;suspended=Boolean(value);
    if(suspended){cancelAnimationFrame(frame);frame=0;previous=0;drag=null;dragging=false;onSound?.({kind:'motor',intensity:0});}
    else invalidate();
  }
  function tick(now){
    frame=0;if(!active())return;
    const dt=previous?Math.min((now-previous)/1000,.05):1/60;previous=now;
    const state=simulation.step(dt);emit(state);
    if(renderer){
      robot.position.x=state.position;body.rotation.z=-state.angle/DEGREES;
      wheelGroups.forEach(wheel=>wheel.rotation.z=state.wheelRotation);
      try{renderer.render(scene,camera);}catch{contextLost();return;}
      if(!ready&&renderer){ready=true;onReady?.({webgl:true});}
    }
    settleFrames--;
    if(!state.settled||settleFrames>0)frame=requestAnimationFrame(tick);else{previous=0;emit(state,true);onSound?.({kind:'motor',intensity:0});}
  }
  function visibility(){if(documentHidden()){cancelAnimationFrame(frame);frame=0;previous=0;onSound?.({kind:'motor',intensity:0});}else invalidate();}
  function releaseRenderer(){
    if(!renderer)return;
    canvas?._balanceRemovePointers?.();canvas?.removeEventListener('webglcontextlost',contextLost);resizeObserver?.disconnect();
    geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());environment?.dispose();renderer.dispose();try{renderer.forceContextLoss();}catch{}canvas?.remove();renderer=null;
  }
  function contextLost(){if(disposed)return;releaseRenderer();fallback();invalidate();}
  function dispose(){
    if(disposed)return;disposed=true;cancelAnimationFrame(frame);frame=0;
    resizeObserver?.disconnect();intersectionObserver?.disconnect();document.removeEventListener('visibilitychange',visibility);
    releaseRenderer();fallbackImage?.remove();onSound?.({kind:'motor',intensity:0});
  }
  intersectionObserver=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(visible)invalidate();else{cancelAnimationFrame(frame);frame=0;previous=0;onSound?.({kind:'motor',intensity:0});}},{rootMargin:'60px'});intersectionObserver.observe(container);
  document.addEventListener('visibilitychange',visibility);
  // Reduced motion has no automatic movement; only the requested disturbance animates.
  if(reducedMotion)settleFrames=1;
  emit(simulation.getState(),true);invalidate();
  return{nudge,reset,setSuspended,dispose};
}
