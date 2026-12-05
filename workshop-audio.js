const scenes = new Set(['home', 'project', 'solder', 'balance', 'silent']);
const clamp = (value, min = 0, max = 1) => Math.max(min, Math.min(max, Number.isFinite(Number(value)) ? Number(value) : min));

/** Quiet synthesis targets. Motion is a normalized 0–1 activity strength. */
export function sampleSoundProfile(scene = 'silent', { progress = 0, phase = '', motion = 0, power = true } = {}) {
  const p = clamp(progress), activity = clamp(motion);
  const profile = { humGain: 0, humFrequency: 57, servoGain: 0, servoFrequency: 170, hissGain: 0, hissFrequency: 2450 };
  if (!power || !scenes.has(scene) || scene === 'silent') return profile;
  if (scene === 'home') {
    profile.humGain = .0022;
    if (phase === 'robotics' || phase === 'motion') {
      profile.servoGain = activity * .010;
      profile.servoFrequency = 145 + activity * 90;
    }
  } else if (scene === 'project') {
    profile.humGain = .0012;
    profile.servoGain = activity * (phase === 'walk' ? .019 : .0075);
    profile.servoFrequency = phase === 'walk' ? 154 + Math.sin(p * 29) * 25 + activity * 34 : 168 + activity * 28;
  } else if (scene === 'solder') {
    profile.humGain = .0008;
    if (phase === 'flow') profile.hissGain = activity * .014;
    profile.hissFrequency = 2200 + p * 500;
  } else if (scene === 'balance') {
    profile.humGain = .0012;
    profile.servoGain = activity * .021;
    profile.servoFrequency = 126 + activity * 140;
  }
  return profile;
}

/** Local, opt-in workshop textures. No context is created until setEnabled(true). */
export function createWorkshopAudio() {
  let context = null, graph = null, enabled = false, disposed = false;
  let manuallySuspended = false, pageHidden = typeof document !== 'undefined' && document.hidden;
  let suspendTimer = 0, revision = 0, scene = 'silent', options = { progress: 0, phase: '', motion: 0, power: true };
  let lastSceneTime = 0, lastCueTime = -Infinity, flowUntil = -Infinity;
  const activeCues = new Set(), maxCues = 5;
  const AudioContextType = () => globalThis.AudioContext || globalThis.webkitAudioContext;
  const blocked = () => disposed || !enabled || manuallySuspended || pageHidden;
  const safely = action => { try { action(); } catch {} };

  function target(param, value, timeConstant = .045, tail = 0) {
    if (!param || !context) return;
    const now = context.currentTime;
    safely(() => {
      if (typeof param.cancelAndHoldAtTime === 'function') param.cancelAndHoldAtTime(now);
      else param.cancelScheduledValues(now);
      param.setTargetAtTime(value, now, timeConstant);
      if (tail) param.setTargetAtTime(0, now + tail, .12);
    });
  }

  function noiseBuffer(ctx) {
    const buffer = ctx.createBuffer(1, Math.round(ctx.sampleRate * 1.5), ctx.sampleRate);
    const samples = buffer.getChannelData(0);
    let seed = 37291;
    for (let i = 0; i < samples.length; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      samples[i] = (seed / 4294967296) * 2 - 1;
    }
    return buffer;
  }

  function ensureContext() {
    if (context || disposed) return Boolean(context);
    const Type = AudioContextType();
    if (!Type) return false;
    const ctx = new Type({ latencyHint: 'interactive' });
    context = ctx;
    const master = ctx.createGain(), compressor = ctx.createDynamicsCompressor();
    master.gain.value = 0;
    compressor.threshold.value = -25; compressor.knee.value = 18;
    compressor.ratio.value = 4; compressor.attack.value = .008; compressor.release.value = .15;
    master.connect(compressor); compressor.connect(ctx.destination);
    const hum = ctx.createOscillator(), humGain = ctx.createGain();
    hum.type = 'sine'; hum.frequency.value = 57; humGain.gain.value = 0;
    hum.connect(humGain); humGain.connect(master);
    const servo = ctx.createOscillator(), servoFilter = ctx.createBiquadFilter(), servoGain = ctx.createGain();
    servo.type = 'triangle'; servo.frequency.value = 170;
    servoFilter.type = 'lowpass'; servoFilter.frequency.value = 840; servoFilter.Q.value = .45; servoGain.gain.value = 0;
    servo.connect(servoFilter); servoFilter.connect(servoGain); servoGain.connect(master);
    const noise = noiseBuffer(ctx), hiss = ctx.createBufferSource(), hissFilter = ctx.createBiquadFilter(), hissGain = ctx.createGain();
    hiss.buffer = noise; hiss.loop = true; hissFilter.type = 'bandpass'; hissFilter.frequency.value = 2450; hissFilter.Q.value = .55; hissGain.gain.value = 0;
    hiss.connect(hissFilter); hissFilter.connect(hissGain); hissGain.connect(master);
    graph = { master, compressor, hum, humGain, servo, servoFilter, servoGain, hiss, hissFilter, hissGain, noise };
    hum.start(); servo.start(); hiss.start();
    return true;
  }

  function stopCue(voice, fade = true) {
    if (!context || voice.stopped) return;
    voice.stopped = true;
    const now = context.currentTime;
    for (const gain of voice.gains) target(gain.gain, 0, fade ? .008 : .001);
    for (const source of voice.sources) safely(() => source.stop(now + (fade ? .035 : 0)));
    activeCues.delete(voice);
  }

  function stopCues() { for (const voice of [...activeCues]) stopCue(voice); }

  function updateGraph({ enteringFlow = false } = {}) {
    if (!context || !graph || blocked() || context.state !== 'running') return;
    const wallTime = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const profile = sampleSoundProfile(scene, { ...options, motion: wallTime - lastSceneTime < 350 ? options.motion : 0 });
    target(graph.master.gain, .48, .035);
    target(graph.humGain.gain, profile.humGain, .16);
    target(graph.hum.frequency, profile.humFrequency, .2);
    target(graph.servo.frequency, profile.servoFrequency, .065);
    target(graph.servoGain.gain, profile.servoGain, .035, profile.servoGain > 0 ? .20 : 0);
    target(graph.hissFilter.frequency, profile.hissFrequency, .12);
    // A single short wetting sound is enough when the joint takes shape.
    if (enteringFlow && options.power) flowUntil = context.currentTime + .22;
    const flowWindow = options.power && scene === 'solder' && options.phase === 'flow' && context.currentTime < flowUntil;
    const hissGain = flowWindow ? Math.max(profile.hissGain, .009) : profile.hissGain;
    target(graph.hissGain.gain, hissGain, .045, hissGain > 0 ? Math.max(.22, flowUntil - context.currentTime) : 0);
  }

  function muteAndSuspend() {
    clearTimeout(suspendTimer); suspendTimer = 0;
    if (!context || !graph) return;
    stopCues(); target(graph.master.gain, 0, .012);
    target(graph.servoGain.gain, 0, .012); target(graph.hissGain.gain, 0, .012); target(graph.humGain.gain, 0, .012);
    suspendTimer = setTimeout(() => {
      suspendTimer = 0;
      if (!blocked() || !context || context.state === 'closed') return;
      safely(() => Promise.resolve(context.suspend()).catch(() => {}));
    }, 85);
  }

  function resumeIfAllowed() {
    clearTimeout(suspendTimer); suspendTimer = 0;
    if (!context || blocked()) return;
    const current = revision;
    safely(() => Promise.resolve(context.resume()).then(() => {
      if (current === revision && !blocked()) updateGraph();
    }).catch(() => {}));
  }

  async function setEnabled(value) {
    const requested = Boolean(value);
    revision++;
    if (disposed) return false;
    if (!requested) { enabled = false; muteAndSuspend(); return false; }
    try {
      if (!ensureContext()) return false;
      enabled = true;
      if (manuallySuspended || pageHidden) { muteAndSuspend(); return true; }
      clearTimeout(suspendTimer); suspendTimer = 0;
      await context.resume();
      if (disposed || !enabled) return false;
      if (blocked()) muteAndSuspend(); else updateGraph();
      return true;
    } catch {
      enabled = false; clearTimeout(suspendTimer); suspendTimer = 0;
      if (context) safely(() => Promise.resolve(context.close()).catch(() => {}));
      context = null; graph = null;
      return false;
    }
  }

  function setScene(nextScene, nextOptions = {}) {
    const next = scenes.has(nextScene) ? nextScene : 'silent';
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const prior = options, sameScene = next === scene;
    const progress = clamp(nextOptions.progress ?? (sameScene ? prior.progress : 0));
    const elapsed = Math.max(16, now - lastSceneTime);
    const motion = nextOptions.motion === undefined
      ? sameScene ? clamp(Math.abs(progress - prior.progress) * 1000 / elapsed * 4) : 0
      : clamp(nextOptions.motion);
    const phase = String(nextOptions.phase ?? (sameScene ? prior.phase : ''));
    const enteringFlow = next === 'solder' && phase === 'flow' && (!sameScene || prior.phase !== 'flow');
    const touchesJoint = next === 'solder' && sameScene && prior.progress < .33 && progress >= .33 && progress < .45;
    scene = next; options = { progress, phase, motion, power: nextOptions.power !== false }; lastSceneTime = now;
    updateGraph({ enteringFlow });
    if (touchesJoint) cue('contact', .55);
  }

  function cue(kind = 'switch', intensity = 1) {
    if (!context || !graph || blocked() || context.state !== 'running') return false;
    const level = clamp(intensity), now = context.currentTime;
    if (!level || now - lastCueTime < .045) return false;
    lastCueTime = now;
    while (activeCues.size >= maxCues) stopCue(activeCues.values().next().value, false);
    const spec = {
      power: { duration: .115, noise: .045, tone: .033, frequency: 107, cutoff: 1500 },
      switch: { duration: .055, noise: .034, tone: .012, frequency: 205, cutoff: 2100 },
      contact: { duration: .042, noise: .023, tone: .012, frequency: 680, cutoff: 2600 },
      nudge: { duration: .095, noise: .020, tone: .028, frequency: 94, cutoff: 900 }
    }[kind] || { duration: .055, noise: .025, tone: .010, frequency: 190, cutoff: 1600 };
    const source = context.createBufferSource(), filter = context.createBiquadFilter(), noiseGain = context.createGain();
    source.buffer = graph.noise; filter.type = 'lowpass'; filter.frequency.value = spec.cutoff; filter.Q.value = .45;
    noiseGain.gain.setValueAtTime(.00001, now); noiseGain.gain.exponentialRampToValueAtTime(Math.max(.00002, spec.noise * level), now + .002);
    noiseGain.gain.exponentialRampToValueAtTime(.00001, now + spec.duration);
    source.connect(filter); filter.connect(noiseGain); noiseGain.connect(graph.master);
    const tone = context.createOscillator(), toneGain = context.createGain();
    tone.type = 'sine'; tone.frequency.setValueAtTime(spec.frequency, now); tone.frequency.exponentialRampToValueAtTime(spec.frequency * .72, now + spec.duration);
    toneGain.gain.setValueAtTime(Math.max(.00002, spec.tone * level), now); toneGain.gain.exponentialRampToValueAtTime(.00001, now + spec.duration);
    tone.connect(toneGain); toneGain.connect(graph.master);
    const voice = { sources: [source, tone], gains: [noiseGain, toneGain], nodes: [source, filter, noiseGain, tone, toneGain], stopped: false };
    activeCues.add(voice);
    tone.onended = () => { activeCues.delete(voice); for (const node of voice.nodes) safely(() => node.disconnect()); };
    source.start(now); source.stop(now + spec.duration + .008); tone.start(now); tone.stop(now + spec.duration + .012);
    return true;
  }

  function setSuspended(value) {
    const next = Boolean(value);
    if (manuallySuspended === next) return;
    manuallySuspended = next; revision++;
    if (blocked()) muteAndSuspend(); else resumeIfAllowed();
  }

  function visibilityChanged() {
    const next = Boolean(document.hidden);
    if (pageHidden === next) return;
    pageHidden = next; revision++;
    if (blocked()) muteAndSuspend(); else resumeIfAllowed();
  }
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', visibilityChanged);

  function getState() {
    return { enabled, suspended: manuallySuspended || pageHidden, scene, available: Boolean(AudioContextType()), contextState: context?.state || 'uninitialized', activeCues: activeCues.size, disposed };
  }

  function dispose() {
    if (disposed) return;
    disposed = true; enabled = false; revision++; clearTimeout(suspendTimer); suspendTimer = 0;
    if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', visibilityChanged);
    stopCues();
    if (context && graph) {
      for (const source of [graph.hum, graph.servo, graph.hiss]) safely(() => source.stop());
      for (const [name, node] of Object.entries(graph)) if (name !== 'noise' && typeof node?.disconnect === 'function') safely(() => node.disconnect());
      Promise.resolve(context.close()).catch(() => {});
    }
    graph = null; context = null;
  }
  return { setEnabled, setScene, cue, setSuspended, dispose, getState };
}
