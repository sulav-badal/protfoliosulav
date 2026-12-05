import * as THREE from './assets/three.module.min.js';

const clamp=(n,min=0,max=100)=>Math.max(min,Math.min(max,Number.isFinite(Number(n))?Number(n):min));
const START=32,STOP=55;

/** Normalized demonstration inputs, deliberately separate from physical sensor calibration. */
export function createWateringSimulation(){
  let moisture=42,watering=false,paused=false,time=0,totalWater=0;
  function update(){if(moisture<START)watering=true;else if(moisture>=STOP)watering=false;}
  function getState(){return{moisture,watering,paused,time,totalWater,start:START,stop:STOP};}
  function setMoisture(value){moisture=clamp(value);update();return getState();}
  function setPaused(value){paused=Boolean(value);return getState();}
  function reset(){moisture=42;watering=false;paused=false;time=totalWater=0;return getState();}
  function step(delta){
    const duration=clamp(delta,0,.1);
    if(!paused&&watering){const gain=Math.min(STOP-moisture,duration*9.4);moisture+=Math.max(0,gain);totalWater+=Math.max(0,gain);time+=duration;update();}
    return getState();
  }
  return{getState,setMoisture,setPaused,reset,step};
}

/** A browser illustration of sensing and watering; never a hardware wiring specification. */
export function initWateringDemo(container,{reducedMotion=false,onUpdate=()=>{},onReady=()=>{}}={}){
  const simulation=createWateringSimulation();
  let renderer,scene,camera,frame=0,previous=0,visible=true,suspended=false,disposed=false,lastEmission=0;
  let resizeObserver,intersectionObserver,soil,pumpLed,waterVolume,waterSurface,controllerLed,stream,rotor;
  let drag=null,azimuth=.72,elevation=.43,zoom=9.4;
  const geometries=new Set(),materials=new Set(),textures=new Set(),drops=[],groundDrops=[];
  const initialFallback=container.querySelector('#water-fallback');
  let canvas;
  function material(parameters){const m=new THREE.MeshStandardMaterial(parameters);materials.add(m);return m;}
  function mesh(geometry,mat,parent=scene,x=0,y=0,z=0){geometries.add(geometry);const object=new THREE.Mesh(geometry,mat);object.position.set(x,y,z);object.castShadow=object.receiveShadow=true;parent.add(object);return object;}
  function box(w,h,d,mat,parent,x=0,y=0,z=0){return mesh(new THREE.BoxGeometry(w,h,d),mat,parent,x,y,z);}
  function cylinder(r1,r2,h,mat,parent,x=0,y=0,z=0,segments=32){return mesh(new THREE.CylinderGeometry(r1,r2,h,segments),mat,parent,x,y,z);}
  function tube(points,radius,mat,parent=scene){const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));return mesh(new THREE.TubeGeometry(curve,48,radius,8,false),mat,parent);}
  let seed=1204;
  function random(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;}
  function canvasTexture(w,h,paint){const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;textures.add(t);return t;}
  function label(text,w,h,parent,x,y,z,color='#b7c6b8'){
    const t=canvasTexture(512,96,(c,cw,ch)=>{c.fillStyle=color;c.font='500 47px monospace';c.textAlign='center';c.textBaseline='middle';c.fillText(text,cw/2,ch/2);});
    const m=new THREE.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,side:THREE.DoubleSide});materials.add(m);
    const plane=mesh(new THREE.PlaneGeometry(w,h),m,parent,x,y,z);plane.rotation.x=-Math.PI/2;plane.castShadow=false;return plane;
  }
  function cameraPose(){if(!camera)return;const target=new THREE.Vector3(0,.95,0),radius=zoom;camera.position.set(target.x+Math.sin(azimuth)*Math.cos(elevation)*radius,target.y+Math.sin(elevation)*radius,target.z+Math.cos(azimuth)*Math.cos(elevation)*radius);camera.lookAt(target);camera.updateMatrixWorld();}
  function readyFallback(){container.classList.add('water-no-webgl');if(initialFallback)initialFallback.hidden=false;onReady({webgl:false});}
  try{renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'});}catch{readyFallback();}
  if(renderer){
    canvas=renderer.domElement;canvas.setAttribute('aria-hidden','true');canvas.style.touchAction='pan-y';canvas.style.cursor='grab';container.append(canvas);
    renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.6));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;renderer.setClearColor(0x132018,0);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
    scene=new THREE.Scene();scene.fog=new THREE.FogExp2(0x151e18,.025);camera=new THREE.PerspectiveCamera(37,1,.05,70);
    scene.add(new THREE.HemisphereLight(0xe2ebd5,0x495245,2));
    const key=new THREE.DirectionalLight(0xffd5ae,3.1);key.position.set(-3.3,7.2,3.6);key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.camera.left=key.shadow.camera.bottom=-5;key.shadow.camera.right=key.shadow.camera.top=5;key.shadow.normalBias=.025;scene.add(key);
    const fill=new THREE.DirectionalLight(0xc4decd,1.6);fill.position.set(5,4,-4);scene.add(fill);
    const frontFill=new THREE.DirectionalLight(0xffe2b9,1.15);frontFill.position.set(4.2,4.8,6.8);scene.add(frontFill);
    const woodTexture=canvasTexture(512,512,(c,w,h)=>{c.fillStyle='#494c3d';c.fillRect(0,0,w,h);for(let n=0;n<170;n++){const y=random()*h;c.strokeStyle=`rgba(15,23,16,${.04+random()*.12})`;c.lineWidth=random()*2+.25;c.beginPath();c.moveTo(0,y);c.bezierCurveTo(w*.35,y+random()*8,w*.65,y-random()*8,w,y);c.stroke();}for(let n=0;n<3500;n++){c.fillStyle=random()>.5?'#d9d2b70a':'#14201516';c.fillRect(random()*w,random()*h,1,1);}});
    const wood=material({color:0xa9aa8d,map:woodTexture,roughness:.95}),terracotta=material({color:0xa46f51,roughness:.97}),rimMat=material({color:0xb9805e,roughness:.9}),darkClay=material({color:0x69452f,roughness:1}),stemMat=material({color:0x66804a,roughness:.9}),leafMat=material({color:0x718f54,roughness:.88,side:THREE.DoubleSide}),leafDark=material({color:0x536f43,roughness:.86,side:THREE.DoubleSide}),rubber=material({color:0x252b27,roughness:.85}),steel=material({color:0xb1b8ab,metalness:.65,roughness:.5}),gold=material({color:0xb69b5f,metalness:.45,roughness:.6}),boardMat=material({color:0x285b54,roughness:.78}),chipMat=material({color:0x1a211d,roughness:.8}),waterMat=material({color:0x86c0c6,transparent:true,opacity:.38,roughness:.25,metalness:.06}),glassMat=material({color:0xc2d8cc,transparent:true,opacity:.12,roughness:.35,depthWrite:false,side:THREE.DoubleSide}),hoseMat=material({color:0x8caa9a,transparent:true,opacity:.58,roughness:.55}),dropletMat=material({color:0xb9e6e3,transparent:true,opacity:.83,roughness:.2,metalness:.1});
    const soilTexture=canvasTexture(256,256,(c,w,h)=>{c.fillStyle='#6a503a';c.fillRect(0,0,w,h);for(let n=0;n<7000;n++){c.fillStyle=['#3b3026','#b29a72','#54432f','#7d674c'][n%4];const r=.4+random()*2;c.beginPath();c.arc(random()*w,random()*h,r,0,Math.PI*2);c.fill();}});
    const soilMat=material({map:soilTexture,color:0xb9a389,roughness:1});
    box(9,.18,6.5,wood,scene,0,-.17,0);
    const benchEdge=material({color:0x343b30,roughness:.9});box(9,.12,.1,benchEdge,scene,0,-.09,3.26);
    const plant=new THREE.Group();plant.position.set(.95,0,.15);scene.add(plant);
    cylinder(.99,.73,1.36,terracotta,plant,0,.72,0,64);cylinder(.76,.73,.12,darkClay,plant,0,.10,0,64);
    const rim=mesh(new THREE.TorusGeometry(1.01,.075,10,64),rimMat,plant,0,1.42,0);rim.rotation.x=Math.PI/2;
    soil=cylinder(.974,.95,.075,soilMat,plant,0,1.41,0,64);
    for(let n=0;n<42;n++){const a=random()*Math.PI*2,r=Math.sqrt(random())*.9,stone=cylinder(.012+random()*.024,.018,.012,random()>.75?darkClay:soilMat,plant,Math.cos(a)*r,1.458,Math.sin(a)*r,6);stone.rotation.set(random()*.2,random()*5,random()*.1);}
    tube([[0,1.43,0],[-.03,2.1,.02],[.08,2.8,-.02],[-.08,3.65,.02]],.025,stemMat,plant);
    function leafGeometry(length,width){const positions=[],uv=[],indices=[],rows=16,cols=6;for(let i=0;i<=rows;i++){const s=i/rows;for(let j=0;j<=cols;j++){const v=j/cols*2-1;positions.push(Math.sin(Math.PI*s)*width*v,s*length,Math.sin(Math.PI*s)*.17+v*v*Math.sin(Math.PI*s)*.06);uv.push(j/cols,s);if(i<rows&&j<cols){const a=i*(cols+1)+j,b=a+cols+1;indices.push(a,b,a+1,a+1,b,b+1);}}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();return g;}
    const leafSpecs=[[1.86,.75,.37,.94,.2],[2.09,.94,.40,-1.12,-.32],[2.43,.91,.38,.82,2.1],[2.7,.78,.34,-.86,.45],[3.0,.68,.29,.72,1.6],[3.28,.59,.25,-.66,.1],[3.56,.43,.20,.2,-.4]];
    leafSpecs.forEach(([height,length,width,angle,turn],i)=>{const pivot=new THREE.Group();pivot.position.set(height>2.5?.02:0,height,0);pivot.rotation.set(.1,turn,angle);plant.add(pivot);const leaf=mesh(leafGeometry(length,width),i%2?leafDark:leafMat,pivot);const vein=tube([[0,0,.006],[0,length*.4,.17],[0,length,.01]],.006,stemMat,pivot);vein.castShadow=false;});
    const probe=new THREE.Group();probe.position.set(-.51,1.48,.45);probe.rotation.z=-.13;plant.add(probe);box(.22,.32,.055,boardMat,probe,0,.14,0);for(const x of[-.064,.064])box(.032,.50,.025,steel,probe,x,-.19,0);box(.14,.07,.075,chipMat,probe,0,.27,0);for(let n=0;n<3;n++)box(.016,.08,.016,gold,probe,-.05+n*.05,.32,0);
    const electronics=new THREE.Group();electronics.position.set(-1.7,.13,1.0);electronics.rotation.y=-.13;scene.add(electronics);
    for(const x of[-.65,.65])for(const z of[-.46,.46])cylinder(.05,.05,.16,rubber,electronics,x,-.04,z,12);
    box(1.55,.07,1.17,boardMat,electronics);box(.50,.07,.22,steel,electronics,-.66,.075,.24);box(.16,.13,.30,rubber,electronics,-.69,.11,-.22);box(.42,.055,.38,chipMat,electronics,.09,.075,.03);
    for(let n=0;n<13;n++)for(const z of[-.51,.51]){box(.052,.12,.07,chipMat,electronics,-.39+n*.077,.087,z);cylinder(.011,.011,.16,gold,electronics,-.39+n*.077,.17,z,6);}
    for(let n=0;n<8;n++){box(.012,.016,.04,steel,electronics,-.035+n*.033,.07,-.19);box(.012,.016,.04,steel,electronics,-.035+n*.033,.07,.25);}
    for(const [x,z]of[[-.5,-.24],[-.42,-.24]])cylinder(.056,.056,.13,steel,electronics,x,.1,z,16);
    label('ARDUINO',.68,.12,electronics,.12,.045,-.30);label('SENSOR / CONTROL',1.15,.10,electronics,0,.05,.37);
    controllerLed=material({color:0xa7c88b,emissive:0x6c9b41,emissiveIntensity:.5,roughness:.6});box(.045,.02,.045,controllerLed,electronics,.52,.058,.25);
    const wireRed=material({color:0x9c5944,roughness:.8}),wireBlack=material({color:0x272c27,roughness:.9}),wireYellow=material({color:0xb1a568,roughness:.9});
    for(let n=0;n<3;n++)tube([[-1.0+n*.07,.30,1.40],[-.55+n*.06,.38,1.63],[-.10+n*.05,.65,1.0],[.38+n*.05,1.77,.60]],.014,[wireRed,wireBlack,wireYellow][n]);
    const reservoir=new THREE.Group();reservoir.position.set(-2.4,0,-1.10);scene.add(reservoir);
    box(1.18,1.35,1.0,glassMat,reservoir,0,.70,0);box(1.20,.05,1.02,steel,reservoir,0,.04,0);
    const edges=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.18,1.35,1.0)),new THREE.LineBasicMaterial({color:0x92a798,transparent:true,opacity:.5}));geometries.add(edges.geometry);materials.add(edges.material);edges.position.y=.70;reservoir.add(edges);
    waterVolume=box(1.10,.86,.92,waterMat,reservoir,0,.49,0);waterVolume.castShadow=false;
    waterSurface=box(1.10,.007,.92,waterMat,reservoir,0,.922,0);waterSurface.castShadow=false;
    box(1.20,.06,1.03,rubber,reservoir,0,1.41,0);
    const pump=new THREE.Group();pump.position.set(-.96,.15,-1.15);scene.add(pump);box(.61,.29,.46,rubber,pump);const pumpFace=cylinder(.18,.18,.05,steel,pump,.05,.18,.05);pumpFace.rotation.x=Math.PI/2;rotor=box(.18,.015,.025,rubber,pump,.05,.183,.08);
    pumpLed=material({color:0x486756,emissive:0x649c7b,emissiveIntensity:0,roughness:.45});box(.05,.03,.05,pumpLed,pump,-.20,.17,.11);
    tube([[-2.29,1.43,-1.08],[-2.17,1.67,-1.08],[-1.41,1.18,-1.08],[-1.19,.34,-1.11]],.052,hoseMat);
    const hosePoints=[[-.72,.34,-1.13],[-.31,.42,-1.21],[.03,1.13,-1.12],[.49,2.16,-.83],[1.47,2.06,-.10],[1.50,1.82,.10]];
    tube(hosePoints,.05,hoseMat);
    // A restrained stream is visible only while the illustrative controller is watering.
    stream=new THREE.Group();scene.add(stream);
    const dropGeo=new THREE.SphereGeometry(.025,8,6);geometries.add(dropGeo);
    for(let n=0;n<10;n++){const d=mesh(dropGeo,dropletMat,stream);d.scale.set(.7,1.3,.7);drops.push(d);}
    for(let n=0;n<7;n++){const splashMat=dropletMat.clone();materials.add(splashMat);const d=mesh(new THREE.TorusGeometry(.03+n*.002,.003,4,18),splashMat,scene,1.50,1.465,.10);d.rotation.x=Math.PI/2;groundDrops.push(d);}
    label('SENSE',.45,.12,scene,.37,.025,2.0,'#a4b19a');label('CONTROL',.64,.12,scene,-1.7,.025,2.0,'#a4b19a');label('WATER',.52,.12,scene,-2.4,.025,-2.0,'#a4b19a');
    // A fine, unlit measuring grid stays physically on the bench, never around the plant.
    const grid=new THREE.GridHelper(8,32,0x65735e,0x65735e);grid.material.opacity=.09;grid.material.transparent=true;grid.position.y=-.073;scene.add(grid);geometries.add(grid.geometry);materials.add(grid.material);
    function pointerDown(e){if(e.pointerType==='touch')return;drag={x:e.clientX,y:e.clientY,a:azimuth,e:elevation};canvas.setPointerCapture?.(e.pointerId);canvas.style.cursor='grabbing';}
    function pointerMove(e){if(!drag)return;azimuth=drag.a-(e.clientX-drag.x)*.006;elevation=clamp(drag.e+(e.clientY-drag.y)*.004,.2,.84);cameraPose();invalidate();}
    function pointerUp(){drag=null;canvas.style.cursor='grab';}
    canvas.addEventListener('pointerdown',pointerDown);canvas.addEventListener('pointermove',pointerMove);canvas.addEventListener('pointerup',pointerUp);canvas.addEventListener('pointercancel',pointerUp);
    canvas._waterRemovePointers=()=>{canvas.removeEventListener('pointerdown',pointerDown);canvas.removeEventListener('pointermove',pointerMove);canvas.removeEventListener('pointerup',pointerUp);canvas.removeEventListener('pointercancel',pointerUp);};
    canvas.addEventListener('webglcontextlost',contextLost,{once:true});
    resizeObserver=new ResizeObserver(resize);resizeObserver.observe(container);cameraPose();
  }
  function renderState(state){
    if(!renderer)return;
    soil.material.color.setRGB(1-.0045*state.moisture,.91-.0043*state.moisture,.77-.0039*state.moisture);
    pumpLed.emissiveIntensity=state.watering&&!state.paused?1.0:0;controllerLed.emissiveIntensity=.48;
    const level=Math.max(.42,.86-state.totalWater*.0015);waterVolume.scale.y=level/.86;waterVolume.position.y=.06+level/2;waterSurface.position.y=.06+level;
    stream.visible=state.watering&&!state.paused;
    drops.forEach((drop,i)=>{const t=reducedMotion?(i+.5)/drops.length:((state.time*1.45+i/drops.length)%1);drop.position.set(1.50+Math.sin(i*2.4)*.006,1.82-t*.36,.10);drop.scale.y=.85+t*.8;});
    groundDrops.forEach((drop,i)=>{drop.visible=state.watering&&!state.paused&&!reducedMotion;const p=(state.time*1.4+i/groundDrops.length)%1;drop.scale.setScalar(.3+p*3);drop.material.opacity=.5*(1-p);});
    if(!reducedMotion)rotor.rotation.y=state.time*7.6;
    renderer.render(scene,camera);
  }
  function active(){return !disposed&&!suspended&&visible&&!document.hidden;}
  function emit(force=false){const state=simulation.getState();if(force||state.time-lastEmission>.055){lastEmission=state.time;onUpdate(state);}return state;}
  function tick(now){frame=0;if(!active())return;const dt=previous?Math.min((now-previous)/1000,.05):.016;previous=now;const state=simulation.step(dt);emit(state.watering===false);try{renderState(state);}catch{contextLost();return;}if(state.watering&&!state.paused)frame=requestAnimationFrame(tick);else previous=0;}
  function invalidate(){if(!frame&&active())frame=requestAnimationFrame(tick);}
  function resize(){if(!renderer)return;const w=Math.max(1,container.clientWidth),h=Math.max(1,container.clientHeight);renderer.setSize(w,h,false);camera.aspect=w/h;zoom=camera.aspect<1?12.5:camera.aspect<1.4?11:9.4;camera.updateProjectionMatrix();cameraPose();invalidate();}
  function setMoisture(value){const state=simulation.setMoisture(value);emit(true);invalidate();return state;}
  function setPaused(value){const state=simulation.setPaused(value);emit(true);invalidate();return state;}
  function reset(){const state=simulation.reset();lastEmission=0;azimuth=.72;elevation=.43;cameraPose();emit(true);invalidate();return state;}
  function setSuspended(value){suspended=Boolean(value);if(suspended){cancelAnimationFrame(frame);frame=previous=0;}else invalidate();}
  function visibility(){if(document.hidden){cancelAnimationFrame(frame);frame=previous=0;}else invalidate();}
  function releaseRenderer(){if(!renderer)return;canvas?._waterRemovePointers?.();canvas?.removeEventListener('webglcontextlost',contextLost);resizeObserver?.disconnect();geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());renderer.dispose();try{renderer.forceContextLoss();}catch{}canvas?.remove();renderer=null;}
  function contextLost(){if(disposed)return;releaseRenderer();readyFallback();invalidate();}
  function dispose(){if(disposed)return;disposed=true;cancelAnimationFrame(frame);intersectionObserver?.disconnect();document.removeEventListener('visibilitychange',visibility);releaseRenderer();}
  intersectionObserver=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(visible)invalidate();else{cancelAnimationFrame(frame);frame=previous=0;}},{rootMargin:'80px'});intersectionObserver.observe(container);
  document.addEventListener('visibilitychange',visibility);
  emit(true);if(renderer){resize();if(initialFallback)initialFallback.hidden=true;onReady({webgl:true});}invalidate();
  return{setMoisture,setPaused,reset,setSuspended,dispose,getState:simulation.getState};
}
