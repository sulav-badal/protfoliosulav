import * as THREE from './assets/three.module.min.js';

const clamp01 = value => Math.max(0, Math.min(1, Number.isFinite(Number(value)) ? Number(value) : 0));
const smooth = (a, b, value) => { const t = clamp01((value - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
// The cable rests on the bench, curls over its front edge, then hangs under its own weight.
const outgoingPoints = [[1.55,.72,.06],[3.25,.38,.75],[5.2,.24,1.25],[6.15,.23,1.91],[6.72,.08,2.35],[7.04,-1.6,2.76],[7.0,-4.7,2.93],[6.77,-9,2.85],[6.7,-16,2.78],[6.78,-25,2.71],[6.72,-36,2.69],[6.82,-49,2.64]];
const outgoingCurve = new THREE.CatmullRomCurve3(outgoingPoints.map(p => new THREE.Vector3(...p)), false, 'centripetal');

/** The same deterministic poses drive rendering and continuity checks. */
export function sampleConnectionState(progress, aspect = 1.6) {
  const p = clamp01(progress);
  const safeAspect = Math.max(.25, Number.isFinite(Number(aspect)) ? Number(aspect) : 1.6);
  const portrait = 1 - smooth(.65, 1.1, safeAspect);
  const align = smooth(.12, .27, p);
  const approach = smooth(.17, .33, p);
  const withdraw = smooth(.58, .69, p);
  const flow = smooth(.41, .58, p);
  const current = smooth(.67, 1, p);
  const contact = [-.06, .815, .13];
  const tip = mix([4.8, 7.9, -2.3], contact, approach);
  const tipPosition = mix(tip, [5.6, 8.4, -3.7], withdraw);
  const feedIn = smooth(.32, .43, p), feedOut = smooth(.57, .65, p);
  const feedPosition = mix(mix([-4.6,2.3,-2.1],[0,0,0],feedIn),[-4.6,2.6,-2.1],feedOut);
  const heroTarget = mix([-3.25,.65,.1],[-.05,3.05,.1],portrait);
  const heroOffset = mix([8.4,6.2,11.9],[5.5,5.5,10.3],portrait);
  const heroPosition = heroTarget.map((v,i)=>v+heroOffset[i]);
  const closeTarget = mix([-.48,.75,.04],[.03,.22,.0],portrait);
  const closeOffset = mix([3.25,3.1,4.5],[3.1,3.9,6.0],portrait);
  const closePosition = closeTarget.map((v,i)=>v+closeOffset[i]);
  const dolly = smooth(.12,.35,p);
  let target = mix(heroTarget,closeTarget,dolly);
  let camera = mix(heroPosition,closePosition,dolly);
  if (current > 0) {
    const wirePoint = outgoingCurve.getPoint(smooth(.67,.94,p) * .65);
    wirePoint.x -= .35;
    const rideTarget = [wirePoint.x,wirePoint.y,wirePoint.z];
    const rideOffset = mix([2.8,3.3,5.0],[2.1,4.9,7.2],portrait);
    const ridePosition = rideTarget.map((v,i)=>v+rideOffset[i]);
    const takeOff = smooth(.67,.76,p);
    target = mix(closeTarget,rideTarget,takeOff);
    camera = mix(closePosition,ridePosition,takeOff);
    // Pull back as the bench falls above us. The hanging leg finishes at 80% of any viewport.
    // With a near-level camera, gravity remains vertical instead of becoming a diagonal route.
    const hangingOffset = [2,.45,42];
    const distance = Math.hypot(...hangingOffset);
    const halfWidth = Math.tan(39*Math.PI/360)*distance*safeAspect;
    const rightLength = Math.hypot(hangingOffset[0],hangingOffset[2]);
    const hangingTarget = [6.39-halfWidth*.60*hangingOffset[2]/rightLength,-20,2.75+halfWidth*.60*hangingOffset[0]/rightLength];
    const hangingCamera = hangingTarget.map((v,i)=>v+hangingOffset[i]);
    const revealHang = smooth(.81,1,p);
    target = mix(target,hangingTarget,revealHang);
    camera = mix(camera,hangingCamera,revealHang);
  }
  return {
    progress:p, phase:p<.17?'ready':p<.42?'contact':p<.67?'flow':'current',
    align, approach, withdraw, flow, current,
    tipPosition, feedPosition, camera, target,
    ironVisible:p>.125&&p<.71, feedVisible:p>.29&&p<.67,
    smoke:smooth(.38,.45,p)*(1-smooth(.56,.67,p))
  };
}

/** One tactile wire connection, assembled by scrolling through its making. */
export function initConnectionStory(container, { reducedMotion = false, onReady, onPhase, initialProgress = 0 } = {}) {
  let renderer, disposed=false, suspended=false, visible=true, frame=0, priorTime=0, ready=false;
  let goal=clamp01(initialProgress), progress=clamp01(initialProgress), settle=80, lastPhase='', time=0;
  let resizeObserver, intersectionObserver, environment;
  const textures=new Set();
  const scene=new THREE.Scene();
  function fallback() {
    onReady?.({webgl:false}); onPhase?.('ready');
    return {setProgress(value){const state=sampleConnectionState(value);onPhase?.(state.phase,state.progress);},setSuspended(){},dispose(){}};
  }
  try {
    renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'});
  } catch { return fallback(); }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.6));
  renderer.setClearColor(0x101a14,0);
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.03;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  const canvas=renderer.domElement;
  canvas.className='connection-webgl';
  canvas.setAttribute('aria-hidden','true');
  canvas.style.cssText='display:block;width:100%;height:100%';
  container.append(canvas);
  const camera=new THREE.PerspectiveCamera(39,1,.04,100);
  scene.fog=new THREE.FogExp2(0x101a14,.012);

  let seed=11939;
  const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
  function canvasTexture(width,height,paint,color=true) {
    const c=document.createElement('canvas');c.width=width;c.height=height;
    const ctx=c.getContext('2d');paint(ctx,width,height);
    const t=new THREE.CanvasTexture(c); if(color)t.colorSpace=THREE.SRGBColorSpace;
    t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
    textures.add(t);return t;
  }
  const benchMap=canvasTexture(1024,1024,(ctx,w,h)=>{
    ctx.fillStyle='#1a261e';ctx.fillRect(0,0,w,h);
    for(let i=0;i<15000;i++){const v=70+Math.floor(random()*60);ctx.fillStyle=`rgba(${v-12},${v},${v-19},${.025+random()*.05})`;const x=random()*w,y=random()*h;ctx.fillRect(x,y,.7+random()*1.4,.7+random()*1.4);}
    ctx.lineWidth=.65;
    for(let i=0;i<260;i++){const x=random()*w,y=random()*h;ctx.strokeStyle=`rgba(185,193,164,${.015+random()*.045})`;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+random()*75-25,y+random()*18-9);ctx.stroke();}
    for(let i=0;i<90;i++){ctx.fillStyle='rgba(5,13,8,.025)';ctx.beginPath();ctx.ellipse(random()*w,random()*h,random()*50+5,random()*12+2,random()*3,0,Math.PI*2);ctx.fill();}
  });benchMap.repeat.set(3,3);
  const grain=canvasTexture(256,256,(ctx,w,h)=>{
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){const v=105+Math.floor(random()*37);ctx.fillStyle=`rgb(${v},${v},${v})`;ctx.fillRect(x,y,1,1);}
  },false);grain.repeat.set(9,2);
  const brushed=canvasTexture(256,256,(ctx,w,h)=>{
    ctx.fillStyle='#8b8b8b';ctx.fillRect(0,0,w,h);
    for(let i=0;i<1500;i++){const v=95+Math.floor(random()*95);ctx.strokeStyle=`rgba(${v},${v},${v},.16)`;ctx.lineWidth=.4;ctx.beginPath();const y=random()*h;ctx.moveTo(0,y);ctx.lineTo(w,y+random()*2);ctx.stroke();}
  },false);
  const studio=document.createElement('canvas');studio.width=1024;studio.height=512;
  const st=studio.getContext('2d'),bg=st.createLinearGradient(0,0,0,512);
  bg.addColorStop(0,'#85988a');bg.addColorStop(.4,'#26332b');bg.addColorStop(1,'#121c15');st.fillStyle=bg;st.fillRect(0,0,1024,512);
  st.fillStyle='#fff0d1';st.fillRect(85,70,220,130);
  st.fillStyle='#9db5a5';st.fillRect(690,100,110,170);
  st.fillStyle='#dddac3';st.fillRect(430,25,90,45);
  const studioTexture=new THREE.CanvasTexture(studio);studioTexture.mapping=THREE.EquirectangularReflectionMapping;studioTexture.colorSpace=THREE.SRGBColorSpace;
  const pmrem=new THREE.PMREMGenerator(renderer);environment=pmrem.fromEquirectangular(studioTexture);scene.environment=environment.texture;pmrem.dispose();studioTexture.dispose();
  const ambient=new THREE.HemisphereLight(0xe3e8d6,0x101c14,1.35);scene.add(ambient);
  const key=new THREE.DirectionalLight(0xffe0b2,4.3);key.position.set(-4.5,10,7);
  key.castShadow=true;key.shadow.mapSize.set(2048,2048);Object.assign(key.shadow.camera,{left:-16,right:20,top:12,bottom:-12,near:.5,far:38});
  key.shadow.bias=-.0003;key.shadow.normalBias=.018;key.shadow.radius=4;scene.add(key);
  const rim=new THREE.DirectionalLight(0xb6ccc5,1.45);rim.position.set(3,5,-7);scene.add(rim);
  const softFill=new THREE.DirectionalLight(0xe3d9c2,.8);softFill.position.set(12,3,8);scene.add(softFill);
  // A soft practical-light pool picks out copper and the wetting joint during the macro shot.
  const jointLamp=new THREE.SpotLight(0xffdfb1,20,22,.43,.95,2);
  jointLamp.position.set(-2.6,7.0,4.5);jointLamp.target.position.set(0,.73,.04);scene.add(jointLamp,jointLamp.target);
  const material=(color,roughness=.7,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
  const pvc=material(0x963f32,.83);pvc.bumpMap=grain;pvc.bumpScale=.016;
  const pvcCut=material(0x73382f,.95);
  const copper=material(0xb87948,.36,.9);copper.bumpMap=brushed;copper.bumpScale=.006;
  const copperEnd=material(0xd69a66,.41,.87);
  const steel=material(0xa6afa5,.34,.92);steel.bumpMap=brushed;steel.bumpScale=.006;
  const tarnish=material(0x75674f,.61,.72);
  const black=material(0x101b15,.9);
  const gripMaterial=material(0x203c36,.83);gripMaterial.bumpMap=grain;gripMaterial.bumpScale=.013;
  const rubber=material(0x17211b,.94);rubber.bumpMap=grain;rubber.bumpScale=.012;
  const solderMaterial=material(0xbcc3b5,.34,.94);solderMaterial.bumpMap=brushed;solderMaterial.bumpScale=.008;
  function mesh(geometry,mat,parent,x=0,y=0,z=0){const m=new THREE.Mesh(geometry,mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
  function box(w,h,d,mat,parent,x=0,y=0,z=0){return mesh(new THREE.BoxGeometry(w,h,d),mat,parent,x,y,z);}
  function cylinder(r,h,mat,parent,x=0,y=0,z=0,segments=28){return mesh(new THREE.CylinderGeometry(r,r,h,segments),mat,parent,x,y,z);}
  function tube(points,radius,mat,parent,segments=70,radial=10){return mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)),false,'centripetal'),segments,radius,radial,false),mat,parent);}
  function torus(radius,tubeRadius,mat,parent,x,y,z){const t=mesh(new THREE.TorusGeometry(radius,tubeRadius,8,36),mat,parent,x,y,z);return t;}
  const floor=mesh(new THREE.PlaneGeometry(100,22),new THREE.MeshStandardMaterial({map:benchMap,color:0xa7afa1,roughness:.96,bumpMap:grain,bumpScale:.018}),scene,0,-.035,-9.05);
  floor.rotation.x=-Math.PI/2;floor.castShadow=false;
  box(100,.30,.12,material(0x17221b,.98),scene,0,-.20,1.98);
  const leftWire=new THREE.Group(),rightWire=new THREE.Group();scene.add(leftWire,rightWire);
  const leftPoints=[[-15,.24,3.8],[-10,.24,2.2],[-6,.24,1.4],[-3.4,.38,.6],[-1.55,.72,.04]];
  tube(leftPoints,.23,pvc,leftWire,110,16);tube(outgoingPoints,.23,pvc,rightWire,340,16);
  const bareStart=1.55,bareEnd=.25;
  for(const [group,sign]of[[leftWire,-1],[rightWire,1]]){
    const ring=mesh(new THREE.RingGeometry(.163,.233,40),pvcCut,group,sign*bareStart,.72,.04);ring.rotation.y=Math.PI/2;ring.material=pvcCut.clone();ring.material.side=THREE.DoubleSide;
    const lip=torus(.202,.025,pvc,group,sign*bareStart,.72,.04);lip.rotation.y=Math.PI/2;
    for(let strand=0;strand<7;strand++){
      const radius=strand===0?0:.099,baseAngle=(strand-1)/6*Math.PI*2;
      const pts=[];
      for(let j=0;j<=54;j++){
        const t=j/54,x=sign*(bareStart+(bareEnd-bareStart)*t);
        const angle=baseAngle+t*1.68+sign*.12;
        pts.push([x,.72+Math.cos(angle)*radius, .04+Math.sin(angle)*radius+sign*t*t*.026]);
      }
      tube(pts,.035,copper,group,74,8);
      const tip=pts[pts.length-1];const cap=mesh(new THREE.CircleGeometry(.0345,12),copperEnd,group,...tip);cap.rotation.y=sign*Math.PI/2;
      // Extremely fine longitudinal glints read as drawn copper, not uniform plastic.
      const glint=pts.map(([x,y,z])=>[x,y+.023,z+.006]);tube(glint,.004,material(0xd8a66f,.4,.8),group,60,4);
    }
  }
  // Small third-hand fixtures hold the conductors steady above the surface.
  const fixtures=[];
  for(const [sign,group]of[[-1,leftWire],[1,rightWire]]){
    const f=new THREE.Group();group.add(f);f.position.set(sign*2.23,0,.12);fixtures.push(f);
    cylinder(.48,.11,black,f,0,.035,0,40);cylinder(.34,.035,steel,f,0,.112,0,36);
    cylinder(.062,.40,steel,f,0,.31,0,20);
    const bolt=cylinder(.12,.17,tarnish,f,0,.48,0,16);bolt.rotation.z=Math.PI/2;
    box(.56,.08,.16,steel,f,sign*.04,.595,0);
    box(.42,.055,.16,black,f,sign*.04,.64,0);
    const jaw=box(.45,.06,.15,steel,f,sign*.04,.86,0);jaw.rotation.z=sign*.06;
    for(let j=0;j<6;j++)box(.025,.025,.16,tarnish,f,-.19+j*.07,.815,0);
  }

  // The solder wets a short overlap. It grows from a small meniscus, never a falling blob.
  const joint=new THREE.Group();joint.position.set(0,.73,.04);joint.visible=false;scene.add(joint);
  const profile=[];
  for(let i=0;i<=36;i++){
    const t=i/36,axial=(t-.5)*1.12;
    const r=.083+Math.sin(Math.PI*t)*.065+Math.sin(t*Math.PI*5)*.003;
    profile.push(new THREE.Vector2(r,axial));
  }
  const filletGeometry=new THREE.LatheGeometry(profile,64);
  const filletVertices=filletGeometry.getAttribute('position');
  for(let i=0;i<filletVertices.count;i++){
    const x=filletVertices.getX(i),y=filletVertices.getY(i),z=filletVertices.getZ(i);
    const radial=Math.hypot(x,z),t=clamp01(y/1.12+.5);
    // A thin wetted skin follows the twisted bundle instead of hiding it in a blob.
    const contour=.0065*Math.sin(Math.atan2(z,x)*7-t*2.8)*Math.sin(Math.PI*t);
    const scale=(radial+contour)/radial;
    filletVertices.setXYZ(i,x*scale,y,z*scale);
  }
  filletGeometry.computeVertexNormals();
  const solderBody=mesh(filletGeometry,solderMaterial,joint);solderBody.rotation.z=-Math.PI/2;
  const fluxFilm=mesh(new THREE.SphereGeometry(.24,30,16),new THREE.MeshPhysicalMaterial({color:0x8c632f,roughness:.7,metalness:.05,transparent:true,opacity:.12,depthWrite:false}),scene,0,.729,.04);
  fluxFilm.scale.set(3.2,.13,1.2);fluxFilm.visible=false;

  const iron=new THREE.Group();scene.add(iron);
  const toolAxis=new THREE.Vector3(3.6,6.0,-2.0).normalize();iron.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),toolAxis);
  const tipProfile=[[.016,0],[.035,.10],[.07,.22],[.105,.48],[.14,.82]].map(p=>new THREE.Vector2(...p));
  mesh(new THREE.LatheGeometry(tipProfile,48),steel,iron);
  const tinned=mesh(new THREE.SphereGeometry(.058,20,12),solderMaterial,iron,.0,.07,.0);tinned.scale.set(.65,1.1,.72);
  const brownBand=cylinder(.145,.12,tarnish,iron,0,.78,0,32);
  cylinder(.105,2.14,steel,iron,0,1.86,0,36);
  for(let i=0;i<5;i++)cylinder(.155,.028,tarnish,iron,0,2.48+i*.075,0,30);
  cylinder(.25,.13,steel,iron,0,2.98,0,40);cylinder(.285,.14,black,iron,0,3.08,0,40);
  const gripProfile=[[.26,3.15],[.29,3.3],[.3,3.65],[.275,4.3],[.25,5.8],[.235,6.7],[.19,6.93]].map(p=>new THREE.Vector2(...p));
  mesh(new THREE.LatheGeometry(gripProfile,48),gripMaterial,iron);
  for(let i=0;i<11;i++)cylinder(.296-i*.002,.025,rubber,iron,0,3.40+i*.078,0,40);
  cylinder(.24,.095,black,iron,0,6.94,0,36);
  cylinder(.12,.4,rubber,iron,0,7.16,0,28);
  tube([[0,7.3,0],[.11,8.3,-.1],[1.3,9.3,-.7],[3.5,9.5,-3.1]],.086,rubber,iron,70,10);
  const solderFeed=new THREE.Group();scene.add(solderFeed);
  tube([[-4.8,3.7,-1.7],[-3,2.7,-1.15],[-1.5,1.55,-.6],[.0,.82,-.13]],.027,solderMaterial,solderFeed,80,10);

  // Soft, sparse flux wisps. No sparks, flames, or repeated flash.
  const smokeTexture=canvasTexture(128,128,(ctx,w,h)=>{
    const g=ctx.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);g.addColorStop(0,'rgba(225,232,218,.23)');g.addColorStop(.35,'rgba(225,232,218,.10)');g.addColorStop(1,'rgba(225,232,218,0)');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
  });
  const smoke=[];
  for(let i=0;i<7;i++){
    const m=new THREE.SpriteMaterial({map:smokeTexture,transparent:true,opacity:0,depthWrite:false,color:0xc7d6c7});
    const s=new THREE.Sprite(m);s.renderOrder=4;scene.add(s);smoke.push(s);
  }
  const glowTexture=canvasTexture(128,128,(ctx,w,h)=>{
    const g=ctx.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);g.addColorStop(0,'rgba(255,247,218,.95)');g.addColorStop(.08,'rgba(255,228,170,.8)');g.addColorStop(.28,'rgba(226,187,115,.2)');g.addColorStop(1,'rgba(226,187,115,0)');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
  });
  const tracer=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTexture,color:0xffe4a9,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}));
  tracer.scale.setScalar(.55);tracer.renderOrder=9;scene.add(tracer);
  const tracerLight=new THREE.PointLight(0xf1cf91,0,2.3,2);scene.add(tracerLight);
  const tracerCore=mesh(new THREE.SphereGeometry(.035,12,8),new THREE.MeshBasicMaterial({color:0xffe4a8,toneMapped:false}),scene);tracerCore.castShadow=false;tracerCore.visible=false;

  function invalidate(){settle=40;if(!frame&&!disposed&&!suspended&&visible&&!document.hidden)frame=requestAnimationFrame(tick);}
  function setProgress(value){if(disposed)return;const next=clamp01(value);if(Math.abs(next-goal)<.00001)return;goal=next;invalidate();}
  function setSuspended(value){suspended=Boolean(value);if(suspended){cancelAnimationFrame(frame);frame=0;priorTime=0;}else invalidate();}
  function resize(){const w=Math.max(1,container.clientWidth),h=Math.max(1,container.clientHeight);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();invalidate();}
  resizeObserver=new ResizeObserver(resize);resizeObserver.observe(container);
  intersectionObserver=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(visible)invalidate();else{cancelAnimationFrame(frame);frame=0;priorTime=0;}},{rootMargin:'120px'});intersectionObserver.observe(container);
  function visibility(){if(document.hidden){cancelAnimationFrame(frame);frame=0;priorTime=0;}else invalidate();}
  document.addEventListener('visibilitychange',visibility);
  function contextLost(){if(disposed)return;dispose();onReady?.({webgl:false});}
  canvas.addEventListener('webglcontextlost',contextLost,{once:true});
  const look=new THREE.Vector3();
  function tick(now){
    frame=0;if(disposed||suspended||!visible||document.hidden)return;
    const dt=priorTime?Math.min((now-priorTime)/1000,.05):.016;priorTime=now;time+=dt;
    progress=reducedMotion?goal:THREE.MathUtils.lerp(progress,goal,1-Math.exp(-dt*10));
    if(Math.abs(progress-goal)<.00005)progress=goal;
    const state=sampleConnectionState(progress,camera.aspect);
    const macroLight=smooth(.12,.35,progress)*(1-smooth(.61,.78,progress));
    const hangingLight=smooth(.78,.98,progress);
    jointLamp.intensity=macroLight*24;
    ambient.intensity=1.35+.35*hangingLight;
    rim.intensity=1.45+.35*hangingLight;
    leftWire.position.x=.35*state.align;rightWire.position.x=-.35*state.align;
    iron.position.fromArray(state.tipPosition);iron.visible=state.ironVisible;
    solderFeed.position.fromArray(state.feedPosition);solderFeed.visible=state.feedVisible;
    joint.visible=state.flow>.001;joint.scale.set(.12+.88*state.flow,.12+.88*state.flow,.12+.88*state.flow);
    solderMaterial.roughness=.28+.10*smooth(.57,.69,progress);
    fluxFilm.visible=state.smoke>.02;fluxFilm.material.opacity=state.smoke*.075;
    smoke.forEach((s,i)=>{
      const drift=reducedMotion?0:time*.20;
      const age=(i/7+drift)%1;
      s.position.set(Math.sin(age*4.2+i)*.11*(1+age),.91+age*1.55,.02+Math.cos(age*5+i)*.08);
      s.scale.set(.15+age*.37,.21+age*.58,1);
      s.material.opacity=reducedMotion?0:state.smoke*.16*Math.sin(age*Math.PI);
      s.material.rotation=age*.5+i*.8;
    });
    const trace=outgoingCurve.getPoint(state.current*.94);trace.x-=.35*state.align;
    const edgeTurn=smooth(.30,.46,state.current*.94);
    trace.y+=.235*(1-edgeTurn);trace.z+=.235*edgeTurn;
    const traceEnvelope=smooth(.67,.70,progress)*(1-smooth(.97,1,progress));
    tracer.position.copy(trace);tracer.material.opacity=reducedMotion?0:traceEnvelope*.82;
    tracerCore.position.copy(trace);tracerCore.visible=!reducedMotion&&traceEnvelope>.01;
    tracerLight.position.copy(trace);tracerLight.intensity=reducedMotion?0:traceEnvelope*.35;
    const cameraState=reducedMotion?sampleConnectionState(0,camera.aspect):state;
    camera.position.fromArray(cameraState.camera);look.fromArray(cameraState.target);camera.lookAt(look);
    if(state.phase!==lastPhase){lastPhase=state.phase;onPhase?.(state.phase,progress);}
    try{renderer.render(scene,camera);}catch{contextLost();return;}
    if(!ready){ready=true;onReady?.({webgl:true});}
    settle--;
    const driftActive=!reducedMotion&&state.smoke>.02;
    if(progress!==goal||settle>0||driftActive)frame=requestAnimationFrame(tick);
  }
  function dispose(){
    if(disposed)return;disposed=true;cancelAnimationFrame(frame);resizeObserver?.disconnect();intersectionObserver?.disconnect();
    document.removeEventListener('visibilitychange',visibility);canvas.removeEventListener('webglcontextlost',contextLost);
    const geometries=new Set(),materials=new Set();scene.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.material)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>materials.add(m));});
    geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());environment?.dispose();
    renderer.dispose();try{renderer.forceContextLoss();}catch{}canvas.remove();
  }
  resize();invalidate();
  return {setProgress,setSuspended,dispose};
}
