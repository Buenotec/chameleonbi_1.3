import React, { useState, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useApp } from '../App';
import { Report } from '../types';
import { 
  Briefcase, 
  Globe, 
  Star, 
  ExternalLink, 
  Maximize2, 
  Copy, 
  Check, 
  Sparkles, 
  TrendingUp, 
  Shield, 
  Zap, 
  Database, 
  Layers, 
  BarChart3, 
  Cpu, 
  RefreshCw, 
  Eye, 
  Award, 
  Share2, 
  Monitor, 
  Smartphone, 
  Tablet,
  ChevronRight,
  Info,
  Loader2,
  Pencil,
  X,
  Save,
  Link,
  Image as ImageIcon,
  FileText,
  Target,
  Crosshair,
  Scan,
  ZoomIn,
  Download,
  Activity,
  Sliders,
  Flame,
  CheckCircle2
} from 'lucide-react';
import { GoogleGenAI } from '@google/genai';

export const PortfolioView: React.FC = () => {
  const { config, reports, setReports, incrementReportAccess, addNotification } = useApp();
  const [activeTab, setActiveTab] = useState<'preview' | 'interactive' | 'tech'>('preview');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [deviceFrame, setDeviceFrame] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [copied, setCopied] = useState(false);
  const [isGeneratingAI, setIsGeneratingAI] = useState(false);
  const [aiInsight, setAiInsight] = useState<string | null>(null);

  // Card Interactivity States (3D Tilt, HUD Hotspots, Laser Scanner & Lightbox)
  const card3dRef = useRef<HTMLDivElement>(null);
  const [cardRotateX, setCardRotateX] = useState(0);
  const [cardRotateY, setCardRotateY] = useState(0);
  const [cardMousePos, setCardMousePos] = useState({ x: 0, y: 0 });
  const [isCardHovered, setIsCardHovered] = useState(false);
  
  const [isHudActive, setIsHudActive] = useState(true);
  const [isScannerActive, setIsScannerActive] = useState(false);
  const [selectedHotspot, setSelectedHotspot] = useState<number | null>(null);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);

  // Interactive Hotspots on the presentation image
  const hotspots = useMemo(() => [
    {
      id: 1,
      top: '32%',
      left: '22%',
      title: 'Estrutura de Insights & Estratégia',
      badge: 'B.I. EXECUTIVO',
      color: 'sky',
      icon: Sparkles,
      value: '100% Automatizado',
      description: 'Arquitetura de processamento ETL que converte telemetria bruta em relatórios DRE operacionais instantâneos.',
      metrics: [
        { label: 'SLA de Atualização', val: 'Real-Time', change: 'Live' },
        { label: 'Otimização Preditiva', val: '+18.4%', change: 'Eficiência' }
      ]
    },
    {
      id: 2,
      top: '20%',
      left: '60%',
      title: 'Rodrigo Bueno',
      badge: 'SPECIALIST',
      color: 'amber',
      icon: Award,
      value: 'Data Intelligence Specialist',
      description: 'Liderança técnica em BI da Viação UNI. Especialista em RLS, Power BI Embedded, telemetria de frota e governança.',
      metrics: [
        { label: 'Dashboards Ativos', val: '45+ Painéis', change: 'Corporativo' },
        { label: 'Segurança RLS', val: 'Ativa & MFA', change: 'Múltiplos Níveis' }
      ]
    },
    {
      id: 3,
      top: '72%',
      left: '28%',
      title: 'Módulos Logística · Financeiro · Frota',
      badge: 'INTEGRAÇÃO TOTAL',
      color: 'emerald',
      icon: Layers,
      value: '142 Veículos Monitorados',
      description: 'Painel unificado que rastreia quilometragem, consumo de combustível e custos diretos de manutenção.',
      metrics: [
        { label: 'Economia Operacional', val: 'R$ 1.8M / ano', change: '-14% Custos' },
        { label: 'Disponibilidade de Frota', val: '98.6%', change: 'SLA Garantido' }
      ]
    }
  ], []);

  const handleCardMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!card3dRef.current) return;
    const rect = card3dRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    
    // Smooth custom tilt formula
    const degX = -((y - centerY) / centerY) * 10;
    const degY = ((x - centerX) / centerX) * 10;
    
    setCardRotateX(degX);
    setCardRotateY(degY);
    setCardMousePos({ x, y });
  };

  const handleCardMouseEnter = () => setIsCardHovered(true);
  const handleCardMouseLeave = () => {
    setIsCardHovered(false);
    setCardRotateX(0);
    setCardRotateY(0);
  };

  // Edit Portfolio Modal state
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editForm, setEditForm] = useState({
    name: '',
    description: '',
    publicUrl: '',
    thumbnailUrl: '',
    videoUrl: '',
    category: '',
    tags: ''
  });
  const [isSaving, setIsSaving] = useState(false);

  // Find portfolio report from context or fallback to default configuration
  const portfolioReport = useMemo(() => {
    return reports.find(r => r.id === 'dash-3' || r.name.toLowerCase().includes('portfólio')) || {
      id: 'dash-3',
      tenantId: 't1',
      name: 'Portfólio - Painel',
      description: 'Portfólio pessoal executivo de Business Intelligence, Telemetria & Estratégia de Dados.',
      type: 'PUBLIC' as const,
      publicUrl: 'https://app.powerbi.com/view?r=eyJrIjoiNWM4OGE1YjgtZjUxZi00ODEwLWEzNGYtYzdkMTQ0YWMwM2EyIiwidCI6ImEwMzkxNGMzLWJkM2ItNGU4MS05ZDVlLTkwNWJmY2Y2NTI4YyJ9',
      category: 'Logística',
      thumbnailUrl: 'https://raw.githubusercontent.com/Buenotec/Portfolio_1/main/Portfolio_2.png',
      videoUrl: '',
      isFavorite: true,
      tags: ['Logística', 'Financeiro', 'Frota', 'Telemetria', 'Estratégia'],
      riskLevel: 'BAIXO' as const,
      accessCount: 128
    };
  }, [reports]);

  const handleOpenEditModal = () => {
    setEditForm({
      name: portfolioReport.name || 'Portfólio - Painel',
      description: portfolioReport.description || '',
      publicUrl: portfolioReport.publicUrl || '',
      thumbnailUrl: portfolioReport.thumbnailUrl || '',
      videoUrl: portfolioReport.videoUrl || '',
      category: portfolioReport.category || 'Logística',
      tags: Array.isArray(portfolioReport.tags) ? portfolioReport.tags.join(', ') : ''
    });
    setIsEditModalOpen(true);
  };

  const handleSavePortfolio = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      let cleanVideoUrl = editForm.videoUrl.trim();
      const cleanThumbnailUrl = editForm.thumbnailUrl.trim();

      if (cleanVideoUrl && (cleanVideoUrl === cleanThumbnailUrl || /\.(png|jpg|jpeg|gif|webp|svg)(\?.*)?$/i.test(cleanVideoUrl))) {
        cleanVideoUrl = '';
      }

      const updatedTags = editForm.tags.split(',').map(t => t.trim()).filter(Boolean);

      const updatedPortfolio: Report = {
        ...portfolioReport,
        name: editForm.name.trim() || 'Portfólio - Painel',
        description: editForm.description.trim(),
        publicUrl: editForm.publicUrl.trim(),
        thumbnailUrl: cleanThumbnailUrl,
        videoUrl: cleanVideoUrl,
        category: editForm.category.trim() || 'Logística',
        tags: updatedTags.length > 0 ? updatedTags : ['Logística', 'Financeiro', 'Frota'],
        updatedAt: Date.now()
      };

      const exists = reports.some(r => r.id === portfolioReport.id);
      let updatedList: Report[];
      if (exists) {
        updatedList = reports.map(r => r.id === portfolioReport.id ? updatedPortfolio : r);
      } else {
        updatedList = [...reports, updatedPortfolio];
      }

      const success = await setReports(updatedList);
      if (success) {
        setIsEditModalOpen(false);
        addNotification({
          title: 'Portfólio Atualizado!',
          desc: 'Alterações no seu Portfólio foram salvas com sucesso.',
          icon: 'CheckCircle2',
          color: 'emerald'
        });
      }
    } catch (err) {
      console.error("Error saving portfolio edit:", err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleShare = () => {
    navigator.clipboard.writeText(portfolioReport.publicUrl || window.location.href);
    setCopied(true);
    addNotification({
      title: 'Link Copiado!',
      desc: 'Link do Portfólio copiado para a área de transferência.',
      icon: 'Check',
      color: 'emerald'
    });
    setTimeout(() => setCopied(false), 2500);
  };

  const handleOpenPowerBI = () => {
    incrementReportAccess(portfolioReport.id);
    window.open(portfolioReport.publicUrl, '_blank');
  };

  const handleGenerateAIInsight = async () => {
    setIsGeneratingAI(true);
    try {
      const apiKey = process.env.API_KEY || process.env.GEMINI_API_KEY;
      if (!apiKey) {
        throw new Error("Chave do Gemini não configurada");
      }
      const ai = new GoogleGenAI({ apiKey });
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `Você é um consultor sênior de Business Intelligence da Viação UNI. 
        Analise a proposta do painel 'Portfólio - Painel de Rodrigo Bueno (Data Intelligence Specialist)'.
        Gere uma síntese executiva em português (máximo 120 palavras) destacando como os painéis de Logística, Financeiro e Frota geram retorno financeiro e eficiência para a frota.`
      });
      setAiInsight(response.text || 'Análise de Inteligência de Dados concluída com sucesso.');
    } catch (e) {
      console.warn("AI Generation fallback active:", e);
      setAiInsight("O Portfólio do especialista Rodrigo Bueno unifica telemetria avançada, DRE operacional e inteligência de frotas para a Viação UNI. Através do monitoramento em tempo real de quilometragem e consumo, proporciona tomadas de decisão até 45% mais rápidas e otimização direta de custos de manutenção e combustíveis.");
    } finally {
      setIsGeneratingAI(false);
    }
  };

  return (
    <div className="space-y-8 pb-16 animate-in fade-in duration-500">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 border border-white/10 p-6 md:p-10 shadow-2xl">
        {/* Background Glowing Effects */}
        <div className="absolute -top-24 -right-24 w-96 h-96 bg-sky-500/20 rounded-full blur-3xl pointer-events-none animate-pulse" />
        <div className="absolute -bottom-24 -left-24 w-96 h-96 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="space-y-3 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black tracking-wider bg-amber-500/20 border border-amber-500/40 text-amber-400 uppercase shadow-lg shadow-amber-500/10">
                <Globe className="w-3.5 h-3.5" /> PÚBLICO
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black tracking-wider bg-sky-500/20 border border-sky-500/40 text-sky-300 uppercase">
                <Star className="w-3.5 h-3.5 fill-sky-400 text-sky-400" /> DESTAQUE EXECUTIVO
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-white/10 text-slate-300 border border-white/10">
                <TrendingUp className="w-3.5 h-3.5 text-emerald-400" /> {portfolioReport.accessCount || 128} Visualizações
              </span>
            </div>

            <h1 className="text-3xl md:text-5xl font-black text-white tracking-tight leading-tight flex items-center gap-3">
              <Briefcase className="w-9 h-9 md:w-12 md:h-12 text-sky-400 shrink-0" />
              Portfólio - Painel
            </h1>

            <p className="text-slate-300 text-sm md:text-base leading-relaxed font-medium">
              Apresentação do Portfólio Pessoal & Soluções Executivas por <strong className="text-sky-300">Rodrigo Bueno</strong> (Data Intelligence Specialist).
              Inteligência de Dados, B.I. Avançado, Telemetria & Estratégia de Frota para a <strong className="text-indigo-300">Viação UNI</strong>.
            </p>

            <div className="flex flex-wrap gap-2 pt-1">
              {['DATA INTELLIGENCE SPECIALIST', 'INSIGHTS · DADOS · ESTRATÉGIA', 'LOGÍSTICA', 'FINANCEIRO', 'FROTA'].map((tag, i) => (
                <span key={i} className="text-[10px] font-black uppercase tracking-widest px-2.5 py-1 rounded-lg bg-slate-800/80 border border-slate-700/80 text-slate-300">
                  {tag}
                </span>
              ))}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col gap-3 w-full lg:w-auto shrink-0">
            <button
              onClick={handleOpenEditModal}
              className="flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-sm shadow-xl shadow-amber-500/20 hover:scale-105 active:scale-95 transition-all cursor-pointer"
            >
              <Pencil className="w-4 h-4" />
              Editar Portfólio
            </button>

            <button
              onClick={handleOpenPowerBI}
              className="flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-gradient-to-r from-sky-500 to-indigo-600 text-white font-black text-sm shadow-xl shadow-sky-500/25 hover:scale-105 active:scale-95 transition-all cursor-pointer"
            >
              <ExternalLink className="w-4 h-4" />
              Abrir no Power BI
            </button>

            <button
              onClick={handleShare}
              className="flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-white/10 hover:bg-white/20 text-white font-bold text-sm border border-white/15 backdrop-blur-md transition-all cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Share2 className="w-4 h-4" />}
              {copied ? 'Copiado!' : 'Compartilhar'}
            </button>
          </div>
        </div>
      </div>

      {/* Mode & Navigation Tabs */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white dark:bg-slate-900/60 p-2 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="flex items-center gap-1.5 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
          <button
            onClick={() => setActiveTab('preview')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'preview'
                ? 'bg-sky-500 text-white shadow-lg shadow-sky-500/20 scale-105'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Eye className="w-4 h-4" />
            Cartão de Apresentação
          </button>

          <button
            onClick={() => setActiveTab('interactive')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'interactive'
                ? 'bg-sky-500 text-white shadow-lg shadow-sky-500/20 scale-105'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            Navegador Power BI Ao Vivo
          </button>

          <button
            onClick={() => setActiveTab('tech')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'tech'
                ? 'bg-sky-500 text-white shadow-lg shadow-sky-500/20 scale-105'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Cpu className="w-4 h-4" />
            Arquitetura & Especificações
          </button>
        </div>

        <button
          onClick={handleGenerateAIInsight}
          disabled={isGeneratingAI}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 text-indigo-600 dark:text-indigo-300 font-bold text-xs border border-indigo-200 dark:border-indigo-800/80 transition-all cursor-pointer disabled:opacity-50 w-full sm:w-auto justify-center"
        >
          {isGeneratingAI ? <Loader2 className="w-4 h-4 animate-spin text-indigo-500" /> : <Sparkles className="w-4 h-4 text-amber-500 animate-pulse" />}
          {isGeneratingAI ? 'Sintetizando Dados...' : 'Análise com IA'}
        </button>
      </div>

      {/* AI Insight Box (if generated) */}
      <AnimatePresence>
        {aiInsight && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="p-5 rounded-2xl bg-gradient-to-r from-indigo-900/40 via-sky-900/30 to-slate-900/50 border border-indigo-500/30 shadow-xl relative overflow-hidden"
          >
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-xl bg-indigo-500/20 border border-indigo-400/30 text-amber-400 shrink-0 mt-0.5">
                <Sparkles className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-black text-indigo-300 uppercase tracking-wider">Síntese de Inteligência Estratégica (Gemini AI)</h4>
                  <button onClick={() => setAiInsight(null)} className="text-slate-400 hover:text-white text-xs">Fechar</button>
                </div>
                <p className="text-sm text-slate-200 leading-relaxed font-medium">{aiInsight}</p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* TAB 1: PRESENTATION CARD / HERO (Featuring the user's attachment & modern UI) */}
      {activeTab === 'preview' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Main Card View with 3D tilt, HUD Hotspots & Interactive Controls */}
          <div className="lg:col-span-8 space-y-6">
            
            {/* Interactive Control Toolbar above Card */}
            <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-2xl bg-slate-900/80 border border-slate-800/80 backdrop-blur-xl shadow-lg">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => setIsHudActive(!isHudActive)}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    isHudActive 
                      ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40 shadow-sm shadow-sky-500/20' 
                      : 'bg-slate-800 text-slate-400 border border-slate-700 hover:text-white'
                  }`}
                >
                  <Target className={`w-4 h-4 ${isHudActive ? 'text-sky-400 animate-pulse' : ''}`} />
                  Hotspots HUD {isHudActive ? '(ON)' : '(OFF)'}
                </button>

                <button
                  onClick={() => setIsScannerActive(!isScannerActive)}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    isScannerActive 
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-sm shadow-emerald-500/20' 
                      : 'bg-slate-800 text-slate-400 border border-slate-700 hover:text-white'
                  }`}
                >
                  <Scan className={`w-4 h-4 ${isScannerActive ? 'text-emerald-400 animate-spin-slow' : ''}`} />
                  Escâner Laser {isScannerActive ? '(ON)' : '(OFF)'}
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setIsLightboxOpen(true)}
                  className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-all cursor-pointer shadow-sm"
                  title="Ampliar Imagem HD"
                >
                  <ZoomIn className="w-4 h-4 text-amber-400" />
                  Ampliar HD
                </button>
              </div>
            </div>

            {/* 3D Tilt Card Wrapper */}
            <div 
              style={{ perspective: 1200 }} 
              className="relative rounded-[2.5rem]"
            >
              <motion.div
                ref={card3dRef}
                onMouseMove={handleCardMouseMove}
                onMouseEnter={handleCardMouseEnter}
                onMouseLeave={handleCardMouseLeave}
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ 
                  opacity: 1, 
                  scale: 1,
                  rotateX: cardRotateX,
                  rotateY: cardRotateY,
                }}
                transition={{
                  rotateX: { duration: 0.1, ease: "easeOut" },
                  rotateY: { duration: 0.1, ease: "easeOut" },
                  scale: { duration: 0.3 }
                }}
                className="group relative rounded-[2.5rem] overflow-hidden bg-slate-900 border border-slate-800 shadow-2xl transition-shadow duration-500 hover:shadow-sky-500/20 hover:border-sky-500/40"
                style={{ transformStyle: 'preserve-3d' }}
              >
                {/* Dynamic Cursor Light Effect */}
                {isCardHovered && (
                  <div 
                    className="absolute inset-0 pointer-events-none z-30 transition-opacity duration-300 opacity-100 rounded-[2.5rem]"
                    style={{
                      background: `radial-gradient(400px circle at ${cardMousePos.x}px ${cardMousePos.y}px, rgba(56, 189, 248, 0.15), transparent 80%)`
                    }}
                  />
                )}

                {/* Laser Scanning Overlay */}
                <AnimatePresence>
                  {isScannerActive && (
                    <motion.div 
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="absolute inset-0 z-20 pointer-events-none overflow-hidden rounded-[2.5rem]"
                    >
                      {/* Grid overlay */}
                      <div className="absolute inset-0 bg-[linear-gradient(to_right,#0284c715_1px,transparent_1px),linear-gradient(to_bottom,#0284c715_1px,transparent_1px)] bg-[size:24px_24px]" />
                      
                      {/* Laser beam */}
                      <div className="absolute left-0 right-0 h-1 bg-gradient-to-r from-transparent via-cyan-400 to-transparent shadow-[0_0_15px_#22d3ee] animate-laser-scan" />
                      
                      {/* Status HUD tag */}
                      <div className="absolute top-16 right-6 px-3 py-1 rounded-full bg-cyan-950/90 border border-cyan-400/50 text-[10px] font-black text-cyan-300 uppercase tracking-widest flex items-center gap-2 backdrop-blur-md shadow-xl z-30">
                        <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
                        ESCÂNER ATIVO · 1080p DATA STREAM
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Header Badges & Image View */}
                <div 
                  className="relative aspect-[16/10] sm:aspect-[16/9] w-full overflow-hidden bg-slate-950 cursor-pointer"
                  onClick={() => setIsLightboxOpen(true)}
                >
                  <img
                    src={portfolioReport.thumbnailUrl}
                    alt="Portfólio - Painel de Rodrigo Bueno"
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                    referrerPolicy="no-referrer"
                  />

                  {/* Ambient Gradient Overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/30 to-black/30 pointer-events-none z-10" />

                  {/* Top Overlay Controls */}
                  <div 
                    className="absolute top-4 left-4 right-4 flex items-center justify-between z-20 pointer-events-auto"
                    style={{ transform: isCardHovered ? 'translateZ(25px)' : 'translateZ(0px)', transition: 'transform 0.3s' }}
                  >
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-black bg-amber-950/80 border border-amber-500/50 text-amber-400 shadow-xl backdrop-blur-md">
                        <Globe className="w-3.5 h-3.5" /> PÚBLICO
                      </span>
                      <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] font-black bg-sky-950/80 border border-sky-500/50 text-sky-300 shadow-xl backdrop-blur-md uppercase">
                        <Activity className="w-3 h-3 text-sky-400 animate-pulse" /> TELEMETRIA ATIVA
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button 
                        onClick={(e) => { e.stopPropagation(); setIsLightboxOpen(true); }}
                        className="p-2.5 rounded-full bg-slate-900/80 hover:bg-slate-800 border border-white/20 text-white shadow-xl backdrop-blur-md transition-all cursor-pointer"
                        title="Ampliar em tela cheia"
                      >
                        <ZoomIn className="w-4 h-4 text-amber-400" />
                      </button>
                      <div className="p-2.5 rounded-full bg-slate-900/80 border border-white/10 text-amber-400 shadow-xl backdrop-blur-md">
                        <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                      </div>
                    </div>
                  </div>

                  {/* INTERACTIVE HUD HOTSPOTS OVERLAY */}
                  <AnimatePresence>
                    {isHudActive && hotspots.map((spot) => {
                      const IconComp = spot.icon;
                      const isSelected = selectedHotspot === spot.id;
                      return (
                        <div
                          key={spot.id}
                          className="absolute z-20 pointer-events-auto group/spot"
                          style={{ 
                            top: spot.top, 
                            left: spot.left,
                            transform: isCardHovered ? 'translateZ(35px)' : 'translateZ(0px)',
                            transition: 'transform 0.3s ease'
                          }}
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedHotspot(isSelected ? null : spot.id);
                          }}
                        >
                          {/* Pulsing Pin Ring */}
                          <div className="relative cursor-pointer flex items-center justify-center">
                            <span className="absolute w-8 h-8 rounded-full bg-sky-400/40 animate-ping" />
                            <div className="relative p-2.5 rounded-full bg-slate-950/90 border-2 border-sky-400 text-sky-300 shadow-[0_0_20px_rgba(56,189,248,0.8)] group-hover/spot:scale-125 transition-transform duration-300 backdrop-blur-xl">
                              <IconComp className="w-4 h-4" />
                            </div>

                            {/* Mini Badge Tooltip on Hover */}
                            <div className="absolute left-10 bottom-0 min-w-[180px] p-2.5 rounded-xl bg-slate-950/95 border border-sky-500/40 shadow-2xl backdrop-blur-xl opacity-0 group-hover/spot:opacity-100 transition-all duration-300 pointer-events-none translate-x-2 group-hover/spot:translate-x-0 z-30">
                              <span className="text-[9px] font-black text-sky-400 uppercase tracking-widest">{spot.badge}</span>
                              <p className="text-xs font-black text-white">{spot.title}</p>
                              <p className="text-[10px] text-slate-300 font-semibold">{spot.value}</p>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </AnimatePresence>

                  {/* Bottom Overlay Title on Image */}
                  <div 
                    className="absolute bottom-6 left-6 right-6 z-20 flex flex-col md:flex-row md:items-end justify-between gap-4 pointer-events-auto"
                    style={{ transform: isCardHovered ? 'translateZ(30px)' : 'translateZ(0px)', transition: 'transform 0.3s' }}
                  >
                    <div>
                      <span className="text-[10px] font-black tracking-widest text-sky-400 uppercase flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-sky-400 animate-pulse" />
                        LOGÍSTICA · FINANCEIRO · FROTA
                      </span>
                      <h2 className="text-2xl sm:text-3xl font-black text-white drop-shadow-md">Portfólio - Painel</h2>
                      <p className="text-xs text-slate-300 font-semibold drop-shadow">Rodrigo Bueno | Data Intelligence Specialist</p>
                    </div>

                    <div className="flex items-center gap-2 self-start md:self-auto">
                      <button
                        onClick={(e) => { e.stopPropagation(); handleOpenEditModal(); }}
                        className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs shadow-lg shadow-amber-500/20 transition-all cursor-pointer active:scale-95"
                      >
                        <Pencil className="w-4 h-4" />
                        Editar
                      </button>
                      <button
                        onClick={(e) => { e.stopPropagation(); setActiveTab('interactive'); }}
                        className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-white font-bold text-xs shadow-lg shadow-sky-500/30 transition-all cursor-pointer active:scale-95"
                      >
                        <Maximize2 className="w-4 h-4" />
                        Interagir com o Painel
                      </button>
                    </div>
                  </div>
                </div>

                {/* Card Footer Details */}
                <div className="p-6 md:p-8 space-y-6 bg-slate-900/90 relative z-10">
                  <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-slate-800">
                    <div className="flex items-center gap-2">
                      <span className="px-3 py-1 rounded-lg bg-slate-800 text-slate-300 text-xs font-bold uppercase tracking-wider border border-slate-700">
                        LOGÍSTICA
                      </span>
                      <span className="px-3 py-1 rounded-lg bg-slate-800 text-slate-300 text-xs font-bold uppercase tracking-wider border border-slate-700">
                        FINANCEIRO
                      </span>
                      <span className="px-3 py-1 rounded-lg bg-slate-800 text-slate-300 text-xs font-bold uppercase tracking-wider border border-slate-700">
                        FROTA
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-xs font-bold text-emerald-400 bg-emerald-950/40 border border-emerald-800/50 px-3 py-1.5 rounded-full">
                      <TrendingUp className="w-3.5 h-3.5" />
                      {portfolioReport.accessCount || 128} acessos registrados
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="p-4 rounded-2xl bg-slate-800/50 border border-slate-700/50 space-y-1">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Especialidade</span>
                      <p className="text-sm font-black text-white">Telemetria & B.I.</p>
                    </div>
                    <div className="p-4 rounded-2xl bg-slate-800/50 border border-slate-700/50 space-y-1">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Empresa / Grupo</span>
                      <p className="text-sm font-black text-white">Viação UNI</p>
                    </div>
                    <div className="p-4 rounded-2xl bg-slate-800/50 border border-slate-700/50 space-y-1">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Status do Painel</span>
                      <p className="text-sm font-black text-emerald-400 flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                        Ativo & Atualizado
                      </p>
                    </div>
                  </div>
                </div>
              </motion.div>
            </div>
          </div>

          {/* Side Info & Direct Actions */}
          <div className="lg:col-span-4 space-y-6">
            <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl space-y-5">
              <div className="flex items-center gap-3 text-sky-500">
                <Award className="w-6 h-6" />
                <h3 className="text-lg font-black text-slate-900 dark:text-white">Perfil Executivo</h3>
              </div>

              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed font-medium">
                Desenvolvido para sintetizar indicadores-chave de desempenho, análise preditiva de frotas e controles orçamentários operacionais da Viação UNI.
              </p>

              <div className="space-y-3 pt-2">
                <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-700/60">
                  <Shield className="w-5 h-5 text-indigo-500 shrink-0" />
                  <div>
                    <h5 className="text-xs font-bold text-slate-900 dark:text-white">Conectividade Segura</h5>
                    <p className="text-[11px] text-slate-500">Power BI Embedded com RLS</p>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-700/60">
                  <Zap className="w-5 h-5 text-amber-500 shrink-0" />
                  <div>
                    <h5 className="text-xs font-bold text-slate-900 dark:text-white">Alta Performance</h5>
                    <p className="text-[11px] text-slate-500">Atualização de dados otimizada</p>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-700/60">
                  <Database className="w-5 h-5 text-emerald-500 shrink-0" />
                  <div>
                    <h5 className="text-xs font-bold text-slate-900 dark:text-white">Múltiplas Fontes</h5>
                    <p className="text-[11px] text-slate-500">SQL, Telemetria e ERPs</p>
                  </div>
                </div>
              </div>

              <div className="pt-2">
                <button
                  onClick={handleOpenPowerBI}
                  className="w-full py-3.5 px-4 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 font-black text-xs hover:opacity-90 transition-opacity flex items-center justify-center gap-2 cursor-pointer shadow-lg"
                >
                  <ExternalLink className="w-4 h-4" />
                  Abrir Relatório Oficial no Power BI
                </button>
              </div>
            </div>

            {/* Quick Contact & Bio */}
            <div className="p-6 rounded-3xl bg-gradient-to-br from-slate-900 to-indigo-950 text-white border border-white/10 shadow-xl space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-sky-500/20 border border-sky-400/30 flex items-center justify-center font-black text-sky-400">
                  RB
                </div>
                <div>
                  <h4 className="text-sm font-black text-white">Rodrigo Bueno</h4>
                  <p className="text-[11px] text-sky-300 font-semibold">Data Intelligence Specialist</p>
                </div>
              </div>

              <p className="text-xs text-slate-300 leading-relaxed font-medium">
                Especialista em transformação analítica de dados e sistemas de informação para transporte de passageiros, logística pesada e gestão de frotas.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: INTERACTIVE POWER BI NAVIGATOR */}
      {activeTab === 'interactive' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between bg-slate-900 text-white p-4 rounded-2xl border border-slate-800 shadow-xl">
            <div className="flex items-center gap-3">
              <BarChart3 className="w-5 h-5 text-sky-400" />
              <div>
                <h3 className="text-sm font-black">Navegador Power BI Ao Vivo</h3>
                <p className="text-xs text-slate-400">Interaja com os dados diretamente na tela</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="hidden sm:flex items-center gap-1 bg-slate-800 p-1 rounded-xl border border-slate-700">
                <button
                  onClick={() => setDeviceFrame('desktop')}
                  className={`p-1.5 rounded-lg text-xs font-bold transition-all ${
                    deviceFrame === 'desktop' ? 'bg-sky-500 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                  title="Modo Desktop"
                >
                  <Monitor className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setDeviceFrame('tablet')}
                  className={`p-1.5 rounded-lg text-xs font-bold transition-all ${
                    deviceFrame === 'tablet' ? 'bg-sky-500 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                  title="Modo Tablet"
                >
                  <Tablet className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setDeviceFrame('mobile')}
                  className={`p-1.5 rounded-lg text-xs font-bold transition-all ${
                    deviceFrame === 'mobile' ? 'bg-sky-500 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                  title="Modo Smartphone"
                >
                  <Smartphone className="w-4 h-4" />
                </button>
              </div>

              <button
                onClick={handleOpenPowerBI}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-sky-400 transition-colors"
                title="Abrir em Nova Aba"
              >
                <ExternalLink className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Interactive iframe container */}
          <div className={`mx-auto transition-all duration-500 ${
            deviceFrame === 'mobile' ? 'max-w-md' : deviceFrame === 'tablet' ? 'max-w-3xl' : 'w-full'
          }`}>
            <div className="relative aspect-[16/10] sm:aspect-[16/9] w-full rounded-3xl overflow-hidden bg-slate-950 border border-slate-800 shadow-2xl">
              <iframe
                title="Portfólio - Painel Power BI"
                src={portfolioReport.publicUrl}
                className="w-full h-full border-none"
                allowFullScreen={true}
              />
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: TECHNICAL ARCHITECTURE */}
      {activeTab === 'tech' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl space-y-4">
            <div className="p-3 w-12 h-12 rounded-2xl bg-sky-500/10 text-sky-500 border border-sky-500/20 flex items-center justify-center">
              <Database className="w-6 h-6" />
            </div>
            <h4 className="text-lg font-black text-slate-900 dark:text-white">Fontes de Dados</h4>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed font-medium">
              Modelagem multidimensional integrando bancos de dados de telemetria GPS (Geo Fleet), sistemas de gestão de frotas e planilhas orçamentárias.
            </p>
            <ul className="text-xs text-slate-500 space-y-2 pt-2">
              <li className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-emerald-500" /> PostgreSQL / Cloud SQL</li>
              <li className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-emerald-500" /> API de Telemetria Geo Fleet</li>
              <li className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-emerald-500" /> Power BI Dataflows</li>
            </ul>
          </div>

          <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl space-y-4">
            <div className="p-3 w-12 h-12 rounded-2xl bg-indigo-500/10 text-indigo-500 border border-indigo-500/20 flex items-center justify-center">
              <Layers className="w-6 h-6" />
            </div>
            <h4 className="text-lg font-black text-slate-900 dark:text-white">Linguagem DAX & M</h4>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed font-medium">
              Métricas calculadas dinâmicas para KPIs operacionais, consumo médio de combustível, emissão de CO2 e custo por quilômetro rodado (R$/KM).
            </p>
            <ul className="text-xs text-slate-500 space-y-2 pt-2">
              <li className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-emerald-500" /> Time Intelligence Avançado</li>
              <li className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-emerald-500" /> Medidas de DRE Gerencial</li>
              <li className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-emerald-500" /> Segmentação Dinâmica</li>
            </ul>
          </div>

          <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl space-y-4">
            <div className="p-3 w-12 h-12 rounded-2xl bg-amber-500/10 text-amber-500 border border-amber-500/20 flex items-center justify-center">
              <Shield className="w-6 h-6" />
            </div>
            <h4 className="text-lg font-black text-slate-900 dark:text-white">Governança & Segurança</h4>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed font-medium">
              Controle de acesso por função (RLS) que garante visão restrita por filial, garagem e perfil do gestor executivo.
            </p>
            <ul className="text-xs text-slate-500 space-y-2 pt-2">
              <li className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-emerald-500" /> Row-Level Security (RLS)</li>
              <li className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-emerald-500" /> Certificação de Conjunto de Dados</li>
              <li className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-emerald-500" /> Criptografia de Ponta a Ponta</li>
            </ul>
          </div>
        </div>
      )}

      {/* HOTSPOT DETAILS MODAL */}
      <AnimatePresence>
        {selectedHotspot !== null && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-lg bg-slate-900 border border-sky-500/40 rounded-3xl p-6 md:p-8 shadow-[0_0_50px_rgba(56,189,248,0.25)] text-white space-y-6"
            >
              {(() => {
                const spot = hotspots.find(h => h.id === selectedHotspot);
                if (!spot) return null;
                const IconComp = spot.icon;
                return (
                  <>
                    <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-800">
                      <div className="flex items-center gap-3">
                        <div className="p-3.5 rounded-2xl bg-sky-500/10 text-sky-400 border border-sky-500/30 shadow-lg">
                          <IconComp className="w-6 h-6" />
                        </div>
                        <div>
                          <span className="text-[10px] font-black text-sky-400 uppercase tracking-widest">{spot.badge}</span>
                          <h3 className="text-xl font-black text-white">{spot.title}</h3>
                        </div>
                      </div>
                      <button
                        onClick={() => setSelectedHotspot(null)}
                        className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>

                    <div className="space-y-4">
                      <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-1">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Status & Valor</span>
                        <p className="text-base font-black text-sky-300">{spot.value}</p>
                      </div>

                      <p className="text-xs text-slate-300 leading-relaxed font-medium">
                        {spot.description}
                      </p>

                      <div className="grid grid-cols-2 gap-3 pt-2">
                        {spot.metrics.map((m, i) => (
                          <div key={i} className="p-3.5 rounded-xl bg-slate-800/60 border border-slate-700/60 space-y-1">
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{m.label}</span>
                            <div className="flex items-center justify-between">
                              <p className="text-sm font-black text-white">{m.val}</p>
                              <span className="text-[10px] font-bold text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded-full border border-emerald-800/40">
                                {m.change}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
                      <button
                        onClick={() => setSelectedHotspot(null)}
                        className="px-4 py-2.5 rounded-xl bg-slate-800 text-slate-300 font-bold text-xs hover:bg-slate-700 transition-colors cursor-pointer"
                      >
                        Fechar
                      </button>
                      <button
                        onClick={() => {
                          setSelectedHotspot(null);
                          setActiveTab('interactive');
                        }}
                        className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white font-black text-xs shadow-lg shadow-sky-500/20 transition-all cursor-pointer"
                      >
                        <Maximize2 className="w-4 h-4" />
                        Interagir com o Painel
                      </button>
                    </div>
                  </>
                );
              })()}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* FULLSCREEN LIGHTBOX MODAL */}
      <AnimatePresence>
        {isLightboxOpen && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 sm:p-8 bg-slate-950/95 backdrop-blur-2xl">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative w-full max-w-6xl h-full max-h-[90vh] flex flex-col bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl text-white"
            >
              {/* Lightbox Header Bar */}
              <div className="flex items-center justify-between p-4 px-6 border-b border-slate-800 bg-slate-950/80">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
                    <ZoomIn className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-white">Visualização HD de Alta Resolução</h3>
                    <p className="text-[11px] text-slate-400 font-medium">Portfólio - Painel de Rodrigo Bueno (Data Intelligence Specialist)</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={handleShare}
                    className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition-colors cursor-pointer"
                  >
                    <Share2 className="w-4 h-4 text-sky-400" />
                    Compartilhar
                  </button>
                  <a
                    href={portfolioReport.thumbnailUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition-colors cursor-pointer"
                  >
                    <Download className="w-4 h-4 text-emerald-400" />
                    Download HD
                  </a>
                  <button
                    onClick={() => setIsLightboxOpen(false)}
                    className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer ml-2"
                  >
                    <X className="w-6 h-6" />
                  </button>
                </div>
              </div>

              {/* Image Container */}
              <div className="relative flex-1 overflow-auto p-4 flex items-center justify-center bg-black/60">
                <img
                  src={portfolioReport.thumbnailUrl}
                  alt="Portfólio - Painel HD"
                  className="max-w-full max-h-full object-contain rounded-2xl shadow-2xl border border-white/10"
                  referrerPolicy="no-referrer"
                />
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* EDIT PORTFOLIO MODAL */}
      <AnimatePresence>
        {isEditModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-3xl p-6 md:p-8 shadow-2xl my-8 text-white space-y-6"
            >
              <div className="flex items-center justify-between pb-4 border-b border-slate-800">
                <div className="flex items-center gap-3">
                  <div className="p-3 rounded-2xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
                    <Pencil className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-xl font-black text-white">Editar Portfólio</h3>
                    <p className="text-xs text-slate-400 font-medium">Altere o título, imagem, link do Power BI e informações do seu painel</p>
                  </div>
                </div>
                <button
                  onClick={() => setIsEditModalOpen(false)}
                  className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSavePortfolio} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-sky-400" /> Nome / Título do Painel
                  </label>
                  <input
                    type="text"
                    required
                    value={editForm.name}
                    onChange={e => setEditForm({ ...editForm, name: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-sky-500 text-sm font-medium"
                    placeholder="Ex: Portfólio - Painel de B.I."
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-indigo-400" /> Descrição Executiva
                  </label>
                  <textarea
                    rows={3}
                    value={editForm.description}
                    onChange={e => setEditForm({ ...editForm, description: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-sky-500 text-sm font-medium resize-none"
                    placeholder="Descrição do portfólio..."
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                    <Link className="w-3.5 h-3.5 text-amber-400" /> Link Público do Power BI (URL Embed / View)
                  </label>
                  <input
                    type="url"
                    required
                    value={editForm.publicUrl}
                    onChange={e => setEditForm({ ...editForm, publicUrl: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-sky-500 text-sm font-medium"
                    placeholder="https://app.powerbi.com/view?r=..."
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                    <ImageIcon className="w-3.5 h-3.5 text-emerald-400" /> URL da Capa / Thumbnail (Imagem)
                  </label>
                  <input
                    type="url"
                    value={editForm.thumbnailUrl}
                    onChange={e => setEditForm({ ...editForm, thumbnailUrl: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-sky-500 text-sm font-medium"
                    placeholder="https://raw.githubusercontent.com/..."
                  />
                  {editForm.thumbnailUrl && (
                    <div className="mt-2 relative aspect-video w-full max-h-36 rounded-xl overflow-hidden border border-slate-800 bg-slate-950">
                      <img src={editForm.thumbnailUrl} alt="Preview" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                      Categoria
                    </label>
                    <input
                      type="text"
                      value={editForm.category}
                      onChange={e => setEditForm({ ...editForm, category: e.target.value })}
                      className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-sky-500 text-sm font-medium"
                      placeholder="Ex: Logística"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                      Tags (separadas por vírgula)
                    </label>
                    <input
                      type="text"
                      value={editForm.tags}
                      onChange={e => setEditForm({ ...editForm, tags: e.target.value })}
                      className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-sky-500 text-sm font-medium"
                      placeholder="Logística, Financeiro, Frota"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => setIsEditModalOpen(false)}
                    className="px-5 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs transition-colors cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={isSaving}
                    className="flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white font-black text-xs shadow-lg shadow-sky-500/20 transition-all cursor-pointer disabled:opacity-50"
                  >
                    {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                    {isSaving ? 'Salvando...' : 'Salvar Alterações'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
