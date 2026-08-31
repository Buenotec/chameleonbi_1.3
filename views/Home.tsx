import React, { useEffect, useState, useRef } from 'react';
import { motion, useScroll, useTransform, useMotionValue, useSpring, useMotionTemplate, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { 
  ArrowRight, Sparkles, Activity, Shield, Hexagon, Database, Users, LineChart, 
  Globe, Lock, Zap, Download, BarChart3, Brain, Cpu, Layers, Binary, 
  Bot, TrendingUp, Compass, Network, Workflow
} from 'lucide-react';
import { useApp } from '../App';
import { MobileViewToggle } from '../components/mobile/MobileViewToggle';
import { MobileViewHub } from '../components/mobile/MobileViewHub';

const FloatingParticle = ({ delay, duration, startX, startY, endX, endY, size, color }: any) => (
  <motion.div
    initial={{ x: startX, y: startY, opacity: 0, scale: 0 }}
    animate={{ 
      x: endX, 
      y: endY, 
      opacity: [0, 0.8, 0], 
      scale: [0, size, 0] 
    }}
    transition={{ 
      duration: duration, 
      delay: delay, 
      repeat: Infinity, 
      ease: "easeInOut" 
    }}
    className={`absolute rounded-full blur-[2px] ${color}`}
    style={{ width: `${size}px`, height: `${size}px` }}
  />
);

interface PillFeatureData {
  icon: any;
  text: string;
  fullTitle?: string;
  subtitle?: string;
  tooltipText?: string;
  tooltipTag?: string;
  bgClass: string;
  textClass: string;
  accentColor: string;
  glowColor: string;
  delay: number;
  path: string;
}

const TiltBadge = ({ 
  feature, 
  onClick,
  isGlobalFocused = false
}: { 
  feature: PillFeatureData; 
  onClick: () => void;
  isGlobalFocused?: boolean;
}) => {
  const [isHovered, setIsHovered] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Smooth springs for high agility without edge jitter
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const mouseX = useMotionValue(100);
  const mouseY = useMotionValue(30);
  const glowOpacity = useMotionValue(0);

  const mouseXSpring = useSpring(x, { stiffness: 450, damping: 28, mass: 0.5 });
  const mouseYSpring = useSpring(y, { stiffness: 450, damping: 28, mass: 0.5 });

  const rotateX = useTransform(mouseYSpring, [-0.5, 0.5], [12, -12]);
  const rotateY = useTransform(mouseXSpring, [-0.5, 0.5], [-12, 12]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const width = rect.width;
    const height = rect.height;
    if (width === 0 || height === 0) return;

    const localX = e.clientX - rect.left;
    const localY = e.clientY - rect.top;

    mouseX.set(localX);
    mouseY.set(localY);
    glowOpacity.set(1);
    setIsHovered(true);

    const xPct = Math.max(-0.5, Math.min(0.5, localX / width - 0.5));
    const yPct = Math.max(-0.5, Math.min(0.5, localY / height - 0.5));
    x.set(xPct);
    y.set(yPct);
  };

  const handleMouseEnter = () => {
    setIsHovered(true);
    glowOpacity.set(1);
  };

  const handleMouseLeave = () => {
    x.set(0);
    y.set(0);
    glowOpacity.set(0);
    setIsHovered(false);
  };

  const bgGlow = useMotionTemplate`radial-gradient(140px circle at ${mouseX}px ${mouseY}px, ${feature.glowColor}, transparent 75%)`;

  // Focus resolution state: when hovered or when user scrolls to focal zone, reaches 100% crisp sharpness
  const isCrisp = isHovered || isGlobalFocused;

  return (
    <motion.div
      ref={containerRef}
      animate={isHovered ? { y: -5 } : { y: [0, -6, 0] }}
      transition={{ duration: 4 + (feature.delay % 3), repeat: Infinity, ease: "easeInOut", delay: feature.delay * 0.3 }}
      style={{ perspective: 1000 }}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className="relative select-none w-full"
    >
      {/* Modern Holographic Animated Tooltip on Hover */}
      <AnimatePresence>
        {isHovered && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.96 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="absolute bottom-full mb-3.5 left-1/2 -translate-x-1/2 z-50 pointer-events-none w-[275px] sm:w-[310px]"
          >
            <div className="relative rounded-2xl p-4 bg-slate-950/95 backdrop-blur-2xl border border-white/20 shadow-[0_20px_50px_rgba(0,0,0,0.85)] text-left overflow-hidden">
              {/* Top neon glow bar */}
              <div 
                className="absolute top-0 inset-x-0 h-1" 
                style={{ background: `linear-gradient(90deg, transparent, ${feature.accentColor}, transparent)` }} 
              />
              
              {/* Header with Icon, Full Title & Badge */}
              <div className="flex items-center gap-2.5 mb-2">
                <div className={`w-7 h-7 rounded-lg ${feature.bgClass} flex items-center justify-center border border-white/15 shrink-0 shadow-md`}>
                  <feature.icon className={`w-4 h-4 ${feature.textClass}`} style={{ filter: `drop-shadow(0 0 6px ${feature.accentColor})` }} />
                </div>
                <div className="min-w-0 flex-1">
                  <h4 className="text-sm font-black text-white leading-tight tracking-tight drop-shadow">
                    {feature.fullTitle || feature.text}
                  </h4>
                </div>
                {feature.tooltipTag && (
                  <span 
                    className="text-[9.5px] font-mono font-black uppercase px-2 py-0.5 rounded-full border border-white/10 shrink-0"
                    style={{ color: feature.accentColor, backgroundColor: `${feature.accentColor}20` }}
                  >
                    {feature.tooltipTag}
                  </span>
                )}
              </div>

              {/* Tooltip Description */}
              <p className="text-xs text-slate-300 leading-relaxed mb-2.5">
                {feature.tooltipText || feature.subtitle}
              </p>

              {/* Footer info / Action prompt */}
              <div className="pt-2 border-t border-white/10 flex items-center justify-between text-[11px] font-medium text-slate-400">
                <span className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full animate-ping" style={{ backgroundColor: feature.accentColor }} />
                  Módulo Disponível
                </span>
                <span className="font-bold flex items-center gap-1" style={{ color: feature.accentColor }}>
                  Acessar <ArrowRight className="w-3 h-3" />
                </span>
              </div>

              {/* Downward indicator notch */}
              <div 
                className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-3 h-3 rotate-45 bg-slate-950 border-r border-b border-white/20"
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        onClick={onClick}
        animate={{
          filter: isCrisp ? "blur(0px)" : "blur(2.2px)",
          opacity: isCrisp ? 1 : 0.62,
          scale: isHovered ? 1.03 : 1
        }}
        transition={{ 
          filter: { duration: 0.35, ease: "easeOut" },
          opacity: { duration: 0.35, ease: "easeOut" },
          scale: { duration: 0.2 }
        }}
        style={{
          rotateX,
          rotateY,
          transformStyle: "preserve-3d",
          transformPerspective: 1000,
        }}
        className={`group relative flex items-center gap-3 px-4 py-3.5 xl:px-4.5 xl:py-4 rounded-2xl border backdrop-blur-xl transition-all duration-300 cursor-pointer outline-none w-full text-left overflow-hidden ${
          isCrisp 
            ? 'bg-slate-900/85 border-white/20 shadow-[0_15px_30px_rgba(0,0,0,0.6)] ring-1 ring-white/10' 
            : 'bg-slate-900/40 border-white/5 shadow-none'
        }`}
      >
        {/* Mouse Radial Glow */}
        <motion.div 
          className="absolute inset-0 rounded-2xl pointer-events-none z-0 will-change-opacity"
          style={{ background: bgGlow, opacity: glowOpacity, transition: 'opacity 0.25s ease' }}
        />

        {/* Holographic Radar Circle Ring */}
        <div className="absolute -top-5 -right-5 w-20 h-20 rounded-full border border-white/5 group-hover:border-sky-400/25 transition-colors pointer-events-none z-0 flex items-center justify-center">
          <motion.div 
            animate={{ rotate: 360 }}
            transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
            className="w-14 h-14 rounded-full border border-dashed border-white/10 group-hover:border-sky-400/35 flex items-center justify-center"
          >
            <div className={`w-2 h-2 rounded-full ${feature.bgClass} opacity-30 group-hover:opacity-100 blur-[1px] transition-opacity`} />
          </motion.div>
        </div>

        {/* 3D Elevated Content */}
        <div style={{ transform: "translateZ(25px)" }} className="flex items-center gap-3 relative z-10 pointer-events-none w-full min-w-0">
          {/* Icon Box */}
          <div className={`w-10 h-10 ${feature.bgClass} rounded-xl flex items-center justify-center shadow-lg border border-white/10 shrink-0 group-hover:scale-110 transition-transform duration-200`}>
            <feature.icon className={`w-5 h-5 ${feature.textClass} drop-shadow-md`} style={{ filter: `drop-shadow(0 0 6px ${feature.accentColor})` }} />
          </div>

          {/* Text & Subtitle */}
          <div className="flex flex-col min-w-0 flex-1">
            <span className="text-white/95 font-bold tracking-wide text-sm sm:text-[15px] truncate drop-shadow-md group-hover:text-white transition-colors">
              {feature.text}
            </span>
            {feature.subtitle && (
              <span className="text-[10.5px] font-medium text-slate-400 truncate group-hover:text-slate-300 transition-colors">
                {feature.subtitle}
              </span>
            )}
          </div>

          {/* Glowing Beacon Dot */}
          <span 
            className={`w-2 h-2 rounded-full shrink-0 transition-opacity ${isCrisp ? 'opacity-100 animate-pulse' : 'opacity-30'}`}
            style={{ 
              backgroundColor: feature.accentColor,
              boxShadow: isCrisp ? `0 0 8px ${feature.accentColor}` : 'none'
            }} 
          />
        </div>
      </motion.button>
    </motion.div>
  );
};

interface FeatureCardData {
  icon: any;
  title: string;
  desc: string;
  code: string;
  tag: string;
  badge: string;
  colorScheme: 'sky' | 'indigo' | 'emerald' | 'purple' | 'amber' | 'rose';
  accentColor: string;
  glowColor: string;
  borderColor: string;
  bgGlow: string;
  initialRotateX: number;
  initialRotateY: number;
}

const Enhanced3DTiltCard = ({ card, index, delay }: { card: FeatureCardData; index: number; delay: number }) => {
  const [isHovered, setIsHovered] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Smooth springs for high agility without edge jitter
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const mouseX = useMotionValue(100);
  const mouseY = useMotionValue(100);
  const glowOpacity = useMotionValue(0);

  // Balanced spring physics: high responsiveness, perfect damping to eliminate all jitter
  const mouseXSpring = useSpring(x, { stiffness: 400, damping: 30, mass: 0.6 });
  const mouseYSpring = useSpring(y, { stiffness: 400, damping: 30, mass: 0.6 });

  // 3D rotation transforms
  const rotateX = useTransform(mouseYSpring, [-0.5, 0.5], [16, -16]);
  const rotateY = useTransform(mouseXSpring, [-0.5, 0.5], [-16, 16]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const width = rect.width;
    const height = rect.height;
    if (width === 0 || height === 0) return;

    const localX = e.clientX - rect.left;
    const localY = e.clientY - rect.top;

    mouseX.set(localX);
    mouseY.set(localY);
    glowOpacity.set(1);
    setIsHovered(true);

    const xPct = Math.max(-0.5, Math.min(0.5, localX / width - 0.5));
    const yPct = Math.max(-0.5, Math.min(0.5, localY / height - 0.5));
    x.set(xPct);
    y.set(yPct);
  };

  const handleMouseEnter = () => {
    setIsHovered(true);
    glowOpacity.set(1);
  };

  const handleMouseLeave = () => {
    x.set(0);
    y.set(0);
    glowOpacity.set(0);
    setIsHovered(false);
  };

  const glowBackground = useMotionTemplate`radial-gradient(320px circle at ${mouseX}px ${mouseY}px, ${card.bgGlow}, transparent 70%)`;

  // Mini sparkline micro-curves for each card type
  const sparklinePaths = [
    "M 0,16 C 25,18 45,4 70,8 C 95,12 120,2 145,10 C 170,18 185,6 200,4",
    "M 0,18 C 30,6 60,20 90,4 C 120,24 150,8 175,14 C 190,16 195,4 200,6",
    "M 0,14 C 25,22 55,6 80,12 C 110,20 140,4 165,16 C 185,10 195,8 200,4",
    "M 0,20 C 35,4 70,22 105,8 C 140,24 170,6 185,12 C 195,14 198,6 200,4",
    "M 0,12 C 30,12 50,24 75,4 C 100,24 125,8 150,18 C 175,6 190,12 200,8",
    "M 0,22 C 20,4 40,24 60,6 C 85,26 115,2 145,18 C 170,4 190,14 200,6"
  ];

  const currentSparkline = sparklinePaths[index % sparklinePaths.length];

  return (
    <motion.div
      ref={containerRef}
      initial={{ opacity: 0, y: 35 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.5, delay: delay * 0.7, ease: "easeOut" }}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className="h-full relative select-none"
      style={{ perspective: 1200 }}
    >
      {/* 3D transforming surface decoupled from the hit test container */}
      <motion.div
        animate={isHovered ? {
          y: -4,
          scale: 1.03
        } : {
          y: [0, -6, 0],
          scale: 1
        }}
        transition={{
          y: isHovered ? { duration: 0.2 } : { duration: 4 + (index % 3) * 0.5, repeat: Infinity, ease: "easeInOut" },
          scale: { duration: 0.2 }
        }}
        style={{
          transformStyle: "preserve-3d",
          rotateX,
          rotateY,
          transformPerspective: 1200,
          willChange: "transform"
        }}
        className={`group relative h-full rounded-3xl p-7 xl:p-8 bg-slate-900/85 backdrop-blur-xl border transition-colors duration-300 cursor-pointer overflow-hidden ${
          isHovered ? card.borderColor : 'border-slate-800/90 hover:border-slate-700'
        }`}
      >
        {/* Interactive Mouse Neon Radial Glow with GPU Acceleration */}
        <motion.div
          className="absolute inset-0 pointer-events-none z-0 will-change-opacity"
          style={{ background: glowBackground, opacity: glowOpacity, transition: 'opacity 0.25s ease' }}
        />

        {/* Cyber Holographic Grid Pattern */}
        <div 
          className="absolute inset-0 opacity-[0.03] group-hover:opacity-[0.08] transition-opacity duration-200 pointer-events-none z-0"
          style={{
            backgroundImage: `radial-gradient(circle at 1px 1px, ${card.accentColor} 1px, transparent 0)`,
            backgroundSize: '18px 18px'
          }}
        />

        {/* Dynamic Corner Radar / Beacon Ring */}
        <div className="absolute -bottom-10 -right-10 w-36 h-36 rounded-full border border-white/5 group-hover:border-sky-500/25 transition-colors pointer-events-none z-0 flex items-center justify-center">
          <motion.div 
            animate={{ rotate: 360 }}
            transition={{ duration: 12 + index * 1.5, repeat: Infinity, ease: "linear" }}
            className="w-24 h-24 rounded-full border border-dashed border-white/10 group-hover:border-sky-400/35 flex items-center justify-center"
          >
            <div className={`w-3 h-3 rounded-full ${card.glowColor} opacity-20 group-hover:opacity-90 blur-[2px] transition-opacity duration-200`} />
          </motion.div>
        </div>

        {/* Top Glow Accent Line */}
        <div 
          className={`absolute top-0 inset-x-8 h-[2px] bg-gradient-to-r from-transparent via-${card.colorScheme}-400/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200`}
        />

        {/* Card Content with High-Dynamic 3D Z-Depth (translateZ) */}
        <div style={{ transform: "translateZ(45px)" }} className="flex flex-col h-full relative z-10 w-full pointer-events-none">
          
          {/* Top Bar: 3D Elevated Icon & Cyber Code Tag */}
          <div className="flex items-center justify-between mb-5">
            {/* Elevated 3D Icon Box */}
            <div 
              style={{ transform: "translateZ(30px)" }}
              className={`relative w-14 h-14 rounded-2xl flex items-center justify-center bg-slate-800/90 border border-white/10 shadow-xl group-hover:scale-110 group-hover:border-${card.colorScheme}-400/50 transition-all duration-200`}
            >
              <div className={`absolute inset-0 rounded-2xl ${card.glowColor} opacity-20 group-hover:opacity-60 blur-md transition-opacity duration-200`} />
              <card.icon 
                className="w-7 h-7 text-white relative z-10 transition-transform duration-200 group-hover:scale-105" 
                style={{ filter: `drop-shadow(0 0 10px ${card.accentColor})` }} 
              />
            </div>

            {/* Cyber Header Tag */}
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono font-bold tracking-widest text-slate-400 group-hover:text-slate-100 transition-colors uppercase">
                {card.code}
              </span>
              <span className={`w-2 h-2 rounded-full ${card.glowColor} animate-pulse shadow-[0_0_10px_${card.accentColor}]`} />
            </div>
          </div>

          {/* Title & Description */}
          <div style={{ transform: "translateZ(35px)" }} className="mb-4">
            <h3 className="text-xl xl:text-2xl font-black text-white mb-2 tracking-tight group-hover:text-transparent group-hover:bg-clip-text group-hover:bg-gradient-to-r group-hover:from-white group-hover:to-sky-200 transition-all duration-200 drop-shadow-md">
              {card.title}
            </h3>
            <p className="text-sm xl:text-[15px] text-slate-300 leading-relaxed font-normal group-hover:text-slate-100 transition-colors duration-200 drop-shadow-sm">
              {card.desc}
            </p>
          </div>

          {/* Animated Cyber Sparkline Wave */}
          <div style={{ transform: "translateZ(25px)" }} className="relative w-full h-8 my-auto pt-1 overflow-visible">
            <svg viewBox="0 0 200 24" className="w-full h-full overflow-visible" preserveAspectRatio="none">
              <defs>
                <linearGradient id={`grad-card-${index}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={card.accentColor} stopOpacity={0.45} />
                  <stop offset="100%" stopColor={card.accentColor} stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <path
                d={`${currentSparkline} L 200,24 L 0,24 Z`}
                fill={`url(#grad-card-${index})`}
                opacity={isHovered ? 0.95 : 0.4}
                className="transition-opacity duration-200"
              />
              <motion.path
                d={currentSparkline}
                fill="none"
                stroke={card.accentColor}
                strokeWidth={2.2}
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{
                  filter: isHovered ? `drop-shadow(0 0 8px ${card.accentColor})` : `drop-shadow(0 0 4px ${card.accentColor})`
                }}
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 1, delay: index * 0.1, ease: "easeOut" }}
              />
              <circle
                cx={200}
                cy={index % 2 === 0 ? 4 : 6}
                r={3.5}
                fill={card.accentColor}
                className="animate-ping"
              />
              <circle
                cx={200}
                cy={index % 2 === 0 ? 4 : 6}
                r={3.5}
                fill={card.accentColor}
              />
            </svg>
          </div>

          {/* Bottom Meta & Status Pill */}
          <div style={{ transform: "translateZ(35px)" }} className="mt-4 pt-3.5 border-t border-white/5 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold font-mono tracking-wider bg-slate-800/90 border border-white/10 text-slate-200 flex items-center gap-1.5 group-hover:border-${card.colorScheme}-500/50 transition-colors shadow-sm`}>
                <span className={`w-1.5 h-1.5 rounded-full ${card.glowColor}`} />
                {card.badge}
              </span>
            </div>
            
            <div className="flex items-center gap-1 text-slate-400 group-hover:text-sky-300 transition-colors text-xs font-bold tracking-wider">
              <span>{card.tag}</span>
              <ArrowRight className="w-3.5 h-3.5 transform group-hover:translate-x-1.5 transition-transform duration-200" />
            </div>
          </div>

        </div>
      </motion.div>
    </motion.div>
  );
};

const GlassButton = ({ text, onClick }: { text: string, onClick: () => void }) => {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const glowOpacity = useMotionValue(0);
  
  const mouseXSpring = useSpring(x, { stiffness: 400, damping: 25 });
  const mouseYSpring = useSpring(y, { stiffness: 400, damping: 25 });
  
  const rotateX = useTransform(mouseYSpring, [-0.5, 0.5], ["15deg", "-15deg"]);
  const rotateY = useTransform(mouseXSpring, [-0.5, 0.5], ["-15deg", "15deg"]);
  
  const handleMouseMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const width = rect.width;
    const height = rect.height;
    const localX = e.clientX - rect.left;
    const localY = e.clientY - rect.top;
    
    mouseX.set(localX);
    mouseY.set(localY);
    glowOpacity.set(1);

    const xPct = localX / width - 0.5;
    const yPct = localY / height - 0.5;
    x.set(xPct);
    y.set(yPct);
  };
  
  const handleMouseLeave = () => {
    x.set(0);
    y.set(0);
    glowOpacity.set(0);
  };

  const glowBackground = useMotionTemplate`radial-gradient(150px circle at ${mouseX}px ${mouseY}px, rgba(14, 165, 233, 0.6), transparent 80%)`;

  return (
    <motion.div style={{ perspective: 1000 }} className="inline-block relative group/btn">
      <div className="absolute -inset-1 bg-gradient-to-r from-sky-500 via-indigo-500 to-purple-600 rounded-full blur-xl opacity-60 group-hover/btn:opacity-100 transition duration-1000 group-hover/btn:duration-200 animate-tilt"></div>
      <motion.button
        onClick={onClick}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        style={{
          rotateX,
          rotateY,
          transformStyle: "preserve-3d",
        }}
        className="relative px-12 py-6 bg-slate-900/60 backdrop-blur-2xl border border-white/20 rounded-full text-white font-black text-xl md:text-2xl uppercase tracking-widest shadow-[0_0_40px_rgba(14,165,233,0.4)] transition-all overflow-hidden block"
      >
        <motion.div 
           className="absolute inset-0 pointer-events-none z-0"
           style={{ background: glowBackground, opacity: glowOpacity, transition: 'opacity 0.3s ease' }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-sky-400/20 to-indigo-600/20 pointer-events-none" />
        <div style={{ transform: "translateZ(40px)" }} className="relative z-10 flex items-center justify-center gap-4 pointer-events-none">
          <Sparkles className="w-7 h-7 text-sky-400 group-hover/btn:scale-125 transition-transform drop-shadow-[0_0_10px_rgba(56,189,248,0.8)]" />
          <span className="drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] leading-none">{text}</span>
          <ArrowRight className="w-7 h-7 text-indigo-400 group-hover/btn:translate-x-3 transition-transform drop-shadow-[0_0_10px_rgba(99,102,241,0.8)]" />
        </div>
      </motion.button>
    </motion.div>
  );
};

const HeroButton = ({ onClick }: { onClick: () => void }) => {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const glowOpacity = useMotionValue(0);
  
  const mouseXSpring = useSpring(x, { stiffness: 400, damping: 25 });
  const mouseYSpring = useSpring(y, { stiffness: 400, damping: 25 });
  
  const rotateX = useTransform(mouseYSpring, [-0.5, 0.5], ["15deg", "-15deg"]);
  const rotateY = useTransform(mouseXSpring, [-0.5, 0.5], ["-15deg", "15deg"]);
  
  const handleMouseMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const width = rect.width;
    const height = rect.height;
    const localX = e.clientX - rect.left;
    const localY = e.clientY - rect.top;
    
    mouseX.set(localX);
    mouseY.set(localY);
    glowOpacity.set(1);

    const xPct = localX / width - 0.5;
    const yPct = localY / height - 0.5;
    x.set(xPct);
    y.set(yPct);
  };
  
  const handleMouseLeave = () => {
    x.set(0);
    y.set(0);
    glowOpacity.set(0);
  };

  const glowBackground = useMotionTemplate`radial-gradient(150px circle at ${mouseX}px ${mouseY}px, rgba(14, 165, 233, 0.4), transparent 80%)`;

  return (
    <motion.div style={{ perspective: 1000 }} className="relative group/btn inline-block">
      {/* Outer Glow */}
      <div className="absolute -inset-1 bg-gradient-to-r from-sky-500 via-indigo-500 to-purple-600 rounded-full blur-lg md:blur-xl opacity-70 group-hover/btn:opacity-100 transition duration-1000 group-hover/btn:duration-200 animate-tilt"></div>
      
      <motion.button
        onClick={onClick}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        style={{
          rotateX,
          rotateY,
          transformStyle: "preserve-3d",
        }}
        className="relative px-8 py-4 sm:px-10 sm:py-5 bg-slate-950/80 backdrop-blur-3xl rounded-full leading-none flex items-center divide-x divide-gray-600/50 border border-white/10 group-hover/btn:border-white/20 transition-colors shadow-[0_0_30px_rgba(14,165,233,0.3)] overflow-hidden cursor-pointer"
      >
        <motion.div 
           className="absolute inset-0 pointer-events-none z-0"
           style={{ background: glowBackground, opacity: glowOpacity, transition: 'opacity 0.3s ease' }}
        />
        
        <div style={{ transform: "translateZ(30px)" }} className="flex items-center relative z-10 w-full pointer-events-none">
            <span className="flex items-center space-x-3 pr-6 text-white font-bold text-lg sm:text-xl tracking-wider">
              <Hexagon className="w-6 h-6 text-sky-400 group-hover/btn:rotate-180 transition-transform duration-700 drop-shadow-[0_0_10px_rgba(56,189,248,0.6)]" />
              <span className="drop-shadow-md text-white/90 group-hover/btn:text-white transition-colors">Acessar Plataforma</span>
            </span>
            <span className="pl-6 text-indigo-400 group-hover/btn:text-sky-300 transition-colors duration-200">
              <ArrowRight className="w-6 h-6 transform group-hover/btn:translate-x-2 transition-transform duration-300 drop-shadow-[0_0_10px_rgba(99,102,241,0.6)]" />
            </span>
        </div>
      </motion.button>
    </motion.div>
  );
};



export const Home: React.FC = () => {
  const navigate = useNavigate();
  const { config, viewMode, setViewMode } = useApp();
  const containerRef = useRef<HTMLDivElement>(null);
  const [isScrolledFocused, setIsScrolledFocused] = useState(false);
  
  // If view mode is mobile, render the dedicated mobile layout
  if (viewMode === 'mobile') {
    return <MobileViewHub />;
  }
  
  // Create beautiful parallax effects tied to scroll
  const { scrollY, scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"]
  });

  useEffect(() => {
    const unsubscribe = scrollYProgress.on("change", (latest) => {
      // Focus zone: as soon as the user starts scrolling (> 0.02 and < 0.4), badges gain full resolution & crystal focus
      setIsScrolledFocused(latest > 0.02);
    });
    return () => unsubscribe();
  }, [scrollYProgress]);

  const backgroundY = useTransform(scrollYProgress, [0, 1], ["0%", "50%"]);
  const opacityHero = useTransform(scrollYProgress, [0, 0.45], [1, 0]);
  const scaleHero = useTransform(scrollYProgress, [0, 0.45], [1, 0.85]);

  return (
    <div ref={containerRef} className="relative w-full min-h-[200vh] overflow-x-hidden bg-slate-950">
      
      {/* Dynamic Scrolling Parallax Background */}
      <div className="fixed inset-0 w-full h-full overflow-hidden pointer-events-none z-0">
        <motion.div 
          style={{ y: backgroundY }}
          className="absolute inset-[-10%] w-[120%] h-[120%] bg-cover bg-center bg-no-repeat opacity-40 mix-blend-screen"
          // We use inset-[-10%] with scaled content so movement doesn't crop edges during parallax. 
          // If you mean "comer" because the image is scaled out, we'll swap it to pure contain with gradient:
        />
        <div 
          className="absolute inset-0 bg-cover bg-center bg-no-repeat opacity-40 mix-blend-screen bg-fixed"
          style={{ backgroundImage: `url('https://raw.githubusercontent.com/Buenotec/Papel_Parede_UNI_1/main/Papel_Parede_UNI_1.png')` }}
        />
        
        {/* Gradient Overlays */}
        <div className="absolute inset-0 bg-gradient-to-br from-slate-950/80 via-slate-950/60 to-indigo-950/90" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-transparent via-slate-950/50 to-slate-950" />
        
        {/* Animated Orbs */}
        <motion.div 
          animate={{ scale: [1, 1.2, 1], opacity: [0.3, 0.5, 0.3], rotate: [0, 90, 0] }}
          transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
          className="absolute top-1/4 left-1/4 w-[30vw] h-[30vw] bg-sky-500/20 rounded-full blur-[100px]"
        />
        <motion.div 
          animate={{ scale: [1, 1.5, 1], opacity: [0.2, 0.4, 0.2], rotate: [0, -90, 0] }}
          transition={{ duration: 15, repeat: Infinity, ease: "linear" }}
          className="absolute bottom-1/4 right-1/4 w-[40vw] h-[40vw] bg-indigo-500/20 rounded-full blur-[120px]"
        />

        {/* Floating Particles Network */}
        {Array.from({ length: 20 }).map((_, i) => (
          <FloatingParticle 
            key={i}
            delay={Math.random() * 5}
            duration={8 + Math.random() * 10}
            startX={`${Math.random() * 100}vw`}
            startY={`${Math.random() * 100}vh`}
            endX={`${Math.random() * 100}vw`}
            endY={`${Math.random() * 100}vh`}
            size={Math.random() * 4 + 2}
            color={i % 2 === 0 ? "bg-sky-400" : "bg-indigo-400"}
          />
        ))}
      </div>

      {/* Floating Top Mode Switcher */}
      <div className="fixed top-6 right-6 z-50 flex items-center gap-3">
        <MobileViewToggle viewMode={viewMode} onToggle={setViewMode} variant="pill" />
      </div>

      {/* Hero Section (100vh) */}
      <motion.div 
        style={{ opacity: opacityHero, scale: scaleHero }}
        className="relative z-20 flex flex-col items-center justify-center px-6 max-w-5xl mx-auto text-center w-full min-h-screen pt-10"
      >
        <motion.div
           initial={{ opacity: 0, scale: 0.5, rotateX: 90 }}
           animate={{ opacity: 1, scale: 1, rotateX: 0 }}
           transition={{ duration: 1, type: "spring", bounce: 0.5 }}
           style={{ perspective: 1000 }}
           className="mb-6 relative"
        >
          {/* Logo container with extreme neon glow */}
          <div className="relative w-36 h-36 md:w-48 md:h-48 rounded-[2.5rem] flex items-center justify-center shadow-[0_0_80px_rgba(56,189,248,0.2)] backdrop-blur-2xl border border-white/20 group">
             {/* Neon pulse rings */}
             <motion.div 
               animate={{ scale: [1, 1.5], opacity: [0.5, 0] }} 
               transition={{ duration: 2, repeat: Infinity, ease: "easeOut" }}
               className="absolute inset-0 rounded-[2.5rem] border border-sky-400/50" 
             />
             <motion.div 
               animate={{ scale: [1, 1.3], opacity: [0.8, 0] }} 
               transition={{ duration: 2, delay: 0.5, repeat: Infinity, ease: "easeOut" }}
               className="absolute inset-0 rounded-[2.5rem] border border-indigo-400/50" 
             />
             <div className="absolute inset-0 bg-gradient-to-tr from-sky-500/20 to-indigo-500/20 rounded-[2.5rem] opacity-50 group-hover:opacity-100 transition-opacity duration-500 blur-xl" />
             <div className="absolute inset-0 bg-slate-950/60 rounded-[2.5rem]" />
             <img src={config.logoUrl} alt="Logo" className="w-24 h-24 md:w-32 md:h-32 object-contain relative z-10 drop-shadow-[0_0_15px_rgba(255,255,255,0.5)] group-hover:scale-110 transition-transform duration-500" />
          </div>
        </motion.div>

        {/* Mode Selector Pill in Hero */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="mb-4 flex flex-col items-center"
        >
          <div className="flex items-center gap-2 mb-2">
            <span className="text-[11px] font-black uppercase tracking-widest text-sky-400/90">
              Seletor de Experiência:
            </span>
          </div>
          <MobileViewToggle viewMode={viewMode} onToggle={setViewMode} variant="hero" />
        </motion.div>

        <motion.h1 
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.3 }}
          className="text-5xl md:text-8xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white via-sky-200 to-indigo-200 tracking-tighter mb-4 filter drop-shadow-[0_0_30px_rgba(56,189,248,0.5)] drop-shadow-[0_0_10px_rgba(255,255,255,0.3)] uppercase relative"
        >
          {config.companyName || 'CHAMELEON BI'}
        </motion.h1>

        <motion.p 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.5 }}
          className="text-xl md:text-3xl text-sky-100/90 max-w-3xl mb-4 font-bold tracking-wide drop-shadow-[0_5px_15px_rgba(0,0,0,0.8)] [text-shadow:_0_0_20px_rgb(56_189_248_/_40%)]"
        >
          {config.subtitle || 'Viação UNI'}
        </motion.p>

        {/* Efeito Especial Camaleônico (White-label) com Inteligência de Alto Nível */}
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.9, delay: 0.65, type: "spring", stiffness: 90 }}
          className="relative max-w-4xl mb-12 px-2"
        >
          {/* Chameleon Aura Shimmer Background */}
          <div className="absolute -inset-1 bg-gradient-to-r from-teal-500/30 via-sky-500/30 to-purple-600/30 rounded-3xl blur-xl opacity-80 animate-pulse pointer-events-none" />
          
          <div className="relative p-[1.5px] rounded-3xl bg-gradient-to-r from-teal-400/50 via-sky-400/60 to-purple-500/50 shadow-[0_0_35px_rgba(14,165,233,0.3)] backdrop-blur-2xl">
            <div className="px-6 py-4 sm:px-8 sm:py-5 rounded-[22px] bg-slate-950/80 backdrop-blur-xl border border-white/10 flex items-center justify-center gap-3 sm:gap-4 text-center">
              <Sparkles className="w-5 h-5 text-teal-400 shrink-0 animate-spin drop-shadow-[0_0_8px_rgba(45,212,191,0.8)] hidden sm:block" style={{ animationDuration: '8s' }} />
              <p className="text-sm sm:text-base md:text-lg lg:text-xl font-semibold tracking-wide text-transparent bg-clip-text bg-gradient-to-r from-teal-200 via-sky-100 to-indigo-200 leading-relaxed drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)] [text-shadow:_0_0_25px_rgb(56_189_248_/_30%)]">
                {config.description || "Uma plataforma camaleônica (white-label) com inteligência de alto nível para tomar decisões e gerar insights."}
              </p>
              <Sparkles className="w-5 h-5 text-indigo-400 shrink-0 animate-spin drop-shadow-[0_0_8px_rgba(129,140,248,0.8)] hidden sm:block" style={{ animationDuration: '8s' }} />
            </div>
          </div>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1, delay: 0.7, type: "spring", stiffness: 100 }}
          className="relative flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-6 mb-12"
        >
          <HeroButton onClick={() => navigate('/dashboard')} />
          
          <motion.div style={{ perspective: 1000 }} className="relative group/pwa inline-block">
            {/* Outer Glow */}
            <div className="absolute -inset-1 bg-gradient-to-r from-emerald-500 via-teal-500 to-sky-500 rounded-full blur-lg md:blur-xl opacity-70 group-hover/pwa:opacity-100 transition duration-1000 group-hover/pwa:duration-200 animate-tilt"></div>
            
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => window.dispatchEvent(new CustomEvent('open-pwa-install'))}
              className="relative px-8 py-4 sm:px-10 sm:py-5 bg-slate-950/80 backdrop-blur-3xl rounded-full leading-none flex items-center justify-center gap-3 border border-emerald-500/30 group-hover/pwa:border-emerald-400/50 transition-colors shadow-[0_0_30px_rgba(16,185,129,0.3)] cursor-pointer overflow-hidden"
            >
              <Download className="w-6 h-6 text-emerald-400 group-hover/pwa:animate-bounce shrink-0 drop-shadow-[0_0_10px_rgba(16,185,129,0.6)]" />
              <span className="text-white font-bold text-lg sm:text-xl tracking-wider drop-shadow-md">Instalar App</span>
              <span className="px-2 py-0.5 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-black text-xs rounded-full uppercase shrink-0">PWA</span>
            </motion.button>
          </motion.div>
        </motion.div>

        {/* Floating Feature Badges (Hero) - Exactly 2 Rows with Scroll Focus & Optical Bokeh */}
        <div className="mt-auto pb-10 w-full max-w-6xl mx-auto flex flex-col items-center gap-3.5 px-2">
          {/* Row 1: Analytics, Power BI, Data Science & Data Intelligence (4 items) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-3.5 w-full">
            {[
              { 
                icon: Sparkles, 
                text: "Análises IA", 
                fullTitle: "Análises com IA",
                subtitle: "Insights em Linguagem Natural",
                tooltipText: "Gere análises automáticas e resumos executivos instantâneos com IA de última geração.",
                tooltipTag: "IA NATIVA",
                bgClass: "bg-sky-500/20", 
                textClass: "text-sky-400", 
                accentColor: "#38bdf8",
                glowColor: "rgba(56, 189, 248, 0.35)",
                delay: 0, 
                path: "/relatorios" 
              },
              { 
                icon: BarChart3, 
                text: "Power BI", 
                fullTitle: "Power BI & Dashboards",
                subtitle: "Dashboards & Embedded",
                tooltipText: "Conectores DirectQuery, relatórios interativos e integração com workspaces do Power BI.",
                tooltipTag: "POWER BI",
                bgClass: "bg-amber-500/20", 
                textClass: "text-amber-400", 
                accentColor: "#f59e0b",
                glowColor: "rgba(245, 158, 11, 0.35)",
                delay: 1, 
                path: "/relatorios" 
              },
              { 
                icon: Brain, 
                text: "Data Science", 
                fullTitle: "Data Science & ML",
                subtitle: "Modelos Preditivos & ML",
                tooltipText: "Modelos de clusterização preditiva, séries temporais e algoritmos estatísticos avançados.",
                tooltipTag: "PREDICTIVE",
                bgClass: "bg-fuchsia-500/20", 
                textClass: "text-fuchsia-400", 
                accentColor: "#d946ef",
                glowColor: "rgba(217, 70, 239, 0.35)",
                delay: 2, 
                path: "/dashboard" 
              },
              { 
                icon: Cpu, 
                text: "Intel. de Dados", 
                fullTitle: "Inteligência de Dados",
                subtitle: "Tomada de Decisão",
                tooltipText: "Transformação de dados brutos em decisões assertivas em tempo real com suporte contextual.",
                tooltipTag: "ESTRATÉGIA",
                bgClass: "bg-teal-500/20", 
                textClass: "text-teal-400", 
                accentColor: "#14b8a6",
                glowColor: "rgba(20, 184, 166, 0.35)",
                delay: 3, 
                path: "/dashboard" 
              }
            ].map((feature, idx) => (
              <TiltBadge 
                key={`hero-pill-r1-${idx}`} 
                feature={feature} 
                isGlobalFocused={isScrolledFocused}
                onClick={() => navigate(feature.path)} 
              />
            ))}
          </div>

          {/* Row 2: Data Engineering, Generative AI, Realtime & Governance (4 items) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-3.5 w-full">
            {[
              { 
                icon: Layers, 
                text: "Eng. de Dados", 
                fullTitle: "Engenharia de Dados",
                subtitle: "Data Lake & ETL Contínuo",
                tooltipText: "Pipelines automatizados de ingestão, orquestração e integração universal de ERPs e APIs.",
                tooltipTag: "DATA LAKE",
                bgClass: "bg-cyan-500/20", 
                textClass: "text-cyan-400", 
                accentColor: "#06b6d4",
                glowColor: "rgba(6, 182, 212, 0.35)",
                delay: 4, 
                path: "/relatorios" 
              },
              { 
                icon: Bot, 
                text: "IA Generativa", 
                fullTitle: "IA Generativa & Copilots",
                subtitle: "Copilots & Automação",
                tooltipText: "Assistentes conversacionais sob medida e automação de fluxos analíticos complexos.",
                tooltipTag: "COPILOTS",
                bgClass: "bg-rose-500/20", 
                textClass: "text-rose-400", 
                accentColor: "#f43f5e",
                glowColor: "rgba(244, 63, 94, 0.35)",
                delay: 5, 
                path: "/relatorios" 
              },
              { 
                icon: Activity, 
                text: "Tempo Real", 
                fullTitle: "Monitoramento Realtime",
                subtitle: "Streaming & KPIs Vivos",
                tooltipText: "Atualizações sub-segundo, visualização de streaming de eventos e painéis vivos a 60 FPS.",
                tooltipTag: "60 FPS",
                bgClass: "bg-indigo-500/20", 
                textClass: "text-indigo-400", 
                accentColor: "#818cf8",
                glowColor: "rgba(99, 102, 241, 0.35)",
                delay: 6, 
                path: "/dashboard" 
              },
              { 
                icon: Shield, 
                text: "Governança", 
                fullTitle: "Governança & LGPD",
                subtitle: "Auditoria & LGPD",
                tooltipText: "Controle de acesso granular (RBAC), auditoria completa e conformidade total com a LGPD.",
                tooltipTag: "100% SEGURO",
                bgClass: "bg-purple-500/20", 
                textClass: "text-purple-400", 
                accentColor: "#c084fc",
                glowColor: "rgba(192, 132, 252, 0.35)",
                delay: 7, 
                path: "/administracao" 
              }
            ].map((feature, idx) => (
              <TiltBadge 
                key={`hero-pill-r2-${idx}`} 
                feature={feature} 
                isGlobalFocused={isScrolledFocused}
                onClick={() => navigate(feature.path)} 
              />
            ))}
          </div>
        </div>
      </motion.div>

      <div className="relative z-20 w-full min-h-screen py-32 px-6 flex flex-col items-center justify-center">
        <motion.div 
          initial={{ opacity: 0, y: 100 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: false, amount: 0.3 }}
          transition={{ duration: 0.8, type: "spring" }}
          className="max-w-6xl mx-auto w-full"
        >
          <div className="text-center mb-20 relative">
            <div className="absolute inset-x-0 -top-10 h-40 bg-sky-500/10 blur-[100px] rounded-full pointer-events-none" />
            <h2 className="text-4xl md:text-6xl font-black text-transparent bg-clip-text bg-gradient-to-r from-sky-400 to-indigo-400 mb-6 uppercase tracking-tight filter drop-shadow-[0_0_30px_rgba(56,189,248,0.4)] drop-shadow-[0_0_10px_rgba(99,102,241,0.4)]">
              O Poder dos Seus Dados
            </h2>
            <p className="text-xl text-slate-300 max-w-3xl mx-auto leading-relaxed drop-shadow-[0_5px_10px_rgba(0,0,0,0.8)] [text-shadow:_0_0_15px_rgb(56_189_248_/_20%)] relative z-10">
              Tome decisões assertivas navegando por dezenas de relatórios inteligentes. Construída com tecnologia de ponta para empresas orientadas a dados.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[
              {
                icon: BarChart3,
                title: "Power BI & Analytics",
                desc: "Relatórios interativos e painéis Power BI integrados nativamente com DirectQuery e alta densidade visual.",
                code: "01 // POWER BI",
                tag: "Embed & DirectQuery",
                badge: "POWER BI",
                colorScheme: "amber" as const,
                accentColor: "#f59e0b",
                glowColor: "bg-amber-400",
                borderColor: "border-amber-500/40 shadow-[0_0_30px_rgba(245,158,11,0.25)]",
                bgGlow: "rgba(245, 158, 11, 0.22)",
                initialRotateX: 6,
                initialRotateY: -7
              },
              {
                icon: Brain,
                title: "Data Science & ML",
                desc: "Algoritmos preditivos avançados, clustering inteligente e projeções estatísticas automáticas para o seu negócio.",
                code: "02 // DATA SCIENCE",
                tag: "Machine Learning",
                badge: "AI PREDICTIVE",
                colorScheme: "purple" as const,
                accentColor: "#c084fc",
                glowColor: "bg-purple-400",
                borderColor: "border-purple-500/40 shadow-[0_0_30px_rgba(192,132,252,0.25)]",
                bgGlow: "rgba(192, 132, 252, 0.22)",
                initialRotateX: -5,
                initialRotateY: 7
              },
              {
                icon: Cpu,
                title: "Inteligência de Dados",
                desc: "Extração de insights estratégicos contínuos e tomada de decisão acelerada com suporte de IA contextual.",
                code: "03 // DATA INTEL",
                tag: "Decisão Estratégica",
                badge: "DECISÃO REAL",
                colorScheme: "emerald" as const,
                accentColor: "#34d399",
                glowColor: "bg-emerald-400",
                borderColor: "border-emerald-500/40 shadow-[0_0_30px_rgba(52,211,153,0.25)]",
                bgGlow: "rgba(52, 211, 153, 0.22)",
                initialRotateX: 7,
                initialRotateY: -5
              },
              {
                icon: Database,
                title: "Engenharia de Dados",
                desc: "Conexão universal com ERPs, bancos legados, Data Lakes e orquestração de pipelines em tempo real.",
                code: "04 // DATA OPS",
                tag: "Data Lake & ETL",
                badge: "NATIVO",
                colorScheme: "sky" as const,
                accentColor: "#38bdf8",
                glowColor: "bg-sky-400",
                borderColor: "border-sky-500/40 shadow-[0_0_30px_rgba(56,189,248,0.25)]",
                bgGlow: "rgba(56, 189, 248, 0.22)",
                initialRotateX: -6,
                initialRotateY: -6
              },
              {
                icon: Shield,
                title: "Governança & Segurança",
                desc: "Governança estrita, controle granular de acessos, auditoria completa e conformidade total com a LGPD.",
                code: "05 // ZERO-TRUST",
                tag: "LGPD & RBAC",
                badge: "100% SEGURO",
                colorScheme: "indigo" as const,
                accentColor: "#818cf8",
                glowColor: "bg-indigo-400",
                borderColor: "border-indigo-500/40 shadow-[0_0_30px_rgba(99,102,241,0.25)]",
                bgGlow: "rgba(99, 102, 241, 0.22)",
                initialRotateX: 5,
                initialRotateY: 7
              },
              {
                icon: Zap,
                title: "Performance Extrema",
                desc: "Processamento ultra-otimizado com cache inteligente para carregamentos instantâneos a 60 FPS.",
                code: "06 // TURBO",
                tag: "60 FPS & Turbo",
                badge: "0.2ms ULTRA",
                colorScheme: "rose" as const,
                accentColor: "#fb7185",
                glowColor: "bg-rose-400",
                borderColor: "border-rose-500/40 shadow-[0_0_30px_rgba(251,113,133,0.25)]",
                bgGlow: "rgba(251, 113, 133, 0.22)",
                initialRotateX: -7,
                initialRotateY: 5
              },
            ].map((card, i) => (
              <Enhanced3DTiltCard key={i} card={card} index={i} delay={i * 0.12} />
            ))}
          </div>

          <div className="mt-24 text-center pb-24 md:pb-32">
            <GlassButton text="Iniciar Jornada" onClick={() => navigate('/dashboard')} />
          </div>
        </motion.div>
      </div>
    </div>
  );
};
