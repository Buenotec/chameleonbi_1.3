
import React, { useState } from 'react';
import { 
  LayoutDashboard, 
  ShieldCheck, 
  Settings, 
  Search, 
  Bell, 
  Menu, 
  X, 
  ChevronRight,
  Database,
  PieChart,
  AppWindow,
  User as UserIcon,
  LogOut,
  Camera,
  Check,
  TrendingUp,
  LogIn,
  Download,
  Eye,
  Info,
  Home as HomeIcon,
  RefreshCw,
  Play,
  MonitorPlay,
  Globe,
  Copy,
  ExternalLink,
  Sun,
  Moon,
  Briefcase,
  BookOpen
} from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useApp } from '../App';
import { GUEST_USER } from '../constants';
import { auth, googleProvider, signInWithPopup, signOut, firebaseConfig } from '../services/firebase';
import { OrbButton } from './OrbButton';
import { CustomCursor } from './CustomCursor';
import { AuthModal } from './AuthModal';
import { PWAInstallModal } from './PWAInstallModal';
import { FirebaseStatusBeacon } from './FirebaseStatusBeacon';
import { MobileViewToggle } from './mobile/MobileViewToggle';
import { MobileViewHub } from './mobile/MobileViewHub';

interface LayoutProps {
  children: React.ReactNode;
}

export const Layout: React.FC<LayoutProps> = ({ children }) => {
  const { 
    config, 
    currentUser, 
    setCurrentUser, 
    users,
    firebaseUser, 
    isFirebaseConfigured, 
    notifications, 
    clearNotifications,
    isCompactMode,
    setIsCompactMode,
    themeMode,
    setThemeMode,
    viewMode,
    setViewMode,
    syncData,
    isSyncing,
    loginBypass
  } = useApp();
  const [isSidebarOpen, setIsSidebarOpen] = useState(window.innerWidth > 1024);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [showInstallTooltip, setShowInstallTooltip] = useState(false);
  const [isInstallModalOpen, setIsInstallModalOpen] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isInstallable, setIsInstallable] = useState(false);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const location = useLocation();
  const [loginConnectionError, setLoginConnectionError] = useState<{
    isOpen: boolean;
    domain: string;
    requiredDomains: string[];
    errorCode: string;
    errorMessage: string;
  }>({
    isOpen: false,
    domain: '',
    requiredDomains: [],
    errorCode: '',
    errorMessage: ''
  });
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  // Handle window resize
  React.useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth < 768;
      setIsMobile(mobile);
      if (mobile) setIsSidebarOpen(false);
      else if (window.innerWidth > 1024) setIsSidebarOpen(true);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const iconMap: Record<string, any> = {
    ShieldCheck,
    TrendingUp,
    PieChart,
    Eye,
    Bell,
    Info
  };

  // PWA Install logic
  React.useEffect(() => {
    const handleBeforeInstallPrompt = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setIsInstallable(true);
    };

    const handleOpenInstallModal = () => setIsInstallModalOpen(true);

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('open-pwa-install', handleOpenInstallModal);

    window.addEventListener('appinstalled', () => {
      console.log('INSTALL: Success');
      setIsInstallable(false);
      setDeferredPrompt(null);
    });

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('open-pwa-install', handleOpenInstallModal);
    };
  }, []);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      try {
        deferredPrompt.prompt();
        const { outcome } = await deferredPrompt.userChoice;
        console.log(`User response to install prompt: ${outcome}`);
        setDeferredPrompt(null);
        setIsInstallable(false);
        if (outcome !== 'accepted') {
          setIsInstallModalOpen(true);
        }
      } catch (e) {
        setIsInstallModalOpen(true);
      }
    } else {
      setIsInstallModalOpen(true);
    }
  };

  // Estado local para edição de perfil
  const [profileForm, setProfileForm] = useState(currentUser);

  React.useEffect(() => {
    if (isProfileModalOpen) {
      setProfileForm(currentUser);
    }
  }, [isProfileModalOpen, currentUser]);

  const navItems = [
    { name: 'Página Inicial', icon: HomeIcon, path: '/' },
    { name: 'Dashboard', icon: LayoutDashboard, path: '/dashboard' },
    { name: 'Relatórios', icon: PieChart, path: '/relatorios' },
    { name: 'Apps Web', icon: AppWindow, path: '/apps' },
    { name: 'Governança', icon: ShieldCheck, path: '/governanca' },
    { name: 'Administração', icon: Settings, path: '/administracao' },
    { name: 'Hub de Projetos', icon: MonitorPlay, path: '/hub' },
    { name: 'Guia do Sistema', icon: BookOpen, path: '/guia' },
    { name: 'Portfólio', icon: Briefcase, path: '/portfolio' },
  ];

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const success = await setCurrentUser(profileForm);
    if (success) {
      setIsProfileModalOpen(false);
      alert('Perfil atualizado com sucesso!');
    } else {
      alert('Erro ao atualizar perfil. Verifique se você está logado com o Google.');
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Check file size (limit to 1MB for base64 safety in Firestore)
      if (file.size > 1024 * 1024) {
        alert('A imagem é muito grande. Por favor, escolha uma imagem menor que 1MB.');
        return;
      }

      const reader = new FileReader();
      reader.onloadend = () => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;

          // Max dimensions for avatars
          const MAX_WIDTH = 300;
          const MAX_HEIGHT = 300;

          if (width > height) {
            if (width > MAX_WIDTH) {
              height *= MAX_WIDTH / width;
              width = MAX_WIDTH;
            }
          } else {
            if (height > MAX_HEIGHT) {
              width *= MAX_HEIGHT / height;
              height = MAX_HEIGHT;
            }
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx?.drawImage(img, 0, 0, width, height);
          
          // Compress as JPEG
          const compressedBase64 = canvas.toDataURL('image/jpeg', 0.8);
          setProfileForm({ ...profileForm, avatarUrl: compressedBase64 });
        };
        img.src = reader.result as string;
      };
      reader.readAsDataURL(file);
    }
  };

  const handleNotificationClick = (title: string) => {
    alert(`Visualizando detalhes de: ${title}`);
    setIsNotificationsOpen(false);
  };

  const handleClearNotifications = () => {
    clearNotifications();
  };

  const handleLogin = async () => {
    if (!isFirebaseConfigured || !auth) {
      loginBypass();
      return;
    }
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error: any) {
      console.warn("Login error (handled gracefully):", error);
      
      if (error.code === 'auth/popup-closed-by-user' || error.code === 'auth/cancelled-popup-request') {
        loginBypass();
        return;
      }

      const currentDomain = window.location.hostname;
      const required = [currentDomain, 'localhost'];
      if (currentDomain.includes('ais-dev-')) {
        required.push(currentDomain.replace('ais-dev-', 'ais-pre-'));
      } else if (currentDomain.includes('ais-pre-')) {
        required.push(currentDomain.replace('ais-pre-', 'ais-dev-'));
      }
      if (!required.includes('bi-explorer-pro.firebaseapp.com')) {
        required.push('bi-explorer-pro.firebaseapp.com');
      }
      const uniqueRequired = Array.from(new Set(required));
      
      setLoginConnectionError({
        isOpen: true,
        domain: currentDomain,
        requiredDomains: uniqueRequired,
        errorCode: error.code || 'UNKNOWN_ERROR',
        errorMessage: error.message || 'Connecting to Google Login...'
      });
    }
  };

  const handleLogout = async () => {
    localStorage.removeItem('bi_mock_firebase_user');
    localStorage.removeItem('bi_current_user');
    setIsProfileModalOpen(false);
    if (isFirebaseConfigured && auth) {
      try {
        await signOut(auth);
      } catch (error) {
        console.warn("Logout error:", error);
      }
    }
    setCurrentUser(GUEST_USER);
  };

  const isHomePage = location.pathname === '/';

  const renderModals = () => (
    <>
      {/* Modal de Instalação PWA */}
      <PWAInstallModal 
        isOpen={isInstallModalOpen} 
        onClose={() => setIsInstallModalOpen(false)} 
        deferredPrompt={deferredPrompt} 
        onInstallSuccess={() => setIsInstallable(false)} 
      />

      {/* Modal de Perfil */}
      {isProfileModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[200] flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-3xl p-8 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center mb-8">
              <h2 className="text-2xl font-bold dark:text-white flex items-center gap-3">
                <UserIcon className="w-6 h-6 text-sky-500" /> Meu Perfil
              </h2>
              <button onClick={() => setIsProfileModalOpen(false)} className="text-slate-400 hover:text-slate-600 transition-colors">
                <X className="w-6 h-6" />
              </button>
            </div>
            
            <form onSubmit={handleUpdateProfile} className="space-y-6">
              <div className="flex flex-col items-center gap-4 mb-6">
                <div className="relative group cursor-pointer">
                  <img src={profileForm.avatarUrl} className="w-28 h-28 rounded-full object-cover border-4 border-slate-100 dark:border-slate-800 shadow-2xl transition-transform group-hover:scale-105" alt="" />
                  <div className="absolute inset-0 bg-black/40 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <Camera className="text-white w-8 h-8" />
                  </div>
                </div>
                <div className="w-full">
                   <label className="block text-[10px] font-bold text-slate-500 mb-1 uppercase tracking-wider">URL da Foto de Perfil</label>
                   <div className="flex gap-2">
                     <input 
                       type="text"
                       value={profileForm.avatarUrl}
                       onChange={e => setProfileForm({...profileForm, avatarUrl: e.target.value})}
                       className="flex-1 bg-slate-100 dark:bg-slate-800 p-2.5 rounded-xl text-xs border-none focus:ring-2 dark:text-white"
                       style={{ '--tw-ring-color': config.primaryColor } as any}
                     />
                     <label className="cursor-pointer p-2.5 bg-slate-100 dark:bg-slate-800 rounded-xl hover:bg-slate-200 transition-colors">
                       <Camera className="w-4 h-4 text-slate-500" />
                       <input type="file" className="hidden" accept="image/*" onChange={handleFileUpload} />
                     </label>
                   </div>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1 uppercase tracking-wider">Nome Completo</label>
                  <input 
                    type="text" 
                    value={profileForm.name}
                    onChange={e => setProfileForm({...profileForm, name: e.target.value})}
                    className="w-full bg-slate-100 dark:bg-slate-800 p-3.5 rounded-xl border-none focus:ring-2 text-sm dark:text-white"
                    style={{ '--tw-ring-color': config.primaryColor } as any}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1 uppercase tracking-wider">E-mail Corporativo</label>
                  <input 
                    type="email" 
                    value={profileForm.email}
                    onChange={e => setProfileForm({...profileForm, email: e.target.value})}
                    className="w-full bg-slate-100 dark:bg-slate-800 p-3.5 rounded-xl border-none focus:ring-2 text-sm dark:text-white"
                    style={{ '--tw-ring-color': config.primaryColor } as any}
                  />
                </div>
              </div>

              {/* Seção de Troca Rápida de Usuário */}
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
                <label className="block text-xs font-bold text-slate-500 mb-2 uppercase tracking-wider flex items-center justify-between">
                  <span>Alternar Usuário / Perfil Ativo</span>
                  <span className="text-[10px] text-sky-500 font-semibold uppercase tracking-wider">Troca Instantânea</span>
                </label>
                <div className="grid grid-cols-1 gap-2 max-h-36 overflow-y-auto pr-1">
                  {users.map(u => (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => {
                        loginBypass(u);
                        setIsProfileModalOpen(false);
                      }}
                      className={`flex items-center gap-3 p-2.5 rounded-xl border text-left transition-all ${
                        currentUser.id === u.id || currentUser.email === u.email
                          ? 'border-sky-500 bg-sky-500/10 text-sky-400 font-semibold'
                          : 'border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <img src={u.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100'} className="w-7 h-7 rounded-full object-cover shrink-0" alt="" />
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-bold truncate">{u.name}</div>
                        <div className="text-[10px] text-slate-400 truncate">{u.email} ({u.role})</div>
                      </div>
                      {(currentUser.id === u.id || currentUser.email === u.email) && <Check className="w-4 h-4 text-sky-500 shrink-0" />}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex gap-4 pt-6">
                {firebaseUser && (
                  <button 
                    type="button" 
                    onClick={handleLogout}
                    className="flex items-center justify-center gap-2 px-4 py-3.5 text-rose-500 font-bold hover:bg-rose-50 dark:hover:bg-rose-900/20 rounded-2xl transition-colors"
                  >
                    <LogOut className="w-5 h-5" /> Sair
                  </button>
                )}
                <button type="button" onClick={() => setIsProfileModalOpen(false)} className="flex-1 py-3.5 text-slate-500 font-bold hover:bg-slate-100 dark:hover:bg-slate-800 rounded-2xl transition-colors">Voltar</button>
                <button type="submit" className="flex-1 py-3.5 text-white font-bold rounded-2xl flex items-center justify-center gap-2 shadow-xl active:scale-95 transition-transform" style={{ backgroundColor: config.primaryColor }}>
                  <Check className="w-5 h-5" /> Salvar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de Conexão com Firebase Feliz e Ajustador */}
      <AnimatePresence>
        {loginConnectionError.isOpen && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-[250] flex items-center justify-center p-4 overflow-y-auto">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-slate-900 border-2 border-amber-500/30 text-slate-100 w-full max-w-lg rounded-3xl p-6 md:p-8 shadow-2xl relative shadow-amber-500/10"
            >
              <button 
                onClick={() => setLoginConnectionError(prev => ({ ...prev, isOpen: false }))} 
                className="absolute top-4 right-4 text-slate-400 hover:text-white transition-colors p-2 hover:bg-slate-800 rounded-full cursor-pointer"
                id="btn-close-error-modal"
              >
                <X className="w-5 h-5" />
              </button>
              
              <div className="flex flex-col items-center text-center">
                <div className="w-16 h-16 bg-gradient-to-br from-amber-400 to-orange-500 rounded-2xl flex items-center justify-center text-white mb-4 shadow-lg shadow-orange-500/30 transform rotate-3">
                  <Globe className="w-8 h-8" />
                </div>
                
                <h3 className="text-xl md:text-2xl font-bold text-white tracking-tight leading-snug">
                  Parece que você fez um Remix! 🎉
                </h3>
                <p className="text-sm text-slate-300 mt-3 max-w-md">
                  Para que o Google Login funcione no seu novo domínio mágico, precisamos adicioná-lo ao <strong>Firebase Console</strong>. O Google bloqueou a conexão no momento.
                </p>
                <div className="mt-3 bg-red-950/40 border border-red-900/50 rounded-lg p-2.5 max-w-full overflow-hidden text-left w-full mx-auto">
                   <p className="text-[11px] text-red-300 font-mono font-medium truncate flex items-center gap-1">
                     <span className="shrink-0">⚠️</span> {loginConnectionError.errorMessage.substring(0, 80)}
                   </p>
                </div>
              </div>

              <div className="mt-6 space-y-4">
                <div className="bg-slate-950/80 p-4 rounded-2xl border border-amber-800/50 relative overflow-hidden">
                  <div className="absolute top-0 right-0 p-3 opacity-20 pointer-events-none">
                     <ShieldCheck className="w-16 h-16 text-amber-500" />
                  </div>
                  <p className="text-xs font-bold text-amber-400 uppercase tracking-widest mb-2 flex items-center gap-1.5 relative z-10">
                    <span className="w-2 h-2 bg-amber-400 rounded-full animate-pulse shadow-[0_0_8px_rgba(251,191,36,0.8)]"></span>
                    Copie estes domínios e cole no Firebase:
                  </p>
                  
                  <div className="space-y-2 relative z-10">
                    {loginConnectionError.requiredDomains.map((domain, index) => (
                      <div 
                        key={domain}
                        onClick={() => {
                          navigator.clipboard.writeText(domain);
                          setCopiedIndex(index);
                          setTimeout(() => setCopiedIndex(null), 2000);
                        }}
                        className="flex items-center justify-between gap-3 bg-slate-900 border border-slate-700 hover:border-amber-500/50 p-3.5 rounded-xl cursor-pointer group transition-all text-sm font-mono shadow-inner shadow-slate-950"
                        title="Clique para copiar"
                      >
                        <span className="text-sky-300 truncate select-all">{domain}</span>
                        <div className="flex items-center gap-1.5 shrink-0 text-slate-400 group-hover:text-amber-400 transition-colors">
                          {copiedIndex === index ? (
                            <>
                              <Check className="w-4 h-4 text-emerald-400" />
                              <span className="text-[11px] text-emerald-400 font-sans font-bold uppercase tracking-wider">Copiado!</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-4 h-4" />
                              <span className="text-[11px] font-sans font-bold uppercase tracking-wider text-slate-500 group-hover:text-amber-400">Copiar</span>
                            </>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-3 text-sm text-slate-300">
                  <p className="font-semibold text-white">Como resolver isto com muita felicidade:</p>
                  
                  <ol className="list-decimal list-inside space-y-2.5 pl-1 text-[13.5px] text-slate-300">
                    <li>Acesse o <a href="https://console.firebase.google.com/" target="_blank" rel="noopener noreferrer" className="text-amber-400 hover:text-amber-300 font-bold hover:underline inline-flex items-center gap-1 transition-colors">Console do Firebase <ExternalLink className="w-3.5 h-3.5" /></a></li>
                    <li>Abra o seu projeto: <code className="bg-slate-800 text-white px-2 py-0.5 rounded-md font-mono text-xs border border-slate-700">{firebaseConfig.projectId || "bi-explorer-pro"}</code></li>
                    <li>Navegue em <strong className="text-white">Autenticação</strong> &gt; <strong className="text-white">Configurações</strong></li>
                    <li>Clique em <strong className="text-white">Domínios Autorizados</strong> e adicione os nomes acima.</li>
                  </ol>
                </div>
              </div>

              <div className="mt-8 flex flex-col gap-3">
                <button 
                  onClick={() => {
                    loginBypass();
                    setLoginConnectionError(prev => ({ ...prev, isOpen: false }));
                  }}
                  className="w-full py-4 px-4 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 text-[15px] font-black uppercase tracking-wider rounded-xl transition-all shadow-lg hover:shadow-emerald-500/30 flex items-center justify-center gap-2 active:scale-[0.98] cursor-pointer"
                >
                  <ShieldCheck className="w-6 h-6 text-slate-950" /> Testar Imediatamente (Bypass Dev)
                </button>
                <div className="flex flex-col sm:flex-row gap-3">
                  <button 
                    onClick={() => window.open(`https://console.firebase.google.com/project/${firebaseConfig.projectId || "bi-explorer-pro"}/authentication/settings`, '_blank')}
                    className="flex-1 py-3.5 px-4 bg-sky-600 hover:bg-sky-500 text-white text-sm font-bold tracking-wide rounded-xl transition-all shadow-md flex items-center justify-center gap-2 active:scale-[0.98] cursor-pointer"
                  >
                    <ExternalLink className="w-4 h-4" /> Abrir o Firebase Fácil
                  </button>
                  <button 
                    onClick={() => setLoginConnectionError(prev => ({ ...prev, isOpen: false }))}
                    className="py-3.5 px-6 bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm font-semibold rounded-xl transition-all active:scale-[0.98] cursor-pointer"
                  >
                    Voltar
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Modal de Autenticação com Múltiplas Opções */}
      <AuthModal 
        isOpen={isAuthModalOpen} 
        onClose={() => setIsAuthModalOpen(false)} 
        onShowDomainError={(code, msg) => {
          setIsAuthModalOpen(false);
          const currentDomain = window.location.hostname;
          const required = [currentDomain, 'localhost'];
          if (currentDomain.includes('ais-dev-')) {
            required.push(currentDomain.replace('ais-dev-', 'ais-pre-'));
          } else if (currentDomain.includes('ais-pre-')) {
            required.push(currentDomain.replace('ais-pre-', 'ais-dev-'));
          }
          if (!required.includes('bi-explorer-pro.firebaseapp.com')) {
            required.push('bi-explorer-pro.firebaseapp.com');
          }
          const uniqueRequired = Array.from(new Set(required));
          setLoginConnectionError({
            isOpen: true,
            domain: currentDomain,
            requiredDomains: uniqueRequired,
            errorCode: code,
            errorMessage: msg
          });
        }}
      />
    </>
  );

  if (isHomePage && viewMode !== 'mobile') {
    return (
      <div className="relative min-h-screen bg-slate-950 transition-colors duration-300 w-full overflow-hidden">
        <CustomCursor />
        {children}
        {renderModals()}
      </div>
    );
  }

  if (viewMode === 'mobile' && !location.pathname.startsWith('/visualizar/')) {
    return (
      <div className="relative min-h-screen bg-slate-950 transition-colors duration-300 w-full overflow-x-hidden">
        <MobileViewHub />
        {renderModals()}
      </div>
    );
  }

  return (
    <div className="flex h-screen w-full bg-slate-950 dark:bg-slate-950 light:bg-slate-50 transition-colors duration-300 overflow-hidden">
      <CustomCursor />
      <aside 
        className={`${isSidebarOpen ? 'w-64 translate-x-0' : 'w-20 -translate-x-full lg:translate-x-0'} h-full bg-slate-900/90 dark:bg-slate-900/40 light:bg-white/90 backdrop-blur-2xl border-r border-slate-200/80 dark:border-white/10 transition-all duration-500 flex flex-col z-50 shadow-2xl fixed lg:relative group`}
      >
        {/* Background glow for sidebar */}
        <div className="absolute inset-0 bg-gradient-to-b from-sky-500/5 to-transparent pointer-events-none" />
        
        <div className="p-6 flex flex-col items-center gap-3 relative z-10 w-full mt-2">
          <button 
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="absolute top-0 right-[-14px] bg-slate-950 dark:bg-slate-950 light:bg-white border border-sky-400 p-1.5 rounded-full text-sky-400 hover:text-white hover:bg-sky-500 hover:border-sky-300 transition-all duration-300 z-50 shadow-[0_0_10px_rgba(56,189,248,1)] hover:shadow-[0_0_20px_rgba(56,189,248,1)] hidden lg:flex items-center justify-center group/toggle"
          >
             <Play className={`w-3.5 h-3.5 fill-current animate-pulse drop-shadow-[0_0_8px_rgba(56,189,248,1)] transition-transform duration-500 ${isSidebarOpen ? 'rotate-180' : ''}`} />
          </button>

          <Link to="/" className="w-14 h-14 rounded-2xl flex items-center justify-center text-white font-bold text-xl shadow-xl transition-transform hover:scale-105" style={{ backgroundColor: config.primaryColor }}>
            <img src={config.logoUrl} alt="Logo" className="w-10 h-10 object-contain" />
          </Link>
          {isSidebarOpen && (
            <div className="flex flex-col items-center overflow-hidden">
              <span className="font-bold text-lg tracking-tight text-slate-900 dark:text-white truncate w-full text-center">
                {config.companyName}
              </span>
              {config.subtitle && (
                <span className="text-[10px] text-slate-500 font-bold uppercase tracking-[0.2em] -mt-1">
                  {config.subtitle}
                </span>
              )}
            </div>
          )}

          {/* Dark / Light Theme Switcher Buttons right below printed logo */}
          <div className="w-full flex justify-center mt-1">
            {isSidebarOpen ? (
              <div className="w-full flex flex-col gap-2 mt-2 items-center">
                <div className="flex items-center p-1 bg-slate-950/80 dark:bg-slate-950/80 light:bg-slate-200/80 rounded-2xl border border-white/10 dark:border-white/10 light:border-slate-300/80 backdrop-blur-md shadow-inner transition-all w-full max-w-[210px]">
                  <button
                    type="button"
                    onClick={() => setThemeMode('dark')}
                    className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-xl text-xs font-black transition-all duration-300 cursor-pointer ${
                      themeMode === 'dark'
                        ? 'bg-gradient-to-r from-sky-500 to-indigo-600 text-white shadow-[0_0_15px_rgba(56,189,248,0.4)] scale-[1.02]'
                        : 'text-slate-400 dark:text-slate-400 light:text-slate-600 hover:text-white dark:hover:text-white light:hover:text-slate-900'
                    }`}
                  >
                    <Moon className="w-3.5 h-3.5" />
                    <span>Dark</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setThemeMode('light')}
                    className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-xl text-xs font-black transition-all duration-300 cursor-pointer ${
                      themeMode === 'light'
                        ? 'bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 shadow-[0_0_15px_rgba(251,191,36,0.4)] scale-[1.02]'
                        : 'text-slate-400 dark:text-slate-400 light:text-slate-600 hover:text-white dark:hover:text-white light:hover:text-slate-900'
                    }`}
                  >
                    <Sun className="w-3.5 h-3.5" />
                    <span>Light</span>
                  </button>
                </div>
                <div className="w-full max-w-[210px]">
                  <MobileViewToggle viewMode={viewMode} onToggle={setViewMode} variant="pill" className="w-full justify-center" />
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-2 items-center mt-2">
                <button
                  type="button"
                  onClick={() => setThemeMode(themeMode === 'dark' ? 'light' : 'dark')}
                  title={`Alternar para tema ${themeMode === 'dark' ? 'Light' : 'Dark'}`}
                  className="p-2.5 rounded-xl bg-slate-950/60 dark:bg-slate-950/80 light:bg-slate-200/80 border border-white/10 dark:border-white/10 light:border-slate-300/80 text-sky-400 dark:text-sky-400 light:text-amber-600 hover:scale-110 transition-all shadow-md cursor-pointer"
                >
                  {themeMode === 'dark' ? <Moon className="w-4 h-4 text-sky-400" /> : <Sun className="w-4 h-4 text-amber-500" />}
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode(viewMode === 'web' ? 'mobile' : 'web')}
                  title={`Alternar para modo ${viewMode === 'web' ? 'Mobile' : 'Web'}`}
                  className="p-2.5 rounded-xl bg-slate-950/60 dark:bg-slate-950/80 light:bg-slate-200/80 border border-white/10 dark:border-white/10 light:border-slate-300/80 text-emerald-400 hover:scale-110 transition-all shadow-md cursor-pointer"
                >
                  <span className="text-[10px] font-black">{viewMode === 'web' ? '📱' : '🖥️'}</span>
                </button>
              </div>
            )}
          </div>
        </div>

        <nav className="flex-1 px-4 space-y-1 mt-6 overflow-y-auto pb-4 custom-scrollbar">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path || (item.path === '/' && location.pathname === '');
            return (
              <Link
                key={item.name}
                to={item.path}
                className={`flex items-center gap-4 px-3 py-3 rounded-xl transition-all group ${
                  isActive 
                    ? 'bg-sky-500/10 dark:bg-sky-900/20 shadow-sm border border-sky-400/30 dark:border-sky-800/50' 
                    : 'text-slate-700 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-800/50 hover:text-slate-900 dark:hover:text-white'
                }`}
                style={isActive ? { color: config.primaryColor } : {}}
              >
                <item.icon className={`w-5 h-5 transition-transform group-hover:scale-110 ${isActive ? 'animate-pulse' : ''}`} />
                {isSidebarOpen && <span className="font-medium">{item.name}</span>}
                {isActive && isSidebarOpen && <ChevronRight className="ml-auto w-4 h-4" />}
              </Link>
            );
          })}

          {/* Botão de Instalação do App no Sidebar */}
          <div className="pt-2 mt-2 border-t border-slate-800/50">
            <button
              onClick={handleInstallClick}
              className="flex items-center gap-4 px-3 py-3 w-full text-left rounded-xl transition-all group bg-gradient-to-r from-emerald-500/10 via-sky-500/10 to-indigo-500/10 hover:from-emerald-500/20 hover:to-sky-500/20 text-emerald-400 border border-emerald-500/30 hover:text-white cursor-pointer shadow-sm"
              title={`Instalar ${config.companyName || 'CHAMELEON IQ-BI'} como aplicativo no sistema`}
            >
              <Download className="w-5 h-5 text-emerald-400 shrink-0 transition-transform group-hover:scale-110 group-hover:animate-bounce" />
              {isSidebarOpen && (
                <div className="flex items-center justify-between w-full overflow-hidden">
                  <span className="font-bold text-sm text-emerald-300 group-hover:text-white truncate">Instalar App</span>
                  <span className="px-1.5 py-0.5 bg-emerald-500/20 text-emerald-300 text-[9px] font-black rounded-full uppercase shrink-0">PWA</span>
                </div>
              )}
            </button>
          </div>

          {!firebaseUser && (
            <div className="pt-4 mt-4 border-t border-slate-800/50 space-y-1">
              <button 
                onClick={() => setIsAuthModalOpen(true)}
                className="flex items-center gap-4 px-3 py-3 w-full text-left rounded-xl transition-all group bg-sky-500/10 hover:bg-sky-500/20 text-sky-400 border border-sky-500/30 hover:text-white cursor-pointer"
              >
                <LogIn className="w-5 h-5 transition-transform group-hover:scale-110" />
                {isSidebarOpen && <span className="font-bold">Acessar / Logar</span>}
              </button>
              
              <button 
                onClick={() => loginBypass()}
                className="flex items-center gap-4 px-3 py-3 w-full text-left rounded-xl transition-all group text-slate-400 hover:bg-slate-800/50 hover:text-white cursor-pointer"
              >
                <ShieldCheck className="w-5 h-5 transition-transform group-hover:scale-110 text-amber-500" />
                {isSidebarOpen && <span className="font-medium">Modo Teste (Offline)</span>}
              </button>
            </div>
          )}
        </nav>

        {isSidebarOpen && (
          <div className="p-4 flex-shrink-0 border-t border-slate-800/40">
            <div className="flex items-center justify-between">
              <FirebaseStatusBeacon variant="pill" showLabel={true} className="w-full justify-center" />
            </div>
          </div>
        )}
      </aside>

      <main className="flex-1 flex flex-col overflow-hidden bg-slate-950 dark:bg-slate-950 light:bg-slate-50 mesh-gradient transition-colors duration-300">
        <header 
          className="h-16 md:h-20 border-b flex items-center justify-between px-4 md:px-10 sticky top-0 z-40 shadow-2xl backdrop-blur-3xl transition-all duration-500 bg-white/80 dark:bg-slate-900/60 border-slate-200/80 dark:border-white/10"
          style={{ 
            borderBottomColor: `${config.primaryColor}20` 
          }}
        >
          <div className="flex items-center gap-4 w-auto md:w-1/3">
            <button 
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className="lg:hidden p-2 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5 rounded-xl transition-all"
            >
              <Menu className="w-6 h-6" />
            </button>
            <Link to="/" className="flex flex-col lg:hidden hover:opacity-80 transition-opacity">
               <span className="text-xs font-black tracking-tighter text-slate-900 dark:text-white leading-none">{config.companyName}</span>
               <span className="text-[8px] text-slate-500 font-bold uppercase tracking-widest">Analytics</span>
            </Link>
            <div className="relative w-full max-w-md hidden md:block group">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4 group-focus-within:text-indigo-500 transition-colors" />
              <input 
                type="text" 
                placeholder="Pesquisar relatórios..."
                className="w-full pl-10 pr-4 py-2 bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-full text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-white/10 focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all"
                style={{ '--tw-ring-color': config.primaryColor } as any}
              />
            </div>
          </div>

          <div className="flex items-center gap-3 md:gap-6">
            {/* Refresh Button Header Desktop */}
            <button 
              onClick={() => window.location.reload()}
              className="hidden sm:flex items-center justify-center p-2 rounded-full border bg-sky-950/50 text-sky-400 border-sky-400/50 hover:bg-sky-500 hover:text-white transition-all duration-300 shadow-[0_0_10px_rgba(56,189,248,0.5)] hover:shadow-[0_0_20px_rgba(56,189,248,1)] active:scale-95 group"
              title="Renovar Página"
            >
              <RefreshCw className="w-5 h-5 group-hover:rotate-180 transition-transform duration-700 ease-in-out group-hover:animate-pulse" />
            </button>

            {/* Quick Home Button Header Desktop */}
            <Link 
              to="/"
              className="hidden sm:flex items-center justify-center p-2 rounded-full border bg-white/5 text-sky-400 border-white/10 hover:bg-sky-500 hover:text-white transition-all shadow-lg hover:shadow-sky-500/20 active:scale-95"
              title="Ir para Página Inicial"
            >
              <HomeIcon className="w-5 h-5" />
            </Link>

            {/* Farol / Botão Indicador do Status Firebase */}
            <FirebaseStatusBeacon variant="compact" showLabel={true} />

            {/* Sync Button */}
            <motion.button
              onClick={() => syncData()}
              disabled={isSyncing}
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              className={`p-2 rounded-full border transition-all shadow-lg cursor-pointer ${
                isSyncing 
                  ? 'bg-sky-500/20 text-sky-300 border-sky-400/50 shadow-sky-500/30' 
                  : 'bg-white/5 text-sky-400 border-white/10 hover:bg-sky-500/20 hover:text-white hover:border-sky-400/30'
              }`}
              title={`Sincronizar e salvar momento atual ${config.lastSyncedAt || localStorage.getItem('bi_last_sync') ? `(Último: ${config.lastSyncedAt || localStorage.getItem('bi_last_sync')})` : ''}`}
            >
              <Database className={`w-5 h-5 ${isSyncing ? 'animate-spin text-sky-300' : ''}`} />
            </motion.button>

            {/* Web / Mobile Mode Toggle */}
            <MobileViewToggle 
              viewMode={viewMode} 
              onToggle={setViewMode} 
              variant="compact"
            />

            {/* View Toggle (Standard/Optimized) */}
            <div className="flex items-center bg-white/5 rounded-full p-1 border border-white/10 scale-90 sm:scale-100">
              <button
                onClick={() => setIsCompactMode(false)}
                className={`px-3 sm:px-4 py-1.5 rounded-full text-[9px] sm:text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
                  !isCompactMode ? 'bg-sky-500 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'
                }`}
              >
                Padrão
              </button>
              <button
                onClick={() => setIsCompactMode(true)}
                className={`px-3 sm:px-4 py-1.5 rounded-full text-[9px] sm:text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
                  isCompactMode ? 'bg-sky-500 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'
                }`}
              >
                Otimizado
              </button>
            </div>

            <div className="relative hidden sm:block">
              <motion.button
                onClick={handleInstallClick}
                onMouseEnter={() => setShowInstallTooltip(true)}
                onMouseLeave={() => setShowInstallTooltip(false)}
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                initial={{ opacity: 0, scale: 0.5 }}
                animate={{ opacity: 1, scale: 1 }}
                className="p-2 bg-emerald-500/10 text-emerald-400 rounded-full border border-emerald-500/20 hover:bg-emerald-500/20 transition-all shadow-lg shadow-emerald-500/10 group"
              >
                <Download className="w-5 h-5 group-hover:animate-bounce" />
              </motion.button>
              
              <AnimatePresence>
                {showInstallTooltip && (
                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                    className="absolute top-full right-0 mt-3 px-4 py-2 bg-slate-900 text-white text-[10px] font-bold rounded-xl shadow-2xl whitespace-nowrap z-[60] border border-white/10"
                  >
                    <div className="flex items-center gap-2">
                      <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
                      Clique para instalar a plataforma / sistema
                    </div>
                    <div className="absolute -top-1 right-4 w-2 h-2 bg-slate-900 border-t border-l border-white/10 rotate-45" />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div 
              className="relative"
              onMouseEnter={() => setIsNotificationsOpen(true)}
              onMouseLeave={() => setIsNotificationsOpen(false)}
            >
              <button className="text-slate-400 hover:text-white relative transition-all active:scale-90 group p-2 rounded-full hover:bg-white/5">
                <Bell className="w-5 h-5 group-hover:animate-[wiggle_0.5s_ease-in-out_infinite]" />
                {notifications.length > 0 && (
                  <span className="absolute top-1 right-1 w-4 h-4 bg-rose-500 text-white text-[10px] flex items-center justify-center rounded-full border-2 border-slate-900 shadow-sm">
                    {notifications.length}
                  </span>
                )}
              </button>
                
              {isNotificationsOpen && (
                <div className="absolute top-full right-0 mt-2 w-80 sm:w-96 bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-2xl shadow-2xl p-4 z-50 animate-in fade-in slide-in-from-top-2 duration-200 max-h-[80vh] flex flex-col">
                    <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-100 dark:border-white/5">
                       <h4 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                         <Bell className="w-3.5 h-3.5 text-sky-500" />
                         Notificações ({notifications.length})
                       </h4>
                       <button 
                         onClick={handleClearNotifications}
                         className="text-[10px] text-sky-500 hover:underline cursor-pointer font-bold"
                       >
                         Limpar tudo
                       </button>
                    </div>
                    <div className="space-y-2.5 overflow-y-auto custom-scrollbar pr-1 flex-1">
                      {notifications.length === 0 ? (
                        <p className="text-center py-6 text-xs text-slate-500">Nenhuma notificação recente</p>
                      ) : (
                        notifications.map(notif => (
                          <div 
                            key={notif.id}
                            onClick={() => handleNotificationClick(notif.title)}
                            className={`p-3 bg-slate-50 dark:bg-white/5 hover:bg-slate-100 dark:hover:bg-white/10 rounded-xl transition-colors cursor-pointer border border-slate-100 dark:border-white/5 hover:border-slate-200 dark:hover:border-sky-500/20`}
                          >
                            <div className="flex items-start gap-3">
                               <div className={`w-8 h-8 rounded-full bg-sky-500/20 flex items-center justify-center shrink-0 mt-0.5`}>
                                  {(() => {
                                    const IconComponent = iconMap[notif.icon] || Bell;
                                    return <IconComponent className={`w-4 h-4 text-sky-500 dark:text-sky-400`} />;
                                  })()}
                               </div>
                               <div className="flex-1 min-w-0">
                                  <div className="flex items-center justify-between gap-1 mb-0.5">
                                    <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{notif.title}</p>
                                    <span className="text-[9px] font-mono text-sky-500 dark:text-sky-400 shrink-0 bg-sky-500/10 px-1.5 py-0.5 rounded">
                                      {notif.time}
                                    </span>
                                  </div>
                                  <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed break-words">{notif.desc}</p>
                               </div>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                </div>
              )}
            </div>

            <div className="h-6 w-[1px] bg-slate-200 dark:bg-white/10 hidden sm:block" />
            
            <button 
              onClick={() => setIsAuthModalOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-sky-500 hover:bg-sky-400 text-white rounded-full text-xs font-bold transition-all shadow-md shadow-sky-500/20 active:scale-95 cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Entrar / Cadastrar</span>
            </button>

            {(() => {
              const isGuest = !currentUser?.name || currentUser.id === 'u-guest' || currentUser.name.toLowerCase().includes('visitante');
              return (
                <button 
                  onClick={() => {
                    setProfileForm(currentUser);
                    setIsProfileModalOpen(true);
                  }}
                  className="flex items-center gap-2 md:gap-3 group hover:bg-slate-100 dark:hover:bg-white/5 p-1 md:p-1.5 md:pr-4 rounded-full transition-all border border-transparent hover:border-slate-200 dark:hover:border-white/10 cursor-pointer"
                  title={isGuest ? "Navegando como Visitante. Clique para trocar de usuário ou gerenciar perfil." : `Logado como ${currentUser.name}. Clique para gerenciar perfil ou trocar de conta.`}
                >
                  <div className="text-right hidden md:block">
                    <p className="text-sm font-bold text-slate-900 dark:text-white leading-none">
                      {isGuest ? 'Visitante' : currentUser.name}
                    </p>
                    <p className="text-[9px] text-slate-500 dark:text-slate-400 mt-1 uppercase font-bold tracking-widest">
                      {isGuest ? 'ACESSO LIVRE' : `${currentUser.role || 'USUÁRIO'} MASTER`}
                    </p>
                  </div>
                  <div className="relative">
                    <img 
                      src={currentUser.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150'} 
                      alt={currentUser.name || 'User'} 
                      className="w-8 h-8 md:w-10 md:h-10 rounded-full border-2 group-hover:scale-105 transition-transform object-cover shadow-md" 
                      style={{ borderColor: config.primaryColor }} 
                    />
                    <div className={`absolute bottom-0 right-0 w-2.5 h-2.5 md:w-3.5 md:h-3.5 ${isGuest ? 'bg-amber-400' : 'bg-emerald-500'} border-2 border-slate-900 rounded-full shadow-sm`} />
                  </div>
                </button>
              );
            })()}
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-4 md:p-8 custom-scrollbar bg-transparent">
          {children}
        </div>

        {/* Mobile Bottom Navigation Bar */}
        {isMobile && (
          <nav className="h-16 bg-slate-900/80 backdrop-blur-2xl border-t border-white/10 flex items-center justify-around px-2 sticky bottom-0 z-50">
            {navItems.slice(0, 4).map((item) => {
              const isActive = location.pathname === item.path || (item.path === '/' && location.pathname === '');
              return (
                <Link
                  key={item.name}
                  to={item.path}
                  className={`flex flex-col items-center justify-center gap-1 w-16 h-full transition-all ${
                    isActive ? 'text-white' : 'text-slate-500'
                  }`}
                  style={isActive ? { color: config.primaryColor } : {}}
                >
                  <item.icon className={`w-5 h-5 ${isActive ? 'scale-110' : ''}`} />
                  <span className="text-[9px] font-bold uppercase tracking-tighter">{item.name}</span>
                  {isActive && (
                    <motion.div 
                      layoutId="activeTab"
                      className="absolute bottom-0 w-8 h-1 rounded-t-full"
                      style={{ backgroundColor: config.primaryColor }}
                    />
                  )}
                </Link>
              );
            })}
            <button 
              onClick={() => setIsProfileModalOpen(true)}
              className="flex flex-col items-center justify-center gap-1 w-16 h-full text-slate-500"
            >
              <UserIcon className="w-5 h-5" />
              <span className="text-[9px] font-bold uppercase tracking-tighter">Perfil</span>
            </button>
          </nav>
        )}
      </main>

      {/* Floating Action Button for Mobile Install */}
      {isMobile && (
        <div className="fixed bottom-20 right-6 z-[100]">
          <OrbButton 
            onClick={handleInstallClick}
            icon={<Download className="w-6 h-6" />}
            color={config.primaryColor}
          />
          <div className="absolute -top-1 -right-1 w-4 h-4 bg-emerald-400 rounded-full border-2 border-white animate-pulse z-20" />
        </div>
      )}

      {/* Overlay for mobile sidebar */}
      <AnimatePresence>
        {isMobile && isSidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsSidebarOpen(false)}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden"
          />
        )}
      </AnimatePresence>

      {renderModals()}

      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes wiggle {
          0%, 100% { transform: rotate(0deg); }
          25% { transform: rotate(12deg); }
          75% { transform: rotate(-12deg); }
        }
      `}} />
    </div>
  );
};
