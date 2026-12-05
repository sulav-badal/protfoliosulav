const $=selector=>document.querySelector(selector);
const slider=$('#water-moisture'),value=$('#water-moisture-value'),pauseButton=$('#water-pause');
let demo;
function render(state){
  slider.value=String(Math.round(state.moisture));value.textContent=`${Math.round(state.moisture)}%`;
  const running=state.watering&&!state.paused;
  document.body.dataset.watering=String(running);
  $('#water-decision').textContent=state.paused?'Paused':state.watering?'Soil needs water':'Moisture sufficient';
  $('#water-pump-state').textContent=state.paused?'Paused':state.watering?'On':'Off';
  $('#water-scene-state').textContent=state.paused?'PAUSED':state.watering?'WATERING':'MONITORING';
  const message=state.paused?'Paused. Change the soil or resume when you are ready.':state.watering?'Watering the soil. It will stop automatically at 55%.':state.moisture>=55?'Enough moisture. Watering has stopped; the sensor keeps the controller informed.':'Ready. Try the dry-soil scenario.';
  if($('#water-status').textContent!==message)$('#water-status').textContent=message;
  pauseButton.textContent=state.paused?'Resume demo':'Pause demo';pauseButton.setAttribute('aria-pressed',String(state.paused));
  document.querySelectorAll('[data-water-step]').forEach(step=>step.classList.toggle('is-active',step.dataset.waterStep==='sensor'||(step.dataset.waterStep==='decision'&&!state.paused)||(step.dataset.waterStep==='response'&&running)));
}
try{
  const {initWateringDemo}=await import('./watering-demo.js');
  demo=initWateringDemo($('#water-scene'),{reducedMotion:matchMedia('(prefers-reduced-motion: reduce)').matches,onUpdate:render,onReady:({webgl})=>{$('#water-scene').dataset.webgl=String(webgl);}});
  slider.addEventListener('input',()=>demo.setMoisture(slider.value));
  document.querySelectorAll('[data-water-scenario]').forEach(button=>button.addEventListener('click',()=>{demo.setPaused(false);demo.setMoisture(button.dataset.waterScenario==='dry'?18:80);}));
  pauseButton.addEventListener('click',()=>demo.setPaused(!demo.getState().paused));
  $('#water-reset').addEventListener('click',()=>demo.reset());
  document.querySelectorAll('#demo button, #demo input').forEach(control=>control.disabled=false);
  window.addEventListener('pagehide',()=>demo.setSuspended(true));window.addEventListener('pageshow',()=>demo.setSuspended(false));
}catch(error){
  $('#water-status').textContent='The interactive study is unavailable in this browser. The system diagram and project explanation remain available.';
  slider.disabled=true;document.querySelectorAll('.demo-controls button').forEach(button=>button.disabled=true);
}
