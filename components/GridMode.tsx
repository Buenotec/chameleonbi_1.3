import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, Database, MonitorPlay, ExternalLink, Settings2, Plus, Scan, Activity, ArrowUpRight, Sparkles, Sliders } from 'lucide-react';

interface GridModeProps {
  projetos: any[];
  onStartTVMode: (startIndex?: number) => void;
  onOpenRoletaConfig: () => void;
  onEdit: (projeto: any) => void;
  onAdd: () => void;
  onAutoSyncAll?: () => void;
}


interface ProjectCard3DProps {
  projeto: any;
  index: number;
  onStartTVMode: (startIndex?: number) => void;
  onEdit: (projeto: any) => void;
  getStatusColor: (status: string) => string;
}

const ProjectCard3D: React.FC<ProjectCard3DProps> = ({ projeto: p, index, onStartTVMode, onEdit, getStatusColor }) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const [rotateX, setRotateX] = useState(0);
  const [rotateY, setRotateY] = useState(0);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [isHovered, setIsHovered] = useState(false);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    
    const degX = -((y - centerY) / centerY) * 12;
    const degY = ((x - centerX) / centerX) * 12;
    
    setRotateX(degX);
    setRotateY(degY);
    setMousePos({ x, y });
  };

  const handleMouseEnter = () => setIsHovered(true);
  const handleMouseLeave = () => {
    setIsHovered(false);
    setRotateX(0);
    setRotateY(0);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05, duration: 0.4 }}
      style={{ perspective: 1000 }}
      className="relative group inline-block w-full"
    >
      {/* Outer Ambient Glow Gradient */}
      <div className="absolute -inset-1 bg-gradient-to-r from-sky-500/40 via-indigo-500/40 to-purple-600/40 rounded-3xl blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />

      {/* 3D Card Body */}
      <motion.div
        ref={cardRef}
        onMouseMove={handleMouseMove}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        animate={{
          rotateX,
          rotateY,
          scale: isHovered ? 1.02 : 1,
        }}
        transition={{
          rotateX: { duration: 0.1, ease: 'easeOut' },
          rotateY: { duration: 0.1, ease: 'easeOut' },
          scale: { duration: 0.25 }
        }}
        style={{ transformStyle: 'preserve-3d' }}
        className="relative bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800/80 hover:border-sky-500/50 p-6 md:p-7 rounded-3xl transition-colors duration-300 shadow-xl overflow-hidden backdrop-blur-2xl flex flex-col justify-between h-full min-h-[260px]"
      >
        {/* Cursor Following Radial Light */}
        {isHovered && (
          <div 
            className="absolute inset-0 pointer-events-none z-10 transition-opacity duration-300 opacity-100 rounded-3xl"
            style={{
              background: `radial-gradient(350px circle at ${mousePos.x}px ${mousePos.y}px, rgba(56, 189, 248, 0.12), transparent 80%)`
            }}
          />
        )}

        {/* Subtle Cyber Grid & Laser Scan Line on Hover */}
        <AnimatePresence>
          {isHovered && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 pointer-events-none z-0 overflow-hidden rounded-3xl"
            >
              <div className="absolute inset-0 bg-[linear-gradient(to_right,#0284c710_1px,transparent_1px),linear-gradient(to_bottom,#0284c710_1px,transparent_1px)] bg-[size:18px_18px]" />
              <div className="absolute left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-sky-400 to-transparent shadow-[0_0_12px_#38bdf8] animate-laser-scan" />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Header Section */}
        <div 
          className="relative z-20 flex items-start justify-between gap-3 mb-4"
          style={{ transform: isHovered ? 'translateZ(20px)' : 'translateZ(0px)', transition: 'transform 0.25s' }}
        >
          <div className="flex items-center gap-3 min-w-0">
            {p.tipo === 'BI' ? (
              <div className="p-3 bg-indigo-500/15 text-indigo-500 dark:text-indigo-400 rounded-2xl border border-indigo-500/20 shadow-md shadow-indigo-500/10 shrink-0">
                <Database size={24} />
              </div>
            ) : (
              <div className="p-3 bg-sky-500/15 text-sky-500 dark:text-sky-400 rounded-2xl border border-sky-500/20 shadow-md shadow-sky-500/10 shrink-0">
                <MonitorPlay size={24} />
              </div>
            )}
            <div className="min-w-0">
              <span className={`inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-widest ${p.tipo === 'BI' ? 'text-indigo-600 dark:text-indigo-400' : 'text-sky-600 dark:text-sky-400'}`}>
                <Sparkles className="w-3 h-3" /> {p.tipo}
              </span>
              <h3 className="text-xl font-black text-slate-900 dark:text-white group-hover:text-sky-400 transition-colors truncate drop-shadow-sm">
                {p.nome}
              </h3>
            </div>
          </div>

          <button 
            onClick={(e) => { e.stopPropagation(); onEdit(p); }}
            className="p-2.5 text-slate-400 hover:text-white bg-slate-100 dark:bg-slate-800/80 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition-all shadow-sm cursor-pointer shrink-0 border border-slate-700/50"
            title="Editar Configurações"
          >
            <Settings2 size={16} />
          </button>
        </div>

        {/* Description Body */}
        <p 
          className="relative z-20 text-slate-600 dark:text-slate-300 text-xs font-medium leading-relaxed mb-6 line-clamp-2"
          style={{ transform: isHovered ? 'translateZ(15px)' : 'translateZ(0px)', transition: 'transform 0.25s' }}
        >
          {p.descricao || 'Painel executivo com métricas de alta precisão e monitoramento em tempo real.'}
        </p>

        {/* Footer Actions */}
        <div 
          className="relative z-20 flex items-center justify-between border-t border-slate-100 dark:border-slate-800/80 pt-4 mt-auto gap-2"
          style={{ transform: isHovered ? 'translateZ(25px)' : 'translateZ(0px)', transition: 'transform 0.25s' }}
        >
          <span className={`px-3 py-1 text-[11px] font-black rounded-full border border-transparent uppercase tracking-wider ${getStatusColor(p.status)}`}>
            {p.status}
          </span>

          <div className="flex items-center gap-2">
            {p.link && (
              <button 
                onClick={() => window.open(p.link, '_blank')}
                className="p-2.5 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white bg-slate-100 dark:bg-slate-800/80 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition-all cursor-pointer border border-slate-700/50"
                title="Abrir URL do Painel"
              >
                <ExternalLink size={16} />
              </button>
            )}
            <button 
              onClick={() => onStartTVMode(index)}
              className="px-4 py-2 bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white rounded-xl transition-all flex items-center gap-2 text-xs font-black shadow-lg shadow-sky-500/20 active:scale-95 cursor-pointer"
            >
              <Play size={14} fill="currentColor" /> Slide
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};

export const GridMode: React.FC<GridModeProps> = ({ projetos, onStartTVMode, onOpenRoletaConfig, onEdit, onAdd, onAutoSyncAll }) => {
  const statusColors = {
    ativo: 'text-emerald-400 bg-emerald-400/10 border-emerald-400/30',
    manutencao: 'text-amber-400 bg-amber-400/10 border-amber-400/30',
    inativo: 'text-rose-400 bg-rose-400/10 border-rose-400/30',
  };

  const getStatusColor = (status: string) => {
    return statusColors[status as keyof typeof statusColors] || statusColors.ativo;
  };

  return (
    <div className="p-6 md:p-8 pb-32 max-w-7xl mx-auto w-full">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="p-1.5 rounded-lg bg-sky-500/10 text-sky-400 border border-sky-500/20">
              <Activity className="w-4 h-4 animate-pulse" />
            </span>
            <span className="text-xs font-black text-sky-400 uppercase tracking-widest">Painel Central de Inteligência</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-black text-slate-900 dark:text-white">Hub de Projetos</h1>
          <p className="text-slate-600 dark:text-slate-400 text-sm font-medium mt-1">Gerenciamento central do painel de BI, Aplicações e Roleta de Slides TV.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          {onAutoSyncAll && (
            <button 
              onClick={onAutoSyncAll}
              className="flex items-center gap-2 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-4 py-3 rounded-2xl font-bold text-xs uppercase tracking-wider transition-all cursor-pointer shadow-sm hover:border-emerald-400"
              title="Sincronizar e salvar automaticamente todas as abas e links reais dos BIs e Apps"
            >
              <Sparkles size={16} />
              Sincronizar & Salvar Abas
            </button>
          )}

          <button 
            onClick={onAdd}
            className="flex items-center gap-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 px-4 py-3 rounded-2xl font-bold text-xs uppercase tracking-wider transition-all cursor-pointer border border-slate-700/50"
          >
            <Plus size={18} />
            Adicionar Projeto
          </button>
          
          <button 
            onClick={onOpenRoletaConfig}
            className="flex items-center gap-2 bg-slate-900/90 hover:bg-slate-800 text-sky-400 border border-sky-500/30 px-5 py-3 rounded-2xl font-black text-xs uppercase tracking-wider transition-all shadow-md cursor-pointer hover:border-sky-400"
          >
            <Sliders size={18} />
            Configurar Roleta TV
          </button>

          <button 
            onClick={() => onStartTVMode(0)}
            className="flex items-center gap-2 bg-gradient-to-r from-sky-500 via-indigo-600 to-purple-600 hover:from-sky-400 hover:to-indigo-500 text-white px-6 py-3 rounded-2xl font-black text-xs uppercase tracking-wider transition-all shadow-lg shadow-sky-500/30 cursor-pointer active:scale-95"
          >
            <Play size={18} fill="currentColor" />
            Iniciar Modo TV
          </button>
        </div>
      </div>


      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8">
        {projetos.map((p, idx) => (
          <ProjectCard3D
            key={p.id || idx}
            projeto={p}
            index={idx}
            onStartTVMode={onStartTVMode}
            onEdit={onEdit}
            getStatusColor={getStatusColor}
          />
        ))}
      </div>
    </div>
  );
};

