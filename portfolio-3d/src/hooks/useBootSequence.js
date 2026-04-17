// ============================================================
// BOOT SEQUENCE TIMING — adjust delays here (in milliseconds)
// ============================================================
import { useState, useEffect } from 'react';

const TIMING = {
  ledsOn:        800,   // LEDs flicker on
  tracesStart:   1600,  // circuit traces begin
  boardPower:    2800,  // center board powers up
  cameraReveal:  3500,  // camera starts moving in
  nameAppear:    4500,  // name fades in
  subtitleAppear:5400,  // subtitle appears
  bootLineAppear:6200,  // "Initializing..." line
  enterExplore:  8000,  // transition to interactive mode
};

export function useBootSequence() {
  const [phase, setPhase] = useState('dark');
  // phases: dark → leds → traces → board → reveal → name → explore

  useEffect(() => {
    const timers = [];
    const schedule = (fn, delay) => timers.push(setTimeout(fn, delay));

    schedule(() => setPhase('leds'),    TIMING.ledsOn);
    schedule(() => setPhase('traces'),  TIMING.tracesStart);
    schedule(() => setPhase('board'),   TIMING.boardPower);
    schedule(() => setPhase('reveal'),  TIMING.cameraReveal);
    schedule(() => setPhase('name'),    TIMING.nameAppear);
    schedule(() => setPhase('subtitle'),TIMING.subtitleAppear);
    schedule(() => setPhase('bootline'),TIMING.bootLineAppear);
    schedule(() => setPhase('explore'), TIMING.enterExplore);

    return () => timers.forEach(clearTimeout);
  }, []);

  return {
    phase,
    isBooting:       phase !== 'explore',
    showLeds:        ['leds','traces','board','reveal','name','subtitle','bootline','explore'].includes(phase),
    showTraces:      ['traces','board','reveal','name','subtitle','bootline','explore'].includes(phase),
    showBoard:       ['board','reveal','name','subtitle','bootline','explore'].includes(phase),
    showName:        ['name','subtitle','bootline','explore'].includes(phase),
    showSubtitle:    ['subtitle','bootline','explore'].includes(phase),
    showBootLine:    ['bootline','explore'].includes(phase),
    isExploring:     phase === 'explore',
    TIMING,
  };
}
