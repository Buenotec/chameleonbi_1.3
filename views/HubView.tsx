import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { GridMode } from '../components/GridMode';
import { TVMode } from '../components/TVMode';
import { RoletaConfigModal } from '../components/RoletaConfigModal';
import { fetchProjetos } from '../services/api';
import { Layout } from '../components/Layout';
import { useApp } from '../App';
import { Settings, Save, X, Plus, Sparkles, Link as LinkIcon, Layers, Search, Check, ChevronDown, ListPlus, ExternalLink, FileText, Database } from 'lucide-react';
import { DEFAULT_URLS, MOCK_REPORTS } from '../constants';
import { RoletaConfig } from '../types';

export const HubView: React.FC = () => {
  const [projetos, setProjetos] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isTVMode, setIsTVMode] = useState<number | null>(null);
  const [editingProject, setEditingProject] = useState<any | null>(null);
  const [showReportPicker, setShowReportPicker] = useState(false);
  const [showLinkPicker, setShowLinkPicker] = useState(false);
  const [pickerSearch, setPickerSearch] = useState('');
  
  // Roleta Config State
  const [showRoletaConfig, setShowRoletaConfig] = useState(false);
  const [roletaConfig, setRoletaConfig] = useState<RoletaConfig>(() => {
    const saved = localStorage.getItem('hub_roleta_config');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {}
    }
    return {
      autoStart: true,
      globalDuration: 15,
      transitionEffect: 'slide',
      preferredMode: 'snapshot',
      showFooterBanner: true,
      slides: []
    };
  });

  const { reports, setReports, setLogs, persistToWorkspace, addNotification } = useApp();

  const handleSaveRoletaConfig = async (newConfig: RoletaConfig) => {
    setRoletaConfig(newConfig);
    localStorage.setItem('hub_roleta_config', JSON.stringify(newConfig));
    try {
      await persistToWorkspace();
    } catch (e) {}
  };

  useEffect(() => {
    fetchProjetos()
      .then(data => {
        setProjetos(data);
        setLoading(false);
      })
      .catch(err => {
        console.error("Erro ao carregar projetos:", err);
        setLoading(false);
      });
  }, []);

  const handleSaveProject = async (updatedProject: any) => {
    let newProjetos = [...projetos];
    const projectToSave = {
      ...updatedProject,
      paginas: (updatedProject.paginas || []).map((p: any) => typeof p === 'string' ? { titulo: '', pageName: '', url: p } : p).filter((p: any) => p.pageName?.trim() !== '' || p.url?.trim() !== '')
    };
    
    if (editingProject.isNew) {
      newProjetos.push({
        ...projectToSave,
        id: `p${Date.now()}`
      });
    } else {
      const index = newProjetos.findIndex(p => p.id === projectToSave.id);
      if (index !== -1) {
        newProjetos[index] = projectToSave;
      }
    }
    setProjetos(newProjetos);
    localStorage.setItem('hub_projetos', JSON.stringify(newProjetos));

    // Also synchronize back to reports in useApp if matching report exists
    if (projectToSave.link) {
      const matching = reports.find(r => r.id === projectToSave.id || (r.name && projectToSave.nome && r.name.toLowerCase() === projectToSave.nome.toLowerCase()));
      if (matching) {
        await setReports(reports.map(r => r.id === matching.id ? { ...r, publicUrl: projectToSave.link, name: projectToSave.nome || r.name, description: projectToSave.descricao || r.description, updatedAt: Date.now() } : r));
      }
    }

    try {
      await persistToWorkspace();
    } catch (e) {}

    addNotification({
      title: 'Projeto Salvo',
      desc: `O projeto "${projectToSave.nome}" foi salvo e sincronizado com o sistema.`,
      icon: 'CheckCircle2',
      color: 'emerald'
    });

    setEditingProject(null);
    setShowReportPicker(false);
    setShowLinkPicker(false);
  };

  const handleDeleteProject = async (id: string) => {
    const deletedProj = projetos.find(p => p.id === id);
    const newProjetos = projetos.filter(p => p.id !== id);
    setProjetos(newProjetos);
    localStorage.setItem('hub_projetos', JSON.stringify(newProjetos));
    
    try {
      await persistToWorkspace();
    } catch (e) {}

    addNotification({
      title: 'Projeto Removido',
      desc: `O projeto "${deletedProj?.nome || 'Selecionado'}" foi removido do Hub.`,
      icon: 'Trash2',
      color: 'rose'
    });

    setEditingProject(null);
    setShowReportPicker(false);
    setShowLinkPicker(false);
  };

  // Helper to import a report from central catalog
  const handleSelectCentralReport = (rep: any) => {
    const isApp = rep.type === 'APP' || (rep.category && rep.category.toLowerCase().includes('app'));
    const suggestedPages = [
      { titulo: 'Visão Geral', pageName: 'ReportSection' },
      { titulo: 'Detalhamento Operacional', pageName: 'ReportSection1' },
      { titulo: 'Filtros e Indicadores', pageName: 'ReportSection2' }
    ];

    setEditingProject((prev: any) => ({
      ...prev,
      nome: rep.name || prev.nome,
      descricao: rep.description || prev.descricao,
      link: rep.publicUrl || rep.url || prev.link,
      tipo: isApp ? 'App' : 'BI',
      paginas: (prev.paginas && prev.paginas.length > 0) ? prev.paginas : (isApp ? [] : suggestedPages)
    }));
    setShowReportPicker(false);
  };

  // Helper to add standard preset Power BI pages
  const handleAddPresetPages = (mode: 'standard' | 'extended') => {
    const current = (editingProject?.paginas || []).map((p: any) => typeof p === 'string' ? { titulo: '', pageName: '', url: p } : p);
    
    const standardPresets = [
      { titulo: 'Visão Geral', pageName: 'ReportSection' },
      { titulo: 'Indicadores KPI', pageName: 'ReportSection1' }
    ];

    const extendedPresets = [
      { titulo: 'Visão Geral', pageName: 'ReportSection' },
      { titulo: 'Detalhamento / Tabela', pageName: 'ReportSection1' },
      { titulo: 'Análise por Região', pageName: 'ReportSection2' },
      { titulo: 'Indicadores Financeiros', pageName: 'ReportSection3' }
    ];

    const toAdd = mode === 'standard' ? standardPresets : extendedPresets;
    
    // Append or replace empty
    setEditingProject({
      ...editingProject,
      paginas: current.length === 0 ? toAdd : [...current, ...toAdd]
    });
  };

  const handleAutoSyncAllTabsAndLinks = () => {
    const updated = projetos.map(p => {
      const liveReport = reports.find(
        (r: any) => r.id === p.id ||
             (r.name && p.nome && r.name.toLowerCase() === p.nome.toLowerCase()) ||
             (r.name && p.nome && (p.nome.toLowerCase().includes(r.name.toLowerCase()) || r.name.toLowerCase().includes(p.nome.toLowerCase())))
      );
      const mockMatch = MOCK_REPORTS.find(
        (r: any) => r.id === p.id ||
             (r.name && p.nome && r.name.toLowerCase() === p.nome.toLowerCase()) ||
             (r.name && p.nome && (p.nome.toLowerCase().includes(r.name.toLowerCase()) || r.name.toLowerCase().includes(p.nome.toLowerCase())))
      );

      const target = liveReport || mockMatch;
      const isImageLink = p.link && (p.link.includes('raw.githubusercontent.com') || p.link.endsWith('.jpg') || p.link.endsWith('.png') || p.link.endsWith('.jpeg'));
      const realLink = (!p.link || p.link.includes('...') || isImageLink || (liveReport?.publicUrl && liveReport.publicUrl !== p.link)) ? (liveReport?.publicUrl || mockMatch?.publicUrl || p.link || '') : p.link;
      const pages = (p.paginas && p.paginas.length > 0) ? p.paginas : (target?.paginas || [
        { titulo: 'Visão Geral', pageName: 'ReportSection' },
        { titulo: 'Detalhamento Operacional', pageName: 'ReportSection1' },
        { titulo: 'Indicadores KPI', pageName: 'ReportSection2' }
      ]);

      return {
        ...p,
        link: realLink,
        paginas: pages
      };
    });

    setProjetos(updated);
    localStorage.setItem('hub_projetos', JSON.stringify(updated));
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center p-8 h-full">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-sky-500"></div>
      </div>
    );
  }

  return (
    <>
      <motion.div
         initial={{ opacity: 0 }}
         animate={{ opacity: 1 }}
         className="w-full h-full flex flex-col flex-1 overflow-x-hidden overflow-y-auto custom-scrollbar relative"
      >
        <GridMode 
          projetos={projetos} 
          onStartTVMode={(idx) => setIsTVMode(idx ?? 0)} 
          onOpenRoletaConfig={() => setShowRoletaConfig(true)}
          onAutoSyncAll={handleAutoSyncAllTabsAndLinks}
          onAdd={() => {
            setEditingProject({ isNew: true, nome: '', tipo: 'BI', status: 'ativo', descricao: '', link: '', paginas: [] });
            setShowReportPicker(false);
            setShowLinkPicker(false);
          }}
          onEdit={(proj) => {
            setEditingProject(proj);
            setShowReportPicker(false);
            setShowLinkPicker(false);
          }} 
        />
      </motion.div>

      {showRoletaConfig && (
        <RoletaConfigModal
          projetos={projetos}
          config={roletaConfig}
          onSaveConfig={handleSaveRoletaConfig}
          onStartTV={(newCfg, startIdx) => {
            handleSaveRoletaConfig(newCfg);
            setShowRoletaConfig(false);
            setIsTVMode(startIdx ?? 0);
          }}
          onClose={() => setShowRoletaConfig(false)}
        />
      )}

      
      {editingProject && (
        <div className="fixed inset-0 z-[200] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
           <div className="bg-slate-900 border border-slate-700/80 rounded-3xl w-full max-w-2xl flex flex-col shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 my-auto">
              
              {/* Modal Header */}
              <div className="flex items-center justify-between p-6 border-b border-slate-800 bg-slate-950/60">
                 <div className="flex items-center gap-3">
                   <div className="p-2.5 rounded-2xl bg-sky-500/10 text-sky-400 border border-sky-500/30">
                     <Settings className="w-5 h-5" />
                   </div>
                   <div>
                     <h2 className="text-lg font-black text-white">{editingProject.isNew ? 'Adicionar Novo Projeto / Painel' : 'Editar Projeto / Painel'}</h2>
                     <p className="text-xs text-slate-400 font-medium">Configure os parâmetros, links e páginas para exibição no Hub e Modo TV.</p>
                   </div>
                 </div>
                 <button 
                   onClick={() => {
                     setEditingProject(null);
                     setShowReportPicker(false);
                     setShowLinkPicker(false);
                   }} 
                   className="p-2 hover:bg-slate-800 text-slate-400 hover:text-white rounded-xl transition-colors cursor-pointer"
                 >
                   <X size={20} />
                 </button>
              </div>

              <div className="p-6 flex-1 flex flex-col gap-5 overflow-y-auto max-h-[75vh] custom-scrollbar">
                 
                 {/* QUICK PICKER BANNER FOR CENTRAL REPORTS */}
                 <div className="p-4 rounded-2xl bg-gradient-to-r from-sky-950/60 via-slate-900 to-indigo-950/60 border border-sky-500/30 space-y-3">
                   <div className="flex items-center justify-between">
                     <div className="flex items-center gap-2">
                       <Sparkles className="w-4 h-4 text-sky-400 animate-pulse" />
                       <span className="text-xs font-black text-sky-300 uppercase tracking-wider">Facilitador de Inclusão</span>
                     </div>
                     <button
                       type="button"
                       onClick={() => setShowReportPicker(!showReportPicker)}
                       className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-xs shadow-md transition-all cursor-pointer"
                     >
                       <ListPlus className="w-3.5 h-3.5" />
                       {showReportPicker ? 'Ocultar Seleção' : 'Selecionar de Relatórios Existentes'}
                       <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showReportPicker ? 'rotate-180' : ''}`} />
                     </button>
                   </div>

                   {/* Expandable Selector List */}
                   <AnimatePresence>
                     {showReportPicker && (
                       <motion.div
                         initial={{ opacity: 0, height: 0 }}
                         animate={{ opacity: 1, height: 'auto' }}
                         exit={{ opacity: 0, height: 0 }}
                         className="space-y-3 pt-2 border-t border-sky-500/20 overflow-hidden"
                       >
                         <div className="relative">
                           <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                           <input
                             type="text"
                             value={pickerSearch}
                             onChange={(e) => setPickerSearch(e.target.value)}
                             placeholder="Filtrar relatórios e apps da central..."
                             className="w-full pl-9 pr-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-sky-500"
                           />
                         </div>

                         <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto custom-scrollbar pr-1">
                           {reports
                             .filter((r: any) => !pickerSearch || r.name.toLowerCase().includes(pickerSearch.toLowerCase()) || r.category?.toLowerCase().includes(pickerSearch.toLowerCase()))
                             .map((rep: any) => (
                               <button
                                 key={rep.id}
                                 type="button"
                                 onClick={() => handleSelectCentralReport(rep)}
                                 className="flex items-start gap-2.5 p-2.5 rounded-xl bg-slate-950/80 hover:bg-sky-900/40 border border-slate-800 hover:border-sky-500/50 transition-all text-left group cursor-pointer"
                               >
                                 <div className="p-2 rounded-lg bg-sky-500/10 text-sky-400 border border-sky-500/20 shrink-0 group-hover:bg-sky-500 group-hover:text-slate-950 transition-colors">
                                   {rep.type === 'APP' ? <FileText className="w-3.5 h-3.5" /> : <Database className="w-3.5 h-3.5" />}
                                 </div>
                                 <div className="min-w-0 flex-1">
                                   <div className="flex items-center justify-between">
                                     <span className="text-[10px] font-black text-sky-400 uppercase tracking-wider truncate">{rep.category || 'Relatório'}</span>
                                     <span className="text-[9px] font-semibold text-slate-500">{rep.type || 'BI'}</span>
                                   </div>
                                   <p className="text-xs font-bold text-white group-hover:text-sky-300 transition-colors truncate">{rep.name}</p>
                                   <p className="text-[10px] text-slate-400 truncate">{rep.publicUrl || 'URL Cadastrada'}</p>
                                 </div>
                               </button>
                             ))}
                         </div>
                       </motion.div>
                     )}
                   </AnimatePresence>
                 </div>

                 {/* Basic Fields */}
                 <div>
                   <label className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 block">Nome do Projeto</label>
                   <input 
                     type="text" 
                     className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-sm text-white focus:outline-none focus:border-sky-500 transition-colors"
                     value={editingProject.nome || ''}
                     onChange={e => setEditingProject({...editingProject, nome: e.target.value})}
                     placeholder="Ex: Dashboard Financeiro ou CRM de Vendas"
                   />
                 </div>

                 <div>
                   <label className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 block">Descrição</label>
                   <input 
                     type="text" 
                     className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-sm text-white focus:outline-none focus:border-sky-500 transition-colors"
                     value={editingProject.descricao || ''}
                     onChange={e => setEditingProject({...editingProject, descricao: e.target.value})}
                     placeholder="Ex: Receitas, despesas e fluxo de caixa consolidado"
                   />
                 </div>

                 {/* URL or Link Field with Preset Dropdown */}
                 <div>
                   <div className="flex items-center justify-between mb-2">
                     <label className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                       <LinkIcon className="w-3.5 h-3.5 text-sky-400" /> URL ou Link
                     </label>
                     <button
                       type="button"
                       onClick={() => setShowLinkPicker(!showLinkPicker)}
                       className="text-[11px] font-bold text-sky-400 hover:text-sky-300 flex items-center gap-1 cursor-pointer"
                     >
                       <LinkIcon className="w-3 h-3" /> Escolher Link Predefinido
                     </button>
                   </div>

                   <input 
                     type="text" 
                     className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-sm text-white focus:outline-none focus:border-sky-500 transition-colors font-mono"
                     value={editingProject.link || ''}
                     onChange={e => setEditingProject({...editingProject, link: e.target.value})}
                     placeholder="https://app.powerbi.com/view?r=... ou URL da aplicação"
                   />

                   {/* Link Selector Popover */}
                   <AnimatePresence>
                     {showLinkPicker && (
                       <motion.div
                         initial={{ opacity: 0, y: -5 }}
                         animate={{ opacity: 1, y: 0 }}
                         exit={{ opacity: 0, y: -5 }}
                         className="mt-2 p-3 rounded-2xl bg-slate-950 border border-sky-500/30 space-y-2 shadow-xl"
                       >
                         <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                           <span className="text-[10px] font-black text-sky-400 uppercase tracking-wider">Links Cadastrados no Sistema</span>
                           <button type="button" onClick={() => setShowLinkPicker(false)} className="text-slate-400 hover:text-white">
                             <X size={14} />
                           </button>
                         </div>
                         <div className="space-y-1 max-h-36 overflow-y-auto custom-scrollbar">
                           {DEFAULT_URLS.map((item, idx) => (
                             <button
                               key={idx}
                               type="button"
                               onClick={() => {
                                 setEditingProject({ ...editingProject, link: item.url, nome: editingProject.nome || item.name });
                                 setShowLinkPicker(false);
                               }}
                               className="w-full flex items-center justify-between p-2 rounded-xl bg-slate-900/60 hover:bg-sky-950/60 border border-slate-800/80 hover:border-sky-500/40 text-left transition-colors cursor-pointer group"
                             >
                               <span className="text-xs font-bold text-slate-200 group-hover:text-sky-300 truncate">{item.name}</span>
                               <ExternalLink className="w-3.5 h-3.5 text-slate-500 group-hover:text-sky-400 shrink-0 ml-2" />
                             </button>
                           ))}
                         </div>
                       </motion.div>
                     )}
                   </AnimatePresence>
                 </div>

                 {/* Pages (Power BI) Section */}
                 <div className="space-y-2">
                   <div className="flex flex-wrap items-center justify-between gap-2">
                     <div>
                       <label className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                         <Layers className="w-3.5 h-3.5 text-amber-400" /> Páginas Internas (Power BI) - Modo TV
                       </label>
                     </div>

                     <div className="flex items-center gap-1.5">
                       <button
                         type="button"
                         onClick={() => handleAddPresetPages('standard')}
                         className="px-2.5 py-1 rounded-lg bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 text-[10px] font-black uppercase tracking-wider transition-colors cursor-pointer flex items-center gap-1"
                         title="Inserir 2 páginas padrão de Power BI"
                       >
                         <Sparkles className="w-3 h-3 text-indigo-400" /> + 2 Padrão
                       </button>

                       <button
                         type="button"
                         onClick={() => handleAddPresetPages('extended')}
                         className="px-2.5 py-1 rounded-lg bg-sky-500/10 hover:bg-sky-500/20 text-sky-300 border border-sky-500/30 text-[10px] font-black uppercase tracking-wider transition-colors cursor-pointer flex items-center gap-1"
                         title="Inserir 4 páginas estendidas com Títulos e ReportSections"
                       >
                         <Layers className="w-3 h-3 text-sky-400" /> + 4 Completo
                       </button>
                     </div>
                   </div>

                   <p className="text-[11px] text-slate-400 font-medium">
                     Para painéis do Power BI, adicione cada página identificando o Título e o PageName (ex: <code className="bg-slate-800 px-1.5 py-0.5 rounded text-sky-400 font-mono">ReportSection...</code>).
                   </p>

                   <div className="space-y-2 pt-1">
                     {(editingProject.paginas || []).map((pagina: any, index: number) => {
                       const isString = typeof pagina === 'string';
                       const titulo = isString ? `Página ${index + 1}` : (pagina.titulo || '');
                       const pageName = isString ? '' : (pagina.pageName || '');
                       
                       return (
                        <div key={`pagina-${index}`} className="flex items-center gap-2">
                           <input 
                             type="text" 
                             className="w-1/3 bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-sky-500 transition-colors"
                             value={titulo}
                             onChange={e => {
                               const newPaginas = [...(editingProject.paginas || [])].map(p => typeof p === 'string' ? { titulo: '', pageName: '', url: p } : p);
                               newPaginas[index] = { ...newPaginas[index], titulo: e.target.value };
                               setEditingProject({...editingProject, paginas: newPaginas});
                             }}
                             placeholder="Título (ex: Regiões)"
                           />
                           <input 
                             type="text" 
                             className="flex-1 bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-sky-500 transition-colors font-mono"
                             value={pageName}
                             onChange={e => {
                               const newPaginas = [...(editingProject.paginas || [])].map(p => typeof p === 'string' ? { titulo: '', pageName: '', url: p } : p);
                               newPaginas[index] = { ...newPaginas[index], pageName: e.target.value };
                               setEditingProject({...editingProject, paginas: newPaginas});
                             }}
                             placeholder="PageName (ex: ReportSection...)"
                           />
                           <button 
                             type="button"
                             onClick={() => {
                               const newPaginas = [...(editingProject.paginas || [])];
                               newPaginas.splice(index, 1);
                               setEditingProject({...editingProject, paginas: newPaginas});
                             }}
                             className="bg-rose-500/10 text-rose-500 p-2.5 rounded-xl hover:bg-rose-500/20 transition-colors flex items-center justify-center shrink-0 cursor-pointer"
                             title="Remover Página"
                           >
                             <X size={16} />
                           </button>
                        </div>
                       );
                     })}

                     <button 
                       type="button"
                       onClick={() => {
                         const newPaginas = [...(editingProject.paginas || [])].map(p => typeof p === 'string' ? { titulo: '', pageName: '', url: p } : p);
                         newPaginas.push({ titulo: `Página ${newPaginas.length + 1}`, pageName: `ReportSection${newPaginas.length === 0 ? '' : newPaginas.length}` });
                         setEditingProject({...editingProject, paginas: newPaginas});
                       }}
                       className="w-full flex items-center justify-center gap-2 bg-slate-800/80 hover:bg-slate-700/80 text-slate-200 border border-slate-700/60 p-2.5 rounded-xl transition-colors text-xs font-bold cursor-pointer"
                     >
                       <Plus size={16} /> Adicionar Nova Página
                     </button>
                   </div>
                 </div>

                 {/* Type & Status */}
                 <div className="flex gap-4">
                   <div className="flex-1">
                     <label className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 block">Tipo</label>
                     <select 
                       className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-sky-500 transition-colors cursor-pointer"
                       value={editingProject.tipo || 'BI'}
                       onChange={e => setEditingProject({...editingProject, tipo: e.target.value})}
                     >
                       <option value="BI">BI (Power BI / Dashboard)</option>
                       <option value="App">App (Aplicação Web)</option>
                     </select>
                   </div>
                   <div className="flex-1">
                     <label className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 block">Status</label>
                     <select 
                       className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-sky-500 transition-colors cursor-pointer"
                       value={editingProject.status || 'ativo'}
                       onChange={e => setEditingProject({...editingProject, status: e.target.value})}
                     >
                       <option value="ativo">Ativo</option>
                       <option value="manutencao">Manutenção</option>
                       <option value="inativo">Inativo</option>
                     </select>
                   </div>
                 </div>
              </div>

              {/* Modal Footer */}
              <div className="p-6 border-t border-slate-800 bg-slate-950/60 flex items-center justify-between gap-3">
                 {!editingProject.isNew ? (
                   <button 
                    type="button"
                    onClick={() => handleDeleteProject(editingProject.id)}
                    className="px-5 py-2.5 rounded-xl font-bold text-xs bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 border border-rose-500/30 transition-colors cursor-pointer"
                   >
                     Excluir
                   </button>
                 ) : <div></div>}
                 <div className="flex gap-3">
                   <button 
                    type="button"
                    onClick={() => {
                      setEditingProject(null);
                      setShowReportPicker(false);
                      setShowLinkPicker(false);
                    }}
                    className="px-5 py-2.5 rounded-xl font-bold text-xs bg-slate-800 hover:bg-slate-700 text-white transition-colors cursor-pointer"
                   >
                     Cancelar
                   </button>
                   <button 
                    type="button"
                    onClick={() => handleSaveProject(editingProject)}
                    className="px-6 py-2.5 rounded-xl font-black text-xs bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white transition-all shadow-lg shadow-sky-500/20 flex items-center gap-2 cursor-pointer active:scale-95"
                   >
                     <Save size={16} />
                     Salvar Projeto
                   </button>
                 </div>
              </div>
           </div>
        </div>
      )}

      {isTVMode !== null && (
        <TVMode 
          projetos={projetos} 
          startProjectIndex={isTVMode} 
          roletaConfig={roletaConfig}
          onExit={() => setIsTVMode(null)} 
          onOpenConfig={() => {
            setIsTVMode(null);
            setShowRoletaConfig(true);
          }}
        />
      )}
    </>
  );
};

