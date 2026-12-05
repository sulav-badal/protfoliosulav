const sceneHost=document.getElementById('balance-page-scene');
const trace=document.getElementById('balance-page-trace');
const context=trace.getContext('2d');
const angleOutput=document.getElementById('balance-page-angle');
const responseOutput=document.getElementById('balance-page-response');
const status=document.getElementById('balance-page-status');
const stateLabel=document.getElementById('balance-state-label');
const pauseButton=document.getElementById('balance-page-pause');
const resetButton=document.getElementById('balance-page-reset');
const pushButtons=[...document.querySelectorAll('[data-page-push]')];
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
let lab=null,paused=false,visible=true,disposed=false,ready=false;
let history=[],lastState=null,lastAnnouncement='';

function drawTrace(){
  if(!context||document.hidden||!visible)return;
  const rect=trace.getBoundingClientRect();
  const width=Math.max(1,rect.width),height=Math.max(1,rect.height),ratio=Math.min(devicePixelRatio||1,2);
  const pixelWidth=Math.round(width*ratio),pixelHeight=Math.round(height*ratio);
  if(trace.width!==pixelWidth||trace.height!==pixelHeight){trace.width=pixelWidth;trace.height=pixelHeight;}
  context.setTransform(ratio,0,0,ratio,0,0);context.clearRect(0,0,width,height);
  context.lineWidth=.65;context.strokeStyle='#3d4c3b';
  for(let i=1;i<6;i++){context.beginPath();context.moveTo(0,height*i/6);context.lineTo(width,height*i/6);context.stroke();}
  for(let i=1;i<7;i++){context.beginPath();context.moveTo(width*i/7,0);context.lineTo(width*i/7,height);context.stroke();}
  context.strokeStyle='#73866c';context.setLineDash([3,5]);context.beginPath();context.moveTo(0,height/2);context.lineTo(width,height/2);context.stroke();context.setLineDash([]);
  if(!history.length)return;
  const end=Math.max(7,history.at(-1)[0]),start=end-7;
  context.strokeStyle='#e4c69f';context.lineWidth=1.8;context.beginPath();
  let count=0;
  for(const [time,angle]of history){
    if(time<start)continue;
    const x=(time-start)/7*width,y=height/2-Math.max(-90,Math.min(90,angle))/90*height*.44;
    if(count++)context.lineTo(x,y);else context.moveTo(x,y);
  }
  context.stroke();
}

function announce(text){if(lastAnnouncement===text)return;lastAnnouncement=text;status.textContent=text;}
function update(state){
  lastState=state;
  if(history.length&&state.time<history.at(-1)[0])history=[];
  history.push([state.time,state.angle]);
  while(history.length>550||history.length>1&&history[1][0]<state.time-7.2)history.shift();
  angleOutput.textContent=`${Math.abs(state.angle)<.05?'0.0':state.angle.toFixed(1)}°`;
  responseOutput.textContent=state.fallen?'Recovery limit':state.settled?'At rest':'Correcting';
  document.body.dataset.balanceState=state.fallen?'fallen':state.settled?'settled':'correcting';
  stateLabel.textContent=paused?'DEMO PAUSED':state.fallen?'RESET TO TRY AGAIN':state.settled?'UPRIGHT & SETTLED':'CORRECTING THE LEAN';
  if(!paused)announce(state.fallen?'That push exceeded the recovery range. Reset upright to try again.':state.settled?'Upright and settled. Give it a push.':'The wheels are correcting the lean. Watch the angle return toward zero.');
  drawTrace();
}

function syncActivity(){lab?.setSuspended(paused||document.hidden||!visible);}
function setPaused(value){
  paused=Boolean(value);pauseButton.textContent=paused?'Resume demo':'Pause demo';pauseButton.setAttribute('aria-pressed',String(paused));
  pushButtons.forEach(button=>button.disabled=paused||!ready);
  syncActivity();
  if(lastState)update(lastState);
  if(paused)announce('Demo paused. Resume to continue the response.');
}
pushButtons.forEach(button=>button.addEventListener('click',()=>{if(ready&&!paused)lab?.nudge(Number(button.dataset.pagePush));}));
resetButton.addEventListener('click',()=>{history=[];if(paused)setPaused(false);lab?.reset();});
pauseButton.addEventListener('click',()=>setPaused(!paused));

const traceObserver=new ResizeObserver(drawTrace);traceObserver.observe(trace);
const visibilityObserver=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;syncActivity();if(visible)drawTrace();},{rootMargin:'100px'});
visibilityObserver.observe(document.getElementById('demo'));
document.addEventListener('visibilitychange',syncActivity);

try{
  const {initBalanceLab}=await import('./balance-lab.js');
  if(!disposed){
    lab=initBalanceLab(sceneHost,{reducedMotion,onUpdate:update,onReady:result=>{
      sceneHost.classList.add('demo-ready');sceneHost.dataset.webgl=String(result.webgl);
      if(!result.webgl)sceneHost.setAttribute('aria-label','Static robot illustration. The push buttons and graph below demonstrate its simulated balance response.');
    }});
    ready=true;pushButtons.forEach(button=>button.disabled=false);resetButton.disabled=false;pauseButton.disabled=false;syncActivity();
  }
}catch{
  announce('The interactive study could not load. The robot illustration, build details, and feedback-loop explanation are still available.');
}

function dispose(){
  if(disposed)return;disposed=true;lab?.dispose();visibilityObserver.disconnect();traceObserver.disconnect();document.removeEventListener('visibilitychange',syncActivity);
}
addEventListener('pagehide',event=>{if(!event.persisted)dispose();else lab?.setSuspended(true);});
addEventListener('pageshow',event=>{if(event.persisted)syncActivity();});
