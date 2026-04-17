import { motion, AnimatePresence } from 'framer-motion';
import { ABOUT, SKILLS, PROJECTS, EDUCATION, PERSONAL, THEME } from '../../data/content';

// ============================================================
// CONTENT PANELS — edit text content in src/data/content.js
// ============================================================

function PanelWrapper({ children, onClose, title, icon }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.92, y: 30 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.92, y: 30 }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      className="fixed inset-0 z-40 flex items-center justify-center p-4 md:p-8"
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Panel */}
      <div className="relative glass-panel rounded-2xl p-6 md:p-8 w-full max-w-3xl max-h-[85vh] overflow-y-auto z-10">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <span className="text-2xl">{icon}</span>
            <div>
              <div className="text-green-600 font-mono text-xs tracking-widest mb-1">MODULE ACTIVE</div>
              <h2
                className="text-green-400 font-bold text-2xl md:text-3xl"
                style={{ fontFamily: "'Courier New', monospace", textShadow: '0 0 15px rgba(0,255,170,0.5)' }}
              >
                {title}
              </h2>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-green-400 hover:text-white font-mono text-lg transition-colors"
          >
            ✕
          </button>
        </div>

        {/* Divider */}
        <div className="h-px bg-gradient-to-r from-transparent via-green-400/50 to-transparent mb-6" />

        {children}
      </div>
    </motion.div>
  );
}

// ---- ABOUT ----
function AboutPanel({ onClose }) {
  return (
    <PanelWrapper onClose={onClose} title="ABOUT ME" icon="⬡">
      <div className="text-green-200 font-mono text-sm leading-relaxed whitespace-pre-line mb-6">
        {ABOUT.bio}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {ABOUT.highlights.map((h, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, x: -15 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 + i * 0.08 }}
            className="flex items-center gap-2 text-cyan-400 font-mono text-sm"
          >
            <span className="text-green-400">▸</span>
            {h}
          </motion.div>
        ))}
      </div>
      <div className="mt-6 p-4 rounded-lg border border-green-400/20 bg-green-400/5">
        <div className="text-green-600 font-mono text-xs mb-2">CONTACT</div>
        <a href={`mailto:${PERSONAL.email}`} className="text-green-400 font-mono text-sm hover:text-white transition-colors">
          {PERSONAL.email}
        </a>
      </div>
    </PanelWrapper>
  );
}

// ---- SKILLS ----
function SkillBar({ name, level, index }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.05 }}
      className="mb-3"
    >
      <div className="flex justify-between mb-1">
        <span className="text-green-300 font-mono text-xs">{name}</span>
        <span className="text-green-600 font-mono text-xs">{level}%</span>
      </div>
      <div className="h-1.5 bg-green-900/50 rounded-full overflow-hidden">
        <motion.div
          className="h-full rounded-full"
          style={{ background: `linear-gradient(90deg, ${THEME.accent}, ${THEME.accentAlt})` }}
          initial={{ width: 0 }}
          animate={{ width: `${level}%` }}
          transition={{ duration: 1, delay: 0.2 + index * 0.05, ease: 'easeOut' }}
        />
      </div>
    </motion.div>
  );
}

function SkillsPanel({ onClose }) {
  return (
    <PanelWrapper onClose={onClose} title="SKILLS" icon="◈">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <div className="text-green-600 font-mono text-xs tracking-widest mb-3">DOMAINS</div>
          <div className="flex flex-wrap gap-2">
            {SKILLS.domains.map((d, i) => (
              <motion.span
                key={i}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.05 }}
                className="px-3 py-1 rounded-full font-mono text-xs border border-cyan-400/40 text-cyan-400"
                style={{ background: 'rgba(0,200,255,0.06)' }}
              >
                {d}
              </motion.span>
            ))}
          </div>
        </div>
        <div>
          <div className="text-green-600 font-mono text-xs tracking-widest mb-3">TOOLS & TECH</div>
          {SKILLS.tools.map((tool, i) => (
            <SkillBar key={i} name={tool.name} level={tool.level} index={i} />
          ))}
        </div>
      </div>
    </PanelWrapper>
  );
}

// ---- PROJECTS ----
function ProjectCard({ project, index }) {
  const statusColor = project.status === 'Completed' ? 'text-green-400' : 'text-yellow-400';
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1 }}
      className="p-4 rounded-xl border border-green-400/20 bg-green-400/5 hover:border-green-400/50 transition-all duration-300 mb-4"
    >
      <div className="flex items-start justify-between mb-2">
        <h3 className="text-white font-mono font-bold text-sm md:text-base">{project.title}</h3>
        <span className={`font-mono text-xs ${statusColor} ml-2 whitespace-nowrap`}>
          ● {project.status}
        </span>
      </div>
      <p className="text-green-200 font-mono text-xs leading-relaxed mb-3">{project.description}</p>
      <div className="flex flex-wrap gap-2">
        {project.tags.map((tag, i) => (
          <span
            key={i}
            className="px-2 py-0.5 rounded font-mono text-xs border border-green-600/40 text-green-500"
            style={{ background: 'rgba(0,255,120,0.05)' }}
          >
            {tag}
          </span>
        ))}
        <span className="px-2 py-0.5 rounded font-mono text-xs text-green-700">{project.year}</span>
      </div>
    </motion.div>
  );
}

function ProjectsPanel({ onClose }) {
  return (
    <PanelWrapper onClose={onClose} title="PROJECTS" icon="⬡">
      {PROJECTS.map((project, i) => (
        <ProjectCard key={project.id} project={project} index={i} />
      ))}
    </PanelWrapper>
  );
}

// ---- EDUCATION ----
function EducationPanel({ onClose }) {
  return (
    <PanelWrapper onClose={onClose} title="EDUCATION" icon="◎">
      <div className="space-y-5">
        {EDUCATION.map((edu, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.12 }}
            className="p-4 rounded-xl border border-green-400/20 bg-green-400/5"
          >
            <div className="flex items-start justify-between mb-1">
              <h3 className="text-white font-mono font-bold text-sm">{edu.institution}</h3>
              <span className="text-green-600 font-mono text-xs ml-2 whitespace-nowrap">{edu.period}</span>
            </div>
            <div className="text-cyan-400 font-mono text-sm mb-1">{edu.degree}</div>
            <div className="text-green-600 font-mono text-xs">{edu.detail}</div>
          </motion.div>
        ))}
      </div>
    </PanelWrapper>
  );
}

// ---- CONTACT ----
function ContactPanel({ onClose }) {
  return (
    <PanelWrapper onClose={onClose} title="CONTACT TERMINAL" icon="◉">
      <div className="font-mono">
        <div className="p-4 rounded-lg bg-black/60 border border-green-400/20 mb-4">
          <div className="text-green-600 text-xs mb-2">{'>'} OPEN CHANNEL</div>
          <div className="flex items-center gap-2">
            <span className="text-green-400">@</span>
            <a
              href={`mailto:${PERSONAL.email}`}
              className="text-green-400 text-sm hover:text-white transition-colors"
            >
              {PERSONAL.email}
            </a>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 mb-4">
          <a
            href={PERSONAL.github}
            target="_blank"
            rel="noopener noreferrer"
            className="p-4 rounded-lg border border-green-400/20 bg-green-400/5 hover:border-green-400/60
                       hover:bg-green-400/10 transition-all text-center"
          >
            <div className="text-green-400 text-xl mb-2">⌥</div>
            <div className="text-green-400 text-xs">GITHUB</div>
          </a>
          <a
            href={PERSONAL.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            className="p-4 rounded-lg border border-cyan-400/20 bg-cyan-400/5 hover:border-cyan-400/60
                       hover:bg-cyan-400/10 transition-all text-center"
          >
            <div className="text-cyan-400 text-xl mb-2">◈</div>
            <div className="text-cyan-400 text-xs">LINKEDIN</div>
          </a>
        </div>

        <div className="p-4 rounded-lg bg-black/60 border border-green-400/10">
          <div className="text-green-600 text-xs mb-1">{'>'} LOCATION</div>
          <div className="text-green-400 text-sm">Dallas–Fort Worth, Texas, USA</div>
        </div>
      </div>
    </PanelWrapper>
  );
}

// ---- MAIN CONTENT PANEL SWITCHER ----
export function ContentPanel({ activeModule, onClose }) {
  return (
    <AnimatePresence mode="wait">
      {activeModule === 'about'     && <AboutPanel     key="about"     onClose={onClose} />}
      {activeModule === 'skills'    && <SkillsPanel    key="skills"    onClose={onClose} />}
      {activeModule === 'projects'  && <ProjectsPanel  key="projects"  onClose={onClose} />}
      {activeModule === 'education' && <EducationPanel key="education" onClose={onClose} />}
      {activeModule === 'contact'   && <ContactPanel   key="contact"   onClose={onClose} />}
    </AnimatePresence>
  );
}
