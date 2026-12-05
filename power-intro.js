import * as THREE from './assets/three.module.min.js';

/** A 2.85-second physical controller drop, charge, and push through its light. */
export function playPowerIntro(container, { onComplete, reducedMotion = false, onStage } = {}) {
  let renderer, frame = 0, disposed = false, completed = false, resizeObserver;
  let watchdog;
  const resources = new Set();
  const geometries = new Set();
  const materials = new Set();
  const duration = 2850;
  let scene, environment;

  function finish(reason = 'complete') {
    if (completed || disposed) return;
    completed = true;
    cancelAnimationFrame(frame);
    clearTimeout(watchdog);
    document.removeEventListener('visibilitychange', visibilityChanged);
    onComplete?.({ reason });
  }
  function visibilityChanged() { if (document.hidden) finish('hidden'); }
  function dispose() {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(frame); clearTimeout(watchdog);
    document.removeEventListener('visibilitychange', visibilityChanged);
    resizeObserver?.disconnect();
    if (scene) scene.traverse(object => {
      if (object.geometry) geometries.add(object.geometry);
      if (object.material) (Array.isArray(object.material) ? object.material : [object.material]).forEach(m => materials.add(m));
    });
    geometries.forEach(g => g.dispose());
    materials.forEach(m => m.dispose());
    resources.forEach(t => t.dispose());
    environment?.dispose();
    if(renderer){renderer.dispose();try{renderer.forceContextLoss();}catch(error){}renderer.domElement.remove();}
  }
  const api = { skip: () => finish('skipped'), dispose };
  if (reducedMotion || document.hidden) { queueMicrotask(() => finish('reduced-motion')); return api; }

  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.35;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.className = 'power-intro-canvas';
    renderer.domElement.setAttribute('aria-hidden', 'true');
    renderer.domElement.style.cssText = 'display:block;width:100%;height:100%';
    container.append(renderer.domElement);
    renderer.domElement.addEventListener('webglcontextlost', () => finish('context-lost'), { once: true });

    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050b08);
    scene.fog = new THREE.FogExp2(0x050b08, 0.026);
    const camera = new THREE.PerspectiveCamera(39, 1, 0.025, 90);
    const rig = new THREE.Group(); rig.rotation.y = -0.13; scene.add(rig);
    const board = new THREE.Group(); rig.add(board);

    const studio = document.createElement('canvas'); studio.width = 512; studio.height = 256;
    const studioContext = studio.getContext('2d');
    const gradient = studioContext.createLinearGradient(0, 0, 0, 256);
    gradient.addColorStop(0, '#667d74'); gradient.addColorStop(.55, '#16221c'); gradient.addColorStop(1, '#070d09');
    studioContext.fillStyle = gradient; studioContext.fillRect(0, 0, 512, 256);
    studioContext.fillStyle = '#f6e3ba'; studioContext.fillRect(45, 35, 90, 100);
    studioContext.fillStyle = '#90bdad'; studioContext.fillRect(340, 40, 60, 80);
    const studioTexture = new THREE.CanvasTexture(studio); studioTexture.mapping = THREE.EquirectangularReflectionMapping;
    studioTexture.colorSpace = THREE.SRGBColorSpace;
    const pmrem = new THREE.PMREMGenerator(renderer); environment = pmrem.fromEquirectangular(studioTexture);
    scene.environment = environment.texture; studioTexture.dispose(); pmrem.dispose();

    scene.add(new THREE.HemisphereLight(0xc5dfcc, 0x06110a, 1.5));
    const key = new THREE.DirectionalLight(0xffe2b7, 5.2); key.position.set(-5, 11, 6); key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024); key.shadow.camera.left = -8; key.shadow.camera.right = 8;
    key.shadow.camera.top = 8; key.shadow.camera.bottom = -8; key.shadow.normalBias = .035;
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x97cfc5, 2.5); rim.position.set(6, 4, -7); scene.add(rim);
    const powerLight = new THREE.PointLight(0xb4ffe2, 0, 13, 1.5); powerLight.position.set(.35, 1.2, .45); board.add(powerLight);

    const mat = (color, roughness = .65, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
    const pcb = mat(0x16462f, .71, .08), dark = mat(0x0b1510, .8), rubber = mat(0x171c18, .96);
    const gold = mat(0xb59852, .36, .78), copper = mat(0xac6844, .4, .76), silver = mat(0xaab8ad, .37, .76);
    function mesh(geometry, material, parent, x = 0, y = 0, z = 0) {
      const object = new THREE.Mesh(geometry, material); object.position.set(x, y, z);
      object.castShadow = true; object.receiveShadow = true; parent.add(object); return object;
    }
    function box(w, h, d, material, parent, x = 0, y = 0, z = 0) { return mesh(new THREE.BoxGeometry(w, h, d), material, parent, x, y, z); }
    function cylinder(r, h, material, parent, x, y, z, segments = 16) { return mesh(new THREE.CylinderGeometry(r, r, h, segments), material, parent, x, y, z); }
    function flatLabel(text, width, height, parent, x, y, z, color = '#b5cab7') {
      const c = document.createElement('canvas'); c.width = 768; c.height = Math.max(72, Math.round(768 * height / width));
      const ctx = c.getContext('2d'); ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = `500 ${c.height * .62}px monospace`; ctx.fillText(text, c.width / 2, c.height / 2, c.width * .95);
      const texture = new THREE.CanvasTexture(c); texture.colorSpace = THREE.SRGBColorSpace; resources.add(texture);
      const labelMaterial = new THREE.MeshStandardMaterial({ map: texture, transparent: true, roughness: .7, polygonOffset: true, polygonOffsetFactor: -3 });
      const label = mesh(new THREE.PlaneGeometry(width, height), labelMaterial, parent, x, y, z);
      label.rotation.x = -Math.PI / 2; label.castShadow = false; return label;
    }
    function tube(points, radius, material, parent) {
      return mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p))), 40, radius, 8, false), material, parent);
    }

    // A tangible socket fixture receives the falling controller.
    box(7.7, .3, 5.2, mat(0x111c15, .85), rig, 0, -.05, 0);
    box(6.65, .08, 4.25, mat(0x2b3a2d, .62, .2), rig, 0, .145, 0);
    const socket = mat(0x080e0a, .9);
    box(.31, .23, 3.65, socket, rig, -2.67, .29, 0); box(.31, .23, 3.65, socket, rig, 2.67, .29, 0);
    for (let side of [-1, 1]) for (let i = 0; i < 16; i++) box(.11, .17, .09, gold, rig, side * 2.67, .43, -1.55 + i * .207);
    for (let x of [-3.42, 3.42]) for (let z of [-2.08, 2.08]) {
      cylinder(.095, .035, silver, rig, x, .12, z); box(.1, .013, .025, dark, rig, x, .145, z);
    }
    const floor = mesh(new THREE.PlaneGeometry(80, 80), mat(0x07110b, .96), scene, 0, -.24, 0);
    floor.rotation.x = -Math.PI / 2; floor.castShadow = false;

    // The controller itself: substrate, RF shield, USB, antenna, MCU and pin headers.
    box(6.1, .105, 3.8, pcb, board, 0, .52, 0);
    box(2.08, .32, 1.73, silver, board, -1.2, .735, -.37);
    box(1.9, .022, 1.55, mat(0x8d9f93, .5, .65), board, -1.2, .908, -.37);
    flatLabel('ESP32', 1.35, .22, board, -1.2, .925, -.45, '#33483c');
    flatLabel('RF / Wi-Fi', 1.1, .15, board, -1.2, .925, -.08, '#3f5244');
    const chipMaterial = mat(0x0b110e, .56, .12);
    chipMaterial.emissive = new THREE.Color(0x77e6bc); chipMaterial.emissiveIntensity = 0;
    box(1.22, .18, 1.12, chipMaterial, board, .65, .67, .29);
    flatLabel('S / B', .65, .18, board, .65, .77, .29, '#738d7b');
    for (let i = 0; i < 9; i++) {
      box(.095, .055, .16, silver, board, .19 + i * .115, .603, -.34);
      box(.095, .055, .16, silver, board, .19 + i * .115, .603, .92);
      box(.16, .055, .065, silver, board, -.04, .603, -.14 + i * .107);
      box(.16, .055, .065, silver, board, 1.34, .603, -.14 + i * .107);
    }
    for (let side of [-1, 1]) {
      box(.2, .11, 3.3, dark, board, side * 2.65, .635, 0);
      for (let i = 0; i < 16; i++) {
        box(.085, .11, .09, gold, board, side * 2.65, .735, -1.55 + i * .207);
        box(.055, .3, .055, gold, board, side * 2.65, .33, -1.55 + i * .207);
      }
    }
    box(.68, .3, .78, silver, board, -2.83, .71, .64);
    box(.055, .19, .52, dark, board, -3.18, .72, .64);
    for(let i=0;i<5;i++)box(.06,.035,.06,gold,board,-3.21,.7,.43+i*.1);
    const antennaPoints = [[1.62,.58,-1.52],[2.35,.58,-1.52],[2.35,.58,-1.25],[1.76,.58,-1.25],[1.76,.58,-.97],[2.35,.58,-.97],[2.35,.58,-.69],[1.65,.58,-.69]];
    tube(antennaPoints, .033, gold, board);
    for (let i = 0; i < 13; i++) {
      const x = -2.2 + (i % 5) * .42, z = .84 + Math.floor(i / 5) * .25;
      box(.16, .075, .09, i % 3 ? dark : mat(0xb2aa8c, .75), board, x, .61, z);
      box(.035, .08, .095, silver, board, x - .094, .61, z); box(.035, .08, .095, silver, board, x + .094, .61, z);
    }
    cylinder(.16, .25, dark, board, 1.82, .69, 1.2);
    cylinder(.16, .015, silver, board, 1.82, .825, 1.2);
    flatLabel('GPIO   /   I²C   /   PWM', 2.35, .13, board, -.15, .582, 1.56);
    flatLabel('POWER IN', .65, .1, rig, -2.9, .198, 1.73);

    const ledMaterial = new THREE.MeshStandardMaterial({ color: 0x6e9981, roughness: .35, emissive: 0xbaffdf, emissiveIntensity: 0 });
    box(.18, .075, .12, ledMaterial, board, .65, .791, .29);
    const core = new THREE.Vector3(.65, .85, .29);

    // PCB charge follows recognizable routed conductors rather than free-floating decoration.
    const routes = [
      [[-2.65,1.3],[-1.9,1.3],[-1.9,.98],[-.45,.98],[-.45,.3],[.65,.3]],
      [[2.65,1.3],[2.2,1.3],[2.2,.88],[1.65,.88],[1.65,.3],[.65,.3]],
      [[-2.65,-1.1],[-2.32,-1.1],[-2.32,-1.5],[-.05,-1.5],[-.05,-.3],[.65,-.3],[.65,.3]],
      [[2.65,-1.35],[2.5,-1.35],[2.5,-.45],[1.45,-.45],[1.45,.3],[.65,.3]],
      [[-2.65,.45],[-2.3,.45],[-2.3,.05],[-.42,.05],[-.42,.3],[.65,.3]],
      [[2.65,.15],[1.9,.15],[1.9,1.48],[.65,1.48],[.65,.3]]
    ];
    const charges = [];
    const electricMaterial = (color, opacity = 0) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    function chargeTrail(curve, parent, radius = .021, segments = 110) {
      const light = mesh(new THREE.TubeGeometry(curve, segments, radius, 6, false), electricMaterial(0xe6fff5), parent);
      const aura = mesh(new THREE.TubeGeometry(curve, segments, radius * 2.9, 6, false), electricMaterial(0x6affc8), parent);
      light.castShadow = aura.castShadow = false;
      light.receiveShadow = aura.receiveShadow = false;
      light.renderOrder = 5; aura.renderOrder = 4;
      return { light, aura, segments, indicesPerSegment: 36 };
    }
    for (let i = 0; i < routes.length; i++) {
      const points = routes[i].map(([x,z]) => new THREE.Vector3(x,.582,z));
      const baseGeometry = new THREE.BufferGeometry().setFromPoints(points);
      board.add(new THREE.Line(baseGeometry, new THREE.LineBasicMaterial({ color: 0x95794b, transparent: true, opacity: .65 })));
      const curve = new THREE.CurvePath();
      for (let j = 1; j < points.length; j++) curve.add(new THREE.LineCurve3(points[j-1], points[j]));
      const samples = curve.getPoints(110);
      const glowGeometry = new THREE.BufferGeometry().setFromPoints(samples);
      const chargeMaterial = new THREE.LineBasicMaterial({ color: i%2 ? 0xc4ffe4 : 0xf4d79b, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
      const line = new THREE.Line(glowGeometry, chargeMaterial); line.renderOrder = 4; board.add(line);
      const trail = chargeTrail(curve, board);
      const head = mesh(new THREE.SphereGeometry(.072, 10, 8), electricMaterial(0xe6fff5, 1), board);
      head.castShadow = false; head.receiveShadow = false; head.visible = false; head.renderOrder = 7;
      charges.push({ line, curve, trail, head, start: .68 + i * .1, length: samples.length });
      for(const [x,z]of routes[i].slice(0,-1))cylinder(.045,.014,copper,board,x,.584,z,8);
    }

    // Insulated power cables enter from outside the shot and terminate at real contacts.
    const cablePaths = [
      [[-11,-.05,5.5],[-7,.2,4.3],[-5,.35,2.4],[-3.7,.3,1.15]],
      [[10,-.05,-4],[7,.12,-3.6],[5.2,.3,-1.7],[3.7,.3,-.9]]
    ];
    const cableCharges = [];
    cablePaths.forEach((points,i)=>{
      tube(points,.095, i ? rubber : mat(0x683b2b,.86),rig);
      const c=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
      const geometry=new THREE.BufferGeometry().setFromPoints(c.getPoints(90));
      const line=new THREE.Line(geometry,new THREE.LineBasicMaterial({color:0xc5ffe0,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false}));
      rig.add(line);
      const trail = chargeTrail(c, rig, .03, 90);
      const head = mesh(new THREE.SphereGeometry(.085, 10, 8), electricMaterial(0xe6fff5, 1), rig);
      head.castShadow = false; head.receiveShadow = false; head.visible = false; head.renderOrder = 7;
      cableCharges.push({line, curve:c, trail, head});
      const end=points[points.length-1];box(.44,.27,.32,dark,rig,end[0],end[1],end[2]);box(.2,.12,.2,copper,rig,end[0]+(i?-.18:.18),end[1],end[2]);
    });

    const glowCanvas=document.createElement('canvas');glowCanvas.width=glowCanvas.height=128;
    const glowContext=glowCanvas.getContext('2d');const g=glowContext.createRadialGradient(64,64,0,64,64,64);
    g.addColorStop(0,'rgba(255,255,245,1)');g.addColorStop(.08,'rgba(233,255,241,.98)');g.addColorStop(.24,'rgba(151,255,210,.55)');g.addColorStop(.55,'rgba(114,237,190,.13)');g.addColorStop(1,'rgba(114,237,190,0)');
    glowContext.fillStyle=g;glowContext.fillRect(0,0,128,128);const glowTexture=new THREE.CanvasTexture(glowCanvas);resources.add(glowTexture);
    const haloMaterial=new THREE.SpriteMaterial({map:glowTexture,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,depthTest:false,toneMapped:false});
    const halo=new THREE.Sprite(haloMaterial);halo.position.copy(core);halo.scale.setScalar(.01);halo.renderOrder=12;board.add(halo);

    // Localized charge heads bloom just enough to read as electricity at a glance.
    for (const charge of [...charges, ...cableCharges]) {
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({map:glowTexture,color:0xbaffdf,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false}));
      glow.scale.setScalar(charge.trail.segments === 90 ? .95 : .72);
      glow.renderOrder = 8;
      charge.head.parent.add(glow); charge.glow = glow;
    }

    // Short conductive bridges visibly connect the powered fixture to the PCB.
    const arcBridges = [];
    const arcEnds = [
      [[-3.52,.36,1.15],[-2.65,.75,1.3]],
      [[-3.48,.35,.78],[-2.65,.75,.68]],
      [[3.52,.36,-.9],[2.65,.75,-1.14]],
      [[3.48,.35,-.55],[2.65,.75,-.42]]
    ];
    arcEnds.forEach(([from,to],i)=>{
      const points = [];
      for(let j=0;j<8;j++){
        const fraction=j/7;
        const point=new THREE.Vector3(...from).lerp(new THREE.Vector3(...to),fraction);
        if(j>0&&j<7){point.y+=Math.sin(j*2.38+i)*.11;point.z+=Math.cos(j*2.61+i)*.075;}
        points.push(point);
      }
      const path=new THREE.CurvePath();for(let j=1;j<points.length;j++)path.add(new THREE.LineCurve3(points[j-1],points[j]));
      const trail=chargeTrail(path,rig,.015,48);
      arcBridges.push({trail,start:.73+i*.065});
    });

    const clockStart=performance.now();let firstFrame=true,lastStage='';
    const startCamera=new THREE.Vector3(8.8,8.4,11.7), endCamera=new THREE.Vector3(.72,1.3,.78);
    const lookStart=new THREE.Vector3(0,.7,0),lookEnd=new THREE.Vector3(.6,.83,.25);
    const look=new THREE.Vector3(),clear=new THREE.Color(0x050b08),white=new THREE.Color(0xe8fff1);
    const ease=(v)=>{v=THREE.MathUtils.clamp(v,0,1);return v*v*(3-2*v);};
    function resize(){const w=Math.max(1,container.clientWidth),h=Math.max(1,container.clientHeight);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
    resizeObserver=new ResizeObserver(resize);resizeObserver.observe(container);resize();
    document.addEventListener('visibilitychange',visibilityChanged);
    watchdog=setTimeout(()=>finish('timeout'),3900);
    function tick(now){
      if(disposed||completed)return;
      try{
        const t=(now-clockStart)/1000;
        const fall=Math.min(t/.66,1);
        board.position.y=fall<1?6.4*(1-fall*fall):Math.sin(Math.min((t-.66)/.3,1)*Math.PI)*.13*Math.max(0,1-(t-.66)/.3);
        board.rotation.x=(1-ease(t/.8))*.23;board.rotation.z=(1-ease(t/.8))*-.14;
        const stage=t<.7?'ASSEMBLING':t<1.85?'ENERGIZING':'CONNECTED';
        if(stage!==lastStage){lastStage=stage;onStage?.(stage);}
        const energy=ease((t-.78)/.95);
        charges.forEach((charge,i)=>{
          const progress=THREE.MathUtils.clamp((t-charge.start)/.58,0,1);
          const head=Math.floor(progress*(charge.length-1));
          charge.line.geometry.setDrawRange(Math.max(0,head-25),Math.min(26,head+1));
          charge.line.material.opacity=progress>0&&progress<1?1:progress===1?energy*.8:0;
          if(progress===1)charge.line.geometry.setDrawRange(0,charge.length);
          const moving=progress>0&&progress<1;
          const segment=Math.floor(progress*charge.trail.segments);
          for(const body of [charge.trail.light,charge.trail.aura])body.geometry.setDrawRange(moving?Math.max(0,segment-25)*36:0,moving?Math.min(26,segment+1)*36:charge.trail.segments*36);
          charge.trail.light.material.opacity=moving?1:progress===1?energy*.78:0;
          charge.trail.aura.material.opacity=moving?.3:progress===1?energy*.2:0;
          charge.head.visible=moving;charge.head.position.copy(charge.curve.getPoint(progress));charge.head.position.y+=.025;
          charge.glow.position.copy(charge.head.position);charge.glow.material.opacity=moving?.95:0;
        });
        cableCharges.forEach((charge,i)=>{
          const p=THREE.MathUtils.clamp((t-.58-i*.13)/.45,0,1),head=Math.floor(p*90),moving=p>0&&p<1;
          charge.line.geometry.setDrawRange(Math.max(0,head-17),Math.min(18,head+1));charge.line.material.opacity=moving?1:0;
          for(const body of [charge.trail.light,charge.trail.aura])body.geometry.setDrawRange(Math.max(0,head-17)*36,Math.min(18,head+1)*36);
          charge.trail.light.material.opacity=moving?1:0;charge.trail.aura.material.opacity=moving?.35:0;
          charge.head.visible=moving;charge.head.position.copy(charge.curve.getPoint(p));
          charge.glow.position.copy(charge.head.position);charge.glow.material.opacity=moving?1:0;
        });
        arcBridges.forEach(({trail,start})=>{
          const amount=ease((t-start)/.12)*(1-ease((t-1.65)/.23));
          trail.light.material.opacity=amount;trail.aura.material.opacity=amount*.38;
        });
        ledMaterial.emissiveIntensity=energy*7;chipMaterial.emissiveIntensity=energy*.8;powerLight.intensity=energy*15;
        const zoom=ease((t-1.78)/.92);
        const portraitFrame = camera.aspect < .8 ? Math.max(1.22, .76 / camera.aspect) : 1;
        camera.position.copy(startCamera).multiplyScalar(portraitFrame).lerp(endCamera,zoom);
        look.copy(lookStart).lerp(lookEnd,zoom);camera.lookAt(look);
        const bloom=ease((t-2.18)/.64);
        haloMaterial.opacity=energy*(.62+bloom*.38);halo.scale.setScalar(.45+energy*2.2+Math.pow(bloom,2)*19);
        scene.background.copy(clear).lerp(white,ease((t-2.57)/.26));
        renderer.toneMappingExposure=1.35+bloom*1.1;
        renderer.render(scene,camera);firstFrame=false;
        if(now-clockStart>=duration&&!firstFrame){finish();return;}
        frame=requestAnimationFrame(tick);
      }catch(error){finish('render-unavailable');}
    }
    frame=requestAnimationFrame(tick);
  } catch (error) { queueMicrotask(() => finish('webgl-unavailable')); }
  return api;
}
