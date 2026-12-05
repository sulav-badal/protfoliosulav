import * as THREE from './assets/three.module.min.js';

// One continuous shot through the same physical workbench. The helper is also
// useful for checking camera clearance without needing a WebGL context.
const journeyPositions = new THREE.CatmullRomCurve3([
  new THREE.Vector3(8.0, 13.1, 9.1),
  new THREE.Vector3(1.6, 4.5, 4.9),
  new THREE.Vector3(-.7, 4.6, 2.3),
  new THREE.Vector3(7.6, 5.7, 3.6),
  new THREE.Vector3(-6.7, 10.8, 12.0)
], false, 'catmullrom', .28);
const journeyTargets = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0, .6, 0),
  new THREE.Vector3(-1.35, .85, .55),
  new THREE.Vector3(-3.05, 1.15, -2.1),
  new THREE.Vector3(2.8, .9, -1.05),
  new THREE.Vector3(0, .6, 0)
], false, 'catmullrom', .22);
export function sampleJourneyCamera(progress, aspect = 1) {
  const p = THREE.MathUtils.clamp(Number.isFinite(Number(progress)) ? Number(progress) : 0, 0, 1);
  const position = journeyPositions.getPoint(p), target = journeyTargets.getPoint(p);
  const safeAspect = Math.max(.25, Number.isFinite(Number(aspect)) ? Number(aspect) : 1);
  const portraitFrame = safeAspect < .9 ? Math.min(2.8, Math.max(1, .85 / safeAspect)) : 1;
  position.sub(target).multiplyScalar(portraitFrame).add(target);
  return { position: position.toArray(), target: target.toArray() };
}

/** A self-contained, locally rendered miniature electronics bench. */
export function initBench(container, { onSelect, onReady, onOverlay, reducedMotion = false } = {}) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
  } catch (error) {
    const fallback = document.createElement('div');
    fallback.className = 'bench-fallback';
    fallback.textContent = 'The bench is ready. Explore the embedded systems, robotics, and sensing projects below.';
    container.append(fallback);
    onReady?.({ webgl: false });
    onOverlay?.([]);
    return { setMode() {}, setInput() {}, setExploded() {}, setPower() {}, setSuspended() {}, setVision() {}, setJourney() {}, resetView() {}, dispose() { fallback.remove(); } };
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.65));
  renderer.setClearColor(0x151c19, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  const canvas = renderer.domElement;
  canvas.className = 'bench-canvas';
  canvas.tabIndex = 0;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'Interactive 3D electronics workbench. Drag or use arrow keys to look around. Select a circuit board, motor, or sensor to explore.');
  canvas.style.touchAction = 'pan-y';
  container.append(canvas);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 90);
  const target = new THREE.Vector3(0, 0.6, 0);
  const bench = new THREE.Group();
  bench.rotation.y = -0.14;
  scene.add(bench);

  const textures = new Set();
  const studio = document.createElement('canvas');
  studio.width = 1024; studio.height = 512;
  const studioCtx = studio.getContext('2d');
  const studioGradient = studioCtx.createLinearGradient(0, 0, 0, 512);
  studioGradient.addColorStop(0, '#87948b');
  studioGradient.addColorStop(0.45, '#333c38');
  studioGradient.addColorStop(1, '#202723');
  studioCtx.fillStyle = studioGradient; studioCtx.fillRect(0, 0, 1024, 512);
  studioCtx.fillStyle = '#f3ebd5'; studioCtx.fillRect(70, 90, 190, 145);
  studioCtx.fillStyle = '#c9dfdf'; studioCtx.fillRect(640, 105, 105, 200);
  studioCtx.fillStyle = '#758477'; studioCtx.fillRect(830, 55, 50, 120);
  const studioTexture = new THREE.CanvasTexture(studio);
  studioTexture.mapping = THREE.EquirectangularReflectionMapping;
  studioTexture.colorSpace = THREE.SRGBColorSpace;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const environment = pmrem.fromEquirectangular(studioTexture);
  scene.environment = environment.texture;
  studioTexture.dispose(); pmrem.dispose();

  scene.add(new THREE.HemisphereLight(0xe6f1e5, 0x354338, 2.25));
  const key = new THREE.DirectionalLight(0xffedd2, 4.5);
  key.position.set(-5, 11, 5);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 1, far: 28 });
  key.shadow.normalBias = 0.035;
  key.shadow.bias = -0.0002;
  key.shadow.radius = 4;
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xd0e9e8, 1.8);
  fill.position.set(7, 6, -6); scene.add(fill);

  const material = (color, roughness = 0.72, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const cream = material(0xe5e0d2, 0.86);
  const pale = material(0xf5efdf, 0.71);
  const black = material(0x171b1a, 0.74);
  const rubber = material(0x101514, 0.94);
  const steel = material(0xb9c3be, 0.33, 0.88);
  const gold = material(0xc1a15b, 0.4, 0.72);
  const copper = material(0xa9653c, 0.48, 0.78);
  const greenPCB = material(0x1c5743, 0.77, 0.1);
  const bluePCB = material(0x225e7b, 0.8, 0.1);
  const whitePrint = new THREE.MeshBasicMaterial({ color: 0xc8d5c6, transparent: true, opacity: 0.72, side: THREE.DoubleSide });

  function mesh(geometry, mat, parent, position = [0, 0, 0]) {
    const object = new THREE.Mesh(geometry, mat);
    object.position.set(...position); object.castShadow = true; object.receiveShadow = true;
    parent.add(object); return object;
  }
  function box(w, h, d, mat, parent, x = 0, y = 0, z = 0) {
    return mesh(new THREE.BoxGeometry(w, h, d), mat, parent, [x, y, z]);
  }
  function slab(w, d, h, mat, parent, x = 0, y = 0, z = 0, radius = 0.07) {
    const r = Math.min(radius, w / 2, d / 2);
    const s = new THREE.Shape();
    s.moveTo(-w / 2 + r, -d / 2);
    s.lineTo(w / 2 - r, -d / 2); s.quadraticCurveTo(w / 2, -d / 2, w / 2, -d / 2 + r);
    s.lineTo(w / 2, d / 2 - r); s.quadraticCurveTo(w / 2, d / 2, w / 2 - r, d / 2);
    s.lineTo(-w / 2 + r, d / 2); s.quadraticCurveTo(-w / 2, d / 2, -w / 2, d / 2 - r);
    s.lineTo(-w / 2, -d / 2 + r); s.quadraticCurveTo(-w / 2, -d / 2, -w / 2 + r, -d / 2);
    const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelSegments: 1, steps: 1, bevelSize: 0.018, bevelThickness: 0.015, curveSegments: 5 });
    g.rotateX(-Math.PI / 2); g.translate(0, -h / 2, 0);
    const vertices = g.getAttribute('position'), uv = g.getAttribute('uv');
    for (let i = 0; i < vertices.count; i++) uv.setXY(i, (vertices.getX(i) + w / 2) / w, (vertices.getZ(i) + d / 2) / d);
    uv.needsUpdate = true;
    return mesh(g, mat, parent, [x, y, z]);
  }
  function cylinder(radius, height, mat, parent, x, y, z, segments = 20) {
    return mesh(new THREE.CylinderGeometry(radius, radius, height, segments), mat, parent, [x, y, z]);
  }
  function label(text, w, h, parent, x, y, z, opts = {}) {
    const c = document.createElement('canvas'); c.width = 768; c.height = Math.max(64, Math.round(768 * h / w));
    const ctx = c.getContext('2d');
    if (opts.bg) { ctx.fillStyle = opts.bg; ctx.fillRect(0, 0, c.width, c.height); }
    ctx.fillStyle = opts.color || '#dde5d7';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const lines = text.split('\n');
    const fontSize = opts.fontSize || Math.floor(c.height / (lines.length * 1.35));
    ctx.font = `${opts.weight || 500} ${fontSize}px monospace`;
    lines.forEach((line, i) => ctx.fillText(line, c.width / 2, c.height / 2 + (i - (lines.length - 1) / 2) * fontSize * 1.3, c.width * 0.94));
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; textures.add(tex);
    const mat = new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.83, polygonOffset: true, polygonOffsetFactor: -2, side: THREE.DoubleSide });
    const m = mesh(new THREE.PlaneGeometry(w, h), mat, parent, [x, y, z]);
    m.rotation.x = -Math.PI / 2; m.castShadow = false;
    return m;
  }
  function screw(parent, x, y, z, radius = 0.09) {
    cylinder(radius, 0.035, steel, parent, x, y, z, 12);
    box(radius * 1.1, 0.01, 0.024, black, parent, x, y + 0.023, z);
  }
  function pinRow(parent, x, zStart, count, spacing = 0.19, baseY = 0.1, direction = 'z') {
    for (let i = 0; i < count; i++) {
      const px = direction === 'z' ? x : x + i * spacing;
      const pz = direction === 'z' ? zStart + i * spacing : zStart;
      box(0.14, 0.16, 0.14, black, parent, px, baseY, pz);
      box(0.045, 0.23, 0.045, gold, parent, px, baseY + 0.17, pz);
    }
  }
  function resistor(parent, x, y, z, orientation = 0) {
    const group = new THREE.Group(); group.position.set(x, y, z); group.rotation.y = orientation; parent.add(group);
    const body = cylinder(0.085, 0.36, material(0xbdc29a, 0.76), group, 0, 0, 0, 12); body.rotation.z = Math.PI / 2;
    [0x75442b, 0x202122, 0xaf4d35, 0xa38c44].forEach((color, i) => {
      const band = cylinder(0.088, 0.025, material(color), group, -0.13 + i * 0.085, 0, 0, 12); band.rotation.z = Math.PI / 2;
    });
    const lead = cylinder(0.016, 0.85, steel, group, 0, 0, 0, 6); lead.rotation.z = Math.PI / 2;
    return group;
  }
  const selectable = [];
  function interactive(group, mode) { group.userData.mode = mode; selectable.push(group); }
  const assemblies = [];
  function assembly(x, y, z, mode, rise = 1) {
    const group = new THREE.Group(); group.position.set(x, y, z);
    group.userData.baseY = y; group.userData.rise = rise; bench.add(group); assemblies.push(group);
    if (mode) interactive(group, mode);
    return group;
  }

  // A real-looking green cutting mat anchors the tiny laboratory.
  const matCanvas = document.createElement('canvas'); matCanvas.width = 1024; matCanvas.height = 768;
  const mctx = matCanvas.getContext('2d'); mctx.fillStyle = '#29372f'; mctx.fillRect(0, 0, 1024, 768);
  mctx.strokeStyle = '#394a3e'; mctx.lineWidth = 1;
  for (let x = 0; x < 1024; x += 32) { mctx.beginPath(); mctx.moveTo(x, 0); mctx.lineTo(x, 768); mctx.stroke(); }
  for (let y = 0; y < 768; y += 32) { mctx.beginPath(); mctx.moveTo(0, y); mctx.lineTo(1024, y); mctx.stroke(); }
  mctx.strokeStyle = '#4a5b4b'; mctx.strokeRect(24, 24, 976, 720);
  const matTexture = new THREE.CanvasTexture(matCanvas); matTexture.colorSpace = THREE.SRGBColorSpace; textures.add(matTexture);
  const cuttingMat = material(0xffffff, 0.99); cuttingMat.map = matTexture;
  slab(11.9, 8.5, 0.055, cuttingMat, bench, 0, -0.19, 0, 0.18);
  label('SULAV BADAL  /  SIGNAL BENCH', 3.3, 0.18, bench, -3.5, -0.153, 3.7, { color: '#92a68c' });
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(50, 50), new THREE.ShadowMaterial({ color: 0x050a07, opacity: 0.28 }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = -0.24; shadow.receiveShadow = true; scene.add(shadow);

  // Solderless breadboard, including the inset holes and painted power buses.
  const bread = new THREE.Group(); bread.position.set(-0.6, 0.15, 0.7); bench.add(bread); interactive(bread, 'embedded');
  const breadShell = slab(7.6, 4.65, 0.36, cream, bread, 0, 0, 0, 0.13);
  box(7.25, 0.018, 0.12, material(0xbbb8ab), bread, 0, 0.187, 0);
  const holeLocations = [];
  for (let col = 0; col < 31; col++) {
    const x = -3.3 + col * 0.22;
    for (const sign of [-1, 1]) {
      for (let row = 0; row < 5; row++) holeLocations.push([x, 0.185, sign * (0.31 + row * 0.255)]);
      holeLocations.push([x, 0.185, sign * 1.79], [x, 0.185, sign * 2.03]);
    }
  }
  const holeMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.077, 0.017, 0.077), material(0x45463d, 0.98), holeLocations.length);
  const dummy = new THREE.Object3D();
  holeLocations.forEach((p, i) => { dummy.position.set(...p); dummy.updateMatrix(); holeMesh.setMatrixAt(i, dummy.matrix); });
  holeMesh.receiveShadow = true; bread.add(holeMesh);
  for (const sign of [-1, 1]) {
    box(7.08, 0.007, 0.014, material(0xa65a4c, 1), bread, 0, 0.19, sign * 2.17);
    box(7.08, 0.007, 0.014, material(0x4e6b89, 1), bread, 0, 0.19, sign * 1.64);
    label('+', 0.15, 0.15, bread, -3.59, 0.2, sign * 2.03, { color: '#a24b3d' });
    label('−', 0.15, 0.15, bread, -3.59, 0.2, sign * 1.79, { color: '#4a657d' });
  }
  label('1   5   10   15   20   25   30', 6.8, 0.12, bread, 0, 0.204, -1.46, { color: '#797b6d' });
  label('A B C D E', 1.1, 0.12, bread, 0, 0.204, 1.45, { color: '#797b6d' });

  // ESP32 development board: pin headers, RF can, antenna, USB, and passives.
  const controller = assembly(-1.35, 0.62, 0.55, 'embedded', 1.15);
  controller.rotation.y = -0.025;
  const controllerShell = slab(1.75, 3.2, 0.095, greenPCB, controller);
  pinRow(controller, -0.72, -1.36, 15, 0.19, -0.01);
  pinRow(controller, 0.72, -1.36, 15, 0.19, -0.01);
  const rfShield = box(1.23, 0.13, 1.35, steel, controller, 0, 0.16, -0.25);
  const rfPrint = label('ESP32\nWROOM-32\nWi-Fi + Bluetooth', 1.15, 0.84, controller, 0, 0.23, -0.26, { color: '#3e4a46', weight: 600 });
  box(1.23, 0.075, 0.59, black, controller, 0, 0.12, -1.27);
  for (let i = 0; i < 5; i++) {
    box(0.06, 0.015, 0.31, gold, controller, -0.49 + i * 0.22, 0.165, -1.27);
    if (i < 4) box(0.22, 0.015, 0.045, gold, controller, -0.39 + i * 0.22, 0.165, -1.12 + (i % 2) * -0.29);
  }
  slab(0.59, 0.43, 0.23, steel, controller, 0, 0.17, 1.49, 0.04);
  box(0.43, 0.13, 0.035, black, controller, 0, 0.17, 1.72);
  box(0.31, 0.04, 0.05, cream, controller, 0, 0.145, 1.744);
  box(0.42, 0.095, 0.42, black, controller, 0, 0.1, 0.8);
  for (let i = 0; i < 6; i++) {
    const x = i % 2 ? -0.48 : 0.48;
    box(0.11, 0.07, 0.16, cream, controller, x, 0.1, 0.49 + Math.floor(i / 2) * 0.3);
    box(0.17, 0.04, 0.19, steel, controller, x, 0.065, 0.49 + Math.floor(i / 2) * 0.3);
  }
  for (const x of [-0.59, 0.59]) { box(0.19, 0.12, 0.24, steel, controller, x, 0.12, 1.34); box(0.11, 0.08, 0.12, black, controller, x, 0.21, 1.34); }
  label('EN', 0.18, 0.11, controller, -0.57, 0.065, 1.04);
  label('BOOT', 0.28, 0.11, controller, 0.56, 0.065, 1.04);
  const ledMaterial = new THREE.MeshStandardMaterial({ color: 0xa5c262, roughness: 0.48, emissive: 0x8cba38, emissiveIntensity: 0.8 });
  const statusLED = box(0.11, 0.055, 0.12, ledMaterial, controller, 0.49, 0.12, 0.21);

  // A PWM expansion board. The terminal block is green, the headers are gold.
  const driver = assembly(3.45, 0.16, 0.94, 'robotics', 0.75);
  driver.rotation.y = -0.12;
  const driverShell = slab(2.4, 3.15, 0.095, bluePCB, driver);
  for (const x of [-1.02, 1.02]) for (const z of [-1.37, 1.37]) { cylinder(0.105, 0.015, gold, driver, x, 0.06, z); cylinder(0.055, 0.019, black, driver, x, 0.075, z); }
  box(0.62, 0.1, 0.72, black, driver, 0, 0.13, -0.1);
  for (let i = 0; i < 10; i++) { box(0.09, 0.02, 0.04, steel, driver, -0.35, 0.08, -0.38 + i * 0.065); box(0.09, 0.02, 0.04, steel, driver, 0.35, 0.08, -0.38 + i * 0.065); }
  pinRow(driver, -0.83, -1.15, 13, 0.19, 0.08);
  pinRow(driver, -0.59, -1.15, 13, 0.19, 0.08);
  pinRow(driver, -0.35, -1.15, 13, 0.19, 0.08);
  const terminal = material(0x548453, 0.9);
  slab(0.68, 0.7, 0.4, terminal, driver, 0.65, 0.25, -0.98, 0.035);
  screw(driver, 0.49, 0.47, -0.98, 0.085); screw(driver, 0.8, 0.47, -0.98, 0.085);
  const cap = cylinder(0.18, 0.5, material(0x253e36, 0.42, 0.18), driver, 0.75, 0.32, 0.22);
  cylinder(0.17, 0.025, steel, driver, cap.position.x, 0.584, cap.position.z);
  box(0.2, 0.008, 0.016, black, driver, 0.75, 0.603, 0.22);
  label('PCA9685', 0.96, 0.22, driver, 0.52, 0.064, 0.78);
  label('16 CH PWM\nI²C · 50 Hz', 0.96, 0.34, driver, 0.52, 0.064, 1.18);

  // An ultrasonic module, stood at an angle like a loose component on a bench.
  const sensor = assembly(-3.37, 0.27, -2.2, 'sensing', 1.35);
  sensor.rotation.y = -0.15;
  const sensorFace = new THREE.Group(); sensorFace.rotation.x = 0.35; sensorFace.position.y = 0.44; sensor.add(sensorFace);
  const sensorShell = slab(2.55, 1.02, 0.09, bluePCB, sensorFace, 0, 0, 0, 0.05);
  for (const x of [-0.72, 0.72]) {
    cylinder(0.41, 0.34, steel, sensorFace, x, 0.22, 0, 32);
    cylinder(0.335, 0.012, material(0x424c47, 0.9, 0.3), sensorFace, x, 0.398, 0, 32);
    const inner = new THREE.Mesh(new THREE.CircleGeometry(0.305, 32), material(0x58625d, 0.65, 0.6));
    inner.rotation.x = -Math.PI / 2; inner.position.set(x, 0.407, 0); sensorFace.add(inner);
    // Dark concentric rims and a finely perforated grille read as real transducers.
    const grille = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.012, 0.012, 0.005, 5), black, 45);
    let n = 0;
    for (let gx = -3; gx <= 3; gx++) for (let gz = -3; gz <= 3; gz++) {
      if (gx * gx + gz * gz > 13) continue;
      dummy.position.set(x + gx * 0.07, 0.417, gz * 0.07); dummy.updateMatrix(); grille.setMatrixAt(n++, dummy.matrix);
    }
    grille.count = n; sensorFace.add(grille);
  }
  pinRow(sensorFace, -0.285, 0.45, 4, 0.19, -0.14, 'x');
  label('HC-SR04', 0.68, 0.13, sensorFace, 0, 0.058, -0.38);
  // Illustrative acoustic arcs: quiet, matte linework rather than glowing telemetry.
  const acoustic = new THREE.Group(); acoustic.visible = false; sensorFace.add(acoustic);
  const acousticArcs = [];
  for (let i = 0; i < 3; i++) {
    const arcMaterial = new THREE.MeshBasicMaterial({ color: 0xcbd2b8, transparent: true, opacity: 0.17 - i * 0.035, depthWrite: false, side: THREE.DoubleSide });
    const arc = mesh(new THREE.RingGeometry(0.52 + i * 0.25, 0.536 + i * 0.25, 64, 1, Math.PI * 0.08, Math.PI * 1.84), arcMaterial, acoustic, [0, 0.75 + i * 0.48, 0]);
    arc.rotation.x = -Math.PI / 2; arc.castShadow = false; arc.receiveShadow = false;
    acousticArcs.push(arc);
  }

  // Servo with translucent-blue housing, mounting ears, screws, cable and horn.
  const servo = assembly(2.3, 0.52, -2.18, 'robotics', 1.65);
  servo.rotation.y = 0.28;
  const servoBlue = material(0x225773, 0.52, 0.16);
  const servoShell = slab(1.21, 1.35, 1.15, servoBlue, servo, 0, 0.2, 0, 0.07);
  const servoCap = slab(1.25, 1.39, 0.16, black, servo, 0, 0.8, 0, 0.045);
  slab(1.77, 0.34, 0.09, servoBlue, servo, 0, 0.66, 0, 0.08);
  screw(servo, -0.75, 0.73, 0, 0.08); screw(servo, 0.75, 0.73, 0, 0.08);
  cylinder(0.28, 0.26, black, servo, 0, 0.95, -0.31, 20);
  const horn = new THREE.Group(); horn.position.set(0, 1.12, -0.31); servo.add(horn);
  slab(1.73, 0.29, 0.09, pale, horn, 0, 0, 0, 0.13);
  cylinder(0.24, 0.11, pale, horn, 0, 0, 0);
  screw(horn, 0, 0.07, 0, 0.07);
  for (const x of [-0.66, -0.45, 0.45, 0.66]) cylinder(0.032, 0.012, black, horn, x, 0.055, 0, 8);
  const servoLabel = label('MG90S\nMICRO SERVO', 0.92, 0.47, servo, 0, 0.19, 0.69, { color: '#d7d8c3', bg: '#263d39' });
  servoLabel.rotation.x = 0; servoLabel.rotation.y = 0;

  // Wires have physical insulation, bent leads and connector housings; no glow.
  const cableGroup = new THREE.Group(); bench.add(cableGroup);
  const cableMaterials = {
    red: material(0xa63f30, 0.87), yellow: material(0xbca34a, 0.9), blue: material(0x3b6b8c, 0.88),
    black: material(0x1b211d, 0.94), orange: material(0xa65e31, 0.85), white: material(0xd2d2bc, 0.9),
  };
  function wire(points, color, radius = 0.045, plugs = true) {
    const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)), false, 'centripetal');
    mesh(new THREE.TubeGeometry(curve, 42, radius, 7, false), cableMaterials[color], cableGroup);
    if (plugs) for (const point of [points[0], points[points.length - 1]]) {
      box(0.12, 0.23, 0.13, rubber, cableGroup, point[0], point[1] - 0.04, point[2]);
      box(0.028, 0.13, 0.028, steel, cableGroup, point[0], point[1] - 0.2, point[2]);
    }
  }
  wire([[-1.95, 0.9, 0.08], [-2.25, 1.35, -0.08], [-0.3, 1.55, -0.55], [1.45, 1.21, -0.33], [2.36, 0.59, 0.05]], 'yellow');
  wire([[-0.73, 0.9, 0.3], [-0.53, 1.65, 0.18], [0.65, 1.72, 0.27], [1.45, 1.28, 0.63], [2.58, 0.59, 0.44]], 'blue');
  wire([[-2.75, 0.48, 2.48], [-2.92, 1.45, 2.57], [-1.7, 1.8, 2.7], [0.05, 1.04, 2.66], [1.7, 0.47, 2.05], [3.98, 0.69, -0.12]], 'red', 0.055);
  wire([[-2.98, 0.48, 2.73], [-2.82, 0.77, 3.15], [-1.1, 0.47, 3.29], [1.22, 0.12, 3.1], [4.3, 0.1, 2.25], [4.13, 0.7, -0.12]], 'black', 0.054);
  wire([[-3.62, 0.56, -1.75], [-3.65, 1.12, -0.95], [-3.18, 1.5, -0.35], [-2.58, 0.5, 0.38]], 'orange');
  wire([[-3.37, 0.56, -1.75], [-3.3, 1.27, -1.25], [-2.95, 1.15, -0.54], [-2.36, 0.48, 0.13]], 'white');
  wire([[2.92, 0.6, -1.65], [3.46, 0.3, -1.56], [4.95, 0.04, -1.1], [4.88, 0.1, 0.7], [3.12, 0.56, 1.84]], 'orange', 0.037);
  wire([[2.92, 0.53, -1.65], [3.52, 0.22, -1.5], [5.05, 0.035, -0.95], [4.99, 0.08, 0.8], [2.9, 0.56, 1.84]], 'red', 0.037);
  wire([[2.92, 0.47, -1.65], [3.55, 0.15, -1.43], [5.15, 0.03, -0.8], [5.1, 0.07, 0.88], [2.68, 0.56, 1.84]], 'black', 0.037);
  // A handful of honest bench details: resistor leads, a loose capacitor and test pins.
  resistor(bread, 1.55, 0.31, 0.75, Math.PI / 2);
  resistor(bread, 2.22, 0.31, -0.7, Math.PI / 2);
  cylinder(0.15, 0.43, material(0x313f38, 0.4, 0.25), bread, 2.4, 0.43, 0.57);
  cylinder(0.14, 0.02, steel, bread, 2.4, 0.655, 0.57);
  for (const x of [2.92, 3.14]) box(0.03, 0.28, 0.03, copper, bread, x, 0.32, -0.3);
  const loose = new THREE.Group(); bench.add(loose); loose.position.set(-4.47, -0.01, 2.18); loose.rotation.y = -0.3;
  resistor(loose, 0, 0.12, 0); resistor(loose, 0.2, 0.12, 0.4, -0.3);

  // Small physical marker tabs connect the model to the content without a HUD.
  label('01 / COMPUTE', 1.28, 0.18, bench, -1.4, -0.145, 3.37, { color: '#a4b49d' });
  label('02 / MOTION', 1.23, 0.18, bench, 3.65, -0.145, 3.37, { color: '#a4b49d' });
  label('03 / SENSE', 1.18, 0.18, bench, -3.52, -0.145, -3.64, { color: '#a4b49d' });

  // Engineering vision reveals illustrative internals and the signal topology.
  // Housing materials are isolated so matte cables and other shared materials
  // retain their physical appearance when the overlay is enabled.
  const ghostShells = [];
  function inspectShell(object, opacity) {
    object.material = object.material.clone();
    const original = { opacity: object.material.opacity, color: object.material.color.clone(), transparent: object.material.transparent, depthWrite: object.material.depthWrite };
    const edgeMaterial = new THREE.LineBasicMaterial({ color: 0xb3d2c4, transparent: true, opacity: 0, depthWrite: false });
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(object.geometry, 24), edgeMaterial);
    edges.renderOrder = 7; edges.visible = false; object.add(edges);
    ghostShells.push({ object, opacity, original, edges });
  }
  inspectShell(breadShell, .11); inspectShell(controllerShell, .18);
  inspectShell(rfShield, .075); inspectShell(driverShell, .15);
  inspectShell(sensorShell, .2); inspectShell(servoShell, .075); inspectShell(servoCap, .09);
  const chipInterior = new THREE.Group(); chipInterior.visible = false; controller.add(chipInterior);
  box(.79, .065, .83, material(0x1b2e25, .4, .12), chipInterior, 0, .075, -.25);
  box(.34, .017, .36, material(0xb79562, .43, .65), chipInterior, 0, .118, -.25);
  for (let i = 0; i < 8; i++) {
    const z = -.58 + i * .09;
    box(.19, .018, .024, copper, chipInterior, -.46, .09, z);
    box(.19, .018, .024, copper, chipInterior, .46, .09, z);
  }
  const servoInterior = new THREE.Group(); servoInterior.visible = false; servo.add(servoInterior);
  const motor = cylinder(.27, .66, steel, servoInterior, .04, .12, .25, 24); motor.rotation.x = Math.PI / 2;
  for (let i = 0; i < 5; i++) {
    const winding = new THREE.Mesh(new THREE.TorusGeometry(.22, .025, 6, 22), copper);
    winding.position.set(.04, .12, .06 + i * .085); servoInterior.add(winding);
  }
  const internalGears = [];
  function gear(x, y, z, radius, teeth) {
    const group = new THREE.Group(); group.position.set(x, y, z); servoInterior.add(group);
    cylinder(radius, .075, gold, group, 0, 0, 0, 24);
    cylinder(.052, .14, steel, group, 0, 0, 0, 12);
    for (let i = 0; i < teeth; i++) {
      const angle = i / teeth * Math.PI * 2;
      const tooth = box(radius * .26, .073, radius * .27, gold, group, Math.cos(angle) * radius, 0, Math.sin(angle) * radius);
      tooth.rotation.y = -angle;
    }
    internalGears.push(group);
  }
  gear(-.28, .34, -.08, .19, 12); gear(.22, .49, -.15, .23, 14); gear(0, .67, -.31, .28, 16);
  const innerBoard = slab(.82, .72, .045, greenPCB, servoInterior, 0, -.29, .1, .025);
  box(.27, .07, .27, black, servoInterior, 0, -.23, .2);

  const signalLayer = new THREE.Group(); signalLayer.visible = false; bench.add(signalLayer);
  const pulseGeometry = new THREE.SphereGeometry(.065, 10, 8);
  const signalRoutes = [
    { from: sensor, a: [0, .94, .2], to: controller, b: [-.7, .25, .55], color: 0xaed3c2, lift: .55 },
    { from: controller, a: [.7, .25, .1], to: driver, b: [-.78, .32, .4], color: 0xe2b47b, lift: 1.1 },
    { from: driver, a: [.2, .32, -1.15], to: servo, b: [.32, .58, .42], color: 0xa9c9d0, lift: .54 }
  ];
  for (const route of signalRoutes) {
    route.material = new THREE.MeshBasicMaterial({ color: route.color, transparent: true, opacity: 0, depthWrite: false });
    route.tube = new THREE.Mesh(new THREE.BufferGeometry(), route.material); route.tube.renderOrder = 10;
    signalLayer.add(route.tube);
    route.pulses = [0, 1].map(() => {
      const pulse = new THREE.Mesh(pulseGeometry, new THREE.MeshBasicMaterial({ color: route.color, transparent: true, opacity: 1, depthWrite: false }));
      pulse.renderOrder = 11; signalLayer.add(pulse); return pulse;
    });
  }
  const fromPoint = new THREE.Vector3(), toPoint = new THREE.Vector3();
  let previousRouteHeight = Number.NaN;
  function updateSignalRoutes() {
    bench.updateMatrixWorld(true);
    for (const route of signalRoutes) {
      fromPoint.set(...route.a); route.from.localToWorld(fromPoint); bench.worldToLocal(fromPoint);
      toPoint.set(...route.b); route.to.localToWorld(toPoint); bench.worldToLocal(toPoint);
      const midA = fromPoint.clone().lerp(toPoint, .27); midA.y = Math.max(fromPoint.y, toPoint.y) + route.lift;
      const midB = fromPoint.clone().lerp(toPoint, .73); midB.y = midA.y;
      route.curve = new THREE.CatmullRomCurve3([fromPoint.clone(), midA, midB, toPoint.clone()], false, 'centripetal');
      route.tube.geometry.dispose(); route.tube.geometry = new THREE.TubeGeometry(route.curve, 42, .014, 5, false);
    }
  }
  const overlayAnchors = [
    { id: 'controller', object: controller, point: new THREE.Vector3(0, .31, -.1), title: 'MCU / ESP32', detail: 'GPIO 21 SDA · GPIO 22 SCL' },
    { id: 'sensor', object: sensor, point: new THREE.Vector3(0, 1.15, 0), title: 'SENSOR INPUT', detail: 'TRIG / ECHO · illustrative signal' },
    { id: 'driver', object: driver, point: new THREE.Vector3(.1, .38, .2), title: 'PWM DRIVER', detail: 'I²C input · 50 Hz servo output' },
    { id: 'servo', object: servo, point: new THREE.Vector3(0, 1.35, -.31), title: 'ACTUATOR', detail: 'PWM command → shaft position' }
  ];
  const projected = new THREE.Vector3();
  let vision = false, visionBlend = 0, journey = null, journeyCurrent = 0, lastOverlay = -100;
  const cameraGoal = new THREE.Vector3(), cameraLook = target.clone(), lookGoal = target.clone();
  let cameraInitialized = false;

  let mode = 'embedded', powered = true, exploded = false, disposed = false, visible = true, suspended = false;
  let inputValue = null;
  let yaw = 0.72, pitch = 0.8, goalYaw = yaw, goalPitch = pitch;
  let baseRadius = 17.5, frameId = 0, previousTime = 0, servoTime = 0, settleFrames = 100;
  const raycaster = new THREE.Raycaster(); const pointer = new THREE.Vector2();
  const position = new THREE.Vector3();
  let pointerDown = null;
  const point = event => ({ x: event.clientX, y: event.clientY });
  function invalidate() { settleFrames = 60; if (!frameId && visible && !disposed && !suspended && !document.hidden) frameId = requestAnimationFrame(tick); }
  function setSuspended(value) { suspended = Boolean(value); if (suspended) { cancelAnimationFrame(frameId); frameId = 0; previousTime = 0; } else invalidate(); }
  function setVision(value) {
    if (disposed) return;
    vision = Boolean(value);
    if (!vision) onOverlay?.([]);
    lastOverlay = -100; invalidate();
  }
  function setJourney(value) {
    if (disposed) return;
    if (value === null || value === undefined) journey = null;
    else if (Number.isFinite(Number(value))) {
      const next = THREE.MathUtils.clamp(Number(value), 0, 1);
      if (journey === null) journeyCurrent = next;
      journey = next;
      pointerDown = null;
    }
    invalidate();
  }
  function setMode(next) { if (['embedded', 'robotics', 'sensing'].includes(next)) mode = next; invalidate(); }
  function setInput(value) {
    const numeric = Number(value);
    if (!Number.isFinite(numeric)) return;
    inputValue = THREE.MathUtils.clamp(numeric, 0, 1);
    invalidate();
  }
  function setExploded(value) { exploded = Boolean(value); invalidate(); }
  function setPower(value) { powered = Boolean(value); ledMaterial.emissiveIntensity = powered ? 0.8 : 0; ledMaterial.color.setHex(powered ? 0xa5c262 : 0x34432c); invalidate(); }
  function resetView() { goalYaw = 0.72; goalPitch = 0.8; invalidate(); }
  function pick(event) {
    const rect = canvas.getBoundingClientRect();
    pointer.set((event.clientX - rect.left) / rect.width * 2 - 1, -(event.clientY - rect.top) / rect.height * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
    const hit = raycaster.intersectObjects(selectable, true)[0];
    if (hit) {
      let obj = hit.object;
      while (obj && !obj.userData.mode) obj = obj.parent;
      if (obj?.userData.mode) { setMode(obj.userData.mode); onSelect?.(obj.userData.mode); }
    }
  }
  function down(event) {
    if (journey !== null) return;
    if (event.button !== undefined && event.button !== 0) return;
    pointerDown = { ...point(event), lastX: event.clientX, lastY: event.clientY, distance: 0, touch: event.pointerType === 'touch' };
    if (!pointerDown.touch) canvas.setPointerCapture?.(event.pointerId);
  }
  function move(event) {
    if (!pointerDown) return;
    const dx = event.clientX - pointerDown.lastX, dy = event.clientY - pointerDown.lastY;
    const totalX = event.clientX - pointerDown.x, totalY = event.clientY - pointerDown.y;
    pointerDown.distance = Math.hypot(totalX, totalY);
    if (!pointerDown.touch || Math.abs(totalX) > Math.abs(totalY) + 6) {
      goalYaw -= dx * 0.006;
      if (!pointerDown.touch) goalPitch = THREE.MathUtils.clamp(goalPitch + dy * 0.004, 0.48, 1.1);
      goalYaw = THREE.MathUtils.clamp(goalYaw, -0.58, 1.57);
      invalidate();
    }
    pointerDown.lastX = event.clientX; pointerDown.lastY = event.clientY;
  }
  function up(event) { if (pointerDown && pointerDown.distance < 7) pick(event); pointerDown = null; }
  function cancel() { pointerDown = null; }
  function keys(event) {
    if (journey !== null) return;
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home'].includes(event.key)) return;
    event.preventDefault();
    if (event.key === 'Home') resetView();
    else {
      if (event.key === 'ArrowLeft') goalYaw -= 0.13;
      if (event.key === 'ArrowRight') goalYaw += 0.13;
      if (event.key === 'ArrowUp') goalPitch -= 0.08;
      if (event.key === 'ArrowDown') goalPitch += 0.08;
      goalPitch = THREE.MathUtils.clamp(goalPitch, 0.48, 1.1); goalYaw = THREE.MathUtils.clamp(goalYaw, -0.58, 1.57); invalidate();
    }
  }
  canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', cancel); canvas.addEventListener('keydown', keys);
  function resize() {
    const width = Math.max(1, container.clientWidth), height = Math.max(1, container.clientHeight);
    renderer.setSize(width, height, false); camera.aspect = width / height; camera.updateProjectionMatrix();
    baseRadius = Math.max(17.5, 16 / camera.aspect); invalidate();
  }
  const resizeObserver = new ResizeObserver(resize); resizeObserver.observe(container);
  const intersection = new IntersectionObserver(entries => {
    visible = entries[0].isIntersecting;
    if (visible) invalidate(); else { cancelAnimationFrame(frameId); frameId = 0; previousTime = 0; }
  }, { rootMargin: '160px' });
  intersection.observe(container);
  function visibility() { if (document.hidden) { cancelAnimationFrame(frameId); frameId = 0; previousTime = 0; } else invalidate(); }
  document.addEventListener('visibilitychange', visibility);

  let ready = false;
  function tick(time) {
    frameId = 0;
    if (disposed || !visible || suspended || document.hidden) return;
    const dt = previousTime ? Math.min((time - previousTime) / 1000, 0.05) : 0.016;
    previousTime = time;
    const ease = reducedMotion ? 1 : 1 - Math.exp(-dt * 8);
    yaw = THREE.MathUtils.lerp(yaw, goalYaw, ease); pitch = THREE.MathUtils.lerp(pitch, goalPitch, ease);
    if (journey !== null) {
      journeyCurrent = reducedMotion ? 0 : THREE.MathUtils.lerp(journeyCurrent, journey, ease);
      const shot = sampleJourneyCamera(journeyCurrent, camera.aspect);
      cameraGoal.fromArray(shot.position); lookGoal.fromArray(shot.target);
    } else {
      position.set(Math.sin(yaw) * Math.cos(pitch) * baseRadius, Math.sin(pitch) * baseRadius, Math.cos(yaw) * Math.cos(pitch) * baseRadius);
      cameraGoal.copy(position).add(target); lookGoal.copy(target);
    }
    if (!cameraInitialized || reducedMotion) { camera.position.copy(cameraGoal); cameraLook.copy(lookGoal); cameraInitialized = true; }
    else { camera.position.lerp(cameraGoal, ease); cameraLook.lerp(lookGoal, ease); }
    camera.lookAt(cameraLook);
    for (const group of assemblies) {
      const rise = exploded ? group.userData.rise : 0;
      group.position.y = THREE.MathUtils.lerp(group.position.y, group.userData.baseY + rise, ease);
    }
    acoustic.visible = powered && mode === 'sensing';
    const signalInput = inputValue ?? 0.5;
    acousticArcs.forEach((arc, i) => {
      const spread = 0.72 + signalInput * 0.7;
      arc.scale.set(spread, spread, spread);
      arc.position.y = 0.68 + i * (0.28 + signalInput * 0.5);
      arc.material.opacity = (0.22 - i * 0.04) * (1 - signalInput * 0.25);
    });
    if (powered) {
      if (!reducedMotion) servoTime += dt;
      if (mode === 'robotics') {
        const angle = inputValue === null ? (reducedMotion ? 0 : Math.sin(servoTime * 1.1) * 0.72) : (inputValue - 0.5) * 1.9;
        horn.rotation.y = THREE.MathUtils.lerp(horn.rotation.y, angle, ease);
      } else horn.rotation.y = THREE.MathUtils.lerp(horn.rotation.y, 0.2, ease * 0.35);
      const heartbeatRate = inputValue === null ? 2.8 : (.5 + signalInput * 3.5) * Math.PI * 2;
      ledMaterial.emissiveIntensity = reducedMotion ? 0.8 : 0.6 + Math.pow(Math.max(0, Math.sin(servoTime * heartbeatRate)), 12) * 0.5;
    }
    visionBlend = THREE.MathUtils.lerp(visionBlend, vision ? 1 : 0, ease);
    if (Math.abs(visionBlend - (vision ? 1 : 0)) < .002) visionBlend = vision ? 1 : 0;
    for (const shell of ghostShells) {
      const transparent = visionBlend > .001 || shell.original.transparent;
      if (shell.object.material.transparent !== transparent) { shell.object.material.transparent = transparent; shell.object.material.needsUpdate = true; }
      shell.object.material.opacity = THREE.MathUtils.lerp(shell.original.opacity, shell.opacity, visionBlend);
      shell.object.material.depthWrite = visionBlend < .02 && shell.original.depthWrite;
      shell.object.castShadow = visionBlend < .3;
      shell.edges.visible = visionBlend > .01; shell.edges.material.opacity = visionBlend * .62;
    }
    rfPrint.material.opacity = 1 - visionBlend * .92;
    holeMesh.material.transparent = visionBlend > .01; holeMesh.material.opacity = 1 - visionBlend * .75;
    chipInterior.visible = servoInterior.visible = signalLayer.visible = visionBlend > .01;
    internalGears.forEach((gear, i) => { gear.rotation.y = horn.rotation.y * (i % 2 ? -2.4 : 1.6); });
    const routeHeight = assemblies.reduce((sum, group) => sum + group.position.y, 0);
    if (visionBlend > .01) {
      if (!Number.isFinite(previousRouteHeight) || Math.abs(previousRouteHeight - routeHeight) > .006) {
        updateSignalRoutes(); previousRouteHeight = routeHeight;
      }
      signalRoutes.forEach((route, index) => {
        route.material.opacity = visionBlend * (powered ? .74 : .23);
        route.pulses.forEach((pulse, n) => {
          pulse.visible = powered;
          const phase = reducedMotion ? .35 + n * .45 : (servoTime * .3 + index * .23 + n * .5) % 1;
          if (route.curve) pulse.position.copy(route.curve.getPoint(phase));
          pulse.material.opacity = visionBlend;
        });
      });
    }
    if (!reducedMotion || settleFrames > 0 || !ready) {
      renderer.render(scene, camera); settleFrames--;
      if (vision && typeof onOverlay === 'function' && time - lastOverlay >= 50) {
        lastOverlay = time;
        onOverlay(overlayAnchors.map(anchor => {
          projected.copy(anchor.point); anchor.object.localToWorld(projected); projected.project(camera);
          return { id: anchor.id, title: anchor.title, detail: anchor.detail, x: (projected.x + 1) / 2, y: (1 - projected.y) / 2,
            visible: projected.z > -1 && projected.z < 1 && Math.abs(projected.x) < 1.12 && Math.abs(projected.y) < 1.12 };
        }));
      }
      if (!ready) { ready = true; onReady?.({ webgl: true }); }
    }
    if (!reducedMotion || settleFrames > 0) frameId = requestAnimationFrame(tick);
  }
  resize(); invalidate();
  function dispose() {
    if (disposed) return;
    disposed = true; onOverlay?.([]); cancelAnimationFrame(frameId); resizeObserver.disconnect(); intersection.disconnect();
    document.removeEventListener('visibilitychange', visibility);
    canvas.removeEventListener('pointerdown', down); canvas.removeEventListener('pointermove', move);
    canvas.removeEventListener('pointerup', up); canvas.removeEventListener('pointercancel', cancel); canvas.removeEventListener('keydown', keys);
    const geometries = new Set(), materials = new Set();
    scene.traverse(obj => { if (obj.geometry) geometries.add(obj.geometry); if (obj.material) (Array.isArray(obj.material) ? obj.material : [obj.material]).forEach(m => materials.add(m)); });
    geometries.forEach(g => g.dispose()); materials.forEach(m => m.dispose()); textures.forEach(t => t.dispose());
    environment.dispose(); renderer.dispose(); canvas.remove();
  }
  return { setMode, setInput, setExploded, setPower, setSuspended, setVision, setJourney, resetView, dispose };
}
