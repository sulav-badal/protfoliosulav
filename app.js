import {createWorkshopAudio} from './workshop-audio.js';

const $ = selector => document.querySelector(selector);
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const projectExperience = $('#project-experience');
const projectStage = $('#project-stage');
const experience = $('#connection-experience');
const stage = $('#connection-stage');
const workshopAudio = createWorkshopAudio();
const projectTitles = {
  walk: 'Meet my HexaBot.',
  controller: 'The controller.',
  driver: 'The servo wiring.',
  actuator: 'At each joint.',
  reveal: 'My physical build.'
};
const phaseLabels = {ready:'WIRE TO PCB',contact:'PAD + WIRE',flow:'SOLDER WETS THE JOINT',current:'FOLLOW THE WIRE DOWN'};
let projectJourney, connectionStory;
let projectRequested = false, storyRequested = false, disposed = false;
let scrollFrame = 0, latestProjectProgress = 0, latestProgress = 0;
let currentProjectPhase = '', currentPhase = '';
let soundEnabled = false, audioMotion = 0, audioStopTimer = 0;
let introController, finishActiveIntro, introRun = 0;

function isVisible(element) {
  if (!element) return false;
  const rect = element.getBoundingClientRect();
  return rect.top < innerHeight && rect.bottom > 0;
}
function introBlocking() { return document.documentElement.classList.contains('power-entering'); }
function pinnedTop(element) { return parseFloat(getComputedStyle(element).top) || 0; }
function projectPhaseAt(progress) { return progress < .34 ? 'walk' : progress < .56 ? 'controller' : progress < .78 ? 'driver' : progress < .94 ? 'actuator' : 'reveal'; }
function phaseAt(progress) { return progress < .17 ? 'ready' : progress < .42 ? 'contact' : progress < .67 ? 'flow' : 'current'; }

function setProjectPhase(phase) {
  if (!(phase in projectTitles)) return;
  if (phase !== currentProjectPhase) {
    currentProjectPhase = phase;
    document.querySelectorAll('[data-project-phase]').forEach(panel => { panel.hidden = panel.dataset.projectPhase !== phase; });
    $('#project-journey-title').textContent = projectTitles[phase];
  }
  projectStage.dataset.phase = phase;
  const evidence = $('#project-evidence');
  evidence.inert = phase !== 'reveal';
  evidence.setAttribute('aria-hidden', String(phase !== 'reveal'));
  $('.project-visual-note').textContent = phase === 'reveal'
    ? 'PHYSICAL BUILD · BACKGROUND REMOVED'
    : 'ILLUSTRATIVE 3D RECONSTRUCTION';
  document.querySelectorAll('[data-project-link]').forEach(link => {
    if (link.dataset.projectLink === phase) link.setAttribute('aria-current', 'step');
    else link.removeAttribute('aria-current');
  });
}
function setConnectionPhase(phase) {
  if (!(phase in phaseLabels)) return;
  if (phase !== currentPhase) {
    currentPhase = phase;
    document.querySelectorAll('.connection-panel').forEach(panel => { panel.hidden = panel.dataset.connectionPhase !== phase; });
  }
  stage.dataset.phase = phase;
  $('#connection-phase-label').textContent = phaseLabels[phase];
  $('#connection-scroll-hint').textContent = phase === 'ready' ? 'SCROLL TO MAKE THE CONNECTION'
    : phase === 'current' ? 'FOLLOW THE WIRE INTO THE NEXT CHAPTER' : 'SCROLL TO FOLLOW THE CONNECTION';
}

// Workshop sound stays off until the visitor enables it.
function updateSoundButtons() {
  document.querySelectorAll('[data-sound-toggle]').forEach(button => {
    button.setAttribute('aria-pressed', String(soundEnabled));
    button.setAttribute('aria-label', soundEnabled ? 'Mute workshop sound' : 'Enable workshop sound');
    button.querySelector('.sound-label').textContent = soundEnabled ? 'Sound on' : 'Sound off';
  });
}
function updateWorkshopSound() {
  const blocked = disposed || document.hidden || introBlocking();
  workshopAudio.setSuspended(blocked);
  if (!soundEnabled || blocked) return;
  if (isVisible(experience)) workshopAudio.setScene('solder', {progress:latestProgress,phase:currentPhase,motion:audioMotion});
  else if (isVisible(projectExperience)) workshopAudio.setScene('project', {progress:latestProjectProgress,phase:currentProjectPhase,motion:audioMotion});
  else workshopAudio.setScene('silent');
}
async function toggleWorkshopSound() {
  const buttons = [...document.querySelectorAll('[data-sound-toggle]')];
  buttons.forEach(button => { button.disabled = true; });
  try { soundEnabled = await workshopAudio.setEnabled(!soundEnabled); }
  catch { soundEnabled = false; }
  updateSoundButtons();
  buttons.forEach(button => { button.disabled = false; });
  updateWorkshopSound();
  if (soundEnabled) workshopAudio.cue('switch', .5);
}
document.querySelectorAll('[data-sound-toggle]').forEach(button => button.addEventListener('click', toggleWorkshopSound));
addEventListener('keydown', event => {
  if (event.code === 'KeyM' && !event.repeat && !event.ctrlKey && !event.metaKey && !event.altKey
      && !/INPUT|TEXTAREA|SELECT/.test(event.target.tagName) && !event.target.isContentEditable) {
    event.preventDefault();
    toggleWorkshopSound();
  }
});
$('#copy-email').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText('badalsulav@gmail.com');
    $('#copy-email').textContent = 'Copied';
    $('#copy-status').textContent = 'Email address copied to clipboard.';
    setTimeout(() => { $('#copy-email').textContent = 'Copy email'; }, 2400);
  } catch {
    $('#copy-status').textContent = 'Use the email link to contact badalsulav@gmail.com.';
    $('#copy-email').textContent = 'badalsulav@gmail.com';
  }
});

function syncSceneActivity() {
  const allowed = !disposed && !document.hidden && !introBlocking();
  projectJourney?.setSuspended(!allowed || !isVisible(projectExperience));
  connectionStory?.setSuspended(!allowed || !isVisible(experience));
  updateWorkshopSound();
}
async function ensureProjectJourney() {
  if (projectRequested || disposed) return;
  projectRequested = true;
  try {
    const {initProjectJourney} = await import('./project-journey.js?v=home-simplified-1');
    if (disposed) return;
    projectJourney = initProjectJourney($('#project-canvas'), {
      reducedMotion,
      initialProgress: latestProjectProgress,
      onPhase: setProjectPhase,
      onReady: result => {
        projectStage.classList.toggle('has-webgl', result?.webgl !== false);
        projectStage.classList.toggle('no-webgl', result?.webgl === false);
      }
    });
    projectJourney.setProgress(latestProjectProgress);
    syncSceneActivity();
  } catch {
    projectStage.classList.add('no-webgl');
    setProjectPhase(projectPhaseAt(latestProjectProgress));
  }
}
async function ensureConnectionStory() {
  if (storyRequested || disposed) return;
  storyRequested = true;
  try {
    const {initConnectionStory} = await import('./connection-story.js?v=pcb-solder-1');
    if (disposed) return;
    connectionStory = initConnectionStory($('#connection-canvas'), {
      reducedMotion,
      initialProgress: latestProgress,
      onPhase: setConnectionPhase,
      onReady: result => {
        stage.classList.toggle('has-webgl', result?.webgl !== false);
        stage.classList.toggle('no-webgl', result?.webgl === false);
      }
    });
    connectionStory.setProgress(latestProgress);
    syncSceneActivity();
  } catch {
    stage.classList.add('no-webgl');
    setConnectionPhase(phaseAt(latestProgress));
  }
}
function updateStoryAnchors() {
  for (const [section, pinned, anchors] of [
    [projectExperience, projectStage, [['project-walk',.08],['project-controller',.45],['project-driver',.67],['project-actuator',.86],['project-reveal',.985]]],
    [experience, stage, [['connect-joint',.24],['connect-flow',.49],['connect-current',.8]]]
  ]) {
    const travel = Math.max(1, section.offsetHeight - pinned.clientHeight);
    for (const [id, progress] of anchors) $('#' + id).style.top = `${travel * progress}px`;
  }
}
function storyProgress(section, pinned) {
  return Math.max(0, Math.min(1, (pinnedTop(pinned) - section.getBoundingClientRect().top)
    / Math.max(1, section.offsetHeight - pinned.clientHeight)));
}
function updateScenes() {
  scrollFrame = 0;
  if (disposed) return;
  latestProjectProgress = storyProgress(projectExperience, projectStage);
  latestProgress = storyProgress(experience, stage);
  if (!introBlocking()) {
    if (isVisible(projectExperience)) ensureProjectJourney();
    if (isVisible(experience)) ensureConnectionStory();
  }
  projectJourney?.setProgress(latestProjectProgress);
  connectionStory?.setProgress(latestProgress);
  if (!projectJourney || projectStage.classList.contains('no-webgl')) setProjectPhase(projectPhaseAt(latestProjectProgress));
  if (!connectionStory || stage.classList.contains('no-webgl')) setConnectionPhase(phaseAt(latestProgress));
  $('#project-progress-fill').style.transform = `scaleX(${latestProjectProgress})`;
  $('#connection-progress-fill').style.transform = `scaleX(${latestProgress})`;
  projectExperience.dataset.progress = latestProjectProgress.toFixed(3);
  experience.dataset.progress = latestProgress.toFixed(3);
  syncSceneActivity();
}
function scheduleScenes() {
  if (disposed) return;
  audioMotion = 1;
  clearTimeout(audioStopTimer);
  audioStopTimer = setTimeout(() => { audioMotion = 0; updateWorkshopSound(); }, 160);
  if (!scrollFrame) scrollFrame = requestAnimationFrame(updateScenes);
}
addEventListener('scroll', scheduleScenes, {passive:true});
addEventListener('resize', () => { updateStoryAnchors(); scheduleScenes(); }, {passive:true});
document.addEventListener('visibilitychange', syncSceneActivity);
setConnectionPhase('ready');
setProjectPhase('walk');
updateStoryAnchors();
scheduleScenes();

// Preserve direct chapter links after font layout and browser restoration settle.
const pageLoaded = new Promise(resolve => {
  if (document.readyState === 'complete') resolve();
  else addEventListener('load', resolve, {once:true});
});
Promise.all([pageLoaded, document.fonts?.ready ?? Promise.resolve()]).then(() => requestAnimationFrame(() => requestAnimationFrame(() => {
  if (disposed) return;
  updateStoryAnchors();
  let id;
  try { id = decodeURIComponent(location.hash.slice(1)); } catch { return; }
  const target = document.getElementById(id);
  if (target?.matches('.project-anchor,.connection-anchor')) {
    const pinned = target.classList.contains('project-anchor') ? projectStage : stage;
    scrollTo({top:scrollY + target.getBoundingClientRect().top - pinnedTop(pinned) - 18,behavior:'instant'});
  }
  scheduleScenes();
})));

// Keep the short electrical entrance, with a timed fail-open path.
async function runPowerIntro(trigger = null) {
  if (disposed) return;
  if (reducedMotion) { updateScenes(); return; }
  introController?.dispose();
  introController = null;
  const root = document.documentElement;
  const run = ++introRun;
  let finished = false, controller;
  root.classList.remove('power-revealing');
  root.classList.add('power-entering');
  root.dataset.powerIntro = 'playing';
  $('#power-gate').classList.remove('is-leaving');
  $('#power-stage-label').textContent = 'ASSEMBLING';
  ['.skip-link','.header','#main','footer'].forEach(selector => {
    const element = $(selector);
    if (element && !element.inert) { element.inert = true; element.setAttribute('data-intro-inert', ''); }
  });
  projectJourney?.setSuspended(true);
  connectionStory?.setSuspended(true);
  workshopAudio.cue('power');
  workshopAudio.setSuspended(true);
  $('#power-skip').focus({preventScroll:true});
  const finish = () => {
    if (finished || run !== introRun) return;
    finished = true;
    clearTimeout(watchdog);
    controller?.skip();
    finishActiveIntro = null;
    try { sessionStorage.setItem('sb-power-on-v2', 'seen'); } catch {}
    root.dataset.powerIntro = 'complete';
    root.classList.add('power-revealing');
    root.classList.remove('power-entering');
    document.querySelectorAll('[data-intro-inert]').forEach(element => { element.inert = false; element.removeAttribute('data-intro-inert'); });
    setTimeout(() => {
      controller?.dispose();
      if (introController === controller) introController = null;
      if (run !== introRun || disposed) return;
      root.classList.remove('power-revealing');
      updateScenes();
      if (trigger) trigger.focus({preventScroll:true});
      else { $('#hero-title').tabIndex = -1; $('#hero-title').focus({preventScroll:true}); }
    }, 310);
  };
  finishActiveIntro = finish;
  const watchdog = setTimeout(finish, 4200);
  try {
    const {playPowerIntro} = await import('./power-intro.js');
    if (finished || run !== introRun || disposed) return;
    controller = playPowerIntro($('#power-scene'), {
      reducedMotion,
      onStage: label => { if (!finished) $('#power-stage-label').textContent = label; },
      onComplete: finish
    });
    introController = controller;
    if (finished) controller?.dispose();
  } catch { finish(); }
}
$('#power-skip').addEventListener('click', () => finishActiveIntro?.());
$('#replay-intro').addEventListener('click', event => runPowerIntro(event.currentTarget));
addEventListener('keydown', event => {
  if (event.key === 'Escape' && introBlocking()) { event.preventDefault(); finishActiveIntro?.(); }
});
addEventListener('pagehide', event => {
  finishActiveIntro?.();
  projectJourney?.setSuspended(true);
  connectionStory?.setSuspended(true);
  workshopAudio.setSuspended(true);
  if (event.persisted) return;
  disposed = true;
  cancelAnimationFrame(scrollFrame);
  clearTimeout(audioStopTimer);
  introController?.dispose();
  projectJourney?.dispose();
  connectionStory?.dispose();
  workshopAudio.dispose();
});
addEventListener('pageshow', event => {
  if (event.persisted) { updateStoryAnchors(); scheduleScenes(); }
});
if (introBlocking()) runPowerIntro();
else updateScenes();
