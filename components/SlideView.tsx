import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Database, MonitorPlay, ExternalLink, Sparkles, TrendingUp, BarChart2, Camera, Eye, Zap, Layers, RefreshCw, CheckCircle, ShieldAlert } from 'lucide-react';
import { AreaChart, Area, BarChart, Bar, ResponsiveContainer, XAxis, YAxis, Tooltip, PieChart, Pie, Cell } from 'recharts';

interface SlideViewProps {
  projeto: any;
  isActive: boolean;
  url?: string;
  pageIndex?: number;
  totalPages?: number;
  renderMode?: 'snapshot' | 'live' | 'hybrid';
  snapshotImage?: string;
  paginaNome?: string;
}

const COLORS = ['#0ea5e9', '#6366f1', '#10b981', '#f59e0b', '#ec4899'];

// Mock chart data for dynamic visual prints when no screenshot image is provided
const generateMockChartData = (seedName: string) => {
  const seed = seedName.length;
  const months = ['08:00', '10:00', '12:00', '14:00', '16:00', '18:00', '20:00'];
  return months.map((m, i) => ({
    time: m,
    valor: Math.floor(1200 + Math.sin(i + seed) * 400 + (i * 150)),
    meta: Math.floor(1000 + Math.cos(i + seed) * 300 + (i * 130)),
    conversao: Math.floor(60 + (i * 5) + (Math.sin(i) * 15))
  }));
};

export const SlideView: React.FC<SlideViewProps> = ({ 
  projeto, 
  isActive, 
  url, 
  pageIndex = 0, 
  totalPages = 1,
  renderMode = 'snapshot',
  snapshotImage,
  paginaNome
}) => {
  const [currentMode, setCurrentMode] = useState<'snapshot' | 'live'>(
    renderMode === 'live' ? 'live' : 'snapshot'
  );
  const [iframeLoaded, setIframeLoaded] = useState(false);

  const statusColors = {
    ativo: 'text-emerald-400 bg-emerald-400/10 border-emerald-400/20',
    manutencao: 'text-amber-400 bg-amber-400/10 border-amber-400/20',
    inativo: 'text-rose-400 bg-rose-400/10 border-rose-400/20',
  };

  const getStatusColor = (status: string) => {
    return statusColors[status as keyof typeof statusColors] || statusColors.ativo;
  };

  const finalUrl = url || projeto.link;
  const slideTitle = paginaNome ? `${projeto.nome} - ${paginaNome}` : projeto.nome;
  const isBI = projeto.tipo === 'BI' || (projeto.type && projeto.type.includes('BI'));

  const chartData = generateMockChartData(slideTitle);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 1.02 }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      className="w-full h-full bg-slate-950 relative overflow-hidden flex flex-col justify-between"
    >
      {/* Background Visual Layer */}
      {currentMode === 'live' && finalUrl && finalUrl.trim() !== '#' ? (
        <div className="absolute inset-0 z-0 bg-slate-950">
          {!iframeLoaded && (
            <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-slate-950/90 backdrop-blur-md">
              <RefreshCw className="w-10 h-10 text-sky-400 animate-spin mb-4" />
              <p className="text-sm font-black text-slate-300">Carregando aplicação ao vivo...</p>
              <p className="text-xs text-slate-500 mt-1">Conectando ao iframe do sistema</p>
            </div>
          )}
          <iframe 
            key={finalUrl.trim()}
            src={finalUrl.trim()}
            className="w-full h-full border-0 bg-white"
            title={slideTitle}
            allowFullScreen={true}
            allow="fullscreen; clipboard-read; clipboard-write;"
            onLoad={() => setIframeLoaded(true)}
          />
        </div>
      ) : (
        /* PRINT MOMENTÂNEO / SNAPSHOT MODE */
        <div className="absolute inset-0 z-0 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 overflow-hidden flex items-center justify-center">
          
          {/* Subtle Grid Background */}
          <div className="absolute inset-0 bg-[linear-gradient(to_right,#0284c70a_1px,transparent_1px),linear-gradient(to_bottom,#0284c70a_1px,transparent_1px)] bg-[size:32px_32px] pointer-events-none" />

          {snapshotImage && snapshotImage.trim() !== '' ? (
            /* Custom Uploaded Screenshot Print */
            <div className="relative w-full h-full flex items-center justify-center p-4 md:p-8">
              <img 
                src={snapshotImage} 
                alt={slideTitle} 
                className="max-w-full max-h-full object-contain rounded-2xl border border-white/10 shadow-[0_25px_60px_rgba(0,0,0,0.8)]"
              />
            </div>
          ) : (
            /* DYNAMIC HIGH-TECH POWERPOINT DASHBOARD CANVAS (Print Momentâneo) */
            <div className="w-full h-full max-w-7xl mx-auto p-6 md:p-12 flex flex-col justify-between relative z-10 my-auto">
              
              {/* Fake Power BI / App Top Header Bar */}
              <div className="flex items-center justify-between bg-slate-900/80 backdrop-blur-xl border border-white/10 px-6 py-4 rounded-2xl shadow-xl">
                <div className="flex items-center gap-3">
                  <div className="w-3 h-3 rounded-full bg-rose-500/80" />
                  <div className="w-3 h-3 rounded-full bg-amber-500/80" />
                  <div className="w-3 h-3 rounded-full bg-emerald-500/80" />
                  <span className="text-xs font-mono text-slate-400 ml-2 border-l border-slate-800 pl-4">
                    {isBI ? 'Power BI Embedded Engine v4.2' : 'Web Application Host'}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <span className="px-3 py-1 bg-sky-500/10 text-sky-400 border border-sky-500/20 rounded-full text-[11px] font-black uppercase tracking-wider flex items-center gap-1.5">
                    <Camera className="w-3 h-3 text-sky-400" /> Print Momentâneo
                  </span>
                  <span className="px-3 py-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-full text-[11px] font-black uppercase tracking-wider flex items-center gap-1.5">
                    <Zap className="w-3 h-3" /> 0s Delay
                  </span>
                </div>
              </div>

              {/* Dynamic KPI Cards Grid */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 my-6">
                <div className="bg-slate-900/60 backdrop-blur-md border border-white/10 p-5 rounded-2xl flex flex-col justify-between shadow-lg hover:border-sky-500/40 transition-colors">
                  <div className="flex items-center justify-between text-slate-400 text-xs font-bold uppercase tracking-wider">
                    <span>Performance Geral</span>
                    <TrendingUp className="w-4 h-4 text-emerald-400" />
                  </div>
                  <div className="mt-3">
                    <span className="text-3xl font-black text-white">98.4%</span>
                    <p className="text-xs text-emerald-400 font-bold mt-1">+14.2% em relação ao mês anterior</p>
                  </div>
                </div>

                <div className="bg-slate-900/60 backdrop-blur-md border border-white/10 p-5 rounded-2xl flex flex-col justify-between shadow-lg hover:border-indigo-500/40 transition-colors">
                  <div className="flex items-center justify-between text-slate-400 text-xs font-bold uppercase tracking-wider">
                    <span>Volume de Acessos</span>
                    <BarChart2 className="w-4 h-4 text-indigo-400" />
                  </div>
                  <div className="mt-3">
                    <span className="text-3xl font-black text-white">24.850</span>
                    <p className="text-xs text-sky-400 font-bold mt-1">Tempo médio: 4m 12s</p>
                  </div>
                </div>

                <div className="bg-slate-900/60 backdrop-blur-md border border-white/10 p-5 rounded-2xl flex flex-col justify-between shadow-lg hover:border-purple-500/40 transition-colors">
                  <div className="flex items-center justify-between text-slate-400 text-xs font-bold uppercase tracking-wider">
                    <span>Taxa de Resolução</span>
                    <CheckCircle className="w-4 h-4 text-emerald-400" />
                  </div>
                  <div className="mt-3">
                    <span className="text-3xl font-black text-white">99.1%</span>
                    <p className="text-xs text-slate-400 font-bold mt-1">SLA cumprido rigorosamente</p>
                  </div>
                </div>

                <div className="bg-slate-900/60 backdrop-blur-md border border-white/10 p-5 rounded-2xl flex flex-col justify-between shadow-lg hover:border-amber-500/40 transition-colors">
                  <div className="flex items-center justify-between text-slate-400 text-xs font-bold uppercase tracking-wider">
                    <span>Status de Conexão</span>
                    <ShieldAlert className="w-4 h-4 text-amber-400" />
                  </div>
                  <div className="mt-3">
                    <span className="text-3xl font-black text-emerald-400 uppercase">Estável</span>
                    <p className="text-xs text-slate-400 font-bold mt-1">Sincronizado via WebSocket</p>
                  </div>
                </div>
              </div>

              {/* Main Chart Graphic Simulation */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 my-auto">
                
                {/* Area Chart */}
                <div className="lg:col-span-2 bg-slate-900/70 backdrop-blur-xl border border-white/10 p-6 rounded-3xl shadow-2xl flex flex-col justify-between h-72">
                  <div className="flex items-center justify-between mb-4">
                    <h4 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-sky-400" />
                      Evolução Temporal ({paginaNome || 'Página Principal'})
                    </h4>
                    <span className="text-xs text-slate-400 font-medium bg-slate-800 px-3 py-1 rounded-full border border-slate-700">
                      Atualizado agora
                    </span>
                  </div>

                  <div className="w-full h-48">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={chartData}>
                        <defs>
                          <linearGradient id="colorVal" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.8}/>
                            <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0}/>
                          </linearGradient>
                          <linearGradient id="colorMeta" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#6366f1" stopOpacity={0.5}/>
                            <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                          </linearGradient>
                        </defs>
                        <XAxis dataKey="time" stroke="#64748b" fontSize={11} tickLine={false} />
                        <YAxis stroke="#64748b" fontSize={11} tickLine={false} />
                        <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px' }} />
                        <Area type="monotone" dataKey="valor" stroke="#0ea5e9" strokeWidth={3} fillOpacity={1} fill="url(#colorVal)" />
                        <Area type="monotone" dataKey="meta" stroke="#6366f1" strokeWidth={2} strokeDasharray="4 4" fillOpacity={1} fill="url(#colorMeta)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Bar Chart distribution */}
                <div className="bg-slate-900/70 backdrop-blur-xl border border-white/10 p-6 rounded-3xl shadow-2xl flex flex-col justify-between h-72">
                  <div className="flex items-center justify-between mb-4">
                    <h4 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2">
                      <Layers className="w-4 h-4 text-indigo-400" />
                      Distribuição por Categoria
                    </h4>
                  </div>

                  <div className="w-full h-48">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData.slice(0, 5)}>
                        <XAxis dataKey="time" stroke="#64748b" fontSize={11} tickLine={false} />
                        <YAxis stroke="#64748b" fontSize={11} tickLine={false} />
                        <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px' }} />
                        <Bar dataKey="conversao" fill="#6366f1" radius={[8, 8, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

              </div>

            </div>
          )}

        </div>
      )}

      {/* Floating Header Overlay (PowerPoint Slide Header) */}
      <div className="absolute top-8 left-8 z-20 max-w-2xl pointer-events-none">
        <div className="bg-slate-950/85 backdrop-blur-2xl border border-white/15 p-6 rounded-3xl shadow-[0_20px_50px_rgba(0,0,0,0.7)] pointer-events-auto transition-transform hover:scale-[1.01]">
          <div className="flex items-center gap-3 mb-3">
            {isBI ? (
              <span className="px-3 py-1 bg-indigo-500/20 text-indigo-300 rounded-xl flex items-center gap-1.5 text-xs font-black border border-indigo-500/30 uppercase tracking-wider shadow-sm">
                <Database size={14} /> Power BI
              </span>
            ) : (
              <span className="px-3 py-1 bg-sky-500/20 text-sky-300 rounded-xl flex items-center gap-1.5 text-xs font-black border border-sky-500/30 uppercase tracking-wider shadow-sm">
                <MonitorPlay size={14} /> Sistema Web
              </span>
            )}

            <span className={`px-3 py-1 rounded-xl border text-xs font-black uppercase tracking-wider ${getStatusColor(projeto.status)}`}>
              {projeto.status}
            </span>

            {/* Render Mode Switcher Button */}
            {finalUrl && finalUrl.trim() !== '#' && (
              <button
                onClick={() => setCurrentMode(currentMode === 'snapshot' ? 'live' : 'snapshot')}
                className="ml-auto flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-all border border-white/10 cursor-pointer shadow-sm"
                title="Alternar entre Print Momentâneo e Iframe Ao Vivo"
              >
                {currentMode === 'snapshot' ? (
                  <>
                    <Eye size={14} className="text-sky-400" />
                    <span>Ver Ao Vivo</span>
                  </>
                ) : (
                  <>
                    <Camera size={14} className="text-emerald-400" />
                    <span>Modo Print</span>
                  </>
                )}
              </button>
            )}

            <a 
              href={finalUrl && finalUrl.trim() !== '#' ? finalUrl.trim() : undefined} 
              target="_blank" 
              rel="noopener noreferrer"
              className="p-1.5 bg-white/5 text-slate-300 hover:text-white hover:bg-white/10 rounded-xl transition-colors border border-white/10"
              title="Abrir em Nova Aba"
            >
              <ExternalLink size={16} />
            </a>
          </div>

          <h1 className="text-2xl sm:text-3xl font-black text-white mb-1.5 leading-tight flex items-center gap-3">
            {projeto.nome}
          </h1>

          {paginaNome && (
            <div className="flex items-center gap-2 mb-2 text-sky-400 text-sm font-bold">
              <span>Página:</span>
              <span className="bg-sky-500/10 px-2.5 py-0.5 rounded-lg border border-sky-500/20 text-sky-300">
                {paginaNome}
              </span>
            </div>
          )}

          <p className="text-slate-300 text-xs font-medium leading-relaxed line-clamp-2">
            {projeto.descricao || 'Slide corporativo formatado para exibição contínua em TVs e monitores.'}
          </p>

          {totalPages > 1 && (
            <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between text-xs text-slate-400">
              <span className="font-semibold text-slate-300">
                Slide {pageIndex + 1} de {totalPages} do painel
              </span>
              <div className="flex gap-1">
                {Array.from({ length: totalPages }).map((_, i) => (
                  <div 
                    key={i} 
                    className={`h-1.5 rounded-full transition-all ${i === pageIndex ? 'w-6 bg-sky-400' : 'w-2 bg-slate-700'}`} 
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
};
