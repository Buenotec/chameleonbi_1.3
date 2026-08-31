import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Download, X, Laptop, Smartphone, Check, Copy, ExternalLink, Sparkles, ShieldCheck, HelpCircle } from 'lucide-react';

interface PWAInstallModalProps {
  isOpen: boolean;
  onClose: () => void;
  deferredPrompt: any;
  onInstallSuccess?: () => void;
}

export const PWAInstallModal: React.FC<PWAInstallModalProps> = ({
  isOpen,
  onClose,
  deferredPrompt,
  onInstallSuccess
}) => {
  const [activeTab, setActiveTab] = useState<'desktop' | 'android' | 'ios'>('desktop');
  const [copied, setCopied] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);
  const [isPromoting, setIsPromoting] = useState(false);

  useEffect(() => {
    // Detect OS / device
    const userAgent = navigator.userAgent || '';
    if (/iPad|iPhone|iPod/.test(userAgent) && !(window as any).MSStream) {
      setActiveTab('ios');
    } else if (/android/i.test(userAgent)) {
      setActiveTab('android');
    } else {
      setActiveTab('desktop');
    }

    // Detect if already installed / running in standalone mode
    const standalone = window.matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone === true;
    setIsStandalone(standalone);
  }, [isOpen]);

  if (!isOpen) return null;

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      try {
        setIsPromoting(true);
        deferredPrompt.prompt();
        const { outcome } = await deferredPrompt.userChoice;
        console.log(`PWA install prompt outcome: ${outcome}`);
        if (outcome === 'accepted') {
          setIsStandalone(true);
          if (onInstallSuccess) onInstallSuccess();
        }
      } catch (err) {
        console.warn('Error triggering install prompt:', err);
      } finally {
        setIsPromoting(false);
      }
    }
  };

  const copyUrl = () => {
    const url = window.location.origin + window.location.pathname;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[350] flex items-center justify-center p-4 overflow-y-auto">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-slate-950/85 backdrop-blur-md cursor-pointer"
        />

        {/* Modal Window */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 20 }}
          className="relative bg-slate-900 border border-white/10 w-full max-w-xl rounded-[32px] overflow-hidden shadow-2xl z-10 my-8"
        >
          {/* Neon Header Accent Line */}
          <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-sky-500 via-emerald-400 to-indigo-500" />

          <div className="p-6 sm:p-8">
            {/* Top Bar */}
            <div className="flex justify-between items-start mb-6">
              <div className="flex items-center gap-3">
                <div className="w-14 h-14 bg-gradient-to-br from-sky-500/20 to-emerald-500/20 rounded-2xl flex items-center justify-center border border-sky-500/30 shadow-lg shadow-sky-500/10">
                  <Download className="w-7 h-7 text-sky-400 animate-bounce" />
                </div>
                <div>
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] font-black uppercase tracking-wider mb-1">
                    <Sparkles className="w-3 h-3" /> Instalação Fácil
                  </div>
                  <h3 className="text-xl sm:text-2xl font-black text-white tracking-tight">Instalar como App no Sistema</h3>
                </div>
              </div>
              <button
                onClick={onClose}
                className="p-2 hover:bg-white/10 rounded-full text-slate-400 hover:text-white transition-colors cursor-pointer"
                title="Fechar"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            {/* Standalone Banner if already installed */}
            {isStandalone ? (
              <div className="mb-6 p-4 bg-emerald-950/60 border border-emerald-500/40 rounded-2xl flex items-center gap-3 text-emerald-300">
                <ShieldCheck className="w-8 h-8 text-emerald-400 shrink-0" />
                <div>
                  <p className="font-bold text-sm">Aplicativo já Instalado!</p>
                  <p className="text-xs text-emerald-200/80">Você está utilizando a versão nativa standalone do CHAMELEON IQ-BI no seu dispositivo.</p>
                </div>
              </div>
            ) : null}

            {/* Direct Prompt Button if available */}
            {deferredPrompt && !isStandalone && (
              <div className="mb-6 bg-gradient-to-r from-sky-900/40 via-indigo-900/40 to-slate-900/80 p-5 rounded-2xl border border-sky-500/30">
                <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-bold text-white flex items-center gap-2">
                      <span className="w-2.5 h-2.5 bg-emerald-400 rounded-full animate-ping" />
                      Pronto para instalar em 1 clique!
                    </p>
                    <p className="text-xs text-slate-300 mt-1">O seu navegador detectou compatibilidade nativa com 1 clique.</p>
                  </div>
                  <button
                    onClick={handleInstallClick}
                    disabled={isPromoting}
                    className="w-full sm:w-auto px-6 py-3.5 bg-gradient-to-r from-emerald-500 to-sky-500 hover:from-emerald-400 hover:to-sky-400 text-slate-950 font-black text-sm uppercase tracking-wider rounded-xl transition-all shadow-lg shadow-emerald-500/20 active:scale-95 cursor-pointer shrink-0 flex items-center justify-center gap-2"
                  >
                    <Download className="w-5 h-5 text-slate-950" />
                    {isPromoting ? 'Instalando...' : 'Instalar Agora'}
                  </button>
                </div>
              </div>
            )}

            <p className="text-slate-300 text-sm mb-6 leading-relaxed">
              Instale a plataforma como um aplicativo no seu computador ou celular para ter acesso instantâneo na área de trabalho ou tela de início, carregamento veloz e tela inteira sem barras.
            </p>

            {/* Tab Selectors for Browser/Platform Guides */}
            <div className="flex bg-slate-950/80 p-1 rounded-2xl border border-white/10 mb-6 gap-1">
              <button
                onClick={() => setActiveTab('desktop')}
                className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
                  activeTab === 'desktop' ? 'bg-sky-500 text-white shadow-lg shadow-sky-500/20' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Laptop className="w-4 h-4" /> Computador (Chrome/Edge)
              </button>
              <button
                onClick={() => setActiveTab('android')}
                className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
                  activeTab === 'android' ? 'bg-sky-500 text-white shadow-lg shadow-sky-500/20' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Smartphone className="w-4 h-4" /> Android
              </button>
              <button
                onClick={() => setActiveTab('ios')}
                className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
                  activeTab === 'ios' ? 'bg-sky-500 text-white shadow-lg shadow-sky-500/20' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Smartphone className="w-4 h-4" /> iPhone / iPad
              </button>
            </div>

            {/* Platform Instructions Content */}
            <div className="space-y-3 min-h-[180px]">
              {activeTab === 'desktop' && (
                <div className="space-y-3">
                  <div className="p-4 bg-white/5 rounded-2xl border border-white/5 flex items-start gap-3">
                    <div className="w-7 h-7 bg-sky-500/20 text-sky-400 rounded-lg flex items-center justify-center shrink-0 font-bold text-xs">
                      1
                    </div>
                    <div className="text-xs text-slate-300 leading-relaxed">
                      <strong className="text-white block text-sm mb-0.5">Pela Barra de Endereços (Mais Rápido):</strong>
                      No Chrome ou Edge, clique no ícone de <strong className="text-sky-400">Instalação / Monitor com Seta</strong> na parte superior direita da barra de navegação/URL e clique em <strong>"Instalar"</strong>.
                    </div>
                  </div>

                  <div className="p-4 bg-white/5 rounded-2xl border border-white/5 flex items-start gap-3">
                    <div className="w-7 h-7 bg-indigo-500/20 text-indigo-400 rounded-lg flex items-center justify-center shrink-0 font-bold text-xs">
                      2
                    </div>
                    <div className="text-xs text-slate-300 leading-relaxed">
                      <strong className="text-white block text-sm mb-0.5">Pelo Menu do Navegador:</strong>
                      Clique nos <strong>3 pontos</strong> (canto superior direito do Chrome/Edge) &gt; selecione <strong className="text-indigo-300">"Transmitir, salvar e compartilhar"</strong> &gt; clique em <strong className="text-sky-300">"Instalar página como app..."</strong>.
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'android' && (
                <div className="space-y-3">
                  <div className="p-4 bg-white/5 rounded-2xl border border-white/5 flex items-start gap-3">
                    <div className="w-7 h-7 bg-emerald-500/20 text-emerald-400 rounded-lg flex items-center justify-center shrink-0 font-bold text-xs">
                      1
                    </div>
                    <div className="text-xs text-slate-300 leading-relaxed">
                      <strong className="text-white block text-sm mb-0.5">Chrome / Edge no Android:</strong>
                      Toque no menu de <strong className="text-white">3 pontos vertical</strong> no canto superior direito do navegador.
                    </div>
                  </div>

                  <div className="p-4 bg-white/5 rounded-2xl border border-white/5 flex items-start gap-3">
                    <div className="w-7 h-7 bg-emerald-500/20 text-emerald-400 rounded-lg flex items-center justify-center shrink-0 font-bold text-xs">
                      2
                    </div>
                    <div className="text-xs text-slate-300 leading-relaxed">
                      <strong className="text-white block text-sm mb-0.5">Adicionar à Tela Inicial:</strong>
                      Toque em <strong className="text-emerald-400">"Instalar aplicativo"</strong> ou <strong className="text-emerald-400">"Adicionar à tela inicial"</strong> e confirme.
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'ios' && (
                <div className="space-y-3">
                  <div className="p-4 bg-white/5 rounded-2xl border border-white/5 flex items-start gap-3">
                    <div className="w-7 h-7 bg-purple-500/20 text-purple-400 rounded-lg flex items-center justify-center shrink-0 font-bold text-xs">
                      1
                    </div>
                    <div className="text-xs text-slate-300 leading-relaxed">
                      <strong className="text-white block text-sm mb-0.5">Safari no iPhone / iPad:</strong>
                      Abra este site no Safari e toque no botão de <strong className="text-purple-300">Compartilhar</strong> (o quadrado com uma seta apontada para cima no rodapé).
                    </div>
                  </div>

                  <div className="p-4 bg-white/5 rounded-2xl border border-white/5 flex items-start gap-3">
                    <div className="w-7 h-7 bg-purple-500/20 text-purple-400 rounded-lg flex items-center justify-center shrink-0 font-bold text-xs">
                      2
                    </div>
                    <div className="text-xs text-slate-300 leading-relaxed">
                      <strong className="text-white block text-sm mb-0.5">Tela de Início:</strong>
                      Role o menu de opções para baixo e toque em <strong className="text-purple-300">"Adicionar à Tela de Início"</strong>.
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Bottom Actions */}
            <div className="mt-8 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3">
              <button
                onClick={copyUrl}
                className="w-full sm:w-auto px-4 py-3 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer"
                title="Copiar link da aplicação"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                {copied ? 'Link Copiado!' : 'Copiar Link do App'}
              </button>

              <button
                onClick={onClose}
                className="w-full sm:w-auto px-8 py-3 bg-sky-500 hover:bg-sky-400 text-white font-bold text-xs uppercase tracking-wider rounded-xl transition-all shadow-lg shadow-sky-500/20 active:scale-95 cursor-pointer"
              >
                Entendi
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
