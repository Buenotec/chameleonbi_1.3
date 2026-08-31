
import React, { useState, useRef, useEffect } from 'react';
import { Report, ReportType, UserRole } from '../types';
import { 
  Star, 
  Shield, 
  Lock, 
  Globe, 
  ExternalLink, 
  MoreVertical, 
  Edit2, 
  Trash2, 
  Share2, 
  Info, 
  TrendingUp, 
  Hammer, 
  Sparkles, 
  Activity,
  Maximize,
  Eye,
  AppWindow
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useApp } from '../App';
import { getFallbackCover } from '../utils/imageUtils';

interface ReportCardProps {
  report: Report;
  onToggleFavorite: (id: string) => void;
}

export const ReportCard: React.FC<ReportCardProps> = React.memo(({ report, onToggleFavorite }) => {
  const { config, currentUser, addNotification } = useApp();
  const [showMenu, setShowMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const isEmbedded = report.type === ReportType.EMBEDDED;
  const isAdmin = currentUser.role === UserRole.ADMIN;

  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (copied) {
      const timer = setTimeout(() => {
        setCopied(false);
      }, 3500);
      return () => clearTimeout(timer);
    }
  }, [copied]);

  // 3D Tilt State and References
  const cardRef = useRef<HTMLDivElement>(null);
  const [rotateX, setRotateX] = useState(0);
  const [rotateY, setRotateY] = useState(0);
  const [isHovered, setIsHovered] = useState(false);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left - rect.width / 2;
    const y = e.clientY - rect.top - rect.height / 2;
    
    // Smooth custom tilt formula
    const degX = -(y / (rect.height / 2)) * 10; // limits to 10 degrees max
    const degY = (x / (rect.width / 2)) * 10;
    
    setRotateX(degX);
    setRotateY(degY);
  };

  const handleMouseEnter = () => {
    setIsHovered(true);
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    setRotateX(0);
    setRotateY(0);
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setShowMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleShare = async () => {
    const url = `${window.location.origin}/#/visualizar/${report.id}`;
    
    let success = false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(url);
        success = true;
      }
    } catch (e) {
      console.error("Modern copy API failed, using fallback:", e);
    }

    if (!success) {
      try {
        const textArea = document.createElement("textarea");
        textArea.value = url;
        textArea.style.position = "fixed";
        textArea.style.top = "0";
        textArea.style.left = "0";
        textArea.style.opacity = "0";
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        success = document.execCommand('copy');
        document.body.removeChild(textArea);
      } catch (err) {
        console.error("Fallback copy execution failed:", err);
      }
    }

    if (addNotification) {
      addNotification({
        title: 'Link de Compartilhamento',
        desc: `Copiado com sucesso para "${report.name}"`,
        icon: 'Share2',
        color: 'indigo'
      });
    }

    setCopied(true);
    setShowMenu(false);
  };

  const neonShadow = isHovered 
    ? `0 25px 45px -12px rgba(0, 0, 0, 0.4), 
       0 0 24px ${config.primaryColor}50, 
       0 0 45px rgba(99, 102, 241, 0.35), 
       0 0 12px rgba(56, 189, 248, 0.4)` 
    : '0 25px 50px -12px rgba(0,0,0,0.15)';

  return (
    <motion.div 
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className={`group relative bg-white/40 dark:bg-slate-900/40 backdrop-blur-2xl rounded-[3rem] border border-slate-200/50 dark:border-slate-800/50 shadow-2xl flex flex-col h-full ${showMenu ? 'z-[100]' : 'z-10 hover:z-[50]'}`}
      style={{
        transformStyle: showMenu ? 'flat' : 'preserve-3d',
        transform: (isHovered && !showMenu) 
          ? `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateZ(35px) translateY(-14px) scale(1.03)`
          : `perspective(1000px) rotateX(0deg) rotateY(0deg) translateZ(0px) translateY(0px) scale(1)`,
        transition: (isHovered && !showMenu) 
          ? 'transform 0.1s cubic-bezier(0.25, 1, 0.5, 1), box-shadow 0.5s ease, border-color 0.5s ease' 
          : 'transform 0.6s cubic-bezier(0.25, 1, 0.5, 1), box-shadow 0.6s ease, border-color 0.4s ease',
        boxShadow: neonShadow,
        borderColor: isHovered ? `${config.primaryColor}60` : undefined,
      }}
    >
      {/* Dynamic Laser sweeping neon light effect */}
      <div className="absolute inset-0 overflow-hidden rounded-[3rem] pointer-events-none z-0 select-none">
        <div 
          className="absolute h-[150%] w-20 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
          style={{
            background: `linear-gradient(90deg, transparent, ${config.primaryColor}50, rgba(139, 92, 246, 0.6), ${config.primaryColor}50, transparent)`,
            top: '-25%',
            left: '-10%',
            transform: 'skewX(-25deg)',
            animation: isHovered ? 'neonSweep 2s cubic-bezier(0.25, 1, 0.5, 1) infinite' : 'none',
          }}
        />
      </div>

      <div 
        className="relative h-60 overflow-hidden rounded-t-[3rem]"
        style={{ transformStyle: showMenu ? 'flat' : 'preserve-3d' }}
      >
        {report.videoUrl && 
         report.videoUrl.trim() !== '' && 
         !/\.(png|jpg|jpeg|gif|webp|svg)(\?.*)?$/i.test(report.videoUrl.trim()) &&
         report.videoUrl.trim() !== report.thumbnailUrl?.trim() ? (
          <video 
            src={report.videoUrl} 
            className={`w-full h-full object-cover group-hover:scale-110 transition-transform duration-[2000ms] ${(report.isUnderDevelopment || report.isTesting) ? 'blur-[4px] grayscale-[0.5]' : ''}`}
            autoPlay
            loop
            muted
            playsInline
            style={{ transform: isHovered ? 'translateZ(10px)' : 'translateZ(0px)', transition: 'transform 0.5s ease' }}
          />
        ) : (
          <img 
            src={report.thumbnailUrl || getFallbackCover(report.name, report.category)} 
            alt=""
            className={`w-full h-full object-cover group-hover:scale-110 transition-transform duration-[2000ms] ${(report.isUnderDevelopment || report.isTesting) ? 'blur-[4px] grayscale-[0.5]' : ''}`}
            referrerPolicy="no-referrer"
            loading="lazy"
            onError={(e) => {
              const target = e.currentTarget;
              target.src = getFallbackCover(report.name, report.category);
            }}
            style={{ transform: isHovered ? 'translateZ(10px)' : 'translateZ(0px)', transition: 'transform 0.5s ease' }}
          />
        )}
        
        {/* Overlay gradient for better text contrast */}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent opacity-60 group-hover:opacity-80 transition-opacity duration-500" />

        {report.isUnderDevelopment && (
          <div className="absolute inset-0 z-20 flex items-center justify-center p-6 pointer-events-none">
            <div className="relative">
              <div className="absolute -inset-8 bg-amber-500/30 rounded-full blur-3xl animate-pulse" />
              <div 
                className="relative bg-amber-500/90 backdrop-blur-xl text-white px-10 py-5 rounded-[2.5rem] shadow-2xl flex flex-col items-center gap-1 border border-white/30 animate-bounce-slow"
                style={{ transform: isHovered ? 'translateZ(25px)' : 'translateZ(0px)', transition: 'transform 0.5s ease' }}
              >
                <div className="flex items-center gap-3">
                  <Hammer className="w-6 h-6 animate-hammer" />
                  <span className="text-sm font-black uppercase tracking-tighter">Under Work</span>
                </div>
                <p className="text-[9px] font-black opacity-70 uppercase tracking-[0.2em]">Aguarde novidades</p>
              </div>
            </div>
          </div>
        )}

        {report.isTesting && (
          <div className="absolute inset-0 z-20 flex items-center justify-center p-6 pointer-events-none">
            <div className="relative">
              <div className="absolute -inset-8 bg-sky-500/30 rounded-full blur-3xl animate-pulse" />
              <div 
                className="relative bg-sky-500/90 backdrop-blur-xl text-white px-10 py-5 rounded-[2.5rem] shadow-2xl flex flex-col items-center gap-1 border border-white/30 animate-bounce-slow"
                style={{ transform: isHovered ? 'translateZ(25px)' : 'translateZ(0px)', transition: 'transform 0.5s ease' }}
              >
                <div className="flex items-center gap-3">
                  <Activity className="w-6 h-6 animate-pulse" />
                  <span className="text-sm font-black uppercase tracking-tighter">Homologação</span>
                </div>
                <p className="text-[9px] font-black opacity-70 uppercase tracking-[0.2em]">Fase de Testes</p>
              </div>
            </div>
          </div>
        )}

        <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-[2px] opacity-0 group-hover:opacity-100 transition-all duration-500 flex flex-col justify-end p-6 sm:p-8">
           <p className="text-xs sm:text-sm text-white/90 line-clamp-2 mb-4 leading-relaxed font-medium transform translate-y-4 group-hover:translate-y-0 transition-transform duration-500">{report.description}</p>
           
           <div className="space-y-2 transform translate-y-6 group-hover:translate-y-0 transition-transform duration-500">
             {/* Botão Principal: Abrir no próprio sistema */}
             <button 
               onClick={(e) => { 
                 e.stopPropagation(); 
                 navigate(`/visualizar/${report.id}`);
               }}
               className="w-full py-3.5 px-4 text-white rounded-2xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 transition-all shadow-xl hover:brightness-110 active:scale-95 cursor-pointer"
               style={{ 
                 backgroundColor: config.primaryColor,
                 transform: isHovered ? 'translateZ(30px)' : 'translateZ(0px)', 
                 transition: 'transform 0.5s ease, background-color 0.3s'
               }}
             >
               <Eye className="w-4 h-4" /> Visualizar no Sistema
             </button>

             {/* Botões Secundários: Tela Cheia & Abrir em Nova Janela */}
             <div className="grid grid-cols-2 gap-2">
               <button 
                 onClick={(e) => { 
                   e.stopPropagation(); 
                   navigate(`/visualizar/${report.id}?fullscreen=true`);
                 }}
                 className="py-2.5 px-3 bg-white/15 hover:bg-white/25 text-white rounded-xl text-[11px] font-extrabold flex items-center justify-center gap-1.5 backdrop-blur-md border border-white/20 transition-all active:scale-95 cursor-pointer"
                 title="Abrir em Modo Tela Cheia"
               >
                 <Maximize className="w-3.5 h-3.5 text-sky-300" /> Tela Cheia
               </button>
               <button 
                 onClick={(e) => { 
                   e.stopPropagation(); 
                   const targetUrl = (report.publicUrl && report.publicUrl.trim().startsWith('http')) ? report.publicUrl.trim() : `${window.location.origin}/#/visualizar/${report.id}`;
                   window.open(targetUrl, '_blank');
                 }}
                 className="py-2.5 px-3 bg-white/15 hover:bg-white/25 text-white rounded-xl text-[11px] font-extrabold flex items-center justify-center gap-1.5 backdrop-blur-md border border-white/20 transition-all active:scale-95 cursor-pointer"
                 title="Abrir em Nova Aba/Janela do Navegador"
               >
                 <ExternalLink className="w-3.5 h-3.5 text-emerald-300" /> Nova Janela
               </button>
             </div>
           </div>
        </div>
        
        <div 
          className="absolute top-6 left-6 flex gap-3"
          style={{ transform: isHovered ? 'translateZ(15px)' : 'translateZ(0px)', transition: 'transform 0.5s ease' }}
        >
          {isEmbedded ? (
            <span className="px-3 py-1.5 bg-emerald-500/20 backdrop-blur-xl text-emerald-400 text-[10px] font-black rounded-xl flex items-center gap-2 border border-emerald-500/30">
              <Lock className="w-3 h-3" /> SEGURO
            </span>
          ) : (
            <span className="px-3 py-1.5 bg-amber-500/20 backdrop-blur-xl text-amber-400 text-[10px] font-black rounded-xl flex items-center gap-2 border border-amber-500/30">
              <Globe className="w-3 h-3" /> PÚBLICO
            </span>
          )}
        </div>

        <button 
          onClick={(e) => { e.stopPropagation(); onToggleFavorite(report.id); }}
          className="absolute top-6 right-6 p-3 rounded-2xl bg-white/10 hover:bg-white/20 backdrop-blur-xl transition-all z-10 border border-white/10 group/fav"
          style={{ transform: isHovered ? 'translateZ(20px)' : 'translateZ(0px)', transition: 'transform 0.5s ease' }}
        >
          <Star className={`w-5 h-5 transition-all ${report.isFavorite ? 'fill-amber-400 text-amber-400 scale-110' : 'text-white group-hover:scale-110'}`} />
        </button>
      </div>

      <div 
        className="p-8 flex-1 flex flex-col"
        style={{ transformStyle: showMenu ? 'flat' : 'preserve-3d' }}
      >
        <div className={`flex items-start justify-between gap-4 mb-6 relative ${showMenu ? 'z-50' : 'z-10'}`}>
          <div 
            className="flex-1 min-w-0"
            style={{ transform: isHovered ? 'translateZ(15px)' : 'translateZ(0px)', transition: 'transform 0.5s/0.1s ease' }}
          >
            <h3 
              className={`font-black text-slate-900 dark:text-white group-hover:text-indigo-500 transition-colors duration-300 line-clamp-2 leading-snug break-words ${
                report.name.length > 20 
                  ? 'text-base sm:text-[17px] md:text-lg' 
                  : 'text-lg sm:text-xl'
              }`}
              title={report.name}
            >
              {report.name}
            </h3>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-[0.2em] mt-2">{report.category}</p>
          </div>
          <div 
            className="relative" 
            ref={menuRef}
            style={{ 
              transform: (isHovered && !showMenu) ? 'translateZ(25px)' : 'translateZ(0px)', 
              transition: 'transform 0.5s ease',
              transformStyle: showMenu ? 'flat' : 'preserve-3d'
            }}
          >
            <button 
              onClick={(e) => { e.stopPropagation(); setShowMenu(!showMenu); }}
              className="text-slate-400 hover:text-slate-900 dark:hover:text-white shrink-0 p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-all active:scale-90"
            >
              <MoreVertical className="w-5 h-5" />
            </button>

            <AnimatePresence>
              {showMenu && (
                <div 
                  style={{ 
                    position: 'absolute', 
                    top: '100%', 
                    right: 0, 
                    zIndex: 99999, 
                    transform: (isHovered && !showMenu) ? 'translateZ(150px)' : 'translateZ(0px)', 
                    transformStyle: showMenu ? 'flat' : 'preserve-3d' 
                  }}
                  className="mt-3"
                >
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.9, y: 10 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.9, y: 10 }}
                    className="w-60 bg-white dark:bg-slate-900 rounded-[2rem] shadow-2xl border border-slate-100 dark:border-slate-800 overflow-hidden p-2"
                  >
                    <button 
                      onClick={() => { navigate(`/visualizar/${report.id}`); setShowMenu(false); }}
                      className="w-full flex items-center gap-3 px-4 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-sky-50 dark:hover:bg-sky-950/40 hover:text-sky-600 dark:hover:text-sky-400 rounded-2xl transition-all cursor-pointer"
                    >
                      <Eye className="w-4 h-4 text-sky-500" /> Visualizar no Sistema
                    </button>
                    <button 
                      onClick={() => { navigate(`/visualizar/${report.id}?fullscreen=true`); setShowMenu(false); }}
                      className="w-full flex items-center gap-3 px-4 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-2xl transition-all cursor-pointer"
                    >
                      <Maximize className="w-4 h-4 text-indigo-500" /> Abrir em Tela Cheia
                    </button>
                    <button 
                      onClick={() => { 
                        const targetUrl = (report.publicUrl && report.publicUrl.trim().startsWith('http')) ? report.publicUrl.trim() : `${window.location.origin}/#/visualizar/${report.id}`;
                        window.open(targetUrl, '_blank');
                        setShowMenu(false); 
                      }}
                      className="w-full flex items-center gap-3 px-4 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-2xl transition-all cursor-pointer"
                    >
                      <ExternalLink className="w-4 h-4 text-emerald-500" /> Abrir em Nova Aba
                    </button>
                    
                    <div className="h-px bg-slate-100 dark:bg-slate-800 my-1.5 mx-3" />
                    
                    <button 
                      onClick={handleShare}
                      className="w-full flex items-center gap-3 px-4 py-2.5 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-2xl transition-all cursor-pointer"
                    >
                      <Share2 className="w-4 h-4 text-slate-400" /> Compartilhar Link
                    </button>
                    <button 
                      onClick={() => { navigate('/administracao', { state: { editReportId: report.id } }); setShowMenu(false); }}
                      className="w-full flex items-center gap-3 px-4 py-2.5 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 rounded-2xl transition-all cursor-pointer"
                    >
                      <Edit2 className="w-4 h-4" /> Editar
                    </button>
                  </motion.div>
                </div>
              )}
            </AnimatePresence>
          </div>
        </div>
        
        <div 
          className="flex flex-wrap items-center gap-3 mt-auto pt-6 border-t border-slate-100 dark:border-slate-800/50 relative z-0"
          style={{ transform: (isHovered && !showMenu) ? 'translateZ(12px)' : 'translateZ(0px)', transition: 'transform 0.5s ease' }}
        >
          <div className="flex -space-x-2">
            {report.tags.slice(0, 3).map((tag, i) => (
              <div 
                key={tag}
                className="px-3 py-1 bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-[9px] font-black rounded-full uppercase tracking-widest border border-white dark:border-slate-900 shadow-sm"
                style={{ zIndex: 3 - i }}
              >
                {tag}
              </div>
            ))}
          </div>
          {report.accessCount !== undefined && (
            <div className="ml-auto flex items-center gap-2 px-3 py-1 bg-emerald-500/10 text-emerald-500 rounded-full text-[10px] font-black uppercase tracking-tighter">
              <TrendingUp className="w-3 h-3" /> {report.accessCount}
            </div>
          )}
        </div>
      </div>

      <AnimatePresence>
        {copied && (
          <motion.div 
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.9 }}
            className="fixed bottom-10 left-1/2 -translate-x-1/2 z-[999999] bg-slate-900/95 dark:bg-white/95 backdrop-blur-xl text-white dark:text-slate-900 px-6 py-4 rounded-[1.5rem] shadow-2xl border border-slate-700/50 dark:border-slate-200 flex items-center gap-3 font-semibold text-xs min-w-[320px] max-w-sm justify-between"
          >
            <div className="flex items-center gap-3 text-left">
              <div className="p-2 bg-emerald-500 rounded-full text-white">
                <Share2 className="w-4 h-4" />
              </div>
              <div>
                <p className="font-extrabold text-sm tracking-tight">Link de Compartilhamento</p>
                <p className="text-[10px] opacity-80 mt-0.5">Copiado com sucesso! Divirta-se!</p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <style>{`
        @keyframes neonSweep {
          0% {
            left: -35%;
          }
          100% {
            left: 135%;
          }
        }
      `}</style>
    </motion.div>
  );
});
