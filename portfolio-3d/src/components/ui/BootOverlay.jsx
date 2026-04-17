import { motion, AnimatePresence } from 'framer-motion';
import { PERSONAL } from '../../data/content';

// ============================================================
// BOOT OVERLAY — text animations during boot sequence
// Edit text content in src/data/content.js → PERSONAL object
// ============================================================
export function BootOverlay({ phase }) {
  const showName =     ['name','subtitle','bootline','explore'].includes(phase);
  const showSub =      ['subtitle','bootline','explore'].includes(phase);
  const showBootLine = ['bootline','explore'].includes(phase);
  const showExplore =  phase === 'explore';

  return (
    <div className="fixed inset-0 pointer-events-none z-20 flex flex-col items-center justify-center">
      {/* SYSTEM BOOTING indicator */}
      <AnimatePresence>
        {['leds','traces','board','reveal'].includes(phase) && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute top-8 left-1/2 -translate-x-1/2 flex items-center gap-2"
          >
            <span className="text-xs text-green-400 font-mono tracking-widest animate-pulse">
              ◉ SYSTEM BOOT
            </span>
            <span className="text-xs text-green-600 font-mono">
              {phase === 'leds' && 'INITIALIZING POWER...'}
              {phase === 'traces' && 'LOADING CIRCUIT MAP...'}
              {phase === 'board' && 'POWERING CONTROLLER...'}
              {phase === 'reveal' && 'CALIBRATING SENSORS...'}
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main name reveal */}
      <AnimatePresence>
        {showName && (
          <motion.div
            className="text-center"
            initial={{ opacity: 0, y: 40, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
          >
            {/* Name */}
            <motion.h1
              className="text-6xl md:text-8xl font-bold tracking-tight text-white no-select"
              style={{
                textShadow: '0 0 30px rgba(0,255,170,0.5), 0 0 60px rgba(0,255,170,0.25)',
                fontFamily: "'Courier New', monospace",
                letterSpacing: '0.05em',
              }}
            >
              {PERSONAL.name.split('').map((char, i) => (
                <motion.span
                  key={i}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.06, duration: 0.4 }}
                >
                  {char === ' ' ? '\u00A0' : char}
                </motion.span>
              ))}
            </motion.h1>

            {/* Subtitle */}
            <AnimatePresence>
              {showSub && (
                <motion.p
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.8, delay: 0.3, ease: 'easeOut' }}
                  className="mt-4 text-lg md:text-xl tracking-[0.25em] text-cyan-400 font-mono uppercase no-select"
                >
                  {PERSONAL.title}
                </motion.p>
              )}
            </AnimatePresence>

            {/* Boot line */}
            <AnimatePresence>
              {showBootLine && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.5 }}
                  className="mt-6 flex items-center justify-center gap-2"
                >
                  <span className="text-green-400 text-sm font-mono">{'>'}</span>
                  <span className="text-green-400 text-sm font-mono typewriter">
                    {PERSONAL.bootLine}
                  </span>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Scan line effect during boot */}
      {!showExplore && phase !== 'dark' && (
        <div className="fixed inset-0 pointer-events-none">
          <motion.div
            className="absolute left-0 right-0 h-px bg-cyan-400 opacity-30"
            animate={{ top: ['0%', '100%'] }}
            transition={{ duration: 3, repeat: Infinity, ease: 'linear' }}
          />
        </div>
      )}

      {/* Corner HUD decorations */}
      {showName && (
        <>
          <div className="fixed top-4 left-4 text-xs text-green-600 font-mono opacity-60">
            <div>SYS://AUTOMATION.LAB</div>
            <div>VER: 2.4.1-STABLE</div>
          </div>
          <div className="fixed top-4 right-4 text-xs text-green-600 font-mono opacity-60 text-right">
            <div>PWR: ████████ 100%</div>
            <div>NET: ONLINE</div>
          </div>
          <div className="fixed bottom-4 left-4 text-xs text-green-600 font-mono opacity-40">
            LAT: 33.1584° N | LNG: -96.8784° W
          </div>
          <div className="fixed bottom-4 right-4 text-xs text-green-600 font-mono opacity-40">
            {new Date().toLocaleTimeString()} | UTC
          </div>
        </>
      )}
    </div>
  );
}
