import {createWorkshopAudio} from './workshop-audio.js';
const $ = selector => document.querySelector(selector);
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
let bench, connectionStory, projectJourney;
let benchRequested = false, storyRequested = false, projectRequested = false;
let mode = 'embedded', powered = true, exploded = false, visionEnabled = true, signalInput = .5;
const labDialog = $('#lab-dialog');
const balanceDialog = $('#balance-dialog');
const workshopAudio=createWorkshopAudio();
let soundEnabled=false,audioMotion=0,audioStopTimer=0,balanceActivity=0;
let balanceLab,balanceRequested=false,balanceTrigger,balanceHistory=[];

const benchNode = $('#bench');
const benchHome = document.createComment('Optional engineering lab home');
benchNode.before(benchHome);
let labTrigger;
const modes = {
  embedded:{caption:'ESP32 / THE BRAIN',label:'FIRMWARE → HARDWARE',description:'Code becomes action.'},
  robotics:{caption:'SERVO / THE MOVEMENT',label:'PWM → POSITION',description:'A pulse becomes position.'},
  sensing:{caption:'ULTRASONIC / THE SENSES',label:'INPUT → RESPONSE',description:'An input becomes a response.'}
};
const firmwareSketches = {
  embedded:'// input → decision → command\nconst input = readSensor();\nconst command = decide(input);\nsendToDriver(command);',
  sensing:'// ultrasonic timing, as an example\ntriggerPulse();\nconst duration = timeEcho();\nconst distance = toDistance(duration);',
  robotics:'// a servo-control sketch\ndriver.setPWMFreq(50);\nconst pulse = positionToPulse(angle);\ndriver.setPWM(channel, 0, pulse);'
};
function updateVisionNotes(){
  $('#vision-code').textContent=firmwareSketches[mode];
  $('#vision-path').textContent={embedded:'INPUT / COMPUTE / OUTPUT',sensing:'TRIGGER / ECHO / READING',robotics:'I²C / DRIVER / PWM'}[mode];
}
function updateInputLabel(){
  const labels={embedded:['LED heartbeat',`${(.5+signalInput*3.5).toFixed(2)} Hz`],robotics:['Servo pulse',`${(1+signalInput).toFixed(2)} ms`],sensing:['Virtual obstacle',`${Math.round(5+signalInput*95)} cm`]};
  $('#signal-label').textContent=labels[mode][0];$('#signal-value').textContent=labels[mode][1];
  $('#signal-control').setAttribute('aria-valuetext',labels[mode].join(': '));
}
function selectMode(next,fromScene=false){
  if(!modes[next])return;mode=next;
  document.querySelectorAll('[data-mode]').forEach(button=>{const selected=button.dataset.mode===mode;button.classList.toggle('active',selected);button.setAttribute('aria-pressed',String(selected));});
  $('#component-caption').textContent=modes[mode].caption;
  $('#component-label').textContent=powered?modes[mode].label:'POWER DISCONNECTED';
  $('#component-description').textContent=powered?modes[mode].description:'Power it back on to bring the bench to life.';
  if(!fromScene)bench?.setMode(mode);updateInputLabel();updateVisionNotes();drawScope(performance.now());updateWorkshopSound();
}
for(const button of document.querySelectorAll('[data-mode]'))button.addEventListener('click',()=>{selectMode(button.dataset.mode);workshopAudio.cue('switch');});
$('#power').addEventListener('click',()=>{workshopAudio.cue('power');powered=!powered;$('#power').setAttribute('aria-pressed',String(powered));$('#signal-control').disabled=!powered;bench?.setPower(powered);selectMode(mode);$('#scene-status').textContent=powered?'Workbench powered on.':'Workbench powered off.';});
$('#explode').addEventListener('click',()=>{exploded=!exploded;$('#explode').setAttribute('aria-pressed',String(exploded));$('#explode span').textContent=exploded?'Assemble view':'Explode view';bench?.setExploded(exploded);$('#scene-status').textContent=exploded?'Components separated for a closer look.':'Components assembled.';});
$('#reset-view').addEventListener('click',()=>{bench?.resetView();$('#scene-status').textContent='Workbench view reset.';});
$('#signal-control').addEventListener('input',event=>{signalInput=Number(event.target.value)/100;bench?.setInput(signalInput);updateInputLabel();drawScope(performance.now());});
const engineeringLabels=new Map();
function renderEngineeringLabels(annotations){
  const live=new Set();const primaryId={embedded:'controller',sensing:'sensor',robotics:'servo'}[mode];
  for(const annotation of annotations){
    live.add(annotation.id);let node=engineeringLabels.get(annotation.id);
    if(!node){node=document.createElement('div');node.className='engineering-label';node.append(document.createElement('strong'),document.createElement('span'));$('#engineering-overlay').append(node);engineeringLabels.set(annotation.id,node);}
    node.children[0].textContent=annotation.title;node.children[1].textContent=annotation.detail;
    node.hidden=!visionEnabled||!annotation.visible;node.classList.toggle('is-primary',annotation.id===primaryId);
    node.style.left=`${Math.max(10,Math.min(90,annotation.x*100))}%`;node.style.top=`${Math.max(15,Math.min(83,annotation.y*100))}%`;
  }
  for(const[id,node]of engineeringLabels)if(!live.has(id))node.hidden=true;
}
function setEngineeringVision(enabled){
  visionEnabled=Boolean(enabled);document.body.classList.toggle('vision-active',visionEnabled);
  document.querySelectorAll('[data-vision-toggle]').forEach(button=>button.setAttribute('aria-pressed',String(visionEnabled)));
  $('#vision-notes').hidden=!visionEnabled;$('#engineering-overlay').hidden=!visionEnabled;updateVisionNotes();bench?.setVision(visionEnabled);
  $('#scene-status').textContent=visionEnabled?'Engineering vision enabled. Illustrative internals, signal paths, and firmware are visible.':'Physical hardware view enabled.';
}
for(const button of document.querySelectorAll('[data-vision-toggle]'))button.addEventListener('click',()=>{setEngineeringVision(!visionEnabled);workshopAudio.cue('switch');});
async function ensureBench(){
  if(benchRequested)return;benchRequested=true;
  try{
    const{initBench}=await import('./scene.js');
    bench=initBench($('#scene'),{reducedMotion,onOverlay:renderEngineeringLabels,onSelect:next=>selectMode(next,true),onReady:status=>{
      if(status?.webgl===false){$('#scene-status').textContent='3D is unavailable in this browser. The workbench image and firmware notes remain available.';$('#explode').disabled=true;$('#reset-view').disabled=true;$('.scene-drag').hidden=true;}
      else $('#scene-status').textContent='Workbench ready. Drag to rotate or choose a component below.';
    }});
    bench.setMode(mode);bench.setPower(powered);bench.setInput(signalInput);bench.setVision(visionEnabled);bench.setExploded(exploded);syncSceneActivity();
  }catch{
    $('#scene-status').textContent='The 3D lab is unavailable in this browser. All portfolio content remains readable.';
    $('#scene canvas')?.remove();$('#explode').disabled=true;$('#reset-view').disabled=true;$('.scene-drag').hidden=true;
  }
}
function openLab(event){
  labTrigger=event.currentTarget;$('#lab-mount').append(benchNode);$('#enter-lab').hidden=true;labDialog.showModal();document.body.classList.add('modal-open');
  connectionStory?.setSuspended(true);projectJourney?.setSuspended(true);ensureBench();syncSceneActivity();
}
for(const button of document.querySelectorAll('[data-open-lab]'))button.addEventListener('click',openLab);
$('#enter-lab').addEventListener('click',openLab);
$('.lab-close').addEventListener('click',()=>labDialog.close());
labDialog.addEventListener('close',()=>{benchHome.after(benchNode);$('#enter-lab').hidden=false;document.body.classList.remove('modal-open');updateScenes();labTrigger?.focus({preventScroll:true});});
const scope=$('#scope'),scopeContext=scope.getContext('2d');let scopeFrame=0,lastScopeTime=0;
function drawScope(time){
  if(!scopeContext||!benchCanRender())return;const r=scope.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2),width=Math.max(r.width,1),height=Math.max(r.height,1);
  if(scope.width!==Math.round(width*dpr)||scope.height!==Math.round(height*dpr)){scope.width=Math.round(width*dpr);scope.height=Math.round(height*dpr);}
  scopeContext.setTransform(dpr,0,0,dpr,0,0);scopeContext.clearRect(0,0,width,height);scopeContext.strokeStyle='#3b4e3c';scopeContext.lineWidth=.6;scopeContext.beginPath();
  for(let x=0;x<width;x+=16){scopeContext.moveTo(x,0);scopeContext.lineTo(x,height);}for(let y=6;y<height;y+=15){scopeContext.moveTo(0,y);scopeContext.lineTo(width,y);}scopeContext.stroke();
  scopeContext.beginPath();scopeContext.strokeStyle=powered?'#bad1a4':'#6e7c67';scopeContext.lineWidth=1.2;const phase=reducedMotion?0:time*.00055;
  for(let x=0;x<width;x++){let y=height/2;const t=x/width;if(powered){if(mode==='embedded')y+=Math.sin((t*(1+signalInput*5)-phase)*Math.PI*2)*height*.25;if(mode==='robotics')y+=(((t*4-phase*.5)%1+1)%1<.08+signalInput*.3?-1:1)*height*.27;if(mode==='sensing')y+=Math.sin(t*30+phase)*Math.exp(-Math.pow((t-(.2+signalInput*.6))*6,2))*height*.35;}x?scopeContext.lineTo(x,y):scopeContext.moveTo(x,y);}scopeContext.stroke();
}
function scopeLoop(time){scopeFrame=0;if(!benchCanRender())return;if(time-lastScopeTime>40){drawScope(time);lastScopeTime=time;}scopeFrame=requestAnimationFrame(scopeLoop);}
new ResizeObserver(()=>drawScope(performance.now())).observe(scope);
updateVisionNotes();updateInputLabel();setEngineeringVision(true);

// Quiet opt-in workshop audio. A user gesture is the only route to an AudioContext.
function updateSoundButtons(){document.querySelectorAll('[data-sound-toggle]').forEach(button=>{button.setAttribute('aria-pressed',String(soundEnabled));button.setAttribute('aria-label',soundEnabled?'Mute workshop sound':'Enable workshop sound');button.querySelector('.sound-label').textContent=soundEnabled?'Sound on':'Sound off';});}
async function toggleWorkshopSound(){
  const buttons=[...document.querySelectorAll('[data-sound-toggle]')];buttons.forEach(b=>b.disabled=true);
  try{soundEnabled=await workshopAudio.setEnabled(!soundEnabled);}catch{soundEnabled=false;}
  updateSoundButtons();buttons.forEach(b=>b.disabled=false);updateWorkshopSound();if(soundEnabled)workshopAudio.cue('switch',.5);
}
for(const button of document.querySelectorAll('[data-sound-toggle]'))button.addEventListener('click',toggleWorkshopSound);
addEventListener('keydown',event=>{if(event.code==='KeyM'&&!event.repeat&&!event.ctrlKey&&!event.metaKey&&!event.altKey&&!/INPUT|TEXTAREA|SELECT/.test(event.target.tagName)&&!event.target.isContentEditable){event.preventDefault();toggleWorkshopSound();}});
function updateWorkshopSound(){
  const blocked=document.hidden||introBlocking()||dialog.open;
  workshopAudio.setSuspended(blocked);
  if(!soundEnabled||blocked)return;
  if(balanceDialog.open){workshopAudio.setScene('balance',{motion:balanceActivity});return;}
  if(labDialog.open){workshopAudio.setScene('home',{phase:mode,motion:mode==='robotics'?.25:0,power:powered});return;}
  if(isVisible(experience)){workshopAudio.setScene('solder',{progress:latestProgress,phase:currentPhase,motion:audioMotion});return;}
  if(isVisible(projectExperience)){workshopAudio.setScene('project',{progress:latestProjectProgress,phase:currentProjectPhase,motion:audioMotion});return;}
  if(isVisible(benchNode)){workshopAudio.setScene('home',{phase:mode,motion:mode==='robotics'?.2:0,power:powered});return;}
  workshopAudio.setScene('silent');
}
// The balancing study is a separate, optional experiment inside the existing project.
const balanceTrace=$('#balance-trace'),balanceContext=balanceTrace.getContext('2d');
function drawBalanceTrace(){
  if(!balanceContext||!balanceDialog.open)return;
  const r=balanceTrace.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2),w=Math.max(1,r.width),h=Math.max(1,r.height);
  if(balanceTrace.width!==Math.round(w*dpr)||balanceTrace.height!==Math.round(h*dpr)){balanceTrace.width=Math.round(w*dpr);balanceTrace.height=Math.round(h*dpr);}
  balanceContext.setTransform(dpr,0,0,dpr,0,0);balanceContext.clearRect(0,0,w,h);balanceContext.strokeStyle='#40513e';balanceContext.lineWidth=.6;
  for(let n=1;n<5;n++){balanceContext.beginPath();balanceContext.moveTo(0,h*n/5);balanceContext.lineTo(w,h*n/5);balanceContext.stroke();}
  for(let n=0;n<7;n++){balanceContext.beginPath();balanceContext.moveTo(w*n/6,0);balanceContext.lineTo(w*n/6,h);balanceContext.stroke();}
  if(!balanceHistory.length)return;
  const end=balanceHistory.at(-1)[0],start=Math.max(0,end-7);
  balanceContext.beginPath();balanceContext.strokeStyle='#d9bb8e';balanceContext.lineWidth=1.8;
  balanceHistory.forEach(([t,angle],i)=>{const x=(t-start)/7*w,y=h/2-Math.max(-55,Math.min(55,angle))/55*h*.43;i?balanceContext.lineTo(x,y):balanceContext.moveTo(x,y);});balanceContext.stroke();
}
function renderBalanceState(state){
  if(!balanceDialog.open)return;
  if(balanceHistory.length&&state.time<balanceHistory.at(-1)[0])balanceHistory=[];
  balanceHistory.push([state.time,state.angle]);if(balanceHistory.length>500)balanceHistory.shift();
  $('#balance-angle').textContent=`${state.angle.toFixed(1)}°`;
  $('#balance-response').textContent=state.fallen?'At limit':state.settled?'At rest':'Correcting';
  const status=state.fallen?'That push exceeded its recovery range. Reset to try again.':state.settled?'Upright and settled. Try another push.':'The wheels are correcting the lean.';
  if($('#balance-status').textContent!==status)$('#balance-status').textContent=status;
  balanceDialog.dataset.state=state.fallen?'fallen':state.settled?'settled':'correcting';balanceDialog.dataset.angle=state.angle.toFixed(2);
  balanceActivity=state.fallen?0:Math.min(1,Math.abs(state.velocity)/65+Math.abs(state.correction)*.25);updateWorkshopSound();drawBalanceTrace();
}
async function ensureBalanceLab(){
  if(balanceRequested)return;balanceRequested=true;
  try{const{initBalanceLab}=await import('./balance-lab.js');balanceLab=initBalanceLab($('#balance-scene'),{reducedMotion,onUpdate:renderBalanceState,onReady:status=>{balanceDialog.classList.toggle('balance-no-webgl',status?.webgl===false);},onSound:()=>{}});balanceLab.setSuspended(!balanceDialog.open);}
  catch{$('#balance-status').textContent='The interactive study is unavailable in this browser. My project notes remain available.';}
}
function openBalance(event){balanceTrigger=event.currentTarget;balanceHistory=[];balanceDialog.showModal();document.body.classList.add('modal-open');ensureBalanceLab();balanceLab?.reset();syncSceneActivity();}
for(const button of document.querySelectorAll('[data-open-balance]'))button.addEventListener('click',openBalance);
$('.balance-close').addEventListener('click',()=>balanceDialog.close());
balanceDialog.addEventListener('close',()=>{balanceLab?.setSuspended(true);balanceActivity=0;document.body.classList.toggle('modal-open',dialog.open||labDialog.open);syncSceneActivity();if(!dialog.open)balanceTrigger?.focus({preventScroll:true});});
for(const button of document.querySelectorAll('[data-balance-push]'))button.addEventListener('click',()=>{balanceLab?.nudge(Number(button.dataset.balancePush));workshopAudio.cue('nudge',.5);});
$('#balance-reset').addEventListener('click',()=>{balanceHistory=[];balanceLab?.reset();workshopAudio.cue('switch',.4);});
$('#balance-notes').addEventListener('click',()=>{balanceDialog.close();openProject('balance');});
new ResizeObserver(drawBalanceTrace).observe(balanceTrace);
for(const button of document.querySelectorAll('[data-evidence]'))button.addEventListener('click',()=>{const joint=button.dataset.evidence==='joint';$('.evidence-assembly').hidden=joint;$('.evidence-joint').hidden=!joint;document.querySelectorAll('[data-evidence]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));workshopAudio.cue('switch',.35);});

const projects = {
  hexabot: {
    category:'EMBEDDED SYSTEMS / ROBOTICS · AUG 2026 – PRESENT',
    title:'HexaBot',
    lead:'A robot built from the joints up. Not a kit. An ongoing lesson in making electronics, firmware, and physical parts work together.',
    tags:['ESP32','18 × MG90S','2 × PCA9685','3D CAD','PLA'],
    chain:'ESP32 · I²C on GPIO 21 / 22 → Dual PCA9685 controllers → 18 MG90S servos',
    sections:[
      ['What I built','I designed and 3D-printed a 24-part hexapod from scratch using PLA on a Bambu Lab P2S. Only the servos, servo controller, and battery were purchased. Each of the six legs has three degrees of freedom.'],
      ['Under the shell','I wired and soldered eighteen servos to two PCA9685 boards at addresses 0x40 and 0x60. An ESP32 configures the controllers over I²C; the servo outputs use 50 Hz PWM. A LiPo battery and a UBEC supply the 5 V servo rail.'],
      ['The part that takes patience','I calibrated all eighteen joints per position and documented the process in a 31-page report. The hands-on work covers fabrication, soldering, wiring, embedded control, and repeated testing.'],
      ['What works. What’s next.','Earlier revisions achieved forward walking, backward motion, turns, and sidesteps, with desktop and phone hold-to-walk control over ESP32 Wi-Fi. My current work focuses on paired gait and a V2 redesign.']
    ]
  },
  balance: {
    category:'FEEDBACK / CONTROL / ROBOTICS',title:'Finding balance.',
    lead:'A two-wheel robot that has to keep listening, correcting, and moving to stay upright.',
    tags:['ARDUINO','MPU-6050','TB6612FNG','ULTRASONIC SENSOR'],
    chain:'IMU feedback → Arduino control logic → Motor driver → Two DC motors',
    sections:[['The build','Built at UNT from an Elegoo design, this robot combines an Arduino, an MPU-6050 IMU, a TB6612FNG motor driver, an ultrasonic sensor, and two 12 V, 360 RPM DC motors.'],['The feedback loop','The robot balances in real time using IMU feedback. When it begins to fall, it corrects its motion to stay upright.'],['Why it belongs on my bench','It brings sensors, embedded control, and physical behavior together in one system. It is also a reminder that testing a moving system means paying attention to what the hardware actually does.']]
  },
  watering: {
    category:'SENSING / EMBEDDED AUTOMATION',title:'A little more aware.',
    lead:'Making a small, practical system respond to the world around it.',
    tags:['ARDUINO','SOIL-MOISTURE SENSOR','CONTROL LOGIC'],
    chain:'Soil moisture → Sensor reading → Control decision → Watering',
    sections:[['The problem','Plants need water when the soil needs it. This project uses soil-moisture sensing to give a small embedded system the information it needs to respond.'],['The system','An Arduino reads the soil-moisture sensors and uses control logic to water plants when needed. It also reports real-time sensor data to the user.'],['The engineering thread','Sense an input, make a decision, and produce a physical response. That same pattern runs through many of the systems I enjoy building.']]
  },
  meropaw: {
    category:'SOFTWARE / DATABASE DESIGN',title:'Meropaw',
    lead:'A pet-management application built around clean data and useful everyday workflows.',
    tags:['PYTHON','RELATIONAL DATA','NORMALIZED MODELS'],
    chain:'Pet profiles → Normalized data models → Tracking, appointments & notifications',
    sections:[['The application','Meropaw is a database-driven pet profile system in Python. It supports tracking and appointment scheduling with normalized data models and real-time notifications.'],['Why software matters here','Working with programming, relational databases, and data modeling builds the software foundation I bring to embedded systems and hardware projects.']]
  }
};

const dialog=$('#project-dialog');
function openProject(id) {
  const project=projects[id]; if(!project)return;
  const content=$('#dialog-content'); content.replaceChildren();
  const el=(tag,text,className)=>{const element=document.createElement(tag);element.textContent=text;if(className)element.className=className;return element;};
  content.append(el('p',project.category,'eyebrow'));
  const title=el('h2',project.title); title.id='dialog-title'; content.append(title,el('p',project.lead,'dialog-lead'));
  const tags=el('div','','tags');project.tags.forEach(tag=>tags.append(el('span',tag)));content.append(tags,el('div',project.chain,'system-chain'));
  project.sections.forEach(([heading,body])=>content.append(el('h3',heading),el('p',body)));
  content.append(el('p','Project details drawn from my résumé. Visuals on this site are illustrative; the 3D workbench is an interactive study, not live hardware telemetry.','resume-source'));
  const resume=el('a','Download my résumé','button button-dark');resume.href='assets/sulav-badal-resume.pdf';resume.download='sulav-badal-resume.pdf';content.append(resume);
  dialog.showModal();dialog.scrollTop=0;document.body.classList.add('modal-open');syncSceneActivity();
}
document.querySelectorAll('[data-project]').forEach(button=>button.addEventListener('click',()=>openProject(button.dataset.project)));
$('.dialog-close').addEventListener('click',()=>dialog.close());
dialog.addEventListener('click',event=>{if(event.target===dialog){const r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();}});
dialog.addEventListener('close',()=>{document.body.classList.remove('modal-open');syncSceneActivity();});

$('#copy-email').addEventListener('click',async()=>{
  try {await navigator.clipboard.writeText('badalsulav@gmail.com');$('#copy-email').textContent='Copied';$('#copy-status').textContent='Email address copied to clipboard.';setTimeout(()=>{$('#copy-email').textContent='Copy email';},2400);}
  catch {$('#copy-status').textContent='Use the email link to contact badalsulav@gmail.com.';$('#copy-email').textContent='badalsulav@gmail.com';}
});


// Distinct scenes: home workbench, HexaBot walkthrough, then the soldered cable.
const experience=$('#connection-experience'),stage=$('#connection-stage');
const projectExperience=$('#project-experience'),projectStage=$('#project-stage');
let scrollFrame=0,latestProgress=0,currentPhase='ready',latestProjectProgress=0,currentProjectPhase='walk';
const phaseLabels={ready:'BEFORE THE JOINT',contact:'CONTACT',flow:'SOLDER FLOWS',current:'FOLLOW THE WIRE DOWN'};
function phaseAt(progress){return progress<.17?'ready':progress<.42?'contact':progress<.67?'flow':'current';}
function projectPhaseAt(p){return p<.34?'walk':p<.56?'controller':p<.78?'driver':p<.94?'actuator':'reveal';}
function setConnectionPhase(phase){
  if(!phaseLabels[phase])return;
  if(phase!==currentPhase){currentPhase=phase;document.querySelectorAll('.connection-panel').forEach(panel=>panel.hidden=panel.dataset.connectionPhase!==phase);}
  stage.dataset.phase=phase;$('#connection-phase-label').textContent=phaseLabels[phase];
  $('#connection-scroll-hint').textContent=phase==='ready'?'SCROLL TO MAKE THE CONNECTION':phase==='current'?'FOLLOW THE WIRE INTO THE NEXT CHAPTER':'SCROLL TO FOLLOW THE CONNECTION';
}
function setProjectPhase(phase){
  if(!['walk','controller','driver','actuator','reveal'].includes(phase))return;
  if(phase!==currentProjectPhase){currentProjectPhase=phase;document.querySelectorAll('[data-project-phase]').forEach(panel=>panel.hidden=panel.dataset.projectPhase!==phase);}
  projectStage.dataset.phase=phase;
  const evidence=$('#project-evidence');evidence.inert=phase!=='reveal';evidence.setAttribute('aria-hidden',String(phase!=='reveal'));
  $('.project-visual-note').textContent=phase==='reveal'?'ORIGINAL PROJECT PHOTOGRAPHS · EARLIER BUILD STAGES':'ILLUSTRATIVE RECONSTRUCTION · PROJECT DETAILS FROM MY RÉSUMÉ';
  document.querySelectorAll('[data-project-link]').forEach(link=>{if(link.dataset.projectLink===phase)link.setAttribute('aria-current','step');else link.removeAttribute('aria-current');});
}
function isVisible(element){const r=element.getBoundingClientRect();return r.top<innerHeight&&r.bottom>0;}
function introBlocking(){return document.documentElement.classList.contains('power-entering');}
function benchCanRender(){return !document.hidden&&!introBlocking()&&!dialog.open&&!balanceDialog.open&&(labDialog.open||isVisible(benchNode));}
function syncSceneActivity(){
  const allowed=!document.hidden&&!introBlocking()&&!labDialog.open&&!dialog.open&&!balanceDialog.open;
  bench?.setSuspended(!benchCanRender());
  connectionStory?.setSuspended(!allowed||!isVisible(experience));
  projectJourney?.setSuspended(!allowed||!isVisible(projectExperience));
  balanceLab?.setSuspended(!balanceDialog.open||document.hidden||introBlocking());
  updateWorkshopSound();
  if(benchCanRender()){drawScope(performance.now());if(!reducedMotion&&!scopeFrame)scopeFrame=requestAnimationFrame(scopeLoop);}
  else{cancelAnimationFrame(scopeFrame);scopeFrame=0;}
}
async function ensureConnectionStory(){
  if(storyRequested)return;storyRequested=true;
  try{
    const{initConnectionStory}=await import('./connection-story.js');
    connectionStory=initConnectionStory($('#connection-canvas'),{reducedMotion,initialProgress:latestProgress,onPhase:setConnectionPhase,onReady:status=>{stage.classList.toggle('has-webgl',status?.webgl!==false);stage.classList.toggle('no-webgl',status?.webgl===false);}});
    connectionStory.setProgress(latestProgress);syncSceneActivity();
  }catch{stage.classList.add('no-webgl');setConnectionPhase(phaseAt(latestProgress));}
}
async function ensureProjectJourney(){
  if(projectRequested)return;projectRequested=true;
  try{
    const{initProjectJourney}=await import('./project-journey.js');
    projectJourney=initProjectJourney($('#project-canvas'),{reducedMotion,initialProgress:latestProjectProgress,onPhase:setProjectPhase,onReady:status=>{projectStage.classList.toggle('has-webgl',status?.webgl!==false);projectStage.classList.toggle('no-webgl',status?.webgl===false);}});
    projectJourney.setProgress(latestProjectProgress);syncSceneActivity();
  }catch{projectStage.classList.add('no-webgl');setProjectPhase(projectPhaseAt(latestProjectProgress));}
}
function updateStoryAnchors(){
  for(const[section,pinned,anchors]of[[experience,stage,[['connect-joint',.24],['connect-flow',.49],['connect-current',.8]]],[projectExperience,projectStage,[['project-walk',.08],['project-controller',.45],['project-driver',.67],['project-actuator',.86],['project-reveal',.985]]]]){
    const travel=Math.max(1,section.offsetHeight-pinned.clientHeight);
    for(const[id,p]of anchors)$('#'+id).style.top=`${travel*p}px`;
  }
}
function storyProgress(section,pinned){const r=section.getBoundingClientRect();return Math.max(0,Math.min(1,-r.top/Math.max(1,section.offsetHeight-pinned.clientHeight)));}
function updateScenes(){
  scrollFrame=0;
  latestProgress=storyProgress(experience,stage);latestProjectProgress=storyProgress(projectExperience,projectStage);
  if(!introBlocking()&&!labDialog.open&&!dialog.open&&!balanceDialog.open){
    if(isVisible(benchNode))ensureBench();
    if(isVisible(experience))ensureConnectionStory();
    if(isVisible(projectExperience))ensureProjectJourney();
  }
  connectionStory?.setProgress(latestProgress);projectJourney?.setProgress(latestProjectProgress);
  if(!connectionStory||stage.classList.contains('no-webgl'))setConnectionPhase(phaseAt(latestProgress));
  if(!projectJourney||projectStage.classList.contains('no-webgl'))setProjectPhase(projectPhaseAt(latestProjectProgress));
  $('#connection-progress-fill').style.transform=`scaleX(${latestProgress})`;
  $('#project-progress-fill').style.transform=`scaleX(${latestProjectProgress})`;
  experience.dataset.progress=latestProgress.toFixed(3);projectExperience.dataset.progress=latestProjectProgress.toFixed(3);
  syncSceneActivity();
}
function scheduleScenes(){
  audioMotion=1;clearTimeout(audioStopTimer);audioStopTimer=setTimeout(()=>{audioMotion=0;updateWorkshopSound();},160);
  if(!scrollFrame)scrollFrame=requestAnimationFrame(updateScenes);
}
addEventListener('scroll',scheduleScenes,{passive:true});
addEventListener('resize',()=>{updateStoryAnchors();scheduleScenes();},{passive:true});
document.addEventListener('visibilitychange',syncSceneActivity);
setConnectionPhase('ready');setProjectPhase('walk');updateStoryAnchors();scheduleScenes();
// Restore chapter links after fonts, images, and browser scroll restoration settle.
const pageLoaded=new Promise(resolve=>{if(document.readyState==='complete')resolve();else addEventListener('load',resolve,{once:true});});
Promise.all([pageLoaded,document.fonts?.ready??Promise.resolve()]).then(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>{
  let id;try{id=decodeURIComponent(location.hash.slice(1));}catch{return;}
  const target=document.getElementById(id);
  if(target?.matches('.project-anchor,.connection-anchor')){
    updateStoryAnchors();
    scrollTo({top:scrollY+target.getBoundingClientRect().top-24,behavior:'instant'});
    scheduleScenes();
  }
})));

// The entrance runs briefly once per session; the portfolio always fails open.
let introController;
let finishActiveIntro;
let introRun = 0;
async function runPowerIntro(trigger = null) {
  const root = document.documentElement;
  if (reducedMotion) { ensureBench(); return; }
  const run = ++introRun;
  let finished = false;
  let controller;
  root.classList.remove('power-revealing');
  root.classList.add('power-entering');
  root.dataset.powerIntro = 'playing';
  $('#power-gate').classList.remove('is-leaving');
  $('#power-stage-label').textContent = 'ASSEMBLING';
  ['.skip-link', '.header', '#main', 'footer'].forEach(selector => {
    const element = $(selector);
    if (!element.inert) { element.inert = true; element.setAttribute('data-intro-inert', ''); }
  });
  bench?.setSuspended(true);
  connectionStory?.setSuspended(true);projectJourney?.setSuspended(true);balanceLab?.setSuspended(true);
  workshopAudio.cue('power');workshopAudio.setSuspended(true);
  $('#power-skip').focus({preventScroll:true});
  const finish = () => {
    if (finished || run !== introRun) return;
    finished = true;
    clearTimeout(watchdog);
    controller?.skip();
    try { sessionStorage.setItem('sb-power-on-v2', 'seen'); } catch {}
    root.dataset.powerIntro = 'complete';
    root.classList.add('power-revealing');
    root.classList.remove('power-entering');
    document.querySelectorAll('[data-intro-inert]').forEach(element => {
      element.inert = false; element.removeAttribute('data-intro-inert');
    });
    setTimeout(() => {
      controller?.dispose();
      if (introController === controller) introController = null;
      if (run !== introRun) return;
      root.classList.remove('power-revealing');
      ensureBench();
      updateScenes();
      if (trigger) trigger.focus({preventScroll:true});
      else { $('#hero-title').tabIndex = -1; $('#hero-title').focus({preventScroll:true}); }
    }, 310);
  };
  finishActiveIntro = finish;
  const watchdog = setTimeout(finish, 4200);
  try {
    const {playPowerIntro} = await import('./power-intro.js');
    if (finished || run !== introRun) return;
    controller = playPowerIntro($('#power-scene'), {
      reducedMotion,
      onStage: stage => { if (!finished) $('#power-stage-label').textContent = stage; },
      onComplete: finish
    });
    introController = controller;
    if (finished) controller?.dispose();
  } catch { finish(); }
}
$('#power-skip').addEventListener('click', () => finishActiveIntro?.());
$('#replay-intro').addEventListener('click', event => runPowerIntro(event.currentTarget));
window.addEventListener('keydown', event => {
  if (event.key === 'Escape' && document.documentElement.classList.contains('power-entering')) {
    event.preventDefault(); finishActiveIntro?.();
  }
});
if (document.documentElement.classList.contains('power-entering')) runPowerIntro();
else ensureBench();
