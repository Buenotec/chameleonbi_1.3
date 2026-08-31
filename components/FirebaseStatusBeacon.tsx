import React, { useState, useEffect, useCallback } from 'react';
import { 
  Database, 
  Activity, 
  CheckCircle2, 
  AlertTriangle, 
  XCircle, 
  RefreshCw, 
  ExternalLink, 
  Settings, 
  ShieldCheck, 
  Zap, 
  Copy, 
  Check, 
  X,
  Server,
  Cloud,
  Globe,
  Radio
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../App';
import { 
  checkFirebaseHealth, 
  FirebaseHealthInfo, 
  getFirebaseConsoleLinks, 
  firebaseConfig,
  isCustomConfigActive
} from '../services/firebase';

interface FirebaseStatusBeaconProps {
  variant?: 'compact' | 'full' | 'pill';
  showLabel?: boolean;
  className?: string;
  onOpenAdminFirebaseTab?: () => void;
}

export const FirebaseStatusBeacon: React.FC<FirebaseStatusBeaconProps> = ({
  variant = 'compact',
  showLabel = true,
  className = '',
  onOpenAdminFirebaseTab
}) => {
  const { syncData, isSyncing, addNotification } = useApp();
  const navigate = useNavigate();

  const [health, setHealth] = useState<FirebaseHealthInfo>({
    isConfigured: true,
    isInitialized: true,
    status: 'testing',
    latencyMs: 0,
    projectId: firebaseConfig.projectId || 'bi-explorer-pro',
    authDomain: firebaseConfig.authDomain || '',
    isCustomConfig: isCustomConfigActive,
    lastCheckedAt: '--:--',
    firestoreState: 'idle',
    authState: 'ready',
    message: 'Verificando conexão...'
  });

  const [isChecking, setIsChecking] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [copiedDiag, setCopiedDiag] = useState(false);

  const runHealthCheck = useCallback(async () => {
    setIsChecking(true);
    try {
      const result = await checkFirebaseHealth();
      setHealth(result);
    } catch (err: any) {
      setHealth(prev => ({
        ...prev,
        status: 'error',
        message: err?.message || 'Falha ao testar conexão'
      }));
    } finally {
      setIsChecking(false);
    }
  }, []);

  // Run initial health check and periodically every 45s
  useEffect(() => {
    runHealthCheck();
    const interval = setInterval(runHealthCheck, 45000);
    return () => clearInterval(interval);
  }, [runHealthCheck]);

  const consoleLinks = getFirebaseConsoleLinks(health.projectId);

  const handleCopyDiagnostics = () => {
    const diagReport = JSON.stringify({
      timestamp: new Date().toISOString(),
      projectId: health.projectId,
      authDomain: health.authDomain,
      status: health.status,
      latencyMs: health.latencyMs,
      firestoreState: health.firestoreState,
      authState: health.authState,
      isCustomConfig: health.isCustomConfig,
      message: health.message
    }, null, 2);

    navigator.clipboard.writeText(diagReport);
    setCopiedDiag(true);
    setTimeout(() => setCopiedDiag(false), 2000);
    addNotification({
      title: 'Diagnóstico Copiado',
      desc: 'Relatório técnico de conexão Firebase copiado com sucesso.',
      icon: 'CheckCircle2',
      color: 'sky'
    });
  };

  const handleOpenConfig = () => {
    setIsModalOpen(false);
    if (onOpenAdminFirebaseTab) {
      onOpenAdminFirebaseTab();
    } else {
      navigate('/administracao');
      window.dispatchEvent(new CustomEvent('bi_open_admin_tab', { detail: { tab: 'firebase' } }));
    }
  };

  // Color mappings
  const getStatusColor = () => {
    if (isChecking) return 'amber';
    if (health.status === 'healthy') return 'emerald';
    if (health.status === 'warning') return 'amber';
    return 'rose';
  };

  const color = getStatusColor();

  return (
    <>
      {/* Visual Beacon Trigger Button */}
      <div className={`relative inline-flex items-center ${className}`}>
        <motion.button
          type="button"
          onClick={() => setIsModalOpen(true)}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className={`group flex items-center gap-2 px-2.5 py-1.5 rounded-full border text-xs font-bold transition-all cursor-pointer shadow-sm ${
            color === 'emerald'
              ? 'bg-emerald-950/40 text-emerald-300 border-emerald-500/40 hover:bg-emerald-900/60 hover:border-emerald-400 hover:shadow-[0_0_15px_rgba(16,185,129,0.3)]'
              : color === 'amber'
              ? 'bg-amber-950/40 text-amber-300 border-amber-500/40 hover:bg-amber-900/60 hover:border-amber-400 hover:shadow-[0_0_15px_rgba(245,158,11,0.3)]'
              : 'bg-rose-950/40 text-rose-300 border-rose-500/40 hover:bg-rose-900/60 hover:border-rose-400 hover:shadow-[0_0_15px_rgba(244,63,94,0.3)]'
          }`}
          title={`Farol Firebase: ${health.message} (Clique para Diagnóstico & Configuração)`}
        >
          {/* Traffic light glowing beacon */}
          <div className="relative flex items-center justify-center">
            <span 
              className={`w-2.5 h-2.5 rounded-full transition-colors duration-300 ${
                color === 'emerald' ? 'bg-emerald-400' : color === 'amber' ? 'bg-amber-400' : 'bg-rose-400'
              }`} 
            />
            <span 
              className={`absolute w-4 h-4 rounded-full animate-ping opacity-75 ${
                color === 'emerald' ? 'bg-emerald-400' : color === 'amber' ? 'bg-amber-400' : 'bg-rose-400'
              }`} 
            />
          </div>

          <Database className={`w-3.5 h-3.5 ${isChecking ? 'animate-spin' : ''}`} />

          {showLabel && (
            <div className="flex items-center gap-1.5 leading-none">
              <span className="hidden sm:inline font-semibold">Firebase</span>
              {health.latencyMs > 0 && (
                <span className="text-[10px] opacity-80 font-mono hidden md:inline">
                  {health.latencyMs}ms
                </span>
              )}
            </div>
          )}

          {health.isCustomConfig && (
            <span className="w-1.5 h-1.5 rounded-full bg-sky-400" title="Configuração Personalizada Ativa" />
          )}
        </motion.button>
      </div>

      {/* Interactive Diagnostics & Firebase Health Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-[260] flex items-center justify-center p-4 overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 15 }}
              className="bg-slate-900 border border-slate-700/80 text-slate-100 w-full max-w-lg rounded-3xl p-6 md:p-7 shadow-2xl relative shadow-black/60 overflow-hidden"
            >
              {/* Top ambient glow */}
              <div 
                className={`absolute top-0 left-0 right-0 h-1.5 ${
                  color === 'emerald'
                    ? 'bg-gradient-to-r from-emerald-500 via-teal-400 to-sky-500'
                    : color === 'amber'
                    ? 'bg-gradient-to-r from-amber-500 via-orange-400 to-yellow-500'
                    : 'bg-gradient-to-r from-rose-500 via-red-400 to-pink-500'
                }`}
              />

              {/* Header */}
              <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-800">
                <div className="flex items-center gap-3">
                  <div className={`p-3 rounded-2xl border ${
                    color === 'emerald'
                      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                      : color === 'amber'
                      ? 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                      : 'bg-rose-500/10 border-rose-500/30 text-rose-400'
                  }`}>
                    <Radio className="w-6 h-6 animate-pulse" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-lg text-white">Status da Conexão Firebase</h3>
                      <span className={`px-2 py-0.5 text-[10px] font-black rounded-full uppercase tracking-wider ${
                        color === 'emerald'
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                          : color === 'amber'
                          ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                          : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                      }`}>
                        {isChecking ? 'Verificando...' : health.status === 'healthy' ? 'Saudável' : health.status === 'warning' ? 'Atenção' : 'Erro'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Monitoramento em tempo real do banco de dados na nuvem e autenticação
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Status Banner */}
              <div className={`my-5 p-4 rounded-2xl border flex items-center justify-between gap-3 ${
                color === 'emerald'
                  ? 'bg-emerald-950/30 border-emerald-500/30 text-emerald-200'
                  : color === 'amber'
                  ? 'bg-amber-950/30 border-amber-500/30 text-amber-200'
                  : 'bg-rose-950/30 border-rose-500/30 text-rose-200'
              }`}>
                <div className="flex items-center gap-3">
                  {color === 'emerald' ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                  ) : color === 'amber' ? (
                    <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />
                  ) : (
                    <XCircle className="w-5 h-5 text-rose-400 shrink-0" />
                  )}
                  <div>
                    <div className="text-xs font-bold leading-tight">{health.message}</div>
                    <div className="text-[10px] text-slate-400 mt-0.5">
                      Última checagem: {health.lastCheckedAt} • Ping: {health.latencyMs > 0 ? `${health.latencyMs}ms` : 'N/A'}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={runHealthCheck}
                  disabled={isChecking}
                  className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white flex items-center gap-1.5 transition-all shrink-0 border border-slate-700 active:scale-95"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isChecking ? 'animate-spin' : ''}`} />
                  <span>Testar</span>
                </button>
              </div>

              {/* Diagnostic Grid */}
              <div className="grid grid-cols-2 gap-3 mb-5">
                <div className="p-3.5 bg-slate-800/60 rounded-2xl border border-slate-800">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                      <Cloud className="w-3 h-3 text-sky-400" /> Firestore Database
                    </span>
                    <span className={`w-2 h-2 rounded-full ${health.firestoreState === 'connected' ? 'bg-emerald-400' : 'bg-amber-400'}`} />
                  </div>
                  <div className="text-sm font-bold text-white capitalize">
                    {health.firestoreState === 'connected' ? 'Operacional' : health.firestoreState === 'permission-denied' ? 'Regras Restritas' : 'Offline / Local'}
                  </div>
                  <div className="text-[10px] text-slate-400 mt-0.5">
                    Latência: {health.latencyMs}ms
                  </div>
                </div>

                <div className="p-3.5 bg-slate-800/60 rounded-2xl border border-slate-800">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                      <ShieldCheck className="w-3 h-3 text-indigo-400" /> Autenticação
                    </span>
                    <span className="w-2 h-2 rounded-full bg-emerald-400" />
                  </div>
                  <div className="text-sm font-bold text-white">
                    {health.authState === 'ready' ? 'Google / Email Pronto' : 'Aguardando'}
                  </div>
                  <div className="text-[10px] text-slate-400 mt-0.5">
                    OAuth & Anon SignIn
                  </div>
                </div>

                <div className="p-3.5 bg-slate-800/60 rounded-2xl border border-slate-800">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                    Projeto Firebase
                  </div>
                  <div className="text-xs font-mono font-bold text-sky-300 truncate" title={health.projectId}>
                    {health.projectId}
                  </div>
                  <div className="text-[10px] text-slate-400 mt-0.5">
                    {health.isCustomConfig ? 'Customizado pelo usuário' : 'Padrão / Demonstração'}
                  </div>
                </div>

                <div className="p-3.5 bg-slate-800/60 rounded-2xl border border-slate-800">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                    Domínio de Auth
                  </div>
                  <div className="text-xs font-mono font-bold text-slate-300 truncate" title={health.authDomain}>
                    {health.authDomain || 'Não definido'}
                  </div>
                  <div className="text-[10px] text-slate-400 mt-0.5">
                    {window.location.hostname}
                  </div>
                </div>
              </div>

              {/* Quick Actions & Links */}
              <div className="space-y-2 pt-2 border-t border-slate-800">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Atalhos Rápidos e Gestão
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={handleOpenConfig}
                    className="flex items-center justify-center gap-2 p-2.5 bg-sky-500/10 hover:bg-sky-500/20 text-sky-400 border border-sky-500/30 rounded-xl text-xs font-bold transition-all"
                  >
                    <Settings className="w-4 h-4" />
                    <span>Configurar Firebase (Admin)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      syncData();
                      runHealthCheck();
                    }}
                    disabled={isSyncing}
                    className="flex items-center justify-center gap-2 p-2.5 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-xl text-xs font-bold transition-all"
                  >
                    <Zap className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} />
                    <span>Sincronizar Agora</span>
                  </button>
                </div>

                <div className="flex gap-2 pt-2">
                  <a
                    href={consoleLinks.firestoreData}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 flex items-center justify-center gap-1.5 p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-semibold rounded-xl transition-all"
                  >
                    <Database className="w-3.5 h-3.5 text-sky-400" />
                    <span>Console Firestore</span>
                    <ExternalLink className="w-3 h-3 text-slate-400" />
                  </a>

                  <button
                    type="button"
                    onClick={handleCopyDiagnostics}
                    className="flex items-center justify-center gap-1.5 p-2 px-3 bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-semibold rounded-xl transition-all"
                    title="Copiar Relatório de Diagnóstico Técnico"
                  >
                    {copiedDiag ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedDiag ? 'Copiado!' : 'Copiar Diagnóstico'}</span>
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};
