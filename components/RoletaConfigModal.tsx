import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  X, Play, Plus, Trash2, MoveUp, MoveDown, Camera, Globe, Zap, Clock, 
  Settings2, Sparkles, Database, MonitorPlay, CheckCircle2, Image as ImageIcon, 
  Sliders, LayoutGrid, Check, Info, ListChecks, ChevronDown, ChevronUp, Link as LinkIcon, RefreshCw
} from 'lucide-react';
import { SlideItem, RoletaConfig } from '../types';
import { MOCK_REPORTS } from '../constants';

interface RoletaConfigModalProps {
  projetos: any[];
  config: RoletaConfig;
  onSaveConfig: (newConfig: RoletaConfig) => void;
  onStartTV: (config: RoletaConfig, startIndex?: number) => void;
  onClose: () => void;
}

export function buildDefaultSlidesFromProjetos(
  projetosList: any[],
  defaultMode: 'snapshot' | 'live' | 'hybrid' = 'snapshot'
): SlideItem[] {
  const generated: SlideItem[] = [];

  projetosList.forEach((p) => {
    // Busca o relatório correspondente no catálogo MOCK_REPORTS
    const mockRep = MOCK_REPORTS.find(
      r => r.id === p.id ||
           (p.nome && r.name && p.nome.toLowerCase() === r.name.toLowerCase()) ||
           (p.nome && r.name && (p.nome.toLowerCase().includes(r.name.toLowerCase()) || r.name.toLowerCase().includes(p.nome.toLowerCase())))
    );

    // Determina o link real correto do projeto (sem fallbacks genéricos truncados)
    let baseLink = (p.link && !p.link.includes('...')) ? p.link : (mockRep?.publicUrl || '');
    if (!baseLink && mockRep) {
      baseLink = mockRep.publicUrl;
    }

    const pPages = (p.paginas && p.paginas.length > 0) ? p.paginas : (mockRep?.paginas || []);

    if (pPages.length > 0) {
      pPages.forEach((page: any, idx: number) => {
        let pageNameStr = '';
        let paginaNomeStr = '';
        let url = baseLink;

        if (typeof page === 'string') {
          if (page.startsWith('http')) {
            url = page;
            paginaNomeStr = `Página ${idx + 1}`;
          } else {
            paginaNomeStr = page;
            url = baseLink;
          }
        } else {
          pageNameStr = page.pageName || '';
          paginaNomeStr = page.titulo || pageNameStr || `Página ${idx + 1}`;

          if (page.url && page.url.startsWith('http')) {
            url = page.url;
          } else if (pageNameStr && baseLink) {
            if (baseLink.includes(`pageName=${pageNameStr}`)) {
              url = baseLink;
            } else {
              const sep = baseLink.includes('?') ? '&' : '?';
              url = `${baseLink}${sep}pageName=${pageNameStr}`;
            }
          }
        }

        generated.push({
          id: `slide_${p.id}_${idx}_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`,
          projectId: p.id,
          projectName: p.nome,
          titulo: `${p.nome} - ${paginaNomeStr}`,
          paginaNome: paginaNomeStr,
          pageName: pageNameStr,
          url,
          tipo: p.tipo || (p.type === 'APP' ? 'App' : 'BI'),
          status: p.status || 'ativo',
          enabled: true,
          renderMode: defaultMode,
          snapshotImage: page.snapshotImage || p.thumbnailUrl || mockRep?.thumbnailUrl || '',
          duration: page.duration || 15,
          descricao: p.descricao || mockRep?.description
        });
      });
    } else {
      generated.push({
        id: `slide_${p.id}_0_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`,
        projectId: p.id,
        projectName: p.nome,
        titulo: p.nome,
        paginaNome: 'Visão Geral',
        url: baseLink,
        tipo: p.tipo || (p.type === 'APP' ? 'App' : 'BI'),
        status: p.status || 'ativo',
        enabled: true,
        renderMode: defaultMode,
        snapshotImage: p.thumbnailUrl || mockRep?.thumbnailUrl || '',
        duration: 15,
        descricao: p.descricao || mockRep?.description
      });
    }
  });

  return generated;
}

export const RoletaConfigModal: React.FC<RoletaConfigModalProps> = ({
  projetos,
  config: initialConfig,
  onSaveConfig,
  onStartTV,
  onClose
}) => {
  const [syncMessage, setSyncMessage] = useState('');

  // Inicializa slides a partir da config ou gera a partir dos projetos com URLs 100% reais
  const [slides, setSlides] = useState<SlideItem[]>(() => {
    if (initialConfig.slides && initialConfig.slides.length > 0) {
      // Verifica se existem slides com URLs truncadas, vazias ou incorretas
      const needsRepair = initialConfig.slides.some(s => {
        if (!s.url || s.url.includes('...')) return true;
        const mockRep = MOCK_REPORTS.find(r => r.name.toLowerCase() === s.projectName?.toLowerCase() || r.id === s.projectId);
        if (mockRep && mockRep.id !== 'dash-1' && s.url.includes('NGNjOTY8Y2I')) return true;
        return false;
      });

      if (!needsRepair) {
        return initialConfig.slides;
      }

      // Auto-repara os slides com dados 100% reais do projeto e MOCK_REPORTS
      return initialConfig.slides.map(s => {
        const match = projetos.find(p => String(p.id) === String(s.projectId) || p.nome === s.projectName);
        const mockRep = MOCK_REPORTS.find(r => r.name.toLowerCase() === s.projectName?.toLowerCase() || r.id === s.projectId);
        const realBaseLink = (match && match.link && !match.link.includes('...'))
          ? match.link
          : (mockRep?.publicUrl || s.url);

        let repairedUrl = realBaseLink;
        if (s.pageName && realBaseLink && !realBaseLink.includes(`pageName=${s.pageName}`)) {
          const sep = realBaseLink.includes('?') ? '&' : '?';
          repairedUrl = `${realBaseLink}${sep}pageName=${s.pageName}`;
        }

        const snapshot = s.snapshotImage || match?.thumbnailUrl || mockRep?.thumbnailUrl || '';

        return {
          ...s,
          url: repairedUrl,
          snapshotImage: snapshot
        };
      });
    }

    // Auto gera lista de slides a partir dos projetos
    return buildDefaultSlidesFromProjetos(projetos, initialConfig.preferredMode || 'snapshot');
  });

  const [globalDuration, setGlobalDuration] = useState(initialConfig.globalDuration || 15);
  const [transitionEffect, setTransitionEffect] = useState<'slide' | 'fade' | 'zoom' | 'flip'>(
    initialConfig.transitionEffect || 'slide'
  );
  const [preferredMode, setPreferredMode] = useState<'snapshot' | 'live' | 'hybrid'>(
    initialConfig.preferredMode || 'snapshot'
  );

  // Active view section tab: 'list' (sequence) or 'batch' (quick page selector)
  const [activeTab, setActiveTab] = useState<'list' | 'batch'>('list');

  // Quick form for adding a custom new slide
  const [showAddForm, setShowAddForm] = useState(false);
  const [newSlideProjectName, setNewSlideProjectName] = useState('');
  const [newSlidePageTitle, setNewSlidePageTitle] = useState('');
  const [newSlideUrl, setNewSlideUrl] = useState('');
  const [newSlidePageName, setNewSlidePageName] = useState('');
  const [newSlideType, setNewSlideType] = useState<'BI' | 'App'>('BI');
  const [newSlideMode, setNewSlideMode] = useState<'snapshot' | 'live' | 'hybrid'>('snapshot');
  const [newSlideImageUrl, setNewSlideImageUrl] = useState('');

  const handleResyncAllPages = () => {
    const fresh = buildDefaultSlidesFromProjetos(projetos, preferredMode);
    setSlides(fresh);
    setSyncMessage('Todos os relatórios e sub-páginas foram sincronizados com sucesso!');
    setTimeout(() => setSyncMessage(''), 4000);
  };

  const handleToggleSlide = (id: string) => {
    setSlides(prev => prev.map(s => s.id === id ? { ...s, enabled: !s.enabled } : s));
  };

  const handleUpdateSlideMode = (id: string, mode: 'snapshot' | 'live' | 'hybrid') => {
    setSlides(prev => prev.map(s => s.id === id ? { ...s, renderMode: mode } : s));
  };

  const handleMoveSlide = (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= slides.length) return;
    const newSlides = [...slides];
    const temp = newSlides[index];
    newSlides[index] = newSlides[targetIndex];
    newSlides[targetIndex] = temp;
    setSlides(newSlides);
  };

  const handleDeleteSlide = (id: string) => {
    setSlides(prev => prev.filter(s => s.id !== id));
  };

  const handleApplyGlobalMode = (mode: 'snapshot' | 'live' | 'hybrid') => {
    setPreferredMode(mode);
    setSlides(prev => prev.map(s => ({ ...s, renderMode: mode })));
  };

  const handleSelectProjectOrPageToForm = (selectedKey: string) => {
    if (!selectedKey) return;
    const [projId, pageIdxStr] = selectedKey.split(':::');
    const proj = projetos.find(p => String(p.id) === String(projId));
    if (!proj) return;

    setNewSlideProjectName(proj.nome);
    setNewSlideType(proj.tipo || 'BI');
    setNewSlideImageUrl(proj.thumbnailUrl || '');

    if (pageIdxStr !== undefined && proj.paginas && proj.paginas[Number(pageIdxStr)]) {
      const page = proj.paginas[Number(pageIdxStr)];
      if (typeof page === 'string') {
        setNewSlidePageTitle(`Página ${Number(pageIdxStr) + 1}`);
        setNewSlideUrl(page);
        setNewSlidePageName('');
      } else {
        setNewSlidePageTitle(page.titulo || `Página ${Number(pageIdxStr) + 1}`);
        setNewSlidePageName(page.pageName || '');
        let finalUrl = proj.link || '#';
        if (proj.link && page.pageName) {
          const sep = proj.link.includes('?') ? '&' : '?';
          finalUrl = `${proj.link}${sep}pageName=${page.pageName}`;
        } else if (page.url) {
          finalUrl = page.url;
        }
        setNewSlideUrl(finalUrl);
        if (page.snapshotImage) setNewSlideImageUrl(page.snapshotImage);
      }
    } else {
      setNewSlidePageTitle('Visão Geral');
      setNewSlideUrl(proj.link || '#');
      setNewSlidePageName('');
    }
  };

  const handleAddSlide = () => {
    if (!newSlideProjectName.trim() || !newSlideUrl.trim()) return;

    let finalUrl = newSlideUrl.trim();
    if (newSlidePageName.trim() && newSlideType === 'BI') {
      const sep = finalUrl.includes('?') ? '&' : '?';
      if (!finalUrl.includes('pageName=')) {
        finalUrl = `${finalUrl}${sep}pageName=${newSlidePageName.trim()}`;
      }
    }

    const created: SlideItem = {
      id: `custom_slide_${Date.now()}`,
      projectId: `custom_${Date.now()}`,
      projectName: newSlideProjectName.trim(),
      titulo: `${newSlideProjectName.trim()} - ${newSlidePageTitle.trim() || 'Página'}`,
      paginaNome: newSlidePageTitle.trim() || 'Página',
      pageName: newSlidePageName.trim(),
      url: finalUrl,
      tipo: newSlideType,
      status: 'ativo',
      enabled: true,
      renderMode: newSlideMode,
      snapshotImage: newSlideImageUrl.trim(),
      duration: globalDuration
    };

    setSlides([...slides, created]);
    setNewSlideProjectName('');
    setNewSlidePageTitle('');
    setNewSlideUrl('');
    setNewSlidePageName('');
    setNewSlideImageUrl('');
    setShowAddForm(false);
  };

  // Helper to check if a project page is currently enabled in slides list
  const isPageInSlides = (projId: any, pageTitleOrIdx: string) => {
    return slides.some(s => String(s.projectId) === String(projId) && s.paginaNome === pageTitleOrIdx && s.enabled);
  };

  const togglePageInSlides = (proj: any, pageObj?: any, pageIdx?: number) => {
    const pageTitle = pageObj ? (pageObj.titulo || `Página ${pageIdx! + 1}`) : 'Visão Geral';
    const existing = slides.find(s => String(s.projectId) === String(proj.id) && s.paginaNome === pageTitle);

    if (existing) {
      // Toggle enabled
      setSlides(prev => prev.map(s => s.id === existing.id ? { ...s, enabled: !s.enabled } : s));
    } else {
      // Add new slide for this page
      let pageNameStr = pageObj?.pageName || '';
      let url = proj.link || '#';
      if (proj.link && pageNameStr) {
        const sep = proj.link.includes('?') ? '&' : '?';
        url = `${proj.link}${sep}pageName=${pageNameStr}`;
      } else if (pageObj?.url) {
        url = pageObj.url;
      }

      const created: SlideItem = {
        id: `slide_${proj.id}_${pageIdx ?? 0}_${Date.now()}`,
        projectId: proj.id,
        projectName: proj.nome,
        titulo: `${proj.nome} - ${pageTitle}`,
        paginaNome: pageTitle,
        pageName: pageNameStr,
        url,
        tipo: proj.tipo || 'BI',
        status: proj.status || 'ativo',
        enabled: true,
        renderMode: preferredMode,
        snapshotImage: pageObj?.snapshotImage || proj.thumbnailUrl || '',
        duration: globalDuration
      };

      setSlides(prev => [...prev, created]);
    }
  };

  const handleSelectAllPages = () => {
    setSlides(prev => prev.map(s => ({ ...s, enabled: true })));
  };

  const handleDeselectAllPages = () => {
    setSlides(prev => prev.map(s => ({ ...s, enabled: false })));
  };

  const buildCurrentConfig = (): RoletaConfig => ({
    autoStart: true,
    globalDuration,
    transitionEffect,
    preferredMode,
    showFooterBanner: true,
    slides
  });

  const handleSaveOnly = () => {
    const cfg = buildCurrentConfig();
    onSaveConfig(cfg);
    onClose();
  };

  const handleStartTVNow = () => {
    const cfg = buildCurrentConfig();
    onSaveConfig(cfg);
    onStartTV(cfg, 0);
  };

  const enabledCount = slides.filter(s => s.enabled).length;

  return (
    <div className="fixed inset-0 z-[220] bg-slate-950/85 backdrop-blur-xl flex items-center justify-center p-4 overflow-y-auto">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="bg-slate-900 border border-slate-700/80 rounded-3xl w-full max-w-4xl flex flex-col shadow-2xl overflow-hidden my-auto max-h-[90vh]"
      >
        {/* Header */}
        <div className="p-6 border-b border-slate-800 bg-slate-950/70 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-gradient-to-br from-sky-500 to-indigo-600 rounded-2xl text-white shadow-lg shadow-sky-500/20">
              <Sliders size={22} />
            </div>
            <div>
              <h2 className="text-xl font-black text-white flex items-center gap-2">
                Roleta de Apresentação TV
                <span className="px-2.5 py-0.5 rounded-full bg-sky-500/20 text-sky-400 text-xs font-bold border border-sky-500/30">
                  {enabledCount} Slides Ativos
                </span>
              </h2>
              <p className="text-xs text-slate-400 font-medium">
                Selecione os projetos, relatórios e páginas para exibir na roleta da TV.
              </p>
            </div>
          </div>
          <button 
            onClick={onClose} 
            className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        {/* Modal Main Content */}
        <div className="p-6 flex-1 overflow-y-auto custom-scrollbar space-y-6">
          
          {/* Top Controls Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            
            {/* Global Duration */}
            <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800 flex flex-col justify-between">
              <label className="text-xs font-black text-slate-300 uppercase tracking-wider flex items-center gap-2 mb-2">
                <Clock className="w-4 h-4 text-sky-400" /> Tempo por Slide
              </label>
              <select 
                value={globalDuration}
                onChange={(e) => setGlobalDuration(Number(e.target.value))}
                className="w-full bg-slate-900 border border-slate-700 text-white rounded-xl px-3 py-2 text-sm font-bold focus:outline-none focus:border-sky-500 cursor-pointer"
              >
                <option value={5}>5 segundos (Rápido)</option>
                <option value={10}>10 segundos</option>
                <option value={15}>15 segundos (Recomendado)</option>
                <option value={30}>30 segundos</option>
                <option value={60}>60 segundos (Lento)</option>
              </select>
            </div>

            {/* Transition Effect */}
            <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800 flex flex-col justify-between">
              <label className="text-xs font-black text-slate-300 uppercase tracking-wider flex items-center gap-2 mb-2">
                <Sparkles className="w-4 h-4 text-indigo-400" /> Transição (PowerPoint)
              </label>
              <select 
                value={transitionEffect}
                onChange={(e) => setTransitionEffect(e.target.value as any)}
                className="w-full bg-slate-900 border border-slate-700 text-white rounded-xl px-3 py-2 text-sm font-bold focus:outline-none focus:border-indigo-500 cursor-pointer"
              >
                <option value="slide">Deslize Horizontal (Slide)</option>
                <option value="fade">Esmaecer Suave (Fade)</option>
                <option value="zoom">Ampliação (Zoom)</option>
                <option value="flip">Giro 3D (Flip)</option>
              </select>
            </div>

            {/* Quick Bulk Mode Switch */}
            <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800 flex flex-col justify-between">
              <label className="text-xs font-black text-slate-300 uppercase tracking-wider flex items-center gap-2 mb-2">
                <Zap className="w-4 h-4 text-emerald-400" /> Modo Padrão
              </label>
              <div className="flex gap-1.5 bg-slate-900 p-1 rounded-xl border border-slate-800">
                <button
                  type="button"
                  onClick={() => handleApplyGlobalMode('snapshot')}
                  className={`flex-1 py-1.5 text-xs font-black rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-1 ${
                    preferredMode === 'snapshot' ? 'bg-sky-500 text-slate-950 shadow-md' : 'text-slate-400 hover:text-white'
                  }`}
                  title="Zero tempo de espera - exibe prints/mockups instantâneos"
                >
                  <Camera size={13} /> Prints
                </button>
                <button
                  type="button"
                  onClick={() => handleApplyGlobalMode('live')}
                  className={`flex-1 py-1.5 text-xs font-black rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-1 ${
                    preferredMode === 'live' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400 hover:text-white'
                  }`}
                  title="Carrega iframes ao vivo"
                >
                  <Globe size={13} /> Ao Vivo
                </button>
              </div>
            </div>

          </div>

          {/* Banner Explanation */}
          <div className="p-4 rounded-2xl bg-sky-950/30 border border-sky-500/20 flex items-start gap-3 text-xs text-sky-200">
            <Info className="w-5 h-5 text-sky-400 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              <strong>Solução para Carregamento de Páginas:</strong> Selecione o modo <strong>"Print Momentâneo"</strong> para os slides onde o Power BI demoraria para carregar. O modo Print exibe uma prévia visual instantânea com 0s de espera como um slide de PowerPoint!
            </p>
          </div>

          {/* Section Navigation Tabs: Sequência vs Seletor de Links */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('list')}
                className={`px-4 py-2 rounded-xl text-xs font-black flex items-center gap-2 transition-colors cursor-pointer ${
                  activeTab === 'list' 
                    ? 'bg-sky-500 text-slate-950 shadow-md' 
                    : 'bg-slate-950/50 text-slate-400 hover:text-white border border-slate-800'
                }`}
              >
                <LayoutGrid size={15} /> Sequência da Roleta ({slides.length})
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('batch')}
                className={`px-4 py-2 rounded-xl text-xs font-black flex items-center gap-2 transition-colors cursor-pointer ${
                  activeTab === 'batch' 
                    ? 'bg-sky-500 text-slate-950 shadow-md' 
                    : 'bg-slate-950/50 text-slate-400 hover:text-white border border-slate-800'
                }`}
              >
                <ListChecks size={15} /> Seleção Rápida de Links / Páginas
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleResyncAllPages}
                className="flex items-center gap-1.5 px-3 py-2 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-sm active:scale-95"
                title="Puxar todas as páginas e links dos relatórios e apps da Dashboard"
              >
                <RefreshCw size={14} className="animate-spin-once" />
                Sincronizar Páginas da Dashboard
              </button>

              {activeTab === 'list' && (
                <button
                  type="button"
                  onClick={() => setShowAddForm(!showAddForm)}
                  className="flex items-center gap-1.5 px-3 py-2 bg-sky-500/10 hover:bg-sky-500/20 text-sky-400 border border-sky-500/30 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                >
                  <Plus size={14} />
                  {showAddForm ? 'Cancelar Novo' : 'Adicionar Slide'}
                </button>
              )}
            </div>
          </div>

          {/* Sync Feedback Toast */}
          <AnimatePresence>
            {syncMessage && (
              <motion.div 
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="p-3 bg-emerald-500/20 border border-emerald-500/40 rounded-xl flex items-center justify-between text-xs text-emerald-300 font-bold"
              >
                <div className="flex items-center gap-2">
                  <CheckCircle2 size={16} className="text-emerald-400" />
                  <span>{syncMessage}</span>
                </div>
                <span className="text-[10px] text-emerald-400/80 font-mono">Atualizado</span>
              </motion.div>
            )}
          </AnimatePresence>

          {/* TAB 1: SEQUENCE LIST VIEW */}
          {activeTab === 'list' && (
            <div className="space-y-4">
              
              {/* Add Custom Slide Form */}
              <AnimatePresence>
                {showAddForm && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="p-5 rounded-2xl bg-slate-950 border border-sky-500/30 space-y-4 overflow-hidden"
                  >
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-black text-sky-400 uppercase tracking-wider flex items-center gap-2">
                        <Sparkles className="w-4 h-4" /> Novo Slide de Apresentação
                      </h4>
                      <span className="text-[11px] font-semibold text-slate-400">
                        Preencha manualmente ou selecione um projeto existente abaixo
                      </span>
                    </div>

                    {/* Pre-fill Picker Dropdown */}
                    <div className="p-3 bg-slate-900/90 border border-sky-500/20 rounded-xl">
                      <label className="text-[11px] font-bold text-sky-400 uppercase tracking-wider block mb-1">
                        🎯 Seleção Rápida: Importar de Projeto ou Página Existente
                      </label>
                      <select
                        onChange={(e) => handleSelectProjectOrPageToForm(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-xs font-medium focus:outline-none focus:border-sky-500 cursor-pointer"
                        defaultValue=""
                      >
                        <option value="" disabled>-- Clique para selecionar um projeto/relatório cadastrado --</option>
                        {projetos.map((p) => {
                          const pPages = p.paginas || [];
                          if (pPages.length > 0) {
                            return (
                              <optgroup key={`optg_${p.id}`} label={`📊 ${p.nome} (${p.tipo || 'BI'})`}>
                                {pPages.map((page: any, pIdx: number) => {
                                  const pTitle = typeof page === 'string' ? `Página ${pIdx + 1}` : (page.titulo || `Página ${pIdx + 1}`);
                                  return (
                                    <option key={`opt_${p.id}_${pIdx}`} value={`${p.id}:::${pIdx}`}>
                                      {p.nome} ➔ {pTitle}
                                    </option>
                                  );
                                })}
                              </optgroup>
                            );
                          }
                          return (
                            <option key={`opt_${p.id}_0`} value={`${p.id}:::0`}>
                              📊 {p.nome} ({p.tipo || 'BI'}) - Visão Geral
                            </option>
                          );
                        })}
                      </select>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="text-[11px] font-bold text-slate-400 uppercase">Nome do Projeto / Painel</label>
                        <input 
                          type="text" 
                          placeholder="Ex: Dashboard de Vendas"
                          value={newSlideProjectName}
                          onChange={(e) => setNewSlideProjectName(e.target.value)}
                          className="w-full mt-1 bg-slate-900 border border-slate-700 text-white rounded-xl px-3 py-2 text-xs font-medium focus:outline-none focus:border-sky-500"
                        />
                      </div>

                      <div>
                        <label className="text-[11px] font-bold text-slate-400 uppercase">Nome da Página / Slide</label>
                        <input 
                          type="text" 
                          placeholder="Ex: Visão Geral ou Indicadores KPI"
                          value={newSlidePageTitle}
                          onChange={(e) => setNewSlidePageTitle(e.target.value)}
                          className="w-full mt-1 bg-slate-900 border border-slate-700 text-white rounded-xl px-3 py-2 text-xs font-medium focus:outline-none focus:border-sky-500"
                        />
                      </div>

                      <div>
                        <label className="text-[11px] font-bold text-slate-400 uppercase">URL / Link (BI ou Web App)</label>
                        <input 
                          type="url" 
                          placeholder="https://app.powerbi.com/... ou https://meuapp.com"
                          value={newSlideUrl}
                          onChange={(e) => setNewSlideUrl(e.target.value)}
                          className="w-full mt-1 bg-slate-900 border border-slate-700 text-white rounded-xl px-3 py-2 text-xs font-medium focus:outline-none focus:border-sky-500"
                        />
                      </div>

                      <div>
                        <label className="text-[11px] font-bold text-slate-400 uppercase">Código da Página Power BI (pageName - opcional)</label>
                        <input 
                          type="text" 
                          placeholder="Ex: ReportSection1"
                          value={newSlidePageName}
                          onChange={(e) => setNewSlidePageName(e.target.value)}
                          className="w-full mt-1 bg-slate-900 border border-slate-700 text-white rounded-xl px-3 py-2 text-xs font-medium focus:outline-none focus:border-sky-500"
                        />
                      </div>

                      <div>
                        <label className="text-[11px] font-bold text-slate-400 uppercase">URL da Imagem / Print (opcional)</label>
                        <input 
                          type="url" 
                          placeholder="https://... (URL da imagem do print da tela)"
                          value={newSlideImageUrl}
                          onChange={(e) => setNewSlideImageUrl(e.target.value)}
                          className="w-full mt-1 bg-slate-900 border border-slate-700 text-white rounded-xl px-3 py-2 text-xs font-medium focus:outline-none focus:border-sky-500"
                        />
                      </div>

                      <div>
                        <label className="text-[11px] font-bold text-slate-400 uppercase">Modo de Exibição Inicial</label>
                        <select 
                          value={newSlideMode}
                          onChange={(e) => setNewSlideMode(e.target.value as any)}
                          className="w-full mt-1 bg-slate-900 border border-slate-700 text-white rounded-xl px-3 py-2 text-xs font-medium focus:outline-none focus:border-sky-500 cursor-pointer"
                        >
                          <option value="snapshot">📸 Print Momentâneo (PowerPoint)</option>
                          <option value="live">🌐 Iframe Ao Vivo</option>
                        </select>
                      </div>
                    </div>

                    <div className="flex justify-end pt-2">
                      <button
                        type="button"
                        onClick={handleAddSlide}
                        className="px-5 py-2 bg-sky-500 hover:bg-sky-400 text-slate-950 rounded-xl font-black text-xs transition-colors shadow-md cursor-pointer"
                      >
                        Incluir na Roleta
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Slide Cards List */}
              <div className="space-y-3">
                {slides.map((s, idx) => (
                  <div 
                    key={s.id}
                    className={`p-4 rounded-2xl border transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                      s.enabled 
                        ? 'bg-slate-950/80 border-slate-700/80 hover:border-sky-500/50' 
                        : 'bg-slate-950/30 border-slate-800/40 opacity-50'
                    }`}
                  >
                    {/* Left info & toggle */}
                    <div className="flex items-center gap-3 min-w-0">
                      <button
                        type="button"
                        onClick={() => handleToggleSlide(s.id)}
                        className={`w-6 h-6 rounded-lg flex items-center justify-center border transition-colors cursor-pointer shrink-0 ${
                          s.enabled 
                            ? 'bg-sky-500 border-sky-400 text-slate-950' 
                            : 'bg-slate-900 border-slate-700 text-transparent'
                        }`}
                        title={s.enabled ? 'Slide Ativado na TV' : 'Slide Desativado'}
                      >
                        <Check size={14} strokeWidth={3} />
                      </button>

                      <span className="w-6 text-center text-xs font-mono font-bold text-slate-500 shrink-0">
                        #{idx + 1}
                      </span>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          {s.tipo === 'BI' ? (
                            <span className="px-2 py-0.5 bg-indigo-500/20 text-indigo-400 rounded-md text-[10px] font-black border border-indigo-500/30">
                              BI
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 bg-sky-500/20 text-sky-400 rounded-md text-[10px] font-black border border-sky-500/30">
                              APP
                            </span>
                          )}
                          <h4 className="text-sm font-black text-white truncate">
                            {s.titulo}
                          </h4>
                        </div>

                        <p className="text-xs text-slate-400 font-medium truncate mt-0.5">
                          {s.url || 'Sem URL associada'}
                        </p>
                      </div>
                    </div>

                    {/* Mode & Order Actions */}
                    <div className="flex items-center gap-2 shrink-0 self-end md:self-center">
                      
                      {/* Mode Toggle Button for this item */}
                      <div className="flex bg-slate-900 p-1 rounded-xl border border-slate-800">
                        <button
                          type="button"
                          onClick={() => handleUpdateSlideMode(s.id, 'snapshot')}
                          className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center gap-1 ${
                            s.renderMode === 'snapshot' ? 'bg-sky-500 text-slate-950' : 'text-slate-400 hover:text-white'
                          }`}
                          title="Print Momentâneo (Carregamento Instantâneo)"
                        >
                          <Camera size={12} /> Print
                        </button>
                        <button
                          type="button"
                          onClick={() => handleUpdateSlideMode(s.id, 'live')}
                          className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center gap-1 ${
                            s.renderMode === 'live' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                          }`}
                          title="Iframe Ao Vivo"
                        >
                          <Globe size={12} /> Ao Vivo
                        </button>
                      </div>

                      {/* Re-order */}
                      <div className="flex items-center gap-1">
                        <button 
                          onClick={() => handleMoveSlide(idx, 'up')}
                          disabled={idx === 0}
                          className="p-1.5 text-slate-400 hover:text-white disabled:opacity-30 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
                          title="Mover para cima"
                        >
                          <MoveUp size={14} />
                        </button>
                        <button 
                          onClick={() => handleMoveSlide(idx, 'down')}
                          disabled={idx === slides.length - 1}
                          className="p-1.5 text-slate-400 hover:text-white disabled:opacity-30 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
                          title="Mover para baixo"
                        >
                          <MoveDown size={14} />
                        </button>
                        <button 
                          onClick={() => handleDeleteSlide(s.id)}
                          className="p-1.5 text-rose-400 hover:text-rose-300 rounded-lg hover:bg-rose-500/10 transition-colors cursor-pointer"
                          title="Remover Slide"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>

                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 2: BATCH SELECTION OF LINKS & PAGES */}
          {activeTab === 'batch' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between bg-slate-950 p-4 rounded-2xl border border-slate-800">
                <div>
                  <h4 className="text-sm font-black text-white flex items-center gap-2">
                    <ListChecks className="w-4 h-4 text-sky-400" />
                    Seleção de Páginas dos Projetos
                  </h4>
                  <p className="text-xs text-slate-400 font-medium mt-0.5">
                    Marque ou desmarque quais relatórios e sub-páginas devem ser apresentadas na roleta.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSelectAllPages}
                    className="px-3 py-1.5 bg-sky-500/10 hover:bg-sky-500/20 text-sky-400 border border-sky-500/30 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                  >
                    Marcar Todos
                  </button>
                  <button
                    type="button"
                    onClick={handleDeselectAllPages}
                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                  >
                    Desmarcar Todos
                  </button>
                </div>
              </div>

              <div className="space-y-4">
                {projetos.map((proj) => {
                  const pPages = proj.paginas || [];
                  return (
                    <div key={`batch_proj_${proj.id}`} className="bg-slate-950/60 border border-slate-800 rounded-2xl p-4 space-y-3">
                      <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
                        <div className="flex items-center gap-2">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-black border ${
                            proj.tipo === 'BI' ? 'bg-indigo-500/20 text-indigo-400 border-indigo-500/30' : 'bg-sky-500/20 text-sky-400 border-sky-500/30'
                          }`}>
                            {proj.tipo || 'BI'}
                          </span>
                          <h4 className="text-sm font-black text-white">{proj.nome}</h4>
                        </div>
                        <span className="text-xs font-semibold text-slate-500">
                          {pPages.length > 0 ? `${pPages.length} páginas cadastradas` : '1 página (Visão Geral)'}
                        </span>
                      </div>

                      {/* Pages List for this project */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        {pPages.length > 0 ? (
                          pPages.map((page: any, pIdx: number) => {
                            const pageTitle = typeof page === 'string' ? `Página ${pIdx + 1}` : (page.titulo || `Página ${pIdx + 1}`);
                            const isChecked = isPageInSlides(proj.id, pageTitle);
                            return (
                              <button
                                key={`batch_page_${proj.id}_${pIdx}`}
                                type="button"
                                onClick={() => togglePageInSlides(proj, typeof page === 'object' ? page : undefined, pIdx)}
                                className={`p-3 rounded-xl border text-left transition-all flex items-center justify-between cursor-pointer ${
                                  isChecked 
                                    ? 'bg-sky-500/10 border-sky-500/40 text-white' 
                                    : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-slate-200'
                                }`}
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <div className={`w-5 h-5 rounded flex items-center justify-center border transition-colors shrink-0 ${
                                    isChecked ? 'bg-sky-500 border-sky-400 text-slate-950' : 'bg-slate-800 border-slate-700 text-transparent'
                                  }`}>
                                    <Check size={12} strokeWidth={3} />
                                  </div>
                                  <div className="min-w-0">
                                    <span className="text-xs font-bold block truncate">{pageTitle}</span>
                                    {typeof page === 'object' && page.pageName && (
                                      <span className="text-[10px] text-slate-500 font-mono block truncate">
                                        {page.pageName}
                                      </span>
                                    )}
                                  </div>
                                </div>

                                <LinkIcon size={13} className="text-slate-500 shrink-0 ml-2" />
                              </button>
                            );
                          })
                        ) : (
                          <button
                            type="button"
                            onClick={() => togglePageInSlides(proj)}
                            className={`p-3 rounded-xl border text-left transition-all flex items-center justify-between cursor-pointer ${
                              isPageInSlides(proj.id, 'Visão Geral') 
                                ? 'bg-sky-500/10 border-sky-500/40 text-white' 
                                : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-slate-200'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className={`w-5 h-5 rounded flex items-center justify-center border transition-colors shrink-0 ${
                                isPageInSlides(proj.id, 'Visão Geral') ? 'bg-sky-500 border-sky-400 text-slate-950' : 'bg-slate-800 border-slate-700 text-transparent'
                              }`}>
                                <Check size={12} strokeWidth={3} />
                              </div>
                              <span className="text-xs font-bold truncate">Visão Geral</span>
                            </div>

                            <LinkIcon size={13} className="text-slate-500 shrink-0 ml-2" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

        </div>

        {/* Footer Actions */}
        <div className="p-6 border-t border-slate-800 bg-slate-950/80 flex flex-col sm:flex-row items-center justify-between gap-4">
          <button 
            type="button"
            onClick={handleSaveOnly}
            className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer"
          >
            Salvar Configurações
          </button>

          <button 
            type="button"
            onClick={handleStartTVNow}
            className="w-full sm:w-auto px-8 py-3.5 rounded-2xl bg-gradient-to-r from-sky-500 via-indigo-600 to-purple-600 hover:from-sky-400 hover:to-indigo-500 text-white font-black text-xs uppercase tracking-wider transition-all shadow-xl shadow-sky-500/30 flex items-center justify-center gap-2 active:scale-95 cursor-pointer"
          >
            <Play size={16} fill="currentColor" />
            Iniciar Modo TV Agora ({enabledCount} Slides)
          </button>
        </div>
      </motion.div>
    </div>
  );
};
