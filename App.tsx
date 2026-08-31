
import React, { useState, createContext, useContext, useEffect, useRef, useCallback } from 'react';
import { HashRouter as Router, Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Layout } from './components/Layout';
import { Home } from './views/Home';
import { Dashboard } from './views/Dashboard';
import { Admin } from './views/Admin';
import { Governance } from './views/Governance';
import { ReportView } from './views/ReportView';
import { AppsView } from './views/AppsView';
import { ReportsView } from './views/ReportsView';
import { HubView } from './views/HubView';
import { GuideView } from './views/GuideView';
import { PortfolioView } from './views/PortfolioView';
import { INITIAL_CONFIG, MOCK_REPORTS, MOCK_USER, MOCK_USERS, GUEST_USER } from './constants';
import { TenantConfig, Report, User, Notification, UserRole, ViewMode } from './types';
import { auth, db, doc, setDoc, getDoc, onSnapshot, onAuthStateChanged, signInAnonymously, isFirebaseConfigured, isFirebaseInitialized } from './services/firebase';

interface AppContextType {
  config: TenantConfig;
  setConfig: (c: TenantConfig) => Promise<boolean>;
  reports: Report[];
  setReports: (r: Report[] | ((prev: Report[]) => Report[])) => Promise<boolean>;
  currentUser: User;
  setCurrentUser: (u: User) => Promise<boolean>;
  users: User[];
  setUsers: (u: User[] | ((prev: User[]) => User[])) => Promise<boolean>;
  loading: boolean;
  firebaseUser: any;
  isFirebaseConfigured: boolean;
  isSyncing: boolean;
  isCompactMode: boolean;
  setIsCompactMode: (c: boolean) => void;
  themeMode: 'dark' | 'light';
  setThemeMode: (mode: 'dark' | 'light') => void;
  viewMode: ViewMode;
  setViewMode: (mode: ViewMode) => void;
  isMobile: boolean;
  syncData: (overrideConfig?: TenantConfig, overrideReports?: Report[], overrideUsers?: User[]) => Promise<void>;
  notifications: Notification[];
  addNotification: (n: Omit<Notification, 'id' | 'time'>) => void;
  clearNotifications: () => void;
  incrementReportAccess: (reportId: string) => void;
  logs: any[];
  setLogs: (l: any[] | ((prev: any[]) => any[])) => void;
  loginBypass: (customUser?: Partial<User>) => void;
  persistToWorkspace: () => Promise<boolean>;
  exportStateBackupJSON: () => string;
  importStateBackupJSON: (jsonStr: string) => Promise<{ success: boolean; message: string }>;
  lastSnapshotTime: string;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within AppProvider');
  return context;
};

const AnimatedRoutes = () => {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    // If we land on a completely unknown route, maybe redirect. 
    // Otherwise rely on Route components below.
  }, []);

  return (
    <AnimatePresence mode="wait">
      {/* @ts-ignore */}
      <Routes location={location} key={location.pathname}>
        <Route path="/" element={<PageWrapper><Home /></PageWrapper>} />
        <Route path="/dashboard" element={<PageWrapper><Dashboard /></PageWrapper>} />
        <Route path="/relatorios" element={<PageWrapper><ReportsView /></PageWrapper>} />
        <Route path="/apps" element={<PageWrapper><AppsView /></PageWrapper>} />
        <Route path="/hub" element={<PageWrapper><HubView /></PageWrapper>} />
        <Route path="/guia" element={<PageWrapper><GuideView /></PageWrapper>} />
        <Route path="/administracao" element={<PageWrapper><Admin /></PageWrapper>} />
        <Route path="/governanca" element={<PageWrapper><Governance /></PageWrapper>} />
        <Route path="/portfolio" element={<PageWrapper><PortfolioView /></PageWrapper>} />
        <Route path="/visualizar/:id" element={<PageWrapper><ReportView /></PageWrapper>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AnimatePresence>
  );
};

// Helper to merge remote, local and mock report data without losing valid links or thumbnails
const mergeReportObject = (rRemote?: Report, rLocal?: Report, rMock?: Report): Report => {
  // If rMock was not found by exact ID, try to match by name
  if (!rMock && rLocal?.name) {
    const localName = rLocal.name.toLowerCase().trim();
    rMock = MOCK_REPORTS.find(m => m.name.toLowerCase().trim() === localName || m.name.toLowerCase().includes(localName) || localName.includes(m.name.toLowerCase()));
  }

  const remoteTime = rRemote?.updatedAt || 0;
  const localTime = rLocal?.updatedAt || 0;

  // Local explicitly takes precedence when modified/present, otherwise remote, then mock
  const name = (localTime >= remoteTime && rLocal?.name) ? rLocal.name : (rRemote?.name || rLocal?.name || rMock?.name || '');
  const description = (localTime >= remoteTime && rLocal?.description !== undefined) ? rLocal.description : (rRemote?.description !== undefined ? rRemote.description : (rMock?.description || ''));
  const category = (localTime >= remoteTime && rLocal?.category) ? rLocal.category : (rRemote?.category || rLocal?.category || rMock?.category || 'Geral');
  const type = (localTime >= remoteTime && rLocal?.type) ? rLocal.type : (rRemote?.type || rLocal?.type || rMock?.type || 'PUBLIC');

  // Handle URL resolution
  let publicUrl = '';
  if (localTime >= remoteTime && rLocal?.publicUrl && rLocal.publicUrl.trim() !== '') {
    publicUrl = rLocal.publicUrl.trim();
  } else if (rRemote?.publicUrl && rRemote.publicUrl.trim() !== '') {
    publicUrl = rRemote.publicUrl.trim();
  } else if (rLocal?.publicUrl && rLocal.publicUrl.trim() !== '') {
    publicUrl = rLocal.publicUrl.trim();
  } else if (rMock?.publicUrl) {
    publicUrl = rMock.publicUrl.trim();
  }

  // Handle Thumbnail resolution: never let stale mock override a locally saved/edited thumbnail
  let thumbnailUrl = '';
  if (localTime >= remoteTime && rLocal?.thumbnailUrl && rLocal.thumbnailUrl.trim() !== '') {
    thumbnailUrl = rLocal.thumbnailUrl.trim();
  } else if (rRemote?.thumbnailUrl && rRemote.thumbnailUrl.trim() !== '') {
    thumbnailUrl = rRemote.thumbnailUrl.trim();
  } else if (rLocal?.thumbnailUrl && rLocal.thumbnailUrl.trim() !== '') {
    thumbnailUrl = rLocal.thumbnailUrl.trim();
  } else if (rMock?.thumbnailUrl) {
    thumbnailUrl = rMock.thumbnailUrl.trim();
  }

  let videoUrl = (localTime >= remoteTime && rLocal?.videoUrl !== undefined)
    ? rLocal.videoUrl
    : (rRemote?.videoUrl !== undefined ? rRemote.videoUrl : (rMock?.videoUrl || ''));

  if (videoUrl && (videoUrl === thumbnailUrl || /\.(png|jpg|jpeg|gif|webp|svg)(\?.*)?$/i.test(videoUrl))) {
    videoUrl = '';
  }

  // Sanitize paginas
  let paginas = (rLocal?.paginas && rLocal.paginas.length > 0) ? rLocal.paginas : (rRemote?.paginas || rMock?.paginas || []);
  if (paginas && paginas.length > 0) {
    paginas = paginas.map((p: any) => {
      if (typeof p === 'string') {
        if (p.includes('bi-explorer-pro')) return publicUrl;
        return p;
      }
      if (p && p.url && p.url.includes('bi-explorer-pro')) {
        return { ...p, url: publicUrl };
      }
      return p;
    });
  }

  return {
    ...(rMock || {}),
    ...(rRemote || {}),
    ...(rLocal || {}),
    name,
    description,
    category,
    type,
    publicUrl,
    paginas,
    thumbnailUrl,
    videoUrl,
    isFavorite: rLocal?.isFavorite !== undefined ? rLocal.isFavorite : (rRemote?.isFavorite !== undefined ? rRemote.isFavorite : (rMock?.isFavorite || false)),
    accessCount: Math.max(rRemote?.accessCount || 0, rLocal?.accessCount || 0, rMock?.accessCount || 0),
    updatedAt: Math.max(remoteTime, localTime, rMock?.updatedAt || 0)
  } as Report;
};

const PageWrapper = ({ children }: { children: React.ReactNode }) => (
  <motion.div
    initial={{ opacity: 0, y: 10 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: -10 }}
    transition={{ duration: 0.3, ease: "easeOut" }}
    className="h-full"
  >
    {children}
  </motion.div>
);

const App: React.FC = () => {
  const [config, setConfig] = useState<TenantConfig>(() => {
    try {
      const saved = localStorage.getItem('bi_config');
      const lastSync = localStorage.getItem('bi_last_sync');
      let rawConfig = saved ? JSON.parse(saved) : {};
      
      // Suporte a chaves em português caso sejam digitadas manualmente
      const normalizedConfig: any = {
        companyName: rawConfig.companyName || rawConfig.nomeDaEmpresa || INITIAL_CONFIG.companyName,
        subtitle: rawConfig.subtitle || rawConfig.subtitulo || INITIAL_CONFIG.subtitle,
        description: rawConfig.description || rawConfig.descricao || INITIAL_CONFIG.description,
        logoUrl: rawConfig.logoUrl || rawConfig.logo || INITIAL_CONFIG.logoUrl,
        primaryColor: rawConfig.primaryColor || rawConfig.corPrimaria || INITIAL_CONFIG.primaryColor,
        secondaryColor: rawConfig.secondaryColor || rawConfig.corSecundaria || rawConfig['corSecundária'] || INITIAL_CONFIG.secondaryColor,
        faviconUrl: rawConfig.faviconUrl || INITIAL_CONFIG.faviconUrl,
        adminPassword: rawConfig.adminPassword || INITIAL_CONFIG.adminPassword,
        defaultAnimation: rawConfig.defaultAnimation || INITIAL_CONFIG.defaultAnimation,
        lastSyncedAt: rawConfig.lastSyncedAt || lastSync || INITIAL_CONFIG.lastSyncedAt
      };

      if (normalizedConfig.companyName === 'BI Explorer Pro' || !normalizedConfig.companyName) {
        normalizedConfig.companyName = INITIAL_CONFIG.companyName;
      }
      return normalizedConfig as TenantConfig;
    } catch (e) {
      console.error("Error parsing config:", e);
      return INITIAL_CONFIG;
    }
  });
  const [reports, setReports] = useState<Report[]>(() => {
    try {
      const saved = localStorage.getItem('bi_reports');
      if (saved) {
        let parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
      return MOCK_REPORTS;
    } catch (e) {
      console.error("Error parsing reports:", e);
      return MOCK_REPORTS;
    }
  });
  const [currentUser, setCurrentUser] = useState<User>(() => {
    try {
      const savedUser = localStorage.getItem('bi_current_user');
      if (savedUser) {
        const parsed = JSON.parse(savedUser);
        if (parsed && parsed.name) {
          return parsed;
        }
      }
      const savedAuth = localStorage.getItem('bi_mock_firebase_user');
      if (savedAuth) {
        const parsed = JSON.parse(savedAuth);
        if (parsed && parsed.displayName) {
          return {
            id: parsed.uid || 'u-user',
            name: parsed.displayName,
            email: parsed.email || '',
            role: UserRole.ADMIN,
            tenantId: 't1',
            avatarUrl: parsed.photoURL || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150'
          };
        }
      }
    } catch (e) {
      console.error("Error parsing initial user:", e);
    }
    return MOCK_USER;
  });
  const [users, setUsers] = useState<User[]>(() => {
    try {
      const saved = localStorage.getItem('bi_users');
      return saved ? JSON.parse(saved) : MOCK_USERS;
    } catch (e) {
      console.error("Error parsing users:", e);
      return MOCK_USERS;
    }
  });
  const [loading, setLoading] = useState(true);

  // Safety timeout for loading state
  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(false);
    }, 150); // Reduced drastically to allow images to load early
    return () => clearTimeout(timer);
  }, []);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Sempre iniciar no modo otimizado (true)
  const [isCompactMode, setIsCompactMode] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('bi_compact_mode');
      return saved !== null ? JSON.parse(saved) : true;
    } catch (e) {
      console.error("Error parsing compact mode:", e);
      return true;
    }
  });

  useEffect(() => {
    localStorage.setItem('bi_compact_mode', JSON.stringify(isCompactMode));
  }, [isCompactMode]);

  const [themeMode, setThemeMode] = useState<'dark' | 'light'>(() => {
    try {
      const saved = localStorage.getItem('bi_theme_mode');
      return saved === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });

  useEffect(() => {
    localStorage.setItem('bi_theme_mode', themeMode);
    if (themeMode === 'light') {
      document.documentElement.classList.add('light');
      document.documentElement.classList.remove('dark');
    } else {
      document.documentElement.classList.add('dark');
      document.documentElement.classList.remove('light');
    }
  }, [themeMode]);

  const [viewMode, setViewModeState] = useState<ViewMode>(() => {
    try {
      const saved = localStorage.getItem('bi_view_mode');
      if (saved === 'mobile' || saved === 'web') return saved as ViewMode;
      return window.innerWidth < 768 ? 'mobile' : 'web';
    } catch {
      return 'web';
    }
  });

  const setViewMode = (mode: ViewMode) => {
    setViewModeState(mode);
    try {
      localStorage.setItem('bi_view_mode', mode);
    } catch (e) {}
  };

  const syncData = async (overrideConfig?: TenantConfig, overrideReports?: Report[], overrideUsers?: User[]) => {
    setIsSyncing(true);
    try {
      const now = new Date();
      const timeStr = now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      const dateStr = now.toLocaleDateString('pt-BR');
      const nowMoment = `${dateStr} às ${timeStr}`;

      const configToSave: TenantConfig = {
        ...(overrideConfig || config),
        lastSyncedAt: nowMoment
      };
      const reportsToSave = overrideReports || reports;
      const usersToSave = overrideUsers || users;

      // 1. Update active React states
      setConfig(configToSave);
      setReports(reportsToSave);
      setUsers(usersToSave);

      // 2. Persist snapshot locally in LocalStorage
      localStorage.setItem('bi_config', JSON.stringify(configToSave));
      localStorage.setItem('bi_reports', JSON.stringify(reportsToSave));
      localStorage.setItem('bi_users', JSON.stringify(usersToSave));
      localStorage.setItem('bi_last_sync', nowMoment);

      // 3. Save to Dev Workspace files if running in dev environment
      try {
        await saveToDevWorkspace('config', configToSave);
        await saveToDevWorkspace('reports', reportsToSave);
        await saveToDevWorkspace('users', usersToSave);
      } catch (devErr) {
        console.warn("Dev workspace save warning:", devErr);
      }

      // 4. Save to Firebase Firestore if initialized and configured
      if (isFirebaseConfigured && db) {
        await saveGlobal({
          config: configToSave,
          reports: reportsToSave,
          users: usersToSave,
          lastSyncedAt: nowMoment
        });
      }

      // 5. Add audit log entry
      const syncLog = {
        id: crypto.randomUUID(),
        user: currentUser?.name || 'Visitante',
        report: `Sincronização de Estado Atual (${nowMoment})`,
        time: 'Agora',
        duration: '-',
        status: 'SUCESSO',
        ip: '127.0.0.1',
        accessCount: 1,
        type: 'SYNC'
      };
      setLogs(prev => [syncLog, ...prev].slice(0, 100));

      // 6. User feedback notification & window event
      addNotification({
        title: 'Momento Sincronizado',
        desc: `Informações e estado atual salvos com sucesso em ${nowMoment}.`,
        icon: 'CheckCircle2',
        color: 'emerald'
      });

      window.dispatchEvent(new CustomEvent('bi_moment_synced', { detail: { timestamp: nowMoment } }));
    } catch (error) {
      console.error("Sync error:", error);
      addNotification({
        title: 'Erro de Sincronização',
        desc: 'Não foi possível salvar as informações do momento atual.',
        icon: 'ShieldAlert',
        color: 'rose'
      });
    } finally {
      setIsSyncing(false);
    }
  };

  const [firebaseUser, setFirebaseUser] = useState<any>(() => {
    try {
      const saved = localStorage.getItem('bi_mock_firebase_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const loginBypass = (customUser?: Partial<User>) => {
    const userId = customUser?.id || 'u-master';
    const userName = customUser?.name || 'Rodrigo Bueno';
    const userEmail = customUser?.email || 'rodrigo@biexplorer.com.br';
    const userRole = customUser?.role || UserRole.ADMIN;
    const userAvatar = customUser?.avatarUrl || 'https://ais-pre-4j7bzhbptavbydoor36exu-16341618901.us-east1.run.app/api/files/file-p4q89v8j8o8-1740668102244.png';

    const loggedUser: User = {
      id: userId,
      name: userName,
      email: userEmail,
      role: userRole,
      tenantId: 't1',
      avatarUrl: userAvatar
    };

    const mockUserObj = {
      uid: userId,
      displayName: userName,
      email: userEmail,
      photoURL: userAvatar,
      isMock: true
    };
    localStorage.setItem('bi_mock_firebase_user', JSON.stringify(mockUserObj));
    localStorage.setItem('bi_current_user', JSON.stringify(loggedUser));
    setFirebaseUser(mockUserObj);
    setCurrentUser(loggedUser);

    const bypassLog = {
      id: crypto.randomUUID(),
      user: userName,
      report: `Acesso ao Sistema (Conta: ${userName})`,
      time: 'Agora',
      duration: '-',
      status: 'SUCESSO',
      ip: '127.0.0.1',
      accessCount: 1,
      type: 'LOGIN'
    };
    setLogs(prev => [bypassLog, ...prev].slice(0, 100));

    addNotification({
      title: 'Sessão Alterada',
      desc: `Logado como ${userName}`,
      icon: 'ShieldCheck',
      color: 'emerald'
    });
  };

  const [notifications, setNotifications] = useState<Notification[]>([]);
    const [logs, setLogs] = useState<any[]>(() => {
      const saved = localStorage.getItem('bi_audit_logs');
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) {
            // Deduplicate by ID to prevent key errors from legacy data
            const seen = new Set();
            return parsed.filter(item => {
              if (!item.id || seen.has(item.id)) return false;
              seen.add(item.id);
              return true;
            });
          }
        } catch (e) {
          console.error("Error parsing logs:", e);
        }
      }
      return [
        { id: 1, user: 'Rodrigo Bueno', report: 'Acesso ao Sistema (Login)', time: 'Hoje, 08:00', duration: '-', status: 'SUCESSO', ip: '177.12.84.10', accessCount: 1, type: 'LOGIN' },
        { id: 2, user: 'Rodrigo Bueno', report: 'Performance Vendas', time: 'Hoje, 08:05', duration: '15 min', status: 'MFA VERIFICADO', ip: '177.12.84.10', accessCount: 1, type: 'REPORT' }
      ];
    });

  // Sync logs to localStorage with debounce
  useEffect(() => {
    const timer = setTimeout(() => {
      localStorage.setItem('bi_audit_logs', JSON.stringify(logs));
    }, 1000);
    return () => clearTimeout(timer);
  }, [logs]);

  const addNotification = (n: Omit<Notification, 'id' | 'time'> & { time?: string }) => {
    const now = new Date();
    const timeStr = now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const dateStr = now.toLocaleDateString('pt-BR');

    let desc = n.desc;
    if (n.title === 'Relatório Salvo') {
      if (!desc || desc === 'Relatório salvo com sucesso.' || !desc.includes(' às ')) {
        desc = `Relatório salvo em ${dateStr} às ${timeStr}.`;
      }
    }

    const newNotif: Notification = {
      ...n,
      desc,
      id: crypto.randomUUID(),
      time: n.time || `${dateStr} às ${timeStr}`
    };
    setNotifications(prev => [newNotif, ...prev].slice(0, 15));
  };

  const clearNotifications = () => setNotifications([]);

  useEffect(() => {
    document.documentElement.style.setProperty('--primary-color', config.primaryColor);
    document.documentElement.style.setProperty('--secondary-color', config.secondaryColor);
    localStorage.setItem('bi_config', JSON.stringify(config));

    // Update favicon
    if (config.faviconUrl) {
      let link: HTMLLinkElement | null = document.querySelector("link[rel~='icon']");
      if (!link) {
        link = document.createElement('link');
        link.rel = 'icon';
        document.getElementsByTagName('head')[0].appendChild(link);
      }
      link.href = config.faviconUrl;
    }
  }, [config]);

  useEffect(() => {
    localStorage.setItem('bi_reports', JSON.stringify(reports));
  }, [reports]);

  // Sync with Firebase Auth
  useEffect(() => {
    if (!isFirebaseInitialized || !auth) {
      setLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, (user: any) => {
      setFirebaseUser(user);
      if (user) {
        const authUser: User = {
          id: user.uid,
          name: user.displayName || user.email?.split('@')[0] || 'Usuário',
          email: user.email || '',
          role: UserRole.ADMIN,
          tenantId: 't1',
          avatarUrl: user.photoURL || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150'
        };
        setCurrentUser(authUser);
        localStorage.setItem('bi_current_user', JSON.stringify(authUser));

        // Add a login log
        const loginLog = {
          id: crypto.randomUUID(),
          user: user.displayName || user.email || 'Usuário',
          report: 'Acesso ao Sistema (Login)',
          time: 'Agora',
          duration: '-',
          status: 'SUCESSO',
          ip: '177.12.84.10',
          accessCount: 1,
          type: 'LOGIN'
        };
        setLogs(prev => [loginLog, ...prev].slice(0, 100));

        addNotification({
          title: 'Acesso Detectado',
          desc: `${user.displayName || user.email} entrou no sistema`,
          icon: 'ShieldCheck',
          color: 'sky'
        });
      } else {
        // Restores or preserves customized local changes when logged out so we don't wipe active local storage configurations, apps, or reports
        try {
          const savedConfig = localStorage.getItem('bi_config');
          if (savedConfig) {
            let parsedC = JSON.parse(savedConfig);
            if (parsedC.companyName === 'BI Explorer Pro' || !parsedC.companyName) {
              parsedC.companyName = INITIAL_CONFIG.companyName;
            }
            if (!parsedC.description) {
              parsedC.description = INITIAL_CONFIG.description;
            }
            setConfig(parsedC);
          } else {
            setConfig(INITIAL_CONFIG);
          }

          const savedReports = localStorage.getItem('bi_reports');
          let local: Report[] = [];
          if (savedReports) {
            try {
              let parsed = JSON.parse(savedReports);
              if (Array.isArray(parsed)) local = parsed;
            } catch (e) {}
          }
          let deletedReportIds: string[] = [];
          try {
            deletedReportIds = JSON.parse(localStorage.getItem('bi_deleted_reports') || '[]');
          } catch (e) {}

          const allIds = Array.from(new Set([
            ...local.map((r: any) => r?.id),
            ...MOCK_REPORTS.map((r: any) => r?.id)
          ])).filter(id => id && !deletedReportIds.includes(id));

          const updated = allIds.map(id => {
            const rLocal = local.find((r: any) => r?.id === id);
            const rMock = MOCK_REPORTS.find((r: any) => r?.id === id);
            return mergeReportObject(undefined, rLocal, rMock);
          });

          setReports(updated);

          const savedUsers = localStorage.getItem('bi_users');
          if (savedUsers) {
            let parsedU = JSON.parse(savedUsers);
            if (Array.isArray(parsedU)) {
              let deletedUserIds: string[] = [];
              try {
                deletedUserIds = JSON.parse(localStorage.getItem('bi_deleted_users') || '[]');
              } catch (e) {}

              setUsers(parsedU.filter((u: any) => u && u.id && !deletedUserIds.includes(u.id)));
            } else {
              setUsers(MOCK_USERS);
            }
          } else setUsers(MOCK_USERS);
        } catch (err) {
          console.error("Error reading localStorage on guest disconnect:", err);
          setConfig(INITIAL_CONFIG);
          setReports(MOCK_REPORTS);
          setUsers(MOCK_USERS);
        }

        const savedLocalUser = localStorage.getItem('bi_current_user');
        if (savedLocalUser) {
          try {
            const parsed = JSON.parse(savedLocalUser);
            if (parsed && parsed.name) {
              setCurrentUser(parsed);
            } else {
              setCurrentUser(MOCK_USER);
            }
          } catch {
            setCurrentUser(MOCK_USER);
          }
        } else {
          setCurrentUser(MOCK_USER);
        }
        setLoading(false);
      }
    });
    return () => unsubscribe();
  }, []);

  // Sync Global Settings (Config, Reports, Users)
  useEffect(() => {
    if (!isFirebaseInitialized || !db) {
      setLoading(false);
      return;
    }

    const globalDocRef = doc(db, 'settings', 'global');
    
    const unsubscribe = onSnapshot(globalDocRef, (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();

        // Read current local storage state to preserve user edits
        let localConfig: TenantConfig | null = null;
        let localReports: Report[] = [];
        let localUsers: User[] = [];
        let deletedReportIds: string[] = [];
        let deletedUserIds: string[] = [];
        try {
          const savedC = localStorage.getItem('bi_config');
          if (savedC) localConfig = JSON.parse(savedC);
          const savedR = localStorage.getItem('bi_reports');
          if (savedR) localReports = JSON.parse(savedR);
          const savedU = localStorage.getItem('bi_users');
          if (savedU) localUsers = JSON.parse(savedU);
          deletedReportIds = JSON.parse(localStorage.getItem('bi_deleted_reports') || '[]');
          deletedUserIds = JSON.parse(localStorage.getItem('bi_deleted_users') || '[]');
        } catch (e) {
          console.warn("Could not parse local storage during sync:", e);
        }

        // 1. Config merge
        if (data.config) {
          const currentLocalTimestamp = localConfig?.lastSyncedAt || localStorage.getItem('bi_last_sync');
          const mergedConfig: TenantConfig = {
            ...INITIAL_CONFIG,
            ...data.config,
            ...(localConfig || {}),
            lastSyncedAt: currentLocalTimestamp || data.config.lastSyncedAt || INITIAL_CONFIG.lastSyncedAt
          };
          if (mergedConfig.companyName === 'BI Explorer Pro' || !mergedConfig.companyName) {
            mergedConfig.companyName = INITIAL_CONFIG.companyName;
          }
          if (!mergedConfig.description) {
            mergedConfig.description = INITIAL_CONFIG.description;
          }
          setConfig(prev => JSON.stringify(mergedConfig) !== JSON.stringify(prev) ? mergedConfig : prev);
          localStorage.setItem('bi_config', JSON.stringify(mergedConfig));
        }
        
        // 2. Reports merge: incoming cloud reports are purely dynamic (any number of reports)
        if (data.reports) {
          const incomingReports = Array.isArray(data.reports) ? data.reports : [];
          if (incomingReports.length > 0) {
            // Reconcile each report with local storage version based on timestamp and mergeReportObject
            const mergedMap = new Map<string, Report>();

            // First index incoming cloud reports
            incomingReports.forEach((ir: any) => {
              if (ir && ir.id && !deletedReportIds.includes(ir.id)) {
                mergedMap.set(ir.id, ir);
              }
            });

            // Reconcile with local reports
            if (localReports && localReports.length > 0) {
              localReports.forEach(lr => {
                if (lr && lr.id && !deletedReportIds.includes(lr.id)) {
                  const cloudVersion = mergedMap.get(lr.id);
                  if (cloudVersion) {
                    // Merge both versions with mergeReportObject to preserve local edits if local timestamp >= cloud
                    const reconciled = mergeReportObject(cloudVersion, lr);
                    mergedMap.set(lr.id, reconciled);
                  } else {
                    mergedMap.set(lr.id, lr);
                  }
                }
              });
            }

            const finalReports = Array.from(mergedMap.values()).filter(r => r && r.id && !deletedReportIds.includes(r.id));
            setReports(prev => JSON.stringify(finalReports) !== JSON.stringify(prev) ? finalReports : prev);
            localStorage.setItem('bi_reports', JSON.stringify(finalReports));
          } else if (localReports && localReports.length > 0) {
            const finalReports = localReports.filter(r => r && r.id && !deletedReportIds.includes(r.id));
            setReports(prev => JSON.stringify(finalReports) !== JSON.stringify(prev) ? finalReports : prev);
          }
        }
        
        // 3. Users merge: purely dynamic (any number of users)
        if (data.users) {
          const incomingUsers = Array.isArray(data.users) ? data.users : [];
          if (incomingUsers.length > 0) {
            const combinedUsers = [...incomingUsers];
            if (localUsers && localUsers.length > 0) {
              localUsers.forEach(lu => {
                if (lu && lu.id && !deletedUserIds.includes(lu.id) && !combinedUsers.some(c => c.id === lu.id)) {
                  combinedUsers.push(lu);
                }
              });
            }
            const finalUsers = combinedUsers.filter(u => u && u.id && !deletedUserIds.includes(u.id));
            setUsers(prev => JSON.stringify(finalUsers) !== JSON.stringify(prev) ? finalUsers : prev);
            localStorage.setItem('bi_users', JSON.stringify(finalUsers));
          }
        }

        // 4. Hub de Projetos dynamic sync
        if (data.hub_projetos && Array.isArray(data.hub_projetos)) {
          try {
            localStorage.setItem('hub_projetos', JSON.stringify(data.hub_projetos));
          } catch (e) {}
        }
      } else if (firebaseUser) {
        // Initialize with custom existing config/reports/users so they don't get lost on account creation
        setDoc(globalDocRef, {
          config: config,
          reports: reports,
          users: users
        }).catch(err => console.warn("Could not initialize global settings:", err));
      }
      setLoading(false);
    }, (error) => {
      if (error.code === 'permission-denied' || error.code === 'unavailable') {
        console.warn("Firestore: Servidor indisponível ou permissão não concedida. Mantendo modo de operação local/offline.");
      } else {
        console.error("Global sync error:", error);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [firebaseUser]); // Added firebaseUser to dependencies to retry initialization when logging in

  // Sync User Profile
  useEffect(() => {
    if (!firebaseUser) return;
    if (firebaseUser.isMock) {
      setCurrentUser({
        id: firebaseUser.uid,
        name: firebaseUser.displayName || 'Usuário Master',
        email: firebaseUser.email || 'rodrigo@biexplorer.com.br',
        role: UserRole.ADMIN,
        tenantId: 't1',
        avatarUrl: firebaseUser.photoURL || MOCK_USER.avatarUrl
      });
      return;
    }
    if (!isFirebaseInitialized || !db) {
      setCurrentUser({
        ...MOCK_USER,
        id: firebaseUser.uid,
        email: firebaseUser.email || MOCK_USER.email,
        name: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || MOCK_USER.name,
        avatarUrl: firebaseUser.photoURL || MOCK_USER.avatarUrl
      });
      return;
    }

    let unsubscribe = () => {};

    try {
      const userDocRef = doc(db, 'users', firebaseUser.uid);
      
      unsubscribe = onSnapshot(userDocRef, (docSnap) => {
        try {
          if (docSnap.exists()) {
            const data = docSnap.data();
            if (data && data.profile) setCurrentUser(data.profile);
          } else {
            const initialProfile: User = {
              ...MOCK_USER,
              id: firebaseUser.uid,
              email: firebaseUser.email || MOCK_USER.email,
              name: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || MOCK_USER.name,
              avatarUrl: firebaseUser.photoURL || MOCK_USER.avatarUrl
            };
            setCurrentUser(initialProfile);
            setDoc(userDocRef, { profile: initialProfile }).catch(err => {
              console.warn("Could not save initial user profile to Firestore:", err);
            });
          }
        } catch (err) {
          console.warn("Error processing user profile snapshot:", err);
        }
      }, (error) => {
        console.warn("User profile snapshot error (falling back to auth user info):", error);
        setCurrentUser({
          ...MOCK_USER,
          id: firebaseUser.uid,
          email: firebaseUser.email || MOCK_USER.email,
          name: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || MOCK_USER.name,
          avatarUrl: firebaseUser.photoURL || MOCK_USER.avatarUrl
        });
      });
    } catch (err) {
      console.warn("Error setting up user profile snapshot:", err);
      setCurrentUser({
        ...MOCK_USER,
        id: firebaseUser.uid,
        email: firebaseUser.email || MOCK_USER.email,
        name: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || MOCK_USER.name,
        avatarUrl: firebaseUser.photoURL || MOCK_USER.avatarUrl
      });
    }

    return () => unsubscribe();
  }, [firebaseUser]);

  const sanitizeForFirestore = (data: any): any => {
    if (data === undefined) return null;
    if (data === null) return null;
    if (typeof data !== 'object') return data;
    if (Array.isArray(data)) {
      return data.map(item => sanitizeForFirestore(item)).filter(item => item !== undefined);
    }
    const sanitized: any = {};
    for (const key in data) {
      if (Object.prototype.hasOwnProperty.call(data, key)) {
        const value = sanitizeForFirestore(data[key]);
        if (value !== undefined) {
          sanitized[key] = value;
        }
      }
    }
    return sanitized;
  };

  const autoSaveTimerRef = useRef<NodeJS.Timeout | null>(null);
  const isSavingRef = useRef<boolean>(false);
  const latestDataRef = useRef({ config, reports, users });
  const lastSavedSignatureRef = useRef<string>('');

  useEffect(() => {
    latestDataRef.current = { config, reports, users };
  }, [config, reports, users]);

  const saveGlobalInternal = async (newData: any, showSpinner = true): Promise<boolean> => {
    if (isSavingRef.current) return true;
    isSavingRef.current = true;

    const now = new Date();
    const timeStr = now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const dateStr = now.toLocaleDateString('pt-BR');
    const nowStr = `${dateStr} às ${timeStr}`;

    // Always update local storage and React state timestamp immediately
    try {
      localStorage.setItem('bi_last_sync', nowStr);
      setLastSnapshotTime(nowStr);
    } catch (e) {
      console.warn("Could not update local sync timestamp:", e);
    }

    if (!isFirebaseInitialized || !db) {
      isSavingRef.current = false;
      return true;
    }
    if (showSpinner) setIsSyncing(true);

    // Sanitize data for Firestore to avoid "invalid nested entity" errors
    const configWithTime = newData.config ? { ...newData.config, lastSyncedAt: nowStr } : undefined;
    const mergedData = {
      ...newData,
      lastSyncedAt: nowStr,
      ...(configWithTime ? { config: configWithTime } : {})
    };
    const sanitizedData = sanitizeForFirestore(mergedData);
    
    // Create a promise with 8s timeout for cloud sync
    const timeoutPromise = new Promise((_, reject) => 
      setTimeout(() => reject(new Error("TIMEOUT_SYNC")), 8000)
    );

    try {
      const globalDocRef = doc(db, 'settings', 'global');
      await Promise.race([
        setDoc(globalDocRef, sanitizedData, { merge: true }),
        timeoutPromise
      ]);
      return true;
    } catch (error: any) {
      // Data is safely retained in local storage / dev snapshot
      if (error?.message !== "TIMEOUT_SYNC") {
        console.debug("Firestore sync note:", error?.message || error);
      }
      return true; // Still return true so local state/UI is not blocked
    } finally {
      if (showSpinner) setIsSyncing(false);
      isSavingRef.current = false;
    }
  };

  const scheduleDebouncedAutoSave = useCallback(() => {
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
    }
    autoSaveTimerRef.current = setTimeout(async () => {
      const { config: c, reports: r, users: u } = latestDataRef.current;
      await saveGlobalInternal({ config: c, reports: r, users: u }, false);
      await saveToDevWorkspace('all', { config: c, reports: r, users: u });
    }, 800);
  }, []);

  // Global Reactive Auto-Save: whenever config, reports, or users change anywhere in the app
  const isFirstMountRef = useRef(true);
  useEffect(() => {
    if (isFirstMountRef.current) {
      isFirstMountRef.current = false;
      // Initialize signature on first mount
      const { lastSyncedAt: _, ...pureConfig } = config as any;
      lastSavedSignatureRef.current = JSON.stringify({ pureConfig, reports, users });
      return;
    }

    // Check if meaningful data actually changed (ignore lastSyncedAt timestamp mutations)
    const { lastSyncedAt: _, ...pureConfig } = config as any;
    const currentSignature = JSON.stringify({ pureConfig, reports, users });
    if (currentSignature === lastSavedSignatureRef.current) {
      return; // No real data change, skip to prevent infinite auto-save loop
    }
    lastSavedSignatureRef.current = currentSignature;

    const now = new Date();
    const timeStr = now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const dateStr = now.toLocaleDateString('pt-BR');
    const nowMoment = `${dateStr} às ${timeStr}`;

    try {
      localStorage.setItem('bi_config', JSON.stringify(config));
      localStorage.setItem('bi_reports', JSON.stringify(reports));
      localStorage.setItem('bi_users', JSON.stringify(users));
      localStorage.setItem('bi_last_sync', nowMoment);
    } catch (e) {
      console.warn("Auto-save localStorage error:", e);
    }

    scheduleDebouncedAutoSave();
  }, [config, reports, users, scheduleDebouncedAutoSave]);

  const saveGlobal = async (newData: any): Promise<boolean> => {
    if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
    return await saveGlobalInternal(newData, true);
  };

  const saveUserProfile = async (profile: User): Promise<boolean> => {
    if (!firebaseUser || !isFirebaseInitialized || !db) return false;
    setIsSyncing(true);
    try {
      const userDocRef = doc(db, 'users', firebaseUser.uid);
      await setDoc(userDocRef, { profile }, { merge: true });
      return true;
    } catch (error) {
      console.error("Error saving user profile:", error);
      return false;
    } finally {
      setIsSyncing(false);
    }
  };

  const [lastSnapshotTime, setLastSnapshotTime] = useState<string>(() => {
    return localStorage.getItem('bi_last_sync') || 'Sincronizado';
  });

  // Automatically hydrate from persistent workspace snapshot on initial load
  useEffect(() => {
    const hydrateSnapshot = async () => {
      try {
        const res = await fetch('/bi_state_snapshot.json?t=' + Date.now());
        if (res.ok) {
          const snapshot = await res.json();
          if (snapshot && typeof snapshot === 'object') {
            const localReportsRaw = localStorage.getItem('bi_reports');
            const localConfigRaw = localStorage.getItem('bi_config');
            const localUsersRaw = localStorage.getItem('bi_users');
            const localHubRaw = localStorage.getItem('hub_projetos');

            // If localStorage is empty (e.g. fresh Remix or clean session), restore from snapshot
            if (!localReportsRaw && Array.isArray(snapshot.reports) && snapshot.reports.length > 0) {
              setReports(snapshot.reports);
              localStorage.setItem('bi_reports', JSON.stringify(snapshot.reports));
            }
            if (!localConfigRaw && snapshot.config && typeof snapshot.config === 'object') {
              setConfig(snapshot.config);
              localStorage.setItem('bi_config', JSON.stringify(snapshot.config));
            }
            if (!localUsersRaw && Array.isArray(snapshot.users) && snapshot.users.length > 0) {
              setUsers(snapshot.users);
              localStorage.setItem('bi_users', JSON.stringify(snapshot.users));
            }
            if (!localHubRaw && Array.isArray(snapshot.hub_projetos) && snapshot.hub_projetos.length > 0) {
              localStorage.setItem('hub_projetos', JSON.stringify(snapshot.hub_projetos));
            }
            if (snapshot.savedAt) {
              setLastSnapshotTime(snapshot.savedAt);
            }
          }
        }
      } catch (err) {
        console.warn("Hydration snapshot notice:", err);
      }
    };
    hydrateSnapshot();
  }, []);

  const saveToDevWorkspace = async (type: string, data: any) => {
    try {
      const hub = JSON.parse(localStorage.getItem('hub_projetos') || '[]');
      const roleta = JSON.parse(localStorage.getItem('hub_roleta_config') || 'null');
      const urls = JSON.parse(localStorage.getItem('bi_system_urls') || '[]');
      
      const payload = {
        type: 'all',
        data: {
          config: latestDataRef.current.config,
          reports: latestDataRef.current.reports,
          users: latestDataRef.current.users,
          hub_projetos: hub,
          hub_roleta_config: roleta,
          customDefaultUrls: latestDataRef.current.config.customDefaultUrls || urls
        }
      };
      await fetch('/api/__dev_save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
    } catch (err) {
      console.warn("Could not save to dev workspace:", err);
    }
  };

  const exportStateBackupJSON = (): string => {
    const backupObj = {
      app: "CHAMELEON IQ-BI",
      version: "1.2",
      exportedAt: new Date().toISOString(),
      timestampFormatted: new Date().toLocaleString('pt-BR'),
      config,
      reports,
      users,
      hub_projetos: JSON.parse(localStorage.getItem('hub_projetos') || '[]'),
      customDefaultUrls: config.customDefaultUrls || []
    };
    return JSON.stringify(backupObj, null, 2);
  };

  const importStateBackupJSON = async (jsonStr: string): Promise<{ success: boolean; message: string }> => {
    try {
      const parsed = JSON.parse(jsonStr);
      if (!parsed || typeof parsed !== 'object') {
        return { success: false, message: 'Arquivo JSON inválido ou vazio.' };
      }

      const importedReports = Array.isArray(parsed.reports) ? parsed.reports : null;
      const importedConfig = parsed.config && typeof parsed.config === 'object' ? parsed.config : null;
      const importedUsers = Array.isArray(parsed.users) ? parsed.users : null;
      const importedHub = Array.isArray(parsed.hub_projetos) ? parsed.hub_projetos : null;

      if (!importedReports && !importedConfig) {
        return { success: false, message: 'O arquivo não contém relatórios ou configurações válidas.' };
      }

      const nowDt = new Date();
      const timeStr = nowDt.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      const dateStr = nowDt.toLocaleDateString('pt-BR');
      const nowMoment = `${dateStr} às ${timeStr}`;

      if (importedConfig) {
        const fullConfig: TenantConfig = { ...importedConfig, lastSyncedAt: nowMoment };
        setConfig(fullConfig);
        localStorage.setItem('bi_config', JSON.stringify(fullConfig));
      }

      if (importedReports && importedReports.length > 0) {
        setReports(importedReports);
        localStorage.setItem('bi_reports', JSON.stringify(importedReports));
      }

      if (importedUsers && importedUsers.length > 0) {
        setUsers(importedUsers);
        localStorage.setItem('bi_users', JSON.stringify(importedUsers));
      }

      if (importedHub) {
        localStorage.setItem('hub_projetos', JSON.stringify(importedHub));
      }

      localStorage.setItem('bi_last_sync', nowMoment);
      setLastSnapshotTime(nowMoment);

      // Force write to workspace snapshot
      await saveToDevWorkspace('all', {
        config: importedConfig || config,
        reports: importedReports || reports,
        users: importedUsers || users
      });

      addNotification({
        title: 'Backup Restaurado com Sucesso',
        desc: `Restaurados ${importedReports ? importedReports.length : 0} relatórios e configurações do sistema.`,
        icon: 'CheckCircle2',
        color: 'emerald'
      });

      return {
        success: true,
        message: `Backup restaurado com sucesso! ${importedReports ? importedReports.length : 0} relatórios carregados.`
      };
    } catch (e: any) {
      return { success: false, message: 'Erro ao processar arquivo: ' + (e.message || 'formato incorreto') };
    }
  };

  const handleSetConfig = async (newConfig: TenantConfig) => {
    const now = new Date();
    const timeStr = now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const dateStr = now.toLocaleDateString('pt-BR');
    const nowMoment = `${dateStr} às ${timeStr}`;
    const updatedConfig: TenantConfig = { ...newConfig, lastSyncedAt: nowMoment };

    setConfig(updatedConfig);
    try {
      localStorage.setItem('bi_config', JSON.stringify(updatedConfig));
      localStorage.setItem('bi_last_sync', nowMoment);
    } catch (e) {
      console.warn("LocalStorage setItem failed:", e);
    }
    try {
      await saveToDevWorkspace('config', updatedConfig);
    } catch (e) {
      console.warn("Dev workspace save warning:", e);
    }
    scheduleDebouncedAutoSave();
    return true;
  };

  const handleSetReports = async (newReports: Report[] | ((prev: Report[]) => Report[])) => {
    const raw = typeof newReports === 'function' ? newReports(reports) : newReports;
    const now = Date.now();
    const nowDt = new Date();
    const timeStr = nowDt.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const dateStr = nowDt.toLocaleDateString('pt-BR');
    const nowMoment = `${dateStr} às ${timeStr}`;

    const finalReports = raw.map(r => {
      const existing = reports.find(p => p.id === r.id);
      const wasModified = !existing || 
        existing.publicUrl !== r.publicUrl || 
        existing.thumbnailUrl !== r.thumbnailUrl || 
        existing.videoUrl !== r.videoUrl || 
        existing.name !== r.name || 
        existing.description !== r.description;
      return {
        ...r,
        updatedAt: wasModified ? now : (r.updatedAt || now)
      };
    });
    setReports(finalReports);
    try {
      localStorage.setItem('bi_reports', JSON.stringify(finalReports));
      localStorage.setItem('bi_last_sync', nowMoment);
      setConfig(prev => ({ ...prev, lastSyncedAt: nowMoment }));

      // Synchronize hub_projetos so that HubView and TVMode get updated links immediately
      const savedHub = localStorage.getItem('hub_projetos');
      if (savedHub) {
        const parsedHub = JSON.parse(savedHub);
        if (Array.isArray(parsedHub)) {
          const updatedHub = parsedHub.map((p: any) => {
            const matchingReport = finalReports.find((r: any) => r.id === p.id || (r.name && p.nome && r.name.toLowerCase() === p.nome.toLowerCase()));
            if (matchingReport && matchingReport.publicUrl) {
              return {
                ...p,
                link: matchingReport.publicUrl,
                nome: matchingReport.name || p.nome,
                descricao: matchingReport.description || p.descricao,
                thumbnailUrl: matchingReport.thumbnailUrl || p.thumbnailUrl
              };
            }
            return p;
          });
          localStorage.setItem('hub_projetos', JSON.stringify(updatedHub));
        }
      }
      window.dispatchEvent(new CustomEvent('bi_reports_updated', { detail: { reports: finalReports } }));
    } catch (e) {
      console.warn("LocalStorage setItem failed:", e);
    }
    try {
      await saveToDevWorkspace('reports', finalReports);
    } catch (e) {
      console.warn("Dev workspace save warning:", e);
    }
    scheduleDebouncedAutoSave();
    return true;
  };

  const handleSetUsers = async (newUsers: User[] | ((prev: User[]) => User[])) => {
    const finalUsers = typeof newUsers === 'function' ? newUsers(users) : newUsers;
    const nowDt = new Date();
    const timeStr = nowDt.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const dateStr = nowDt.toLocaleDateString('pt-BR');
    const nowMoment = `${dateStr} às ${timeStr}`;

    setUsers(finalUsers);
    try {
      localStorage.setItem('bi_users', JSON.stringify(finalUsers));
      localStorage.setItem('bi_last_sync', nowMoment);
      setConfig(prev => ({ ...prev, lastSyncedAt: nowMoment }));
    } catch (e) {
      console.warn("LocalStorage setItem failed:", e);
    }
    try {
      await saveToDevWorkspace('users', newUsers);
    } catch (e) {
      console.warn("Dev workspace save warning:", e);
    }
    scheduleDebouncedAutoSave();
    return true;
  };

  const persistToWorkspace = async () => {
    try {
      if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
      const now = new Date();
      const timeStr = now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      const dateStr = now.toLocaleDateString('pt-BR');
      const nowMoment = `${dateStr} às ${timeStr}`;
      const updatedConfig = { ...config, lastSyncedAt: nowMoment };
      setConfig(updatedConfig);
      localStorage.setItem('bi_config', JSON.stringify(updatedConfig));
      localStorage.setItem('bi_last_sync', nowMoment);

      await saveToDevWorkspace('config', updatedConfig);
      await saveToDevWorkspace('reports', reports);
      await saveToDevWorkspace('users', users);
      await saveGlobalInternal({ config: updatedConfig, reports, users }, true);
      return true;
    } catch (e) {
      console.error("Error persisting to workspace:", e);
      return false;
    }
  };

  const handleSetCurrentUser = async (newUser: User) => {
    setCurrentUser(newUser);
    try {
      localStorage.setItem('bi_current_user', JSON.stringify(newUser));
    } catch (e) {}
    return await saveUserProfile(newUser);
  };

  const incrementReportAccess = async (reportId: string) => {
    setReports(prevReports => {
      const updatedReports = prevReports.map(r => 
        r.id === reportId ? { ...r, accessCount: (r.accessCount || 0) + 1 } : r
      );
      
      // Sync to Firebase if configured
      if (isFirebaseConfigured && firebaseUser) {
        saveGlobal({ reports: updatedReports });
      }
      
      return updatedReports;
    });
    
    // Update logs
    const reportName = reports.find(r => r.id === reportId)?.name || 'Relatório';
    const newLog = {
      id: crypto.randomUUID(),
      user: currentUser.name,
      report: reportName,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      duration: '1 min',
      status: 'MFA VERIFICADO',
      ip: '177.12.84.10',
      accessCount: 1,
      type: 'REPORT'
    };
    setLogs(prev => [newLog, ...prev].slice(0, 100));
  };

  // No longer blocking the UI with a full-screen loading state
  // We show the app immediately if we have initial/mock data
  const isDataReady = !!(config && reports && currentUser);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="relative"
        >
          <div className="w-24 h-24 rounded-full border-4 border-white/5 border-t-sky-500 animate-spin" />
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-12 h-12 bg-sky-500/20 rounded-full blur-xl animate-pulse" />
          </div>
        </motion.div>
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="mt-8 text-slate-400 font-medium tracking-widest uppercase text-[10px]"
        >
          Carregando CHAMELEON IQ-BI...
        </motion.p>
      </div>
    );
  }

  return (
    <AppContext.Provider value={{ 
      config, setConfig: handleSetConfig, 
      reports, setReports: handleSetReports, 
      currentUser, setCurrentUser: handleSetCurrentUser,
      users, setUsers: handleSetUsers,
      loading,
      firebaseUser,
      isFirebaseConfigured,
      isSyncing,
      isCompactMode,
      setIsCompactMode,
      themeMode,
      setThemeMode,
      viewMode,
      setViewMode,
      isMobile,
      syncData,
      notifications,
      addNotification,
      clearNotifications,
      incrementReportAccess,
      logs,
      setLogs,
      loginBypass,
      persistToWorkspace,
      exportStateBackupJSON,
      importStateBackupJSON,
      lastSnapshotTime
    }}>
      <Router>
        <Layout>
          <AnimatedRoutes />
        </Layout>
      </Router>
    </AppContext.Provider>
  );
};

export default App;
