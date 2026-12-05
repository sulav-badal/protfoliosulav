import { initProjectJourney } from './project-journey.js?v=project-pages-1';

const $ = selector => document.querySelector(selector);
const scene = $('#hexabot-scene');
const viewport = $('.hexabot-viewport');
const overlay = $('#hexabot-overlay');
const playButton = $('#hexabot-play');
const scrubber = $('#hexabot-gait');
const status = $('#hexabot-status');
const motionQuery = matchMedia('(prefers-reduced-motion: reduce)');
const modes = {
  walk: { progress: 0, label: '01 · WALK', kicker: 'SIX LEGS / THREE JOINTS EACH', title: 'A gait, one foot at a time.', text: 'The study moves forward and back through a planted-foot gait. Each leg has a hip, upper link, and lower link.', path: 'ESP32 → PWM controllers → servos' },
  controller: { progress: .46, label: '02 · ESP32', kicker: 'THE CONTROLLER / ESP32', title: 'Where the commands begin.', text: 'My ESP32 talks to both servo controllers over I²C. GPIO 21 and 22 carry the communication between the boards.', path: 'ESP32 · GPIO 21 / 22 · I²C' },
  driver: { progress: .68, label: '03 · WIRING', kicker: 'THE DISTRIBUTION / DUAL PCA9685', title: 'Two boards. Eighteen outputs.', text: 'I wired the MG90S servos through two PWM controllers. The control signal and the regulated 5 V servo supply each have their own job.', path: '0x40 + 0x60 · 50 Hz PWM · 5 V servo rail' },
  actuator: { progress: .88, label: '04 · JOINTS', kicker: 'THE PHYSICAL PART / MG90S', title: 'The small parts add up.', text: 'Printed links, servo pivots, routed wires, and calibration at each joint. Three degrees of freedom give every leg its movement.', path: '6 legs × 3 MG90S joints · 24 printed parts' }
};
const labelElements = new Map();
let mode = 'walk';
let playing = !motionQuery.matches;
let visible = true;
let disposed = false;
let webgl = true;
let timer = 0;
let lastTime = 0;
let walkTime = 0;
let lastUiUpdate = 0;
let journey;

function announce(message) { status.textContent = message; }
function updatePlayback() {
  playButton.textContent = playing ? 'Pause walking' : 'Play walking';
  playButton.setAttribute('aria-pressed', String(playing));
  playButton.disabled = !webgl;
  scrubber.disabled = !webgl;
}
function renderLabels(labels) {
  const current = new Set();
  for (const label of labels) {
    if (!label.visible) continue;
    current.add(label.id);
    let element = labelElements.get(label.id);
    if (!element) {
      element = document.createElement('div');
      element.className = 'hexabot-label';
      element.append(document.createElement('strong'), document.createElement('span'));
      overlay.append(element);
      labelElements.set(label.id, element);
    }
    element.firstElementChild.textContent = label.title;
    element.lastElementChild.textContent = label.detail;
    element.style.left = `${label.x * 100}%`;
    element.style.top = `${label.y * 100}%`;
    element.hidden = false;
  }
  for (const [id, element] of labelElements) element.hidden = !current.has(id);
}
function stopTimer() { cancelAnimationFrame(timer); timer = 0; lastTime = 0; }
function canPlay() { return playing && webgl && visible && !document.hidden && !disposed && mode === 'walk'; }
function syncActivity() {
  const active = visible && !document.hidden && !disposed;
  journey?.setSuspended(!active);
  if (canPlay()) { if (!timer) timer = requestAnimationFrame(tick); }
  else stopTimer();
}
function tick(now) {
  timer = 0;
  if (!canPlay()) { lastTime = 0; return; }
  const dt = lastTime ? Math.min((now - lastTime) / 1000, .05) : 0;
  lastTime = now;
  // A smooth forward/back cycle reverses at rest, keeping the camera and feet continuous.
  walkTime = (walkTime + dt * .48) % (Math.PI * 2);
  const progress = .13 * (1 - Math.cos(walkTime));
  journey?.setProgress(progress);
  if (now - lastUiUpdate > 80) { scrubber.value = String(Math.round(progress * 1000)); lastUiUpdate = now; }
  timer = requestAnimationFrame(tick);
}
function selectMode(next, { announceChange = true } = {}) {
  if (!(next in modes)) return;
  mode = next;
  const view = modes[next];
  if (next !== 'walk') playing = false;
  viewport.dataset.view = next;
  $('#hexabot-view-label').textContent = view.label;
  $('#hexabot-component-kicker').textContent = view.kicker;
  $('#hexabot-component-title').textContent = view.title;
  $('#hexabot-component-text').textContent = view.text;
  $('#hexabot-path').textContent = view.path;
  for (const button of document.querySelectorAll('[data-hexabot-mode]')) button.setAttribute('aria-pressed', String(button.dataset.hexabotMode === next));
  journey?.setProgress(next === 'walk' ? Number(scrubber.value) / 1000 : view.progress);
  updatePlayback(); syncActivity();
  if (announceChange) announce(webgl ? `${next === 'walk' ? 'Walking view' : view.title} ${next === 'walk' && playing ? 'Walking is playing.' : 'Use the view buttons to keep exploring.'}` : `${view.title} The 3D view is unavailable in this browser; the system notes and original build photos remain available.`);
}

try {
  journey = initProjectJourney(scene, {
    // The page supplies deliberate playback. Motion remains static until requested when reduced motion is set.
    reducedMotion: false,
    framing: 'centered',
    initialProgress: 0,
    onOverlay: renderLabels,
    onReady(result) {
      webgl = result?.webgl !== false;
      viewport.classList.toggle('hexabot-webgl-ready', webgl);
      if (!webgl) { playing = false; announce('The 3D view is unavailable in this browser. Explore the component notes and original build photographs below.'); }
      else announce(playing ? 'Walking is playing. Pause it or choose a component to look inside.' : 'Ready. Play the walking study, move through a step, or choose a component.');
      updatePlayback(); syncActivity();
    }
  });
} catch {
  webgl = false; playing = false;
  announce('The 3D view is unavailable in this browser. The system notes and original build photographs remain available below.');
}

for (const button of document.querySelectorAll('[data-hexabot-mode]')) button.addEventListener('click', () => selectMode(button.dataset.hexabotMode));
playButton.addEventListener('click', () => {
  if (!webgl) return;
  const nextPlaying = !playing;
  if (mode !== 'walk') { walkTime = 0; scrubber.value = '0'; selectMode('walk', { announceChange: false }); }
  playing = nextPlaying; updatePlayback(); syncActivity();
  announce(playing ? 'Walking is playing. Choose a component to pause and inspect it.' : 'Walking paused. Move through a step or choose a component.');
});
$('#hexabot-restart').addEventListener('click', () => {
  walkTime = 0; scrubber.value = '0';
  playing = webgl && !motionQuery.matches;
  selectMode('walk', { announceChange: false });
  announce(webgl ? (playing ? 'Restarted. Walking is playing.' : 'Restarted at the first step. Press Play walking to continue.') : 'Walking view selected. Explore the original build photographs below.');
});
scrubber.addEventListener('input', () => {
  playing = false;
  const progress = Math.max(0, Math.min(.26, Number(scrubber.value) / 1000));
  walkTime = Math.acos(Math.max(-1, Math.min(1, 1 - progress / .13)));
  if (mode !== 'walk') selectMode('walk', { announceChange: false });
  journey?.setProgress(progress); updatePlayback(); syncActivity();
  announce('Walking paused. You are positioning the legs manually.');
});
const visibilityObserver = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; syncActivity(); }, { rootMargin: '60px' });
visibilityObserver.observe(viewport);
document.addEventListener('visibilitychange', syncActivity);
function onMotionChange() { if (motionQuery.matches) { playing = false; updatePlayback(); syncActivity(); announce('Walking paused for your reduced-motion preference. Use the controls to explore.'); } }
motionQuery.addEventListener('change', onMotionChange);
window.addEventListener('pagehide', event => {
  if (event.persisted) { stopTimer(); journey?.setSuspended(true); return; }
  disposed = true; stopTimer(); visibilityObserver.disconnect(); journey?.dispose();
  document.removeEventListener('visibilitychange', syncActivity); motionQuery.removeEventListener('change', onMotionChange);
});
window.addEventListener('pageshow', event => { if (event.persisted) syncActivity(); });
selectMode('walk', { announceChange: false });
