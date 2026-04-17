import { useState, useCallback } from 'react';
import { Scene } from './components/scene/Scene';
import { BootOverlay } from './components/ui/BootOverlay';
import { ExploreOverlay } from './components/ui/ExploreOverlay';
import { ContentPanel } from './components/ui/ContentPanel';
import { useBootSequence } from './hooks/useBootSequence';

export default function App() {
  const { phase } = useBootSequence();
  const [activeModule, setActiveModule] = useState(null);
  const [hoveredModule, setHoveredModule] = useState(null);

  const handleModuleClick = useCallback((module) => {
    setActiveModule(prev => prev === module ? null : module);
  }, []);

  const handleModuleHover = useCallback((module) => {
    setHoveredModule(module);
    document.body.style.cursor = module ? 'pointer' : 'default';
  }, []);

  const handleReset = useCallback(() => {
    setActiveModule(null);
  }, []);

  return (
    <div className="w-screen h-screen overflow-hidden relative scanlines">
      {/* 3D Scene */}
      <div className="absolute inset-0">
        <Scene
          phase={phase}
          activeModule={activeModule}
          onModuleClick={handleModuleClick}
          hoveredModule={hoveredModule}
          onModuleHover={handleModuleHover}
        />
      </div>

      {/* Boot overlay */}
      <BootOverlay phase={phase} />

      {/* Exploration HUD */}
      {phase === 'explore' && (
        <ExploreOverlay activeModule={activeModule} onReset={handleReset} />
      )}

      {/* Content panels */}
      <ContentPanel activeModule={activeModule} onClose={handleReset} />
    </div>
  );
}
