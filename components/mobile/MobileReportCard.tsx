import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Star, 
  Lock, 
  Globe, 
  ExternalLink, 
  MoreVertical, 
  Share2, 
  Eye, 
  Maximize, 
  TrendingUp, 
  Hammer, 
  Activity, 
  X,
  ChevronRight,
  AppWindow,
  PieChart
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Report, ReportType } from '../../types';
import { useApp } from '../../App';

interface MobileReportCardProps {
  report: Report;
  onToggleFavorite: (id: string) => void;
}

export const MobileReportCard: React.FC<MobileReportCardProps> = ({ report, onToggleFavorite }) => {
  const { config, addNotification } = useApp();
  const navigate = useNavigate();
  const [showActionSheet, setShowActionSheet] = useState(false);
  const [copied, setCopied] = useState(false);

  const isEmbedded = report.type === ReportType.EMBEDDED;
  const isApp = report.type === ReportType.APP;

  const handleShare = async () => {
    const url = `${window.location.origin}/#/visualizar/${report.id}`;
    let success = false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(url);
        success = true;
      }
    } catch (e) {
      console.warn('Clipboard writeText failed, trying fallback');
    }

    if (!success) {
      try {
        const input = document.createElement('input');
        input.value = url;
        document.body.appendChild(input);
        input.select();
        success = document.execCommand('copy');
        document.body.removeChild(input);
      } catch (e) {}
    }

    if (addNotification) {
      addNotification({
        title: 'Link Copiado',
        desc: `Link do relatório "${report.name}" copiado com sucesso!`,
        icon: 'Share2',
        color: 'indigo'
      });
    }

    setCopied(true);
    setTimeout(() => {
      setCopied(false);
      setShowActionSheet(false);
    }, 1500);
  };

  const handleOpen = () => {
    navigate(`/visualizar/${report.id}`);
  };

  return (
    <>
      <motion.div
        whileTap={{ scale: 0.98 }}
        className="bg-white/70 dark:bg-slate-900/80 light:bg-white backdrop-blur-xl rounded-2xl border border-slate-200/80 dark:border-white/10 p-3.5 shadow-lg flex flex-col gap-3 transition-all relative overflow-hidden"
      >
        {/* Top bar with category badge and favorite/more */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span 
              className="px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider text-white shadow-xs"
              style={{ backgroundColor: config.primaryColor }}
            >
              {report.category || 'Geral'}
            </span>
            {isEmbedded ? (
              <span className="px-2 py-0.5 bg-emerald-500/15 text-emerald-500 dark:text-emerald-400 text-[10px] font-bold rounded-md flex items-center gap-1">
                <Lock className="w-2.5 h-2.5" /> Seguro
              </span>
            ) : isApp ? (
              <span className="px-2 py-0.5 bg-indigo-500/15 text-indigo-500 dark:text-indigo-400 text-[10px] font-bold rounded-md flex items-center gap-1">
                <AppWindow className="w-2.5 h-2.5" /> App
              </span>
            ) : (
              <span className="px-2 py-0.5 bg-amber-500/15 text-amber-600 dark:text-amber-400 text-[10px] font-bold rounded-md flex items-center gap-1">
                <Globe className="w-2.5 h-2.5" /> Público
              </span>
            )}
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleFavorite(report.id);
              }}
              className="p-2 rounded-xl text-slate-400 hover:text-amber-400 active:scale-90 transition-transform"
              title="Favoritar"
            >
              <Star className={`w-4 h-4 ${report.isFavorite ? 'fill-amber-400 text-amber-400' : ''}`} />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setShowActionSheet(true);
              }}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-white active:scale-90 transition-transform"
              title="Opções"
            >
              <MoreVertical className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Main Content (Clickable) */}
        <div 
          onClick={handleOpen}
          className="flex items-center gap-3.5 cursor-pointer active:opacity-80 transition-opacity"
        >
          {/* Thumbnail preview */}
          <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-xl overflow-hidden bg-slate-950 shrink-0 border border-slate-200 dark:border-slate-800 shadow-inner">
            <img
              src={report.thumbnailUrl}
              alt={report.name}
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
              onError={(e) => {
                const target = e.currentTarget;
                if (!target.dataset.fallback) {
                  target.dataset.fallback = 'true';
                  target.src = 'https://images.unsplash.com/photo-1551288049-bbbda536339a?auto=format&fit=crop&q=80&w=300';
                }
              }}
            />
            {report.isUnderDevelopment && (
              <div className="absolute inset-0 bg-amber-500/80 backdrop-blur-xs flex items-center justify-center text-white">
                <Hammer className="w-5 h-5 animate-hammer" />
              </div>
            )}
            {report.isTesting && (
              <div className="absolute inset-0 bg-sky-500/80 backdrop-blur-xs flex items-center justify-center text-white">
                <Activity className="w-5 h-5 animate-pulse" />
              </div>
            )}
          </div>

          {/* Details */}
          <div className="flex-1 min-w-0">
            <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white line-clamp-2 leading-snug">
              {report.name}
            </h3>
            {report.description && (
              <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mt-1 leading-relaxed">
                {report.description}
              </p>
            )}
            
            <div className="flex items-center gap-2 mt-2">
              {(report.accessCount !== undefined && report.accessCount > 0) && (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-500 dark:text-emerald-400">
                  <TrendingUp className="w-3 h-3" /> {report.accessCount} acessos
                </span>
              )}
              {report.tags && report.tags.length > 0 && (
                <span className="text-[10px] text-slate-400 truncate">
                  #{report.tags[0]}
                </span>
              )}
            </div>
          </div>

          <ChevronRight className="w-5 h-5 text-slate-400 shrink-0 self-center" />
        </div>

        {/* Quick action buttons row */}
        <div className="pt-2 border-t border-slate-100 dark:border-slate-800/60 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleOpen}
            className="flex-1 py-2.5 px-3 rounded-xl text-xs font-bold text-white flex items-center justify-center gap-1.5 shadow-md active:scale-95 transition-all"
            style={{ backgroundColor: config.primaryColor }}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Abrir Painel</span>
          </button>
          <button
            type="button"
            onClick={() => navigate(`/visualizar/${report.id}?fullscreen=true`)}
            className="py-2.5 px-3 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center justify-center gap-1 active:scale-95 transition-all"
            title="Tela Cheia"
          >
            <Maximize className="w-3.5 h-3.5 text-sky-400" />
            <span className="hidden xs:inline">Tela Cheia</span>
          </button>
        </div>
      </motion.div>

      {/* Mobile Action Sheet (Bottom Drawer) */}
      <AnimatePresence>
        {showActionSheet && (
          <div className="fixed inset-0 z-[200] flex items-end justify-center bg-black/60 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowActionSheet(false)}
              className="absolute inset-0"
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-t-3xl p-6 shadow-2xl z-10 border-t border-slate-200 dark:border-slate-800 max-h-[85vh] overflow-y-auto"
            >
              {/* Drag bar */}
              <div className="w-12 h-1.5 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto mb-4" />

              <div className="flex items-start justify-between gap-3 mb-4 pb-3 border-b border-slate-100 dark:border-slate-800">
                <div className="min-w-0 flex-1">
                  <span className="text-[10px] font-black text-sky-500 uppercase tracking-wider">
                    {report.category}
                  </span>
                  <h4 className="font-bold text-base text-slate-900 dark:text-white truncate">
                    {report.name}
                  </h4>
                </div>
                <button
                  type="button"
                  onClick={() => setShowActionSheet(false)}
                  className="p-1.5 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowActionSheet(false);
                    navigate(`/visualizar/${report.id}`);
                  }}
                  className="w-full py-3.5 px-4 rounded-2xl bg-sky-500/10 text-sky-500 hover:bg-sky-500/20 font-bold text-sm flex items-center gap-3 transition-colors text-left"
                >
                  <Eye className="w-5 h-5 text-sky-500" />
                  <span>Visualizar no Aplicativo</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowActionSheet(false);
                    navigate(`/visualizar/${report.id}?fullscreen=true`);
                  }}
                  className="w-full py-3.5 px-4 rounded-2xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold text-sm flex items-center gap-3 transition-colors text-left"
                >
                  <Maximize className="w-5 h-5 text-indigo-400" />
                  <span>Modo Tela Cheia (Imersivo)</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowActionSheet(false);
                    const targetUrl = (report.publicUrl && report.publicUrl.trim().startsWith('http')) 
                      ? report.publicUrl.trim() 
                      : `${window.location.origin}/#/visualizar/${report.id}`;
                    window.open(targetUrl, '_blank');
                  }}
                  className="w-full py-3.5 px-4 rounded-2xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold text-sm flex items-center gap-3 transition-colors text-left"
                >
                  <ExternalLink className="w-5 h-5 text-emerald-400" />
                  <span>Abrir em Nova Aba do Navegador</span>
                </button>

                <button
                  type="button"
                  onClick={handleShare}
                  className="w-full py-3.5 px-4 rounded-2xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold text-sm flex items-center gap-3 transition-colors text-left"
                >
                  <Share2 className="w-5 h-5 text-purple-400" />
                  <span>{copied ? 'Link Copiado com Sucesso!' : 'Compartilhar Link do Relatório'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowActionSheet(false);
                    onToggleFavorite(report.id);
                  }}
                  className="w-full py-3.5 px-4 rounded-2xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold text-sm flex items-center gap-3 transition-colors text-left"
                >
                  <Star className={`w-5 h-5 ${report.isFavorite ? 'fill-amber-400 text-amber-400' : 'text-amber-400'}`} />
                  <span>{report.isFavorite ? 'Remover dos Favoritos' : 'Adicionar aos Favoritos'}</span>
                </button>
              </div>

              {report.tags && report.tags.length > 0 && (
                <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                    Tags e Metadados
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {report.tags.map(tag => (
                      <span
                        key={tag}
                        className="px-2.5 py-1 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-semibold rounded-lg"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};
