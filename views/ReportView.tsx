
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { ReportType } from '../types';
import { useApp } from '../App';
import { DEFAULT_URLS } from '../constants';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Maximize, 
  Minimize,
  ChevronLeft, 
  Share2, 
  Clock, 
  Info, 
  ShieldAlert,
  Loader2, 
  Download,
  AlertCircle,
  ExternalLink,
  RotateCw,
  Eye
} from 'lucide-react';

export const ReportView: React.FC = () => {
  const { config, reports, addNotification, incrementReportAccess } = useApp();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const [loading, setLoading] = useState(true);
  const [showCancel, setShowCancel] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [iframeKey, setIframeKey] = useState(0);
  const containerRef = React.useRef<HTMLDivElement>(null);
  
  const report = reports.find(r => r.id === id);

  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement || !!(document as any).webkitFullscreenElement);
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
    };
  }, []);

  // Check if opened with ?fullscreen=true
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get('fullscreen') === 'true') {
      const timer = setTimeout(() => {
        handleFullscreen();
      }, 600);
      return () => clearTimeout(timer);
    }
  }, [location.search]);

  useEffect(() => {
    if (copied) {
      const timer = setTimeout(() => {
        setCopied(false);
      }, 3500);
      return () => clearTimeout(timer);
    }
  }, [copied]);

  const handleShare = async () => {
    if (!report) return;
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
  };

  useEffect(() => {
    if (report) {
      addNotification({
        title: 'Relatório Acessado',
        desc: `Você está visualizando: ${report.name}`,
        icon: 'Eye',
        color: 'sky'
      });
      incrementReportAccess(report.id);
    }
    
    setLoading(true);
    setShowCancel(false);
    
    const timer = setTimeout(() => setLoading(false), 1500);
    const cancelTimer = setTimeout(() => setShowCancel(true), 3000);
    
    return () => {
      clearTimeout(timer);
      clearTimeout(cancelTimer);
    };
  }, [id]);

  const handleFullscreen = () => {
    if (containerRef.current) {
      try {
        if (containerRef.current.requestFullscreen) {
          containerRef.current.requestFullscreen();
        } else if ((containerRef.current as any).webkitRequestFullscreen) {
          (containerRef.current as any).webkitRequestFullscreen();
        } else if ((containerRef.current as any).msRequestFullscreen) {
          (containerRef.current as any).msRequestFullscreen();
        }
      } catch (e) {
        console.warn("Fullscreen request error:", e);
      }
    }
  };

  const handleExitFullscreen = () => {
    try {
      if (document.exitFullscreen) {
        document.exitFullscreen();
      } else if ((document as any).webkitExitFullscreen) {
        (document as any).webkitExitFullscreen();
      }
    } catch (e) {
      console.warn("Fullscreen exit error:", e);
    }
  };

  const toggleFullscreen = () => {
    if (isFullscreen) {
      handleExitFullscreen();
    } else {
      handleFullscreen();
    }
  };

  if (!report) return (
    <div className="h-full flex flex-col items-center justify-center space-y-4">
      <AlertCircle className="w-16 h-16 text-rose-500" />
      <h2 className="text-2xl font-bold dark:text-white">Relatório não encontrado</h2>
      <button onClick={() => navigate('/')} className="text-indigo-600 font-bold hover:underline">Voltar para o Início</button>
    </div>
  );

  const [activePageIndex, setActivePageIndex] = useState<number>(0);

  const getEmbedUrl = () => {
    if (!report) return "";
    let baseUrl = (report.publicUrl && report.publicUrl.trim().startsWith('http')) ? report.publicUrl.trim() : "";
    
    // Se a URL base for vazia ou contiver link legado, busca correspondência em DEFAULT_URLS ou customDefaultUrls
    if (!baseUrl || baseUrl.includes('bi-explorer-pro')) {
      const customMatch = config.customDefaultUrls?.find(c => c.name.toLowerCase() === report.name.toLowerCase() || report.name.toLowerCase().includes(c.name.toLowerCase()) || c.name.toLowerCase().includes(report.name.toLowerCase()));
      const defaultMatch = DEFAULT_URLS.find(d => d.name.toLowerCase() === report.name.toLowerCase() || report.name.toLowerCase().includes(d.name.toLowerCase()) || d.name.toLowerCase().includes(report.name.toLowerCase()));
      baseUrl = customMatch?.url || defaultMatch?.url || baseUrl;
    }

    // Se houver páginas internas e uma página selecionada
    if (report.paginas && report.paginas.length > activePageIndex) {
      const selectedPage = report.paginas[activePageIndex];
      if (typeof selectedPage === 'string') {
        if (selectedPage.startsWith('http') && !selectedPage.includes('bi-explorer-pro')) return selectedPage;
      } else if (selectedPage) {
        if (selectedPage.url && selectedPage.url.startsWith('http') && !selectedPage.url.includes('bi-explorer-pro')) {
          return selectedPage.url;
        }
        if (selectedPage.pageName && baseUrl) {
          if (baseUrl.includes(`pageName=${selectedPage.pageName}`)) return baseUrl;
          const sep = baseUrl.includes('?') ? '&' : '?';
          return `${baseUrl}${sep}pageName=${selectedPage.pageName}`;
        }
      }
    }
    return baseUrl;
  };

  const handleOpenAllTabsProvisoriamente = () => {
    if (!report) return;
    const pages = report.paginas && report.paginas.length > 0 ? report.paginas : [
      { titulo: 'Visão Geral', pageName: 'ReportSection' },
      { titulo: 'Detalhamento / Alertas', pageName: 'ReportSection1' },
      { titulo: 'Indicadores / Status', pageName: 'ReportSection2' }
    ];

    pages.forEach((page: any) => {
      let urlToOpen = report.publicUrl;
      const pageName = typeof page === 'string' ? '' : page.pageName;
      if (pageName && report.publicUrl) {
        const sep = report.publicUrl.includes('?') ? '&' : '?';
        urlToOpen = `${report.publicUrl}${sep}pageName=${pageName}`;
      } else if (typeof page === 'object' && page.url) {
        urlToOpen = page.url;
      }
      window.open(urlToOpen, '_blank');
    });

    if (addNotification) {
      addNotification({
        title: 'Abas Internas Abertas',
        desc: `Abertas ${pages.length} abas internas do sistema "${report.name}" no navegador.`,
        icon: 'ExternalLink',
        color: 'emerald'
      });
    }
  };

  return (
    <div className="h-full flex flex-col gap-4 animate-in fade-in duration-300 pb-10">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => navigate(-1)}
            className="p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl hover:bg-slate-50 transition-colors dark:text-white shadow-sm"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-xl font-bold dark:text-white flex items-center gap-2">
              {report.name} 
              <span className={`px-2 py-0.5 text-[10px] rounded uppercase ${
                report.type === ReportType.APP ? 'bg-sky-100 text-sky-700' : 
                report.type === ReportType.EMBEDDED ? 'bg-emerald-100 text-emerald-700' : 
                'bg-amber-100 text-amber-700'
              }`}>
                {report.type === ReportType.APP ? 'Aplicação' : report.type === ReportType.EMBEDDED ? 'Seguro' : 'Público'}
              </span>
            </h1>
            <p className="text-xs text-slate-500 flex items-center gap-2">
              <Clock className="w-3 h-3" /> Visualizando agora como rbTecX
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
          <button 
            onClick={handleShare}
            className="px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors text-indigo-600 dark:text-indigo-400 text-xs sm:text-sm font-bold flex items-center gap-2 active:scale-95 shadow-sm cursor-pointer"
            title="Copiar link deste relatório"
          >
            <Share2 className="w-4 h-4 text-indigo-500" /> {copied ? 'Copiado!' : 'Compartilhar'}
          </button>
          <button 
            onClick={() => {
              const targetUrl = getEmbedUrl() || report.publicUrl;
              if (targetUrl) window.open(targetUrl, '_blank');
            }} 
            className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors text-slate-700 dark:text-slate-300 text-xs sm:text-sm font-bold active:scale-95 cursor-pointer shadow-sm"
            title="Abrir relatório em outra janela/aba do navegador"
          >
            <ExternalLink className="w-4 h-4 text-emerald-500" /> Abrir em Nova Janela
          </button>
          <button 
            onClick={toggleFullscreen}
            className="flex-1 md:flex-none px-5 py-2 text-white rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 shadow-lg shadow-sky-500/15 hover:opacity-95 transition-all active:scale-95 cursor-pointer" 
            style={{ backgroundColor: config.primaryColor }}
            title={isFullscreen ? "Sair da Tela Cheia" : "Expandir em Tela Cheia"}
          >
            {isFullscreen ? (
              <>
                <Minimize className="w-4 h-4" /> Sair da Tela Cheia
              </>
            ) : (
              <>
                <Maximize className="w-4 h-4" /> Tela Cheia
              </>
            )}
          </button>
        </div>
      </div>

      {/* Interactive Internal Tabs Bar for BI & Apps */}
      {report.paginas && report.paginas.length > 0 && (
        <div className="bg-slate-900/90 dark:bg-slate-900/90 backdrop-blur-md p-3 rounded-2xl border border-slate-800 flex flex-wrap items-center justify-between gap-3 shadow-md">
          <div className="flex items-center gap-2 overflow-x-auto custom-scrollbar py-1">
            <span className="text-[10px] font-black text-sky-400 uppercase tracking-wider px-2 py-1 bg-sky-500/10 rounded-lg border border-sky-500/20 shrink-0">
              Abas Internas:
            </span>
            {report.paginas.map((pag: any, pIdx: number) => {
              const isStr = typeof pag === 'string';
              const label = isStr ? (pag.startsWith('http') ? `Link ${pIdx + 1}` : pag) : (pag.titulo || pag.pageName || `Aba ${pIdx + 1}`);
              const isActive = activePageIndex === pIdx;

              return (
                <button
                  key={pIdx}
                  onClick={() => {
                    setActivePageIndex(pIdx);
                    setLoading(true);
                    setTimeout(() => setLoading(false), 800);
                  }}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition-all shrink-0 cursor-pointer flex items-center gap-1.5 ${
                    isActive 
                      ? 'bg-sky-500 text-white shadow-lg shadow-sky-500/20 scale-105' 
                      : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700 hover:text-white border border-slate-700/60'
                  }`}
                >
                  <span>{label}</span>
                  {isActive && <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handleOpenAllTabsProvisoriamente}
              className="px-3 py-1.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
              title="Abrir todas as abas em janelas/guias externas do navegador"
            >
              <ExternalLink className="w-3.5 h-3.5" /> Abrir Abas no Navegador
            </button>
          </div>
        </div>
      )}

      <div ref={containerRef} className="flex-1 bg-white dark:bg-slate-900 rounded-2xl overflow-hidden relative border border-slate-200 dark:border-slate-800 shadow-inner min-h-[600px]">
        {/* Floating Quick Action Controls Bar on top of the iframe */}
        <div className="absolute top-3 right-3 z-40 flex items-center gap-1.5 bg-slate-950/80 hover:bg-slate-950/95 backdrop-blur-xl border border-slate-700/60 rounded-2xl p-1.5 shadow-2xl transition-all opacity-85 hover:opacity-100">
          <button 
            onClick={() => setIframeKey(k => k + 1)}
            className="p-2 text-slate-300 hover:text-white hover:bg-slate-800/80 rounded-xl transition-all cursor-pointer"
            title="Recarregar Iframe"
          >
            <RotateCw className="w-4 h-4" />
          </button>
          <button 
            onClick={() => {
              const targetUrl = getEmbedUrl() || report.publicUrl;
              if (targetUrl) window.open(targetUrl, '_blank');
            }}
            className="p-2 text-slate-300 hover:text-emerald-400 hover:bg-slate-800/80 rounded-xl transition-all cursor-pointer"
            title="Abrir em Nova Aba/Janela"
          >
            <ExternalLink className="w-4 h-4" />
          </button>
          <button 
            onClick={toggleFullscreen}
            className="p-2 text-slate-300 hover:text-sky-400 hover:bg-slate-800/80 rounded-xl transition-all cursor-pointer"
            title={isFullscreen ? "Sair da Tela Cheia" : "Modo Tela Cheia"}
          >
            {isFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
          </button>
        </div>

        {loading && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/90 dark:bg-slate-950/90 backdrop-blur-md z-50 transition-all duration-500">
            <div className="relative">
              <div className="absolute -inset-4 bg-sky-500/20 rounded-full blur-xl animate-pulse" />
              <Loader2 className="w-16 h-16 animate-spin mb-6 relative" style={{ color: config.primaryColor }} />
            </div>
            <p className="text-slate-800 dark:text-slate-200 font-black text-xl tracking-tight mb-2 animate-pulse">Carregando ambiente rbTecX</p>
            <p className="text-slate-500 dark:text-slate-400 text-xs font-medium mb-8">Preparando conexão segura e otimizada...</p>
            
            {showCancel && (
              <button 
                onClick={() => navigate(-1)}
                className="px-8 py-3 bg-slate-200 dark:bg-slate-800 hover:bg-rose-500 hover:text-white dark:hover:bg-rose-600 text-slate-700 dark:text-slate-300 rounded-2xl font-bold text-sm transition-all animate-in fade-in slide-in-from-bottom-4 duration-500 shadow-xl"
              >
                Cancelar e Voltar
              </button>
            )}
          </div>
        )}
        
        <iframe 
          key={`${report.id}-${getEmbedUrl()}-${iframeKey}`}
          src={getEmbedUrl()}
          className="w-full h-full border-none"
          title={report.name}
          allowFullScreen
          allow="geolocation; microphone; camera; midi; encrypted-media; clipboard-write; web-share"
          loading="lazy"
        />
      </div>

      <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row gap-10 shadow-sm">
        <div className="flex-1">
          <h4 className="text-md font-bold dark:text-white flex items-center gap-2 mb-4">
            <Info className="w-5 h-5 text-sky-500" /> Detalhes do Conteúdo
          </h4>
          <p className="text-sm text-slate-500 leading-relaxed">
            {report.description} Este conteúdo é gerenciado pela plataforma rbTecX e segue as políticas de governança corporativa.
          </p>
        </div>
        <div className="w-full lg:w-80 space-y-4">
          <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-2xl">
            <p className="text-[10px] font-bold text-slate-400 uppercase">Tags</p>
            <div className="flex flex-wrap gap-1 mt-2">
              {report.tags.map(tag => (
                <span key={tag} className="px-2 py-0.5 bg-white dark:bg-slate-700 text-[9px] font-bold rounded border dark:text-slate-300">#{tag}</span>
              ))}
            </div>
          </div>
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
    </div>
  );
};
