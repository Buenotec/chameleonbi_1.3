import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Cpu, Activity, Database, Shield, Zap, Sparkles, Network, Terminal, LineChart, Radio, Globe, Layers, Eye, Wifi, BarChart3, Bus, Brain as BrainIcon } from 'lucide-react';
import { OrbButton } from './OrbButton';
import { FuturisticBusAnimation } from './FuturisticBusAnimation';
import { useApp } from '../App';

interface HologramDataAnimationProps {
  compact?: boolean;
  firstName?: string;
  onNavigateRelatorios?: () => void;
  onNavigateApps?: () => void;
  onOrbClick?: () => void;
}

type TabMode = 'neural' | 'telemetry' | 'matrix' | 'fleet';

export const HologramDataAnimation: React.FC<HologramDataAnimationProps> = ({
  compact = false,
  firstName = 'Rodrigo',
  onNavigateRelatorios,
  onNavigateApps,
  onOrbClick,
}) => {
  const { config } = useApp();
  const [activeTab, setActiveTab] = useState<TabMode>(config.defaultAnimation || 'neural');

  useEffect(() => {
    if (config.defaultAnimation) {
      setActiveTab(config.defaultAnimation as TabMode);
    }
  }, [config.defaultAnimation]);
  const [dataStream, setDataStream] = useState<number[]>([]);
  const [processingLoad, setProcessingLoad] = useState(78);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Simulated live data stream update
  useEffect(() => {
    const interval = setInterval(() => {
      setDataStream(prev => {
        const nextVal = Math.floor(Math.random() * 45) + 50;
        const updated = [...prev, nextVal];
        return updated.length > 20 ? updated.slice(1) : updated;
      });
      setProcessingLoad(prev => Math.min(99, Math.max(62, prev + (Math.floor(Math.random() * 11) - 5))));
    }, 600);
    return () => clearInterval(interval);
  }, []);

  // Background Canvas reactive to activeTab mode
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let width = (canvas.width = canvas.parentElement?.clientWidth || 500);
    let height = (canvas.height = canvas.parentElement?.clientHeight || 350);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = canvas.parentElement?.clientWidth || 500;
      height = canvas.height = canvas.parentElement?.clientHeight || 350;
    };
    window.addEventListener('resize', handleResize);

    // Color palettes per mode
    const paletteMap: Record<TabMode, { colors: string[]; gridColor: string; lineRgb: string }> = {
      neural: {
        colors: ['#38bdf8', '#818cf8', '#34d399', '#22d3ee', '#60a5fa'],
        gridColor: 'rgba(56, 189, 248, 0.08)',
        lineRgb: '56, 189, 248'
      },
      telemetry: {
        colors: ['#34d399', '#10b981', '#fbbf24', '#f59e0b', '#6ee7b7'],
        gridColor: 'rgba(52, 211, 153, 0.08)',
        lineRgb: '52, 211, 153'
      },
      matrix: {
        colors: ['#c084fc', '#a855f7', '#ec4899', '#f43f5e', '#e879f9'],
        gridColor: 'rgba(192, 132, 252, 0.08)',
        lineRgb: '192, 132, 252'
      },
      fleet: {
        colors: ['#f59e0b', '#fbbf24', '#38bdf8', '#34d399', '#f97316'],
        gridColor: 'rgba(245, 158, 11, 0.08)',
        lineRgb: '245, 158, 11'
      }
    };

    const config = paletteMap[activeTab];
    const particleNum = compact ? 22 : 42;

    const particles: Array<{
      x: number;
      y: number;
      vx: number;
      vy: number;
      size: number;
      color: string;
      alpha: number;
      pulseSpeed: number;
    }> = [];

    for (let i = 0; i < particleNum; i++) {
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * (activeTab === 'matrix' ? 1.4 : 0.8),
        vy: (Math.random() - 0.5) * (activeTab === 'matrix' ? 1.4 : 0.8),
        size: Math.random() * 2.8 + 1,
        color: config.colors[Math.floor(Math.random() * config.colors.length)],
        alpha: Math.random() * 0.7 + 0.3,
        pulseSpeed: Math.random() * 0.04 + 0.015,
      });
    }

    let time = 0;

    const render = () => {
      time += 0.025;
      ctx.clearRect(0, 0, width, height);

      // Draw Perspective Neon Holographic Grid Floor
      ctx.save();
      ctx.strokeStyle = config.gridColor;
      ctx.lineWidth = 1;
      const gridSpacing = 30;
      const horizonY = height * 0.65;

      for (let x = -width; x < width * 2; x += gridSpacing * 1.5) {
        ctx.beginPath();
        ctx.moveTo(x, height);
        ctx.lineTo(width / 2 + (x - width / 2) * 0.1, horizonY);
        ctx.stroke();
      }

      for (let y = horizonY; y < height; y += 12) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }
      ctx.restore();

      // Mode-specific Canvas Visual Features
      if (activeTab === 'telemetry') {
        // Telemetry Wave Overlay
        ctx.save();
        ctx.beginPath();
        ctx.strokeStyle = 'rgba(52, 211, 153, 0.25)';
        ctx.lineWidth = 2;
        const waveY = height * 0.5;
        for (let x = 0; x < width; x += 4) {
          const y = waveY + Math.sin((x * 0.02) + time * 3) * 18 + Math.cos((x * 0.05) - time * 2) * 8;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.restore();
      }

      // Connect floating nodes with glowing lines
      for (let i = 0; i < particles.length; i++) {
        const p1 = particles[i];
        p1.x += p1.vx;
        p1.y += p1.vy;

        if (p1.x < 0 || p1.x > width) p1.vx *= -1;
        if (p1.y < 0 || p1.y > height) p1.vy *= -1;

        p1.alpha += Math.sin(time * p1.pulseSpeed) * 0.02;
        p1.alpha = Math.max(0.25, Math.min(0.95, p1.alpha));

        const maxDist = activeTab === 'matrix' ? 130 : 100;
        const maxDistSq = maxDist * maxDist;

        for (let j = i + 1; j < particles.length; j++) {
          const p2 = particles[j];
          const dx = p1.x - p2.x;
          const dy = p1.y - p2.y;
          const distSq = dx * dx + dy * dy;

          if (distSq < maxDistSq) {
            const dist = Math.sqrt(distSq);
            ctx.beginPath();
            ctx.moveTo(p1.x, p1.y);
            ctx.lineTo(p2.x, p2.y);
            const lineAlpha = (1 - dist / maxDist) * 0.4 * p1.alpha;
            ctx.strokeStyle = `rgba(${config.lineRgb}, ${lineAlpha})`;
            ctx.lineWidth = activeTab === 'matrix' ? 1.2 : 0.8;
            ctx.stroke();
          }
        }

        // Draw node particle glow (using semi-transparent layered circle for 60fps performance without shadowBlur lag)
        ctx.save();
        ctx.globalAlpha = p1.alpha * 0.25;
        ctx.beginPath();
        ctx.arc(p1.x, p1.y, p1.size * 2.5, 0, Math.PI * 2);
        ctx.fillStyle = p1.color;
        ctx.fill();

        ctx.globalAlpha = p1.alpha;
        ctx.beginPath();
        ctx.arc(p1.x, p1.y, p1.size, 0, Math.PI * 2);
        ctx.fillStyle = p1.color;
        ctx.fill();
        ctx.restore();
      }

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', handleResize);
    };
  }, [compact, activeTab]);

  // Mode Theme Configuration
  const modeConfigs = {
    neural: {
      title: 'MATRIZ NEURAL AI',
      subtitle: 'Rede Neural Gemini v4.8',
      accentGlow: 'shadow-[0_0_40px_rgba(34,211,238,0.25)]',
      borderColor: 'border-cyan-500/30',
      beamGradient: 'from-cyan-500/20 via-indigo-500/10 to-transparent',
      laserGradient: 'from-transparent via-cyan-400 to-transparent shadow-[0_0_15px_#22d3ee]',
      coreBg: 'bg-gradient-to-tr from-cyan-600/30 via-sky-500/40 to-indigo-600/40 border-cyan-300/50 shadow-[0_0_35px_rgba(34,211,238,0.5)]',
      coreIcon: Cpu,
      coreLabel: 'NEURAL CORE',
      coreSub: `${processingLoad}% CARGA`,
      tagBg: 'bg-cyan-950/70 text-cyan-300 border-cyan-500/40',
      tabActive: 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-[0_0_15px_rgba(34,211,238,0.6)]',
      card1Title: 'Stream Neural',
      card1Val: 'Tempo Real',
      card1BarGrad: 'from-sky-600 to-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.5)]',
      card2Title: 'Nós Neurais Ativos',
      card2Badge: '1.024 NÓS',
      card2MainVal: '99.98%',
      card2Sub: 'Acurácia IA',
      card2BarGrad: 'from-cyan-500 to-blue-500 shadow-[0_0_10px_#38bdf8]',
      card3Title: 'Sintaxe & RLS',
      card3Badge: 'ENCRYPTED',
      card3Text: 'AES-256 + OAuth2',
      card3Status: '100% PROTEGIDO',
      card4Title: 'Latência Inferência',
      card4Badge: '< 4ms',
      card4Text: 'CACHE PREDITIVO GEMINI',
      statusText: 'MATRIZ NEURAL ATIVA • CACHE GEMINI SINCRONIZADO'
    },
    telemetry: {
      title: 'TELEMETRIA SÍSMICA',
      subtitle: 'Sinal Contínuo 120Hz',
      accentGlow: 'shadow-[0_0_40px_rgba(52,211,153,0.25)]',
      borderColor: 'border-emerald-500/30',
      beamGradient: 'from-emerald-500/20 via-teal-500/10 to-transparent',
      laserGradient: 'from-transparent via-emerald-400 to-transparent shadow-[0_0_15px_#34d399]',
      coreBg: 'bg-gradient-to-tr from-emerald-600/30 via-teal-500/40 to-amber-500/40 border-emerald-300/50 shadow-[0_0_35px_rgba(52,211,153,0.5)]',
      coreIcon: Activity,
      coreLabel: 'SIGNAL 120Hz',
      coreSub: 'ESTÁVEL 99.9%',
      tagBg: 'bg-emerald-950/70 text-emerald-300 border-emerald-500/40',
      tabActive: 'bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-[0_0_15px_rgba(52,211,153,0.6)]',
      card1Title: 'Onda Telemétrica',
      card1Val: '120.4 FPS',
      card1BarGrad: 'from-emerald-600 to-amber-400 shadow-[0_0_8px_rgba(52,211,153,0.5)]',
      card2Title: 'Leitura de Sensores',
      card2Badge: '128 CANAIS',
      card2MainVal: '120 Hz',
      card2Sub: 'Oscilação Freq.',
      card2BarGrad: 'from-emerald-500 to-amber-400 shadow-[0_0_10px_#34d399]',
      card3Title: 'Taxa de Erro I/O',
      card3Badge: '0.001%',
      card3Text: 'FLUXO DE DADOS CONSTANTE',
      card3Status: 'SINAL LIMPO',
      card4Title: 'Throughput Banda',
      card4Badge: '48.2 GB/s',
      card4Text: 'CANAL TELEMÉTRICO 120Hz',
      statusText: 'SINAL SÍSMICO 120Hz OK • SENSORIAIS EM TEMPO REAL'
    },
    matrix: {
      title: 'PROCESSAMENTO QUANTUM',
      subtitle: 'Simulação 4.096 Qubits',
      accentGlow: 'shadow-[0_0_40px_rgba(192,132,252,0.25)]',
      borderColor: 'border-purple-500/30',
      beamGradient: 'from-purple-500/20 via-pink-500/10 to-transparent',
      laserGradient: 'from-transparent via-purple-400 to-transparent shadow-[0_0_15px_#c084fc]',
      coreBg: 'bg-gradient-to-tr from-purple-600/30 via-pink-500/40 to-fuchsia-600/40 border-purple-300/50 shadow-[0_0_35px_rgba(192,132,252,0.5)]',
      coreIcon: Zap,
      coreLabel: '4096 QUBITS',
      coreSub: 'SUPERPOSIÇÃO',
      tagBg: 'bg-purple-950/70 text-purple-300 border-purple-500/40',
      tabActive: 'bg-gradient-to-r from-purple-500 to-pink-600 text-white shadow-[0_0_15px_rgba(192,132,252,0.6)]',
      card1Title: 'Emaranhamento Qubit',
      card1Val: 'Spin Active',
      card1BarGrad: 'from-purple-600 to-pink-400 shadow-[0_0_8px_rgba(192,132,252,0.5)]',
      card2Title: 'Matriz Quântica',
      card2Badge: '4.096 QUBITS',
      card2MainVal: '0.78ms',
      card2Sub: 'Superposição',
      card2BarGrad: 'from-purple-500 to-pink-500 shadow-[0_0_10px_#c084fc]',
      card3Title: 'Estado Quântico',
      card3Badge: 'COERENTE',
      card3Text: 'SPIN-UP / SPIN-DOWN',
      card3Status: 'ESTÁVEL',
      card4Title: 'Aceleração Quantum',
      card4Badge: '850 TFLOPS',
      card4Text: 'MATRIZ DE DADOS QUÂNTICA',
      statusText: '4.096 QUBITS EM SUPERPOSIÇÃO • COERÊNCIA QUÂNTICA 100%'
    },
    fleet: {
      title: 'FROTA FUTURISTA VIAÇÃO UNI',
      subtitle: 'Telemetria & GPS H2 Autônomo',
      accentGlow: 'shadow-[0_0_40px_rgba(245,158,11,0.25)]',
      borderColor: 'border-amber-500/40',
      beamGradient: 'from-amber-500/20 via-orange-500/10 to-transparent',
      laserGradient: 'from-transparent via-amber-400 to-transparent shadow-[0_0_15px_#f59e0b]',
      coreBg: 'bg-gradient-to-tr from-amber-600/30 via-orange-500/40 to-yellow-500/40 border-amber-300/50 shadow-[0_0_35px_rgba(245,158,11,0.5)]',
      coreIcon: Bus,
      coreLabel: 'FROTA UNI',
      coreSub: '320 ÔNIBUS',
      tagBg: 'bg-amber-950/70 text-amber-300 border-amber-500/40',
      tabActive: 'bg-gradient-to-r from-amber-500 to-orange-600 text-slate-950 font-black shadow-[0_0_15px_rgba(245,158,11,0.6)]',
      card1Title: 'Frota Eletro-Autônoma',
      card1Val: '320 Veículos',
      card1BarGrad: 'from-amber-500 to-orange-500 shadow-[0_0_8px_rgba(245,158,11,0.5)]',
      card2Title: 'Telemetria GPS UNI',
      card2Badge: 'ROTA ATIVA',
      card2MainVal: '98.5%',
      card2Sub: 'Eficiência Energética',
      card2BarGrad: 'from-amber-500 to-yellow-400 shadow-[0_0_10px_#f59e0b]',
      card3Title: 'Recarga & Abastecimento',
      card3Badge: 'HIDROGÊNIO / H2',
      card3Text: 'ABASTECIMENTO H2 UNI',
      card3Status: '100% CARREGADO',
      card4Title: 'Velocidade Média',
      card4Badge: '68 km/h',
      card4Text: 'TRÂNSITO INTELIGENTE VIAÇÃO UNI',
      statusText: 'VIAÇÃO UNI • FROTA INTELIGENTE EM MOVIMENTO • GPS HOLOGRÁFICO ATIVO'
    }
  };

  const currentConfig = modeConfigs[activeTab];
  const CoreIcon = currentConfig.coreIcon;

  return (
    <section className={`relative w-full overflow-hidden rounded-[2.5rem] bg-slate-950/90 border ${currentConfig.borderColor} ${currentConfig.accentGlow} transition-all duration-500 text-white shadow-2xl flex flex-col justify-between ${compact ? 'p-5 md:p-6' : 'p-6 md:p-8 lg:p-10'} select-none backdrop-blur-xl group`}>
      {/* Background Canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 pointer-events-none z-0" />

      {/* Hologram Light Cone Background Beam */}
      <div className={`absolute inset-x-0 bottom-0 top-1/2 bg-gradient-to-t ${currentConfig.beamGradient} pointer-events-none blur-2xl z-0 transition-all duration-700`} />

      {/* Top Futuristic Header & Mode Selector */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/10">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="px-3.5 py-1.5 bg-white/10 backdrop-blur-xl rounded-full text-[10px] font-black uppercase tracking-[0.2em] flex items-center gap-2 border border-white/20">
            <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse shadow-[0_0_8px_#34d399]" />
            Sistemas de BI & Analytics
          </div>
          <div className="hidden sm:flex items-center gap-1.5 px-3 py-1 bg-cyan-500/20 rounded-full border border-cyan-400/30 text-[10px] font-mono text-cyan-300">
            <Cpu className="w-3 h-3 text-cyan-400 animate-pulse" />
            <span>Hologram AI Data Active</span>
          </div>
        </div>

        {/* Mode Selector Tabs */}
        <div className="flex items-center gap-1 bg-slate-900/90 p-1 rounded-xl border border-white/10 backdrop-blur-md overflow-x-auto custom-scrollbar">
          {[
            { id: 'neural' as TabMode, label: 'NEURAL', icon: BrainIcon, colorClass: 'hover:text-cyan-300' },
            { id: 'telemetry' as TabMode, label: 'TELEMETRIA', icon: Activity, colorClass: 'hover:text-emerald-300' },
            { id: 'matrix' as TabMode, label: 'QUANTUM', icon: Cpu, colorClass: 'hover:text-purple-300' },
            { id: 'fleet' as TabMode, label: 'ÔNIBUS UNI', icon: Bus, colorClass: 'hover:text-amber-300' },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-[10px] font-black tracking-wider transition-all duration-300 flex items-center gap-1.5 cursor-pointer ${
                activeTab === tab.id
                  ? modeConfigs[tab.id].tabActive
                  : `text-slate-400 hover:bg-white/5 ${tab.colorClass}`
              }`}
            >
              <tab.icon className="w-3.5 h-3.5" />
              <span className="inline">{tab.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Main Grid: Left Greeting & Action Controls + Right Hologram HUD */}
      <div className="relative z-10 my-auto py-3">
        {activeTab === 'fleet' ? (
          /* Full Width Lateral View for Ônibus UNI Animation */
          <AnimatePresence mode="wait">
            <motion.div
              key="fleet"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3 }}
              className="w-full flex flex-col gap-3"
            >
              {/* Top Greeting & Action Header Row for Fleet Tab */}
              <div className="flex flex-wrap items-center justify-between gap-3 px-1">
                <div>
                  <span className="text-xs font-mono font-bold tracking-widest text-amber-400 uppercase flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 animate-spin" style={{ animationDuration: '6s' }} />
                    {currentConfig.title}
                  </span>
                  <h1 className={`${compact ? 'text-2xl sm:text-3xl' : 'text-3xl sm:text-4xl'} font-black leading-tight tracking-tight mt-0.5`}>
                    Olá, <span className="text-transparent bg-clip-text bg-gradient-to-r from-white via-amber-200 to-orange-300">{firstName}</span>!
                  </h1>
                </div>

                <div className="flex items-center gap-2.5">
                  <button 
                    onClick={onNavigateRelatorios}
                    className="px-4 py-2 bg-white text-slate-900 font-black text-xs rounded-xl hover:shadow-[0_0_20px_rgba(255,255,255,0.4)] hover:scale-105 transition-all flex items-center gap-2 cursor-pointer"
                  >
                    Relatórios
                    <BarChart3 className="w-3.5 h-3.5" />
                  </button>
                  {!compact && (
                    <button 
                      onClick={onNavigateApps}
                      className="px-4 py-2 bg-black/40 backdrop-blur-md text-white border border-white/20 font-bold text-xs rounded-xl hover:bg-black/60 transition-all cursor-pointer flex items-center gap-2"
                    >
                      <Cpu className="w-3.5 h-3.5 text-amber-400" />
                      Ver Apps Web
                    </button>
                  )}
                  <OrbButton 
                    onClick={onOrbClick}
                    icon={<Sparkles className="w-5 h-5 text-white" />}
                    color="#f59e0b"
                  />
                </div>
              </div>

              {/* Full Width Animation Canvas extending across the entire space */}
              <FuturisticBusAnimation compact={compact} />
            </motion.div>
          </AnimatePresence>
        ) : (
          /* Standard 2-Column Grid for Neural, Telemetry & Quantum modes */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Left Column: Greeting & Call to Actions */}
            <div className="lg:col-span-5 flex flex-col justify-center">
              <motion.div 
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                className="mb-2"
              >
                <span className="text-xs font-mono font-bold tracking-widest text-cyan-400 uppercase flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 animate-spin" style={{ animationDuration: '6s' }} />
                  {currentConfig.title}
                </span>
              </motion.div>

              <motion.h1 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className={`${compact ? 'text-2xl sm:text-3xl' : 'text-3xl sm:text-4xl md:text-5xl lg:text-5xl'} font-black mb-3 md:mb-4 leading-[1.1] tracking-tight`}
              >
                Olá, <span className="text-transparent bg-clip-text bg-gradient-to-r from-white via-cyan-100 to-indigo-200">{firstName}</span>!
              </motion.h1>
              
              {!compact && (
                <motion.p 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                  className="text-slate-300 text-sm md:text-base mb-6 max-w-xl leading-relaxed font-medium"
                >
                  Sua central de inteligência está atualizada com holografia de dados em tempo real. Acompanhe os indicadores e tome decisões baseadas em dados neon de alta fidelidade.
                </motion.p>
              )}
              
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="flex flex-wrap items-center gap-3"
              >
                <button 
                  onClick={onNavigateRelatorios}
                  className={`${compact ? 'px-5 py-2.5 text-xs' : 'px-6 py-3 text-sm'} bg-white text-slate-900 font-black rounded-2xl hover:shadow-[0_0_25px_rgba(255,255,255,0.4)] hover:scale-105 transition-all flex items-center gap-2.5 active:scale-95 group/btn cursor-pointer`}
                >
                  Relatórios
                  <BarChart3 className="w-4 h-4 group-hover:rotate-12 transition-transform" />
                </button>
                
                {!compact && (
                  <button 
                    onClick={onNavigateApps}
                    className="px-6 py-3 bg-black/40 backdrop-blur-md text-white border border-white/20 font-bold text-sm rounded-2xl hover:bg-black/60 hover:border-cyan-400/50 transition-all active:scale-95 cursor-pointer flex items-center gap-2"
                  >
                    <Cpu className="w-4 h-4 text-cyan-400" />
                    Ver Apps Web
                  </button>
                )}

                <div className="ml-auto hidden sm:block">
                  <OrbButton 
                    onClick={onOrbClick}
                    icon={<Sparkles className="w-6 h-6 text-white" />}
                    color={activeTab === 'neural' ? '#38bdf8' : activeTab === 'telemetry' ? '#34d399' : '#c084fc'}
                  />
                </div>
              </motion.div>
            </div>

            {/* Right Column: Holographic Interactive HUD */}
            <div className="lg:col-span-7 w-full">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeTab}
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 1.04 }}
                  transition={{ duration: 0.3 }}
                  className="w-full"
                >
                  <div className="flex flex-col md:flex-row items-center justify-around gap-6">
                    {/* Holographic 3D Central Ring Projection */}
                    <div className="relative w-48 h-48 sm:w-56 sm:h-56 flex items-center justify-center shrink-0">
                      
                      {/* Scanning Laser Line */}
                      <motion.div
                        animate={{ y: [-85, 85, -85] }}
                        transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut' }}
                        className={`absolute w-full h-[2px] bg-gradient-to-r ${currentConfig.laserGradient} z-20 pointer-events-none`}
                      />

                      {/* Rotating Outer Cyber HUD Circle 1 */}
                      <motion.div
                        animate={{ rotate: 360 }}
                        transition={{ duration: 25, repeat: Infinity, ease: 'linear' }}
                        className="absolute inset-0 rounded-full border border-dashed border-white/20 shadow-[0_0_20px_rgba(255,255,255,0.05)] pointer-events-none"
                      />

                      {/* Rotating Middle HUD Ring 2 */}
                      <motion.div
                        animate={{ rotate: -360 }}
                        transition={{ duration: 18, repeat: Infinity, ease: 'linear' }}
                        className="absolute inset-3 rounded-full border-2 border-indigo-500/20 border-t-cyan-400 border-r-transparent border-b-purple-500 pointer-events-none"
                      />

                      {/* Pulse Core Sphere */}
                      <motion.div
                        animate={{ scale: [0.95, 1.08, 0.95], opacity: [0.85, 1, 0.85] }}
                        transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
                        className={`w-28 h-28 rounded-full ${currentConfig.coreBg} border flex flex-col items-center justify-center backdrop-blur-md relative z-10 cursor-pointer group`}
                      >
                        <CoreIcon className="w-9 h-9 text-white drop-shadow-[0_0_12px_rgba(255,255,255,0.8)] mb-1 animate-pulse" />
                        <span className="text-[10px] font-mono font-black text-white tracking-widest drop-shadow-md">{currentConfig.coreLabel}</span>
                        <span className="text-[8px] font-mono text-cyan-200 tracking-tighter">{currentConfig.coreSub}</span>
                      </motion.div>

                      {/* Floating Neon Satellites/Nodes Around Core */}
                      <motion.div
                        animate={{ rotate: 360 }}
                        transition={{ duration: 12, repeat: Infinity, ease: 'linear' }}
                        className="absolute inset-0 pointer-events-none"
                      >
                        <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-2 w-5 h-5 bg-slate-900 border border-cyan-400 rounded-full flex items-center justify-center shadow-[0_0_10px_#22d3ee]">
                          <div className="w-2 h-2 bg-cyan-400 rounded-full" />
                        </div>
                        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-2 w-5 h-5 bg-slate-900 border border-purple-400 rounded-full flex items-center justify-center shadow-[0_0_10px_#c084fc]">
                          <div className="w-2 h-2 bg-purple-400 rounded-full" />
                        </div>
                        <div className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-2 w-5 h-5 bg-slate-900 border border-emerald-400 rounded-full flex items-center justify-center shadow-[0_0_10px_#34d399]">
                          <div className="w-2 h-2 bg-emerald-400 rounded-full" />
                        </div>
                        <div className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-2 w-5 h-5 bg-slate-900 border border-amber-400 rounded-full flex items-center justify-center shadow-[0_0_10px_#fbbf24]">
                          <div className="w-2 h-2 bg-amber-400 rounded-full" />
                        </div>
                      </motion.div>
                    </div>

                    {/* Dynamic Holographic HUD Data Cards Column */}
                    <div className="flex-1 w-full grid grid-cols-1 sm:grid-cols-2 gap-3 z-10">
                      
                      {/* Card 1: Processing Stream */}
                      <div className="bg-slate-900/80 border border-white/10 rounded-2xl p-3.5 backdrop-blur-md relative overflow-hidden group hover:border-white/30 transition-colors">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-[11px] font-bold text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                            <Activity className="w-3.5 h-3.5 text-cyan-400" />
                            {currentConfig.card1Title}
                          </span>
                          <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded border ${currentConfig.tagBg}`}>
                            {currentConfig.card1Val}
                          </span>
                        </div>
                        
                        {/* Live Waveform Bar Chart */}
                        <div className="flex items-end gap-1 h-10 pt-1">
                          {dataStream.map((val, idx) => (
                            <div
                              key={idx}
                              className={`flex-1 rounded-t bg-gradient-to-t ${currentConfig.card1BarGrad} transition-all duration-300`}
                              style={{ height: `${val}%` }}
                            />
                          ))}
                        </div>
                      </div>

                      {/* Card 2: Main Metric */}
                      <div className="bg-slate-900/80 border border-white/10 rounded-2xl p-3.5 backdrop-blur-md relative overflow-hidden group hover:border-white/30 transition-colors">
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-[11px] font-bold text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                            <Network className="w-3.5 h-3.5 text-indigo-400" />
                            {currentConfig.card2Title}
                          </span>
                          <span className="text-[10px] font-mono text-indigo-300">{currentConfig.card2Badge}</span>
                        </div>
                        <div className="text-xl font-black font-mono text-white tracking-tight flex items-baseline gap-2">
                          <span>{currentConfig.card2MainVal}</span>
                          <span className="text-[10px] font-normal text-emerald-400 font-sans">{currentConfig.card2Sub}</span>
                        </div>
                        <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden mt-2">
                          <motion.div
                            animate={{ width: ['75%', '98%', '88%'] }}
                            transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
                            className={`bg-gradient-to-r ${currentConfig.card2BarGrad} h-full rounded-full`}
                          />
                        </div>
                      </div>

                      {/* Card 3: Security / State */}
                      <div className="bg-slate-900/80 border border-white/10 rounded-2xl p-3.5 backdrop-blur-md relative overflow-hidden group hover:border-white/30 transition-colors">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-[11px] font-bold text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                            <Shield className="w-3.5 h-3.5 text-emerald-400" />
                            {currentConfig.card3Title}
                          </span>
                          <span className="text-[10px] font-mono text-emerald-400">{currentConfig.card3Badge}</span>
                        </div>
                        <div className="text-xs font-mono text-slate-300 flex items-center justify-between mt-1">
                          <span>{currentConfig.card3Text}</span>
                          <span className="text-emerald-400 font-bold">{currentConfig.card3Status}</span>
                        </div>
                      </div>

                      {/* Card 4: Performance */}
                      <div className="bg-slate-900/80 border border-white/10 rounded-2xl p-3.5 backdrop-blur-md relative overflow-hidden group hover:border-white/30 transition-colors">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-[11px] font-bold text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                            <Zap className="w-3.5 h-3.5 text-purple-400" />
                            {currentConfig.card4Title}
                          </span>
                          <span className="text-[10px] font-mono text-purple-300">{currentConfig.card4Badge}</span>
                        </div>
                        <div className="text-xs text-slate-400 flex items-center gap-2 mt-1">
                          <Terminal className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                          <span className="font-mono text-[10px] truncate">{currentConfig.card4Text}</span>
                        </div>
                      </div>

                    </div>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        )}
      </div>

      {/* Ticker / Data Line at Bottom */}
      <div className="relative z-10 pt-2 border-t border-white/10 flex items-center justify-between text-[10px] font-mono text-slate-400 overflow-hidden">
        <div className="flex items-center gap-3 animate-pulse">
          <span className="text-cyan-400 font-bold">● LIVE HUD</span>
          <span className="hidden sm:inline">{currentConfig.statusText}</span>
        </div>
        <div className="text-slate-500 flex items-center gap-1">
          <Globe className="w-3 h-3 text-sky-400" />
          <span>BI EXPLORER PRO 2.9</span>
        </div>
      </div>
    </section>
  );
};
