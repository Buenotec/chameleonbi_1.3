import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, Pause, Maximize, Minimize, Settings2, ChevronLeft, ChevronRight, Camera, Globe, Layers, X, Sparkles } from 'lucide-react';
import { SlideView } from './SlideView';
import { RoletaConfig, SlideItem } from '../types';

interface TVModeProps {
  projetos: any[];
  startProjectIndex?: number;
  roletaConfig?: RoletaConfig;
  onExit: () => void;
  onOpenConfig?: () => void;
}

export const TVMode: React.FC<TVModeProps> = ({ 
  projetos, 
  startProjectIndex = 0, 
  roletaConfig, 
  onExit,
  onOpenConfig
}) => {
  // Compute playlist slides from roletaConfig if provided, else from projets
  const slides = useMemo(() => {
    if (roletaConfig && roletaConfig.slides && roletaConfig.slides.length > 0) {
      const activeSlides = roletaConfig.slides.filter(s => s.enabled);
      if (activeSlides.length > 0) {
        return activeSlides.map((s, idx) => ({
          id: s.id,
          projeto: {
            id: s.projectId,
            nome: s.projectName,
            tipo: s.tipo,
            status: s.status,
            link: s.url,
            descricao: s.descricao
          },
          titulo: s.titulo,
          paginaNome: s.paginaNome,
          pageName: s.pageName,
          url: s.url,
          totalPages: activeSlides.length,
          pageIndex: idx,
          globalIndex: idx,
          renderMode: s.renderMode || 'snapshot',
          snapshotImage: s.snapshotImage || '',
          duration: (s.duration || roletaConfig.globalDuration || 15) * 1000
        }));
      }
    }

    // Default fallback from projets
    const result: any[] = [];
    let gIndex = 0;

    projetos.forEach(p => {
      const pPages = p.paginas || [];
      if (pPages.length > 0) {
        pPages.forEach((page: any, idx: number) => {
          let finalUrl = p.link || '#';
          let paginaNomeStr = '';
          let mode: 'snapshot' | 'live' = page.mode || 'snapshot';

          if (typeof page === 'string') {
            finalUrl = page;
            paginaNomeStr = `Página ${idx + 1}`;
          } else {
            const baseLink = p.link?.trim() || '#';
            paginaNomeStr = page.titulo || `Página ${idx + 1}`;
            if (baseLink !== '#' && page.pageName?.trim()) {
              const sep = baseLink.includes('?') ? '&' : '?';
              finalUrl = `${baseLink}${sep}pageName=${page.pageName.trim()}`;
            } else if (page.url?.trim()) {
              finalUrl = page.url.trim();
            }
          }

          result.push({
            id: `${p.id}_${idx}`,
            projeto: p,
            titulo: `${p.nome} - ${paginaNomeStr}`,
            paginaNome: paginaNomeStr,
            url: finalUrl,
            totalPages: pPages.length,
            pageIndex: idx,
            globalIndex: gIndex++,
            renderMode: mode,
            snapshotImage: page.snapshotImage || p.thumbnailUrl || '',
            duration: 15000
          });
        });
      } else {
        result.push({
          id: `${p.id}_0`,
          projeto: p,
          titulo: p.nome,
          paginaNome: 'Visão Geral',
          url: p.link || '#',
          totalPages: 1,
          pageIndex: 0,
          globalIndex: gIndex++,
          renderMode: 'snapshot',
          snapshotImage: p.thumbnailUrl || '',
          duration: 15000
        });
      }
    });

    return result;
  }, [projetos, roletaConfig]);

  const [currentIndex, setCurrentIndex] = useState(() => {
    if (roletaConfig && roletaConfig.slides && roletaConfig.slides.length > 0) {
      return 0;
    }
    const startProj = projetos[startProjectIndex];
    if (startProj) {
      const idx = slides.findIndex(s => s.projeto.id === startProj.id);
      return Math.max(0, idx);
    }
    return 0;
  });

  const [isPlaying, setIsPlaying] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [progress, setProgress] = useState(0);
  const [showDrawer, setShowDrawer] = useState(false);

  // Global override toggle for presentation mode (Prints vs Live)
  const [overrideMode, setOverrideMode] = useState<'snapshot' | 'live' | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const startTimeRef = useRef<number>(Date.now());
  const rafRef = useRef<number>(0);

  const currentSlide = slides[currentIndex] || slides[0];
  const currentDuration = currentSlide?.duration || 15000;

  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      containerRef.current?.requestFullscreen().catch(err => {
        console.warn(`Error attempting to enable full-screen mode: ${err.message} (${err.name})`);
      });
    } else {
      document.exitFullscreen();
    }
  }, []);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  const handleNext = useCallback(() => {
    setCurrentIndex((prev) => (prev + 1) % slides.length);
    startTimeRef.current = Date.now();
    setProgress(0);
  }, [slides.length]);

  const handlePrev = useCallback(() => {
    setCurrentIndex((prev) => (prev - 1 + slides.length) % slides.length);
    startTimeRef.current = Date.now();
    setProgress(0);
  }, [slides.length]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.key) {
        case ' ':
          e.preventDefault();
          setIsPlaying(p => !p);
          break;
        case 'ArrowRight':
          handleNext();
          break;
        case 'ArrowLeft':
          handlePrev();
          break;
        case 'Escape':
          if (!document.fullscreenElement) {
            onExit();
          }
          break;
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleNext, handlePrev, onExit]);

  useEffect(() => {
    if (!isPlaying || slides.length === 0) {
      cancelAnimationFrame(rafRef.current!);
      return;
    }

    const animate = () => {
      const now = Date.now();
      const elapsed = now - startTimeRef.current;
      const newProgress = (elapsed / currentDuration) * 100;

      if (newProgress >= 100) {
        handleNext();
      } else {
        setProgress(newProgress);
        rafRef.current = requestAnimationFrame(animate);
      }
    };

    rafRef.current = requestAnimationFrame(animate);

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [isPlaying, handleNext, currentIndex, currentDuration, slides.length]);

  useEffect(() => {
    if (isPlaying) {
      startTimeRef.current = Date.now() - (progress / 100) * currentDuration;
    }
  }, [isPlaying, currentDuration]);

  // Hide cursor on inactivity
  const [isCursorVisible, setIsCursorVisible] = useState(true);
  const cursorTimeoutRef = useRef<NodeJS.Timeout | undefined>(undefined);

  useEffect(() => {
    const handleMouseMove = () => {
      setIsCursorVisible(true);
      clearTimeout(cursorTimeoutRef.current);
      cursorTimeoutRef.current = setTimeout(() => setIsCursorVisible(false), 3500);
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      clearTimeout(cursorTimeoutRef.current);
    };
  }, []);

  // Transition variants based on config
  const transitionEffect = roletaConfig?.transitionEffect || 'slide';

  const transitionVariants = {
    slide: {
      initial: { x: '100%', opacity: 0 },
      animate: { x: '0%', opacity: 1 },
      exit: { x: '-100%', opacity: 0 }
    },
    fade: {
      initial: { opacity: 0 },
      animate: { opacity: 1 },
      exit: { opacity: 0 }
    },
    zoom: {
      initial: { scale: 0.85, opacity: 0 },
      animate: { scale: 1, opacity: 1 },
      exit: { scale: 1.15, opacity: 0 }
    },
    flip: {
      initial: { rotateY: 90, opacity: 0 },
      animate: { rotateY: 0, opacity: 1 },
      exit: { rotateY: -90, opacity: 0 }
    }
  };

  const selectedVariant = transitionVariants[transitionEffect] || transitionVariants.slide;

  return (
    <div 
      ref={containerRef} 
      className={`fixed inset-0 bg-slate-950 z-[200] flex flex-col font-sans transition-opacity duration-500 overflow-hidden ${isCursorVisible ? 'cursor-default' : 'cursor-none'}`}
    >
      {/* Background Pre-loaded IFrames Cache Pool (Warm Pool) */}
      <div className="hidden pointer-events-none" aria-hidden="true">
        {slides.map((s, idx) => {
          if (s.url && s.url !== '#') {
            return (
              <iframe 
                key={`preload_frame_${idx}_${s.url}`}
                src={s.url}
                title={`preload_${s.id}`}
                tabIndex={-1}
              />
            );
          }
          return null;
        })}
      </div>

      {/* Sliding Content */}
      <div className="flex-1 relative overflow-hidden bg-slate-950">
        <AnimatePresence mode="wait" initial={false}>
          {slides.length > 0 && currentSlide && (
            <motion.div
              key={currentSlide.id || currentIndex}
              initial={selectedVariant.initial}
              animate={selectedVariant.animate}
              exit={selectedVariant.exit}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="absolute inset-0"
            >
              <SlideView 
                projeto={{...currentSlide.projeto, nome: currentSlide.titulo}} 
                isActive={true} 
                url={currentSlide.url}
                pageIndex={currentSlide.pageIndex}
                totalPages={currentSlide.totalPages}
                paginaNome={currentSlide.paginaNome}
                renderMode={overrideMode || currentSlide.renderMode || 'snapshot'}
                snapshotImage={currentSlide.snapshotImage}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Slide Navigation Drawer Overlay */}
      <AnimatePresence>
        {showDrawer && (
          <motion.div 
            initial={{ y: '100%', opacity: 0 }}
            animate={{ y: '0%', opacity: 1 }}
            exit={{ y: '100%', opacity: 0 }}
            className="absolute bottom-24 left-6 right-6 z-30 bg-slate-900/90 backdrop-blur-2xl border border-slate-700 p-6 rounded-3xl shadow-2xl overflow-x-auto custom-scrollbar"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-black text-white flex items-center gap-2">
                <Layers className="w-4 h-4 text-sky-400" />
                Roleta de Slides da Apresentação ({currentIndex + 1} / {slides.length})
              </h3>
              <button 
                onClick={() => setShowDrawer(false)}
                className="p-1 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
              >
                <X size={18} />
              </button>
            </div>

            <div className="flex gap-4">
              {slides.map((s, idx) => (
                <button
                  key={`drawer_item_${idx}`}
                  onClick={() => {
                    setCurrentIndex(idx);
                    startTimeRef.current = Date.now();
                    setProgress(0);
                    setShowDrawer(false);
                  }}
                  className={`flex-shrink-0 w-48 p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                    idx === currentIndex 
                      ? 'bg-sky-500/20 border-sky-400 text-white shadow-lg scale-105' 
                      : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] font-black uppercase text-sky-400">Slide #{idx + 1}</span>
                    <span className="text-[10px] font-semibold text-slate-500">{s.projeto.tipo}</span>
                  </div>
                  <h4 className="text-xs font-bold truncate text-white">{s.titulo}</h4>
                  <p className="text-[10px] text-slate-400 truncate mt-0.5">{s.paginaNome || 'Visão Geral'}</p>
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Control Bar Overlay */}
      <div className={`absolute bottom-0 left-0 right-0 p-6 flex items-end justify-between transition-opacity duration-300 z-20 ${isCursorVisible ? 'opacity-100' : 'opacity-0'}`}>
        
        {/* Left Slide Indicators & Drawer Trigger */}
        <div className="flex items-center gap-3">
          <button 
            onClick={() => setShowDrawer(!showDrawer)}
            className="flex items-center gap-2 px-4 py-2.5 bg-slate-900/80 hover:bg-slate-800 text-white rounded-2xl backdrop-blur-md border border-slate-700/50 shadow-xl text-xs font-black cursor-pointer transition-transform active:scale-95"
            title="Abrir Lista de Slides"
          >
            <Layers size={16} className="text-sky-400" />
            <span>Slide {currentIndex + 1} de {slides.length}</span>
          </button>

          {/* Quick Override Mode Switcher */}
          <div className="hidden sm:flex items-center bg-slate-900/80 p-1 rounded-2xl backdrop-blur-md border border-slate-700/50 shadow-xl">
            <button
              onClick={() => setOverrideMode(overrideMode === 'snapshot' ? null : 'snapshot')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                (overrideMode || currentSlide?.renderMode) === 'snapshot'
                  ? 'bg-sky-500 text-slate-950'
                  : 'text-slate-400 hover:text-white'
              }`}
              title="Forçar Modo Prints Momentâneos"
            >
              <Camera size={14} /> Prints
            </button>
            <button
              onClick={() => setOverrideMode(overrideMode === 'live' ? null : 'live')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                overrideMode === 'live'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
              title="Forçar Modo Iframe Ao Vivo"
            >
              <Globe size={14} /> Ao Vivo
            </button>
          </div>
        </div>

        {/* Center Main Presentation Controls */}
        <div className="flex gap-3 items-center bg-slate-900/90 p-3 rounded-2xl backdrop-blur-2xl border border-slate-700/60 shadow-2xl">
          <button 
            onClick={handlePrev}
            className="p-2.5 text-slate-300 hover:text-white hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
            title="Slide Anterior (Seta Esquerda)"
          >
            <ChevronLeft size={22} />
          </button>

          <button 
            onClick={() => setIsPlaying(!isPlaying)}
            className="p-3 bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white rounded-xl transition-all shadow-lg shadow-sky-500/20 active:scale-95 cursor-pointer shrink-0"
            title="Pausar/Play (Espaço)"
          >
            {isPlaying ? <Pause size={24} fill="currentColor" /> : <Play size={24} fill="currentColor" />}
          </button>

          <button 
            onClick={handleNext}
            className="p-2.5 text-slate-300 hover:text-white hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
            title="Próximo Slide (Seta Direita)"
          >
            <ChevronRight size={22} />
          </button>

          <div className="w-px h-6 bg-slate-700/80 mx-1"></div>

          {onOpenConfig && (
            <button 
              onClick={onOpenConfig}
              className="p-2.5 text-slate-400 hover:text-sky-400 hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
              title="Configurar Roleta TV"
            >
              <Settings2 size={20} />
            </button>
          )}

          <button 
            onClick={toggleFullscreen}
            className="p-2.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
            title="Alternar Tela Cheia"
          >
            {isFullscreen ? <Minimize size={20} /> : <Maximize size={20} />}
          </button>

          <button 
            onClick={onExit}
            className="px-3 py-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 rounded-xl text-xs font-bold transition-colors cursor-pointer"
            title="Sair do Modo TV (ESC)"
          >
            Sair
          </button>
        </div>
      </div>

      {/* Top Countdown Progress Bar */}
      <div className="absolute top-0 left-0 right-0 h-1.5 bg-slate-800/40 z-30">
        <div 
          className="h-full bg-gradient-to-r from-sky-400 via-indigo-500 to-purple-500 shadow-[0_0_15px_rgba(14,165,233,0.8)] transition-all ease-linear"
          style={{ width: `${progress}%`, transitionDuration: isPlaying ? '0.1s' : '0s' }}
        />
      </div>
    </div>
  );
};
