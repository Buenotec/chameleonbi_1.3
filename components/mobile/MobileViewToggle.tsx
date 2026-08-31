import React from 'react';
import { Monitor, Smartphone } from 'lucide-react';
import { motion } from 'framer-motion';
import { ViewMode } from '../../types';

interface MobileViewToggleProps {
  viewMode: ViewMode;
  onToggle: (mode: ViewMode) => void;
  className?: string;
  variant?: 'pill' | 'compact' | 'hero';
}

export const MobileViewToggle: React.FC<MobileViewToggleProps> = ({
  viewMode,
  onToggle,
  className = '',
  variant = 'pill'
}) => {
  if (variant === 'hero') {
    return (
      <div className={`flex items-center p-1.5 bg-slate-900/80 dark:bg-slate-900/90 backdrop-blur-xl rounded-2xl border border-white/15 shadow-2xl ${className}`}>
        <button
          type="button"
          onClick={() => onToggle('web')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-black transition-all duration-300 cursor-pointer ${
            viewMode === 'web'
              ? 'bg-gradient-to-r from-sky-500 to-indigo-600 text-white shadow-[0_0_20px_rgba(56,189,248,0.5)] scale-[1.02]'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Monitor className="w-4 h-4" />
          <span>Layout Web</span>
        </button>

        <button
          type="button"
          onClick={() => onToggle('mobile')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-black transition-all duration-300 cursor-pointer ${
            viewMode === 'mobile'
              ? 'bg-gradient-to-r from-teal-400 to-emerald-500 text-slate-950 shadow-[0_0_20px_rgba(45,212,191,0.5)] scale-[1.02]'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Smartphone className="w-4 h-4" />
          <span>Layout Mobile</span>
          <span className="ml-1 px-1.5 py-0.5 bg-emerald-400/20 text-emerald-300 text-[10px] uppercase font-black rounded-full">
            App
          </span>
        </button>
      </div>
    );
  }

  if (variant === 'compact') {
    return (
      <div className={`flex items-center bg-black/40 dark:bg-slate-900/80 p-1 rounded-xl border border-white/10 ${className}`}>
        <button
          type="button"
          onClick={() => onToggle(viewMode === 'web' ? 'mobile' : 'web')}
          title={`Alternar para modo ${viewMode === 'web' ? 'Mobile' : 'Web'}`}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold transition-all text-sky-400 hover:text-white cursor-pointer"
        >
          {viewMode === 'web' ? (
            <>
              <Monitor className="w-3.5 h-3.5 text-sky-400" />
              <span className="hidden sm:inline">Web</span>
            </>
          ) : (
            <>
              <Smartphone className="w-3.5 h-3.5 text-emerald-400" />
              <span className="hidden sm:inline">Mobile</span>
            </>
          )}
        </button>
      </div>
    );
  }

  return (
    <div className={`flex items-center p-1 bg-slate-900/70 dark:bg-slate-900/80 light:bg-slate-200/90 rounded-2xl border border-white/10 dark:border-white/10 light:border-slate-300 backdrop-blur-md shadow-inner transition-all ${className}`}>
      <button
        type="button"
        onClick={() => onToggle('web')}
        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all duration-300 cursor-pointer ${
          viewMode === 'web'
            ? 'bg-sky-500 text-white shadow-md'
            : 'text-slate-400 dark:text-slate-400 light:text-slate-600 hover:text-white dark:hover:text-white'
        }`}
      >
        <Monitor className="w-3.5 h-3.5" />
        <span>Web</span>
      </button>
      <button
        type="button"
        onClick={() => onToggle('mobile')}
        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all duration-300 cursor-pointer ${
          viewMode === 'mobile'
            ? 'bg-emerald-500 text-white shadow-md'
            : 'text-slate-400 dark:text-slate-400 light:text-slate-600 hover:text-white dark:hover:text-white'
        }`}
      >
        <Smartphone className="w-3.5 h-3.5" />
        <span>Mobile</span>
      </button>
    </div>
  );
};
