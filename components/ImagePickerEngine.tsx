import React, { useState, useMemo } from 'react';
import { 
  Search, 
  Sparkles, 
  Download, 
  Upload, 
  Link as LinkIcon, 
  Image as ImageIcon, 
  Check, 
  RefreshCw, 
  Copy, 
  ExternalLink, 
  Eye, 
  Layers, 
  Tag, 
  Filter, 
  SlidersHorizontal,
  X,
  Loader2,
  CheckCircle2,
  AlertCircle,
  FolderHeart,
  Palette
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  normalizeImageUrl, 
  generateExecutiveCoverSvg, 
  getFallbackCover, 
  CURATED_PRESETS_ENHANCED 
} from '../utils/imageUtils';

// High quality curated presets with 100% reliable CDNs and SVG fallbacks
export const CURATED_PRESETS = CURATED_PRESETS_ENHANCED;
export { normalizeImageUrl, generateExecutiveCoverSvg, getFallbackCover };

// Portuguese keywords dictionary to translate and enhance Unsplash & Pollinations AI queries
const TOPIC_TRANSLATIONS: Record<string, { en: string; searchTerms: string[]; prompt: string }> = {
  multa: {
    en: 'traffic fine speed camera highway police enforcement car violation',
    searchTerms: ['speed camera', 'traffic violation', 'highway police', 'traffic enforcement', 'digital speed camera', 'modern car dashboard'],
    prompt: 'A modern traffic violation and speeding fine management dashboard system, digital speed camera with illuminated highway, high tech telemetry data, cinematic lighting 4k'
  },
  'multa moderna': {
    en: 'modern traffic camera highway vehicle fine enforcement fleet',
    searchTerms: ['traffic camera', 'highway speed enforcement', 'modern vehicle telemetry', 'license plate recognition camera', 'digital fleet violation'],
    prompt: 'Ultra-modern digital traffic fine and fleet violation analytics monitor, vehicle radar and speed enforcement camera on illuminated highway, dark glassmorphism dashboard UI'
  },
  frota: {
    en: 'fleet management logistics vehicles transport trucks bus',
    searchTerms: ['fleet management', 'commercial vehicles', 'fleet vehicles', 'truck logistics', 'bus transport'],
    prompt: 'Futuristic fleet management and vehicle tracking dashboard with GPS map, modern transit buses and commercial fleet'
  },
  onibus: {
    en: 'modern passenger bus transit transportation coach',
    searchTerms: ['passenger bus', 'city bus', 'public transit', 'bus coach'],
    prompt: 'Modern public transit and luxury bus coach fleet on modern highway, telematics analytics overlay, clean corporate aesthetic'
  },
  vendas: {
    en: 'sales growth revenue business analytics charts',
    searchTerms: ['sales analytics', 'business growth chart', 'revenue dashboard', 'sales performance'],
    prompt: 'High-tech corporate sales dashboard with 3D glowing growth bar charts, financial analytics, modern executive dark theme'
  },
  financeiro: {
    en: 'financial balance corporate finance money revenue spreadsheet',
    searchTerms: ['financial analytics', 'corporate finance', 'stock market display', 'accounting balance'],
    prompt: 'Modern corporate finance and DRE balance dashboard, digital currency graphs, executive financial analytics'
  },
  operacional: {
    en: 'industrial operations logistics warehouse telemetry automation',
    searchTerms: ['warehouse logistics', 'industrial operations', 'control room telemetry', 'automated warehouse'],
    prompt: 'Modern logistics operation control room with big video wall screens, fleet telematics, industrial monitoring system'
  },
  rh: {
    en: 'human resources teamwork corporate meeting employees talent',
    searchTerms: ['team collaboration', 'corporate human resources', 'diverse corporate team', 'recruitment analytics'],
    prompt: 'Modern human resources and talent analytics dashboard, diverse business leadership team, futuristic minimalist aesthetic'
  },
  gps: {
    en: 'gps satellite tracking map fleet navigation telemetry',
    searchTerms: ['gps navigation map', 'satellite tracking', 'fleet telematics', 'geographic information system'],
    prompt: 'Holographic GPS satellite fleet tracking map with vehicle location nodes, modern glowing route telemetry'
  },
  combustivel: {
    en: 'fuel tank diesel consumption energy analytics petrol',
    searchTerms: ['fuel pump diesel', 'energy consumption analytics', 'fleet fuel management', 'transport fuel'],
    prompt: 'Fleet fuel consumption and kilometer efficiency dashboard, diesel telemetry indicators, high contrast dark theme'
  }
};

const SEARCH_QUICK_TAGS = [
  'Multa Moderna',
  'Frota & Veículos',
  'Dashboard Power BI',
  'Financeiro & DRE',
  'Logística & Cargas',
  'Telemetria GPS',
  'RH & Pessoas',
  'Combustível & KM',
  'Controle Operacional',
  'Tecnologia & Dados'
];

const AI_STYLES = [
  { id: 'dark_glass', label: 'Dark Glassmorphism (Executivo)', desc: 'Fundos escuros, efeitos de vidro e luzes neon ciano/indigo' },
  { id: 'corporate_3d', label: '3D Holográfico & Gráficos', desc: 'Elementos 3D de dados, relatórios e KPIs volumétricos' },
  { id: 'photo_real', label: 'Fotografia Realista HD', desc: 'Cenas reais de tráfego, frotas, escritórios e salas de controle' },
  { id: 'cyber_tech', label: 'Cyber Tech & IA Futurista', desc: 'Redes neurais, circuitos, radares digitais e linhas luminosas' },
  { id: 'clean_minimal', label: 'Minimalista & Clean', desc: 'Design plano e elegante com alto contraste e cores sóbrias' }
];

interface ImagePickerEngineProps {
  currentUrl: string;
  reportName?: string;
  reportCategory?: string;
  onSelect: (url: string) => void;
  onClose?: () => void;
  primaryColor?: string;
}

export const ImagePickerEngine: React.FC<ImagePickerEngineProps> = ({
  currentUrl,
  reportName = '',
  reportCategory = '',
  onSelect,
  onClose,
  primaryColor = '#0284c7'
}) => {
  const [activeTab, setActiveTab] = useState<'search' | 'ai' | 'presets' | 'upload' | 'url'>('search');
  const [searchQuery, setSearchQuery] = useState(reportName || 'multa moderna');
  const [isSearching, setIsSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<{ title: string; url: string; category: string }[]>([]);
  const [hasSearched, setHasSearched] = useState(false);

  // AI Generation state
  const [aiPrompt, setAiPrompt] = useState(reportName ? `Dashboard moderno de ${reportName}` : 'Dashboard moderno de gestão de multas e frota de veículos');
  const [aiStyle, setAiStyle] = useState('dark_glass');
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);
  const [aiGeneratedImages, setAiGeneratedImages] = useState<string[]>([]);

  // Presets filtering
  const [selectedPresetCategory, setSelectedPresetCategory] = useState('Todos');
  const [presetSearch, setPresetSearch] = useState('');

  // Custom Direct URL input
  const [customInputUrl, setCustomInputUrl] = useState(currentUrl || '');
  const [customUrlError, setCustomUrlError] = useState(false);
  const [isTestingUrl, setIsTestingUrl] = useState(false);

  // Copied & Download status toast
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Helper to trigger direct file download to user's computer
  const handleDownloadImage = async (url: string, filename = 'capa-relatorio.jpg') => {
    try {
      showToast('Iniciando download da imagem...');
      
      // If it's a data URL, download directly via link
      if (url.startsWith('data:')) {
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        showToast('Download concluído com sucesso!');
        return;
      }

      // If remote image, fetch as blob and trigger download
      const response = await fetch(url, { mode: 'cors' });
      if (!response.ok) throw new Error('Não foi possível carregar o arquivo binário');
      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = filename.endsWith('.jpg') || filename.endsWith('.png') ? filename : `${filename}.jpg`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(blobUrl);
      showToast('Imagem baixada para o seu computador!');
    } catch (e) {
      // Fallback: open in new tab for direct right-click save
      const win = window.open(url, '_blank');
      if (win) {
        showToast('Imagem aberta em nova guia para salvar!');
      } else {
        showToast('Clique com o botão direito para salvar a imagem.');
      }
    }
  };

  // Execute Search with intelligent query mapping
  const executeSearch = (queryText: string) => {
    const q = queryText.trim().toLowerCase();
    if (!q) return;

    setIsSearching(true);
    setHasSearched(true);

    setTimeout(() => {
      let results: { title: string; url: string; category: string }[] = [];

      // 1. Check curated presets for matching keywords
      const matchedPresets = CURATED_PRESETS.filter(p => 
        p.title.toLowerCase().includes(q) || 
        p.tags.some(t => t.toLowerCase().includes(q) || q.includes(t.toLowerCase())) ||
        p.category.toLowerCase().includes(q)
      );

      results.push(...matchedPresets.map(p => ({ title: p.title, url: p.url, category: p.category })));

      // 2. Generate high-quality Unsplash real image URLs based on translated concepts
      let englishKeywords = 'business dashboard modern analytics traffic vehicle';
      
      // Match against topic translation dictionary
      for (const [key, val] of Object.entries(TOPIC_TRANSLATIONS)) {
        if (q.includes(key) || key.includes(q)) {
          englishKeywords = val.en;
          break;
        }
      }

      if (!englishKeywords || englishKeywords === 'business dashboard modern analytics traffic vehicle') {
        englishKeywords = encodeURIComponent(q.replace(/\s+/g, ','));
      }

      // Pre-crafted high-resolution Unsplash photo IDs for domain searches
      const UNSPLASH_RELEVANT_IDS = [
        'photo-1542282088-72c9c27ed0cd',
        'photo-1506521781263-d8422e82f27a',
        'photo-1503376780353-7e6692767b70',
        'photo-1551288049-bbbda536339a',
        'photo-1460925895917-afdab827c52f',
        'photo-1518709268805-4e9042af9f23',
        'photo-1611974789855-9c2a0a7236a3',
        'photo-1586528116311-ad8dd3c8310d',
        'photo-1522071820081-009f0129c71c',
        'photo-1504868584819-f8e8b4b6d7e3',
        'photo-1601584115197-04ecc0da31d7',
        'photo-1559526324-4b87b5e36e44'
      ];

      // Add guaranteed working Unsplash high-res options
      UNSPLASH_RELEVANT_IDS.forEach((id, idx) => {
        const url = `https://images.unsplash.com/${id}?auto=format&fit=crop&q=80&w=1000`;
        if (!results.some(r => r.url === url)) {
          results.push({
            title: `Capa Profissional ${idx + 1} - ${queryText}`,
            url,
            category: 'Web HD'
          });
        }
      });

      // 3. Add dynamic high-speed Pollinations AI rendered preview if keyword is specific
      const cleanPrompt = encodeURIComponent(`high quality professional 4k executive dashboard cover image for ${queryText}, cinematic studio lighting, dark glassmorphism, 16:9 ratio`);
      const dynamicAiUrl = `https://image.pollinations.ai/prompt/${cleanPrompt}?width=1000&height=562&nologo=true&seed=${Math.floor(Math.random() * 99999)}`;
      
      results.unshift({
        title: `✨ Capa Gerada com IA Especial para: "${queryText}"`,
        url: dynamicAiUrl,
        category: 'IA Exclusiva'
      });

      setSearchResults(results);
      setIsSearching(false);
    }, 350);
  };

  // Generate with AI
  const handleGenerateAiCover = () => {
    if (!aiPrompt.trim()) return;
    setIsGeneratingAi(true);

    const styleObj = AI_STYLES.find(s => s.id === aiStyle);
    const styleDesc = styleObj ? styleObj.desc : 'dark glassmorphism, high tech';
    
    // Construct rich prompt
    const richPrompt = encodeURIComponent(`photorealistic 4k wide wallpaper for a corporate executive dashboard: ${aiPrompt}, style: ${styleDesc}, vibrant glowing accents, ultra detailed, award winning 3d render, 16:9 aspect ratio`);
    
    const seed1 = Math.floor(Math.random() * 100000);
    const seed2 = Math.floor(Math.random() * 100000) + 1;
    const seed3 = Math.floor(Math.random() * 100000) + 2;

    const img1 = `https://image.pollinations.ai/prompt/${richPrompt}?width=1200&height=675&nologo=true&seed=${seed1}`;
    const img2 = `https://image.pollinations.ai/prompt/${richPrompt}%20cyberpunk%20lighting?width=1200&height=675&nologo=true&seed=${seed2}`;
    const img3 = `https://image.pollinations.ai/prompt/${richPrompt}%20modern%20clean%20minimalist?width=1200&height=675&nologo=true&seed=${seed3}`;

    setTimeout(() => {
      setAiGeneratedImages([img1, img2, img3]);
      setIsGeneratingAi(false);
      showToast('3 novas capas exclusivas foram geradas!');
    }, 1200);
  };

  // Filter Presets
  const filteredPresets = useMemo(() => {
    return CURATED_PRESETS.filter(item => {
      const matchCat = selectedPresetCategory === 'Todos' || item.category === selectedPresetCategory;
      const matchSearch = !presetSearch.trim() || 
        item.title.toLowerCase().includes(presetSearch.toLowerCase()) || 
        item.tags.some(t => t.toLowerCase().includes(presetSearch.toLowerCase()));
      return matchCat && matchSearch;
    });
  }, [selectedPresetCategory, presetSearch]);

  // Categories list
  const presetCategories = ['Todos', 'Frota & Multas', 'Dashboards & BI', 'Financeiro & Vendas', 'Operacional & Logística', 'RH & Governança'];

  // Handle local file upload
  const handleLocalUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 8 * 1024 * 1024) {
      showToast('Arquivo muito grande! Máximo 8MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;
        const MAX_WIDTH = 1280;
        const MAX_HEIGHT = 720;

        if (width > height) {
          if (width > MAX_WIDTH) {
            height = Math.round((height * MAX_WIDTH) / width);
            width = MAX_WIDTH;
          }
        } else {
          if (height > MAX_HEIGHT) {
            width = Math.round((width * MAX_HEIGHT) / height);
            height = MAX_HEIGHT;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, width, height);

        const compressedBase64 = canvas.toDataURL('image/jpeg', 0.85);
        onSelect(compressedBase64);
        showToast('Imagem carregada e aplicada com sucesso!');
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="w-full bg-slate-900 text-slate-100 rounded-3xl border border-slate-700/80 shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
      {/* Header Bar */}
      <div className="p-5 bg-slate-950/90 border-b border-slate-800 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl flex items-center justify-center shadow-lg bg-gradient-to-tr from-sky-500 to-indigo-600">
            <Sparkles className="w-5 h-5 text-white animate-pulse" />
          </div>
          <div>
            <h3 className="font-black text-base text-white flex items-center gap-2">
              Central de Capas & Imagens HD
              <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                IA & Web 4K
              </span>
            </h3>
            <p className="text-xs text-slate-400">
              Busque imagens de alta resolução, gere capas profissionais com IA ou baixe para o seu computador.
            </p>
          </div>
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors cursor-pointer"
            title="Fechar"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Navigation Tabs */}
      <div className="flex bg-slate-950/60 p-2 gap-1.5 border-b border-slate-800/80 overflow-x-auto custom-scrollbar">
        {[
          { id: 'search', label: 'Busca Inteligente Web', icon: Search, badge: 'Popular' },
          { id: 'ai', label: 'Gerador com IA', icon: Sparkles, badge: 'Novo' },
          { id: 'presets', label: 'Galeria Curada', icon: Layers, count: CURATED_PRESETS.length },
          { id: 'upload', label: 'Enviar Arquivo (PC)', icon: Upload },
          { id: 'url', label: 'Link Direto / Download', icon: LinkIcon }
        ].map((tab) => {
          const isActive = activeTab === tab.id;
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id as any);
                if (tab.id === 'search' && !hasSearched) {
                  executeSearch(searchQuery);
                }
              }}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                isActive
                  ? 'bg-sky-500 text-white shadow-[0_0_15px_rgba(14,165,233,0.4)]'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
              {tab.badge && (
                <span className={`text-[9px] px-1.5 py-0.2 rounded-md font-black uppercase ${isActive ? 'bg-white/20 text-white' : 'bg-sky-500/20 text-sky-400'}`}>
                  {tab.badge}
                </span>
              )}
              {tab.count !== undefined && (
                <span className="text-[10px] opacity-70 font-mono">({tab.count})</span>
              )}
            </button>
          );
        })}
      </div>

      {/* Main Content Area */}
      <div className="flex-1 overflow-y-auto p-5 custom-scrollbar space-y-6">
        
        {/* Toast Notification Banner */}
        <AnimatePresence>
          {toastMessage && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="p-3 bg-emerald-500/20 border border-emerald-500/40 rounded-2xl flex items-center justify-between gap-3 text-emerald-300 text-xs font-bold shadow-lg"
            >
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{toastMessage}</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* TAB 1: BUSCA INTELIGENTE NA WEB */}
        {activeTab === 'search' && (
          <div className="space-y-4">
            {/* Search Input Box */}
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), executeSearch(searchQuery))}
                  placeholder="Busque por: multa moderna, frota, dashboard, vendas, tráfego, km..."
                  className="w-full bg-slate-950/80 border border-slate-700/80 rounded-2xl pl-10 pr-4 py-3 text-xs text-white placeholder:text-slate-500 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 transition-all font-medium"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 text-xs font-bold"
                  >
                    ✕
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => executeSearch(searchQuery)}
                disabled={isSearching || !searchQuery.trim()}
                className="px-6 py-3 bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white rounded-2xl text-xs font-bold transition-all shadow-lg active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer shrink-0"
              >
                {isSearching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                Buscar Imagens HD
              </button>
            </div>

            {/* Quick Sugestion Tags */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[10px] font-black uppercase text-slate-500 mr-1 flex items-center gap-1">
                <Tag className="w-3 h-3" /> Sugestões Rápidas:
              </span>
              {SEARCH_QUICK_TAGS.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => {
                    setSearchQuery(tag);
                    executeSearch(tag);
                  }}
                  className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border transition-all cursor-pointer ${
                    searchQuery.toLowerCase() === tag.toLowerCase()
                      ? 'bg-sky-500/30 border-sky-400 text-sky-300'
                      : 'bg-slate-800/60 border-slate-700/60 text-slate-400 hover:text-white hover:border-slate-500'
                  }`}
                >
                  {tag}
                </button>
              ))}
            </div>

            {/* Loading Indicator */}
            {isSearching && (
              <div className="py-12 flex flex-col items-center justify-center gap-3">
                <Loader2 className="w-8 h-8 text-sky-400 animate-spin" />
                <p className="text-xs text-slate-400 font-bold animate-pulse">
                  Localizando as melhores capas em alta definição para "{searchQuery}"...
                </p>
              </div>
            )}

            {/* Search Results Grid */}
            {!isSearching && searchResults.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Encontradas <strong>{searchResults.length}</strong> opções de alta resolução:</span>
                  <span className="text-[11px] text-sky-400">Clique na capa para aplicar ou use os botões rápidos</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                  {searchResults.map((item, idx) => {
                    const isSelected = currentUrl === item.url;
                    return (
                      <div
                        key={idx}
                        className={`group relative rounded-2xl overflow-hidden border-2 transition-all duration-300 flex flex-col bg-slate-950 ${
                          isSelected
                            ? 'border-sky-400 shadow-[0_0_20px_rgba(56,189,248,0.5)] ring-2 ring-sky-500/30'
                            : 'border-slate-800 hover:border-sky-500/60 hover:shadow-xl'
                        }`}
                      >
                        {/* Image Preview Frame */}
                        <div className="relative aspect-video w-full overflow-hidden bg-slate-900">
                          <img
                            src={item.url}
                            alt={item.title}
                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                            referrerPolicy="no-referrer"
                            loading="lazy"
                            onError={(e) => {
                              // Elegant fallback if any remote URL fails
                              (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1551288049-bbbda536339a?auto=format&fit=crop&q=80&w=1000';
                            }}
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-transparent opacity-80" />

                          {/* Category Badge */}
                          <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md text-[9px] font-black uppercase bg-slate-900/80 backdrop-blur-md text-sky-400 border border-white/10">
                            {item.category}
                          </span>

                          {/* Selected Active Checkmark */}
                          {isSelected && (
                            <div className="absolute top-2 right-2 w-6 h-6 rounded-full bg-sky-500 text-white flex items-center justify-center shadow-lg font-black text-xs">
                              <Check className="w-3.5 h-3.5" />
                            </div>
                          )}

                          {/* Quick Action Overlay on Hover */}
                          <div className="absolute inset-0 bg-black/60 backdrop-blur-[2px] opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2 p-3">
                            <button
                              type="button"
                              onClick={() => {
                                onSelect(item.url);
                                showToast('Capa selecionada e aplicada ao relatório!');
                              }}
                              className="px-3 py-2 bg-sky-500 hover:bg-sky-400 text-white rounded-xl text-xs font-black transition-all shadow-lg active:scale-95 flex items-center gap-1.5 cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" /> Usar Capa
                            </button>

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDownloadImage(item.url, `capa-${searchQuery.replace(/\s+/g, '-')}-${idx + 1}.jpg`);
                              }}
                              className="p-2 bg-slate-800/90 hover:bg-slate-700 text-white rounded-xl transition-all shadow-lg active:scale-95 cursor-pointer"
                              title="Baixar imagem no computador"
                            >
                              <Download className="w-3.5 h-3.5 text-emerald-400" />
                            </button>

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                window.open(item.url, '_blank');
                              }}
                              className="p-2 bg-slate-800/90 hover:bg-slate-700 text-white rounded-xl transition-all shadow-lg active:scale-95 cursor-pointer"
                              title="Abrir em tamanho original"
                            >
                              <ExternalLink className="w-3.5 h-3.5 text-slate-300" />
                            </button>
                          </div>
                        </div>

                        {/* Title Bar */}
                        <div className="p-2.5 flex items-center justify-between gap-2 border-t border-slate-800/80">
                          <p className="text-[11px] font-bold text-slate-300 truncate" title={item.title}>
                            {item.title}
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              onSelect(item.url);
                              showToast('Capa aplicada ao relatório!');
                            }}
                            className={`text-[10px] font-black px-2 py-1 rounded-lg transition-colors cursor-pointer ${
                              isSelected
                                ? 'bg-emerald-500/20 text-emerald-400'
                                : 'bg-slate-800 hover:bg-sky-500 hover:text-white text-slate-400'
                            }`}
                          >
                            {isSelected ? 'Ativa' : 'Aplicar'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {!isSearching && hasSearched && searchResults.length === 0 && (
              <div className="p-8 text-center bg-slate-950/60 rounded-3xl border border-slate-800 space-y-2">
                <AlertCircle className="w-8 h-8 text-amber-400 mx-auto" />
                <h4 className="font-bold text-sm text-white">Nenhum resultado específico encontrado</h4>
                <p className="text-xs text-slate-400">Tente buscar por termos mais simples como "frota", "veículo", "dashboard" ou "financeiro".</p>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: GERADOR DE CAPAS COM IA */}
        {activeTab === 'ai' && (
          <div className="space-y-6">
            <div className="p-5 bg-gradient-to-r from-indigo-950/50 via-slate-900 to-sky-950/50 border border-indigo-500/30 rounded-3xl space-y-4">
              <div className="flex items-center gap-2 text-indigo-400 font-black text-xs uppercase tracking-wider">
                <Sparkles className="w-4 h-4 text-indigo-400" />
                Criador de Capas Exclusivas com Inteligência Artificial
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5 uppercase">
                  Descreva o que deve aparecer na capa do relatório:
                </label>
                <input
                  type="text"
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  placeholder="Ex: Dashboard moderno de controle de multas e telemetria de frota de ônibus"
                  className="w-full bg-slate-950 border border-slate-700/80 rounded-2xl p-3.5 text-xs text-white placeholder:text-slate-500 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 font-medium"
                />
              </div>

              {/* Style Selector */}
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5 uppercase">
                  Estilo Visual da Imagem:
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                  {AI_STYLES.map((style) => (
                    <button
                      key={style.id}
                      type="button"
                      onClick={() => setAiStyle(style.id)}
                      className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                        aiStyle === style.id
                          ? 'bg-indigo-600/30 border-indigo-400 text-white shadow-[0_0_15px_rgba(99,102,241,0.3)]'
                          : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                      }`}
                    >
                      <p className="font-bold text-xs">{style.label}</p>
                      <p className="text-[10px] opacity-70 mt-0.5 line-clamp-1">{style.desc}</p>
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={handleGenerateAiCover}
                disabled={isGeneratingAi || !aiPrompt.trim()}
                className="w-full py-3.5 bg-gradient-to-r from-indigo-500 via-purple-600 to-sky-500 hover:from-indigo-400 hover:via-purple-500 hover:to-sky-400 text-white font-black rounded-2xl text-xs shadow-xl active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer transition-all"
              >
                {isGeneratingAi ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Gerando 3 Capas em Alta Resolução com IA...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    Gerar Capas Exclusivas com IA Agora
                  </>
                )}
              </button>
            </div>

            {/* Generated AI Results */}
            {aiGeneratedImages.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Capas geradas com IA para o seu relatório:</span>
                  <span className="text-[11px] text-indigo-400">Prontas para uso e download</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {aiGeneratedImages.map((url, idx) => (
                    <div
                      key={idx}
                      className="group relative rounded-2xl overflow-hidden border-2 border-indigo-500/40 bg-slate-950 shadow-xl flex flex-col"
                    >
                      <div className="relative aspect-video w-full overflow-hidden bg-slate-900">
                        <img
                          src={url}
                          alt={`Capa IA ${idx + 1}`}
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                          referrerPolicy="no-referrer"
                          loading="lazy"
                        />
                        <div className="absolute top-2 left-2 px-2 py-0.5 rounded-md text-[9px] font-black uppercase bg-indigo-950/90 text-indigo-300 border border-indigo-500/40">
                          IA Variante {idx + 1}
                        </div>
                      </div>

                      <div className="p-3 bg-slate-950 border-t border-slate-800 flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            onSelect(url);
                            showToast('Capa gerada por IA aplicada com sucesso!');
                          }}
                          className="flex-1 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-black transition-all shadow-md active:scale-95 flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" /> Aplicar Capa
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDownloadImage(url, `capa-ia-${aiPrompt.slice(0, 20).replace(/\s+/g, '-')}-${idx + 1}.jpg`)}
                          className="p-2 bg-slate-800 hover:bg-slate-700 text-emerald-400 rounded-xl transition-all shadow-md active:scale-95 cursor-pointer"
                          title="Baixar imagem no PC"
                        >
                          <Download className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: GALERIA CURADA (PRESETS DO SISTEMA) */}
        {activeTab === 'presets' && (
          <div className="space-y-4">
            {/* Filter Bar */}
            <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
              <div className="flex items-center gap-1.5 overflow-x-auto custom-scrollbar pb-1">
                {presetCategories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedPresetCategory(cat)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                      selectedPresetCategory === cat
                        ? 'bg-sky-500 text-white shadow-md'
                        : 'bg-slate-950 border border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="relative w-full sm:w-56">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={presetSearch}
                  onChange={(e) => setPresetSearch(e.target.value)}
                  placeholder="Filtrar galeria..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-1.5 text-xs text-white placeholder:text-slate-500 outline-none focus:border-sky-500"
                />
              </div>
            </div>

            {/* Presets Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {filteredPresets.map((item, idx) => {
                const isSelected = currentUrl === item.url;
                return (
                  <div
                    key={idx}
                    className={`group relative rounded-2xl overflow-hidden border-2 transition-all duration-300 flex flex-col bg-slate-950 ${
                      isSelected
                        ? 'border-sky-400 shadow-[0_0_20px_rgba(56,189,248,0.5)] ring-2 ring-sky-500/30'
                        : 'border-slate-800 hover:border-slate-600 hover:shadow-xl'
                    }`}
                  >
                    <div className="relative aspect-video w-full overflow-hidden bg-slate-900">
                      <img
                        src={item.url}
                        alt=""
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = getFallbackCover(item.title, item.category);
                        }}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-transparent opacity-80" />

                      <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md text-[9px] font-black uppercase bg-slate-900/80 backdrop-blur-md text-sky-400 border border-white/10">
                        {item.category}
                      </span>

                      {isSelected && (
                        <div className="absolute top-2 right-2 w-6 h-6 rounded-full bg-sky-500 text-white flex items-center justify-center shadow-lg font-black text-xs">
                          <Check className="w-3.5 h-3.5" />
                        </div>
                      )}

                      {/* Hover Overlay */}
                      <div className="absolute inset-0 bg-black/60 backdrop-blur-[2px] opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2 p-3">
                        <button
                          type="button"
                          onClick={() => {
                            onSelect(item.url);
                            showToast('Capa selecionada com sucesso!');
                          }}
                          className="px-3 py-2 bg-sky-500 hover:bg-sky-400 text-white rounded-xl text-xs font-black transition-all shadow-lg active:scale-95 flex items-center gap-1.5 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" /> Usar Capa
                        </button>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDownloadImage(item.url, `capa-preset-${item.title.replace(/\s+/g, '-')}.jpg`);
                          }}
                          className="p-2 bg-slate-800/90 hover:bg-slate-700 text-white rounded-xl transition-all shadow-lg active:scale-95 cursor-pointer"
                          title="Baixar imagem no computador"
                        >
                          <Download className="w-3.5 h-3.5 text-emerald-400" />
                        </button>
                      </div>
                    </div>

                    <div className="p-2.5 flex items-center justify-between gap-2 border-t border-slate-800">
                      <p className="text-[11px] font-bold text-slate-300 truncate" title={item.title}>
                        {item.title}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          onSelect(item.url);
                          showToast('Capa selecionada!');
                        }}
                        className={`text-[10px] font-black px-2 py-1 rounded-lg transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-emerald-500/20 text-emerald-400'
                            : 'bg-slate-800 hover:bg-sky-500 hover:text-white text-slate-400'
                        }`}
                      >
                        {isSelected ? 'Ativa' : 'Aplicar'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 4: ENVIAR ARQUIVO LOCAL (PC) */}
        {activeTab === 'upload' && (
          <div className="space-y-6">
            <label className="flex flex-col items-center justify-center gap-4 p-12 border-2 border-dashed border-slate-700 hover:border-sky-500 bg-slate-950/60 rounded-3xl cursor-pointer transition-all group">
              <div className="w-16 h-16 rounded-3xl bg-slate-900 border border-slate-800 group-hover:border-sky-500 flex items-center justify-center text-slate-400 group-hover:text-sky-400 transition-all shadow-xl group-hover:scale-110">
                <Upload className="w-8 h-8" />
              </div>
              <div className="text-center space-y-1">
                <h4 className="font-bold text-sm text-white">Clique para selecionar ou arraste uma imagem</h4>
                <p className="text-xs text-slate-400">Suporta JPG, PNG, WEBP e SVG (Otimização e compressão automática)</p>
              </div>
              <input
                type="file"
                accept="image/*"
                onChange={handleLocalUpload}
                className="hidden"
              />
            </label>

            {currentUrl && (
              <div className="p-4 bg-slate-950 rounded-2xl border border-slate-800 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-16 h-10 rounded-lg overflow-hidden bg-slate-900 border border-slate-800 shrink-0">
                    <img src={currentUrl} alt="Atual" className="w-full h-full object-cover" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-white">Capa Atual do Relatório</p>
                    <p className="text-[10px] text-slate-400 truncate max-w-xs">{currentUrl.substring(0, 50)}...</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleDownloadImage(currentUrl, 'capa-atual-relatorio.jpg')}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-emerald-400" /> Baixar Imagem Atual
                </button>
              </div>
            )}
          </div>
        )}

        {/* TAB 5: LINK DIRETO / DOWNLOAD POR URL */}
        {activeTab === 'url' && (
          <div className="space-y-6">
            <div className="p-6 bg-slate-950 rounded-3xl border border-slate-800 space-y-4">
              <label className="block text-xs font-bold text-slate-300 uppercase">
                Cole a URL pública da imagem da web:
              </label>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={customInputUrl}
                  onChange={(e) => {
                    setCustomInputUrl(e.target.value);
                    setCustomUrlError(false);
                  }}
                  placeholder="https://exemplo.com/minha-imagem-capa.jpg"
                  className="flex-1 bg-slate-900 border border-slate-700 rounded-2xl px-4 py-3 text-xs text-white outline-none focus:border-sky-500"
                />
                {customInputUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      onSelect(customInputUrl.trim());
                      showToast('URL da imagem aplicada com sucesso!');
                    }}
                    className="px-5 py-3 bg-sky-500 hover:bg-sky-400 text-white rounded-2xl text-xs font-bold transition-all shadow-lg active:scale-95 flex items-center gap-2 cursor-pointer"
                  >
                    <Check className="w-4 h-4" /> Aplicar
                  </button>
                )}
              </div>

              {/* Preview & Actions for Custom URL */}
              {customInputUrl && customInputUrl.startsWith('http') && (
                <div className="pt-4 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-24 aspect-video rounded-xl overflow-hidden bg-slate-900 border border-slate-800 shrink-0">
                      <img
                        src={customInputUrl}
                        alt="Preview URL"
                        className="w-full h-full object-cover"
                        onError={() => setCustomUrlError(true)}
                      />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-white">Pré-visualização do Link</p>
                      <p className="text-[10px] text-slate-400">
                        {customUrlError ? '⚠️ Não foi possível carregar a imagem deste link.' : 'Imagem válida e pronta para uso.'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleDownloadImage(customInputUrl, 'capa-baixada.jpg')}
                      className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5 text-emerald-400" /> Baixar no PC
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(customInputUrl);
                        showToast('Link copiado para a área de transferência!');
                      }}
                      className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl transition-all cursor-pointer"
                      title="Copiar Link"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

      </div>

      {/* Footer Info Bar */}
      <div className="p-4 bg-slate-950 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span>Formatos suportados: 16:9 / 4K / HD / JPG / PNG / Base64</span>
        </div>

        <div className="flex items-center gap-3">
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl font-bold transition-colors cursor-pointer"
            >
              Concluir & Fechar
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
