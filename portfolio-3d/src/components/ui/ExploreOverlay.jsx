import { motion } from 'framer-motion';
import { PERSONAL } from '../../data/content';

// ============================================================
// EXPLORE OVERLAY — minimal HUD shown in exploration mode
// ============================================================
export function ExploreOverlay({ activeModule, onReset }) {
  return (
    <>
      {/* Top-left identity badge */}
      <motion.div
        initial={{ opacity: 0, x: -30 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.8, delay: 0.2 }}
        className="fixed top-6 left-6 z-30"
      >
        <div className="glass-panel px-4 py-3 rounded-lg">
          <div className="text-green-400 font-mono text-xs tracking-widest opacity-60 mb-1">
            AUTOMATION LAB
          </div>
          <div
            className="text-white font-bold text-xl tracking-wide"
            style={{ fontFamily: "'Courier New', monospace", textShadow: '0 0 10px rgba(0,255,170,0.4)' }}
          >
            {PERSONAL.name}
          </div>
          <div className="text-cyan-400 text-xs font-mono mt-1 tracking-wider">
            {PERSONAL.title}
          </div>
        </div>
      </motion.div>

      {/* Top-right status */}
      <motion.div
        initial={{ opacity: 0, x: 30 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.8, delay: 0.4 }}
        className="fixed top-6 right-6 z-30"
      >
        <div className="glass-panel px-4 py-3 rounded-lg text-right">
          <div className="flex items-center justify-end gap-2">
            <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
            <span className="text-green-400 font-mono text-xs">SYSTEMS ONLINE</span>
          </div>
          <div className="text-green-600 font-mono text-xs mt-1">HOVER MODULES TO EXPLORE</div>
        </div>
      </motion.div>

      {/* Bottom CTA buttons */}
      {!activeModule && (
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.6 }}
          className="fixed bottom-8 left-1/2 -translate-x-1/2 z-30 flex gap-4"
        >
          <a
            href={`mailto:${PERSONAL.email}`}
            className="glass-panel px-6 py-3 rounded-lg text-green-400 font-mono text-sm
                       tracking-widest border border-green-400/30 hover:border-green-400
                       hover:bg-green-400/10 transition-all duration-300 cursor-pointer no-select"
          >
            ◈ CONTACT
          </a>
          <div
            className="glass-panel px-6 py-3 rounded-lg text-cyan-400 font-mono text-sm
                       tracking-widest border border-cyan-400/30 hover:border-cyan-400
                       hover:bg-cyan-400/10 transition-all duration-300 cursor-pointer no-select
                       animate-pulse-glow"
          >
            CLICK MODULES TO EXPLORE ◊
          </div>
        </motion.div>
      )}

      {/* Back button when zoomed into a module */}
      {activeModule && (
        <motion.button
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onReset}
          className="fixed top-6 left-1/2 -translate-x-1/2 z-50 glass-panel px-5 py-2 rounded-full
                     text-green-400 font-mono text-sm tracking-widest border border-green-400/40
                     hover:border-green-400 hover:bg-green-400/10 transition-all duration-200 cursor-pointer"
        >
          ◂ RETURN TO LAB OVERVIEW
        </motion.button>
      )}

      {/* Corner grid decoration */}
      <div className="fixed bottom-4 left-4 text-green-600 font-mono text-xs opacity-30 pointer-events-none">
        <div>◤ SYS.ACTIVE</div>
      </div>
      <div className="fixed bottom-4 right-4 text-green-600 font-mono text-xs opacity-30 pointer-events-none text-right">
        <div>SULAV.LAB ◥</div>
      </div>
    </>
  );
}
