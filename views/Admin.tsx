
import React, { useState, useMemo, useEffect } from 'react';
import {
  Plus,
  Settings,
  ShieldAlert,
  CheckCircle2,
  Power,
  Layers,
  Database,
  Palette,
  Layout as LayoutIcon,
  Image as ImageIcon,
  Save,
  Trash2,
  ExternalLink,
  X,
  Edit2,
  Users,
  UserPlus,
  ShieldCheck,
  Mail,
  UserCog,
  Monitor,
  LogOut,
  Loader2,
  Hammer,
  Info,
  Search,
  Sparkles,
  Globe,
  Bus,
  Brain,
  Activity,
  Cpu,
  RefreshCw,
  HardDrive,
  Download,
  Upload,
  FileJson,
  Check,
  Radio,
  Cloud,
  Zap,
  Flame,
  Key,
  FolderKanban,
  FileCode,
  Lock,
  Unlock,
  AlertCircle,
  Copy,
  Terminal,
  Server,
  FolderHeart
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLocation, useNavigate } from 'react-router-dom';
import { GoogleGenAI } from "@google/genai";
import { ReportType, TenantConfig, Report, User, UserRole } from '../types';
import { useApp } from '../App';
import { 
  firebaseConfig, 
  checkFirebaseHealth, 
  FirebaseHealthInfo, 
  getFirebaseConsoleLinks, 
  parseFirebaseConfigString, 
  defaultFirebaseConfig, 
  isCustomConfigActive,
  db,
  doc,
  setDoc
} from '../services/firebase';
import { FirebaseStatusBeacon } from '../components/FirebaseStatusBeacon';
import { DEFAULT_RAW_IMAGES, DEFAULT_URLS } from '../constants';
import { ImagePickerEngine, CURATED_PRESETS } from '../components/ImagePickerEngine';
import { normalizeImageUrl, getFallbackCover } from '../utils/imageUtils';

export const Admin: React.FC = () => {
  const { 
    config, setConfig, 
    reports, setReports, 
    users, setUsers, 
    currentUser, 
    isSyncing, 
    firebaseUser, 
    syncData, 
    persistToWorkspace, 
    addNotification,
    exportStateBackupJSON,
    importStateBackupJSON,
    lastSnapshotTime
  } = useApp();
  const [activeTab, setActiveTab] = useState<'reports' | 'users' | 'whitelabel' | 'capacity' | 'firebase' | 'backup'>('reports');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [isBatchModalOpen, setIsBatchModalOpen] = useState(false);
  const [batchInputText, setBatchInputText] = useState('');
  const [batchCategory, setBatchCategory] = useState('Vendas');
  const [batchType, setBatchType] = useState<ReportType>(ReportType.EMBEDDED);
  const [isProcessingBatch, setIsProcessingBatch] = useState(false);
  const [capacityActive, setCapacityActive] = useState(true);
  const [editingReport, setEditingReport] = useState<Partial<Report> | null>(null);
  const [editingUser, setEditingUser] = useState<Partial<User> | null>(null);
  const [reportToDelete, setReportToDelete] = useState<string | null>(null);
  const [userToDelete, setUserToDelete] = useState<string | null>(null);
  const [isBackingUp, setIsBackingUp] = useState(false);
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [isImagePickerModalOpen, setIsImagePickerModalOpen] = useState(false);

  // Dynamic system URLs list: merges DEFAULT_URLS + config.customDefaultUrls + localStorage + all reports URLs + current editing URL
  const systemUrls = useMemo(() => {
    const list: { name: string; url: string; source?: string }[] = [];
    const seenUrls = new Set<string>();

    const addUrlItem = (name: string, url: string, source: string) => {
      if (!url || typeof url !== 'string') return;
      const clean = url.trim();
      if (!clean || !clean.startsWith('http')) return;
      const normalizedKey = clean.toLowerCase().replace(/\/+$/, '');
      if (!seenUrls.has(normalizedKey)) {
        seenUrls.add(normalizedKey);
        list.push({ name: name.trim() || 'Link do Sistema', url: clean, source });
      }
    };

    // 1. Initial DEFAULT_URLS from constants
    DEFAULT_URLS.forEach(item => addUrlItem(item.name, item.url, 'Padrão'));

    // 2. Custom URLs from config & localStorage
    try {
      const fromConfig = config.customDefaultUrls || [];
      fromConfig.forEach(item => addUrlItem(item.name, item.url, 'Personalizado'));
      const fromStorage = JSON.parse(localStorage.getItem('bi_system_urls') || '[]');
      if (Array.isArray(fromStorage)) {
        fromStorage.forEach(item => addUrlItem(item.name, item.url, 'Personalizado'));
      }
    } catch (e) {}

    // 3. URLs from existing reports in the system
    reports.forEach(r => {
      if (r.publicUrl) {
        addUrlItem(r.name || 'Relatório Cadastrado', r.publicUrl, 'Relatório');
      }
    });

    // 4. If user is currently editing / typing a new URL not yet registered
    if (editingReport?.publicUrl) {
      const typingUrl = editingReport.publicUrl.trim();
      if (typingUrl.startsWith('http')) {
        const normalizedKey = typingUrl.toLowerCase().replace(/\/+$/, '');
        if (!seenUrls.has(normalizedKey)) {
          list.unshift({
            name: editingReport.name?.trim() ? `${editingReport.name.trim()} (Novo)` : 'Link Atual (Novo)',
            url: typingUrl,
            source: 'Novo'
          });
        }
      }
    }

    return list;
  }, [reports, config.customDefaultUrls, editingReport?.publicUrl, editingReport?.name]);

  // Custom Firebase configuration states
  const [firebaseConfigMode, setFirebaseConfigMode] = useState<'paste' | 'form'>('paste');
  const [firebaseFormFields, setFirebaseFormFields] = useState({
    apiKey: firebaseConfig.apiKey || '',
    projectId: firebaseConfig.projectId || '',
    authDomain: firebaseConfig.authDomain || '',
    storageBucket: firebaseConfig.storageBucket || '',
    messagingSenderId: firebaseConfig.messagingSenderId || '',
    appId: firebaseConfig.appId || '',
    measurementId: firebaseConfig.measurementId || ''
  });

  const [firebaseInputJson, setFirebaseInputJson] = useState(() => {
    try {
      const saved = localStorage.getItem('custom_firebase_config');
      if (saved) {
        return JSON.stringify(JSON.parse(saved), null, 2);
      }
    } catch (e) {}
    return '';
  });
  const [firebaseSaveStatus, setFirebaseSaveStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [firebaseSaveError, setFirebaseSaveError] = useState('');
  
  // Real-time Health Diagnostics State
  const [firebaseHealth, setFirebaseHealth] = useState<FirebaseHealthInfo>({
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
  const [isTestingHealth, setIsTestingHealth] = useState(false);
  const [securityRulesMode, setSecurityRulesMode] = useState<'production' | 'development'>('production');
  const [isTestingFirestoreWrite, setIsTestingFirestoreWrite] = useState(false);
  const [writeTestResult, setWriteTestResult] = useState<{ success: boolean; message: string; timestamp?: string } | null>(null);

  // Run health check on mount when entering admin
  useEffect(() => {
    let isMounted = true;
    checkFirebaseHealth().then(res => {
      if (isMounted) setFirebaseHealth(res);
    });
    return () => { isMounted = false; };
  }, []);

  // Listen to external triggers to open specific Admin tabs (e.g. from Farol beacon)
  useEffect(() => {
    const handleTabSwitch = (e: any) => {
      if (e.detail?.tab && ['reports', 'users', 'whitelabel', 'capacity', 'firebase', 'backup'].includes(e.detail.tab)) {
        setActiveTab(e.detail.tab);
      }
    };
    window.addEventListener('bi_open_admin_tab', handleTabSwitch);
    return () => window.removeEventListener('bi_open_admin_tab', handleTabSwitch);
  }, []);

  // Test live connection & latency
  const handleTestConnectionNow = async () => {
    setIsTestingHealth(true);
    try {
      const result = await checkFirebaseHealth();
      setFirebaseHealth(result);
      addNotification({
        title: result.status === 'healthy' ? 'Conexão Firebase Saudável' : 'Aviso de Conexão',
        desc: `${result.message} (Latência: ${result.latencyMs}ms)`,
        icon: result.status === 'healthy' ? 'CheckCircle2' : 'AlertTriangle',
        color: result.status === 'healthy' ? 'emerald' : 'amber'
      });
    } catch (err: any) {
      addNotification({
        title: 'Erro ao Testar Conexão',
        desc: err?.message || 'Falha ao testar comunicação com o Firebase.',
        icon: 'XCircle',
        color: 'rose'
      });
    } finally {
      setIsTestingHealth(false);
    }
  };

  // Test write permission on Firestore
  const handleTestFirestoreWrite = async () => {
    setIsTestingFirestoreWrite(true);
    setWriteTestResult(null);
    try {
      if (!db) {
        throw new Error("Instância do Firestore não está inicializada.");
      }
      const heartbeatRef = doc(db, 'settings', 'heartbeat');
      const testTimestamp = new Date().toISOString();
      
      const writePromise = setDoc(heartbeatRef, {
        lastPing: testTimestamp,
        pingBy: currentUser?.email || 'admin@biexplorer.com.br',
        appName: 'BI Explorer Pro',
        testStatus: 'SUCCESS_WRITE_PERMITTED'
      }, { merge: true });

      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('TIMEOUT_WRITE')), 10000)
      );

      await Promise.race([writePromise, timeoutPromise]);

      setWriteTestResult({
        success: true,
        message: 'Escrita no Firestore validada com sucesso! O banco aceita gravações da sua conta.',
        timestamp: testTimestamp
      });
      addNotification({
        title: 'Permissão de Gravação OK',
        desc: 'Registro de teste escrito com sucesso no Firestore.',
        icon: 'CheckCircle2',
        color: 'emerald'
      });
    } catch (err: any) {
      const isPerm = err?.code === 'permission-denied' || String(err).includes('permission-denied');
      const isTimeout = err?.message === 'TIMEOUT_WRITE';
      
      let errMsg = `Erro de gravação: ${err?.message || 'Falha desconhecida'}`;
      if (isPerm) {
        errMsg = 'Bloqueado pelas Regras de Segurança do Firestore. Você precisa estar autenticado ou liberar gravação nas regras.';
      } else if (isTimeout) {
        errMsg = 'Tempo limite de resposta excedido (> 10s). Verifique sua conexão ou se o banco default está criado no Firebase.';
      }

      setWriteTestResult({
        success: false,
        message: errMsg
      });
      addNotification({
        title: 'Falha na Gravação Firestore',
        desc: isPerm ? 'Permissão negada pelas regras de segurança.' : (isTimeout ? 'Tempo limite excedido.' : (err?.message || 'Erro de escrita.')),
        icon: 'ShieldAlert',
        color: 'rose'
      });
    } finally {
      setIsTestingFirestoreWrite(false);
    }
  };

  const handleSaveFirebaseConfig = () => {
    if (!firebaseInputJson.trim()) {
      localStorage.removeItem('custom_firebase_config');
      setFirebaseSaveStatus('success');
      setTimeout(() => {
        window.location.reload();
      }, 1000);
      return;
    }

    try {
      const parsedRes = parseFirebaseConfigString(firebaseInputJson);
      if (!parsedRes.success || !parsedRes.config) {
        throw new Error(parsedRes.error || "Formato inválido.");
      }

      localStorage.setItem('custom_firebase_config', JSON.stringify(parsedRes.config));
      setFirebaseSaveStatus('success');
      setFirebaseSaveError('');

      addNotification({
        title: 'Configurações Salvas',
        desc: `Projeto '${parsedRes.config.projectId}' configurado com sucesso! Reiniciando...`,
        icon: 'CheckCircle2',
        color: 'emerald'
      });

      setTimeout(() => {
        window.location.reload();
      }, 1200);
    } catch (err: any) {
      setFirebaseSaveStatus('error');
      setFirebaseSaveError(err.message || 'Erro ao processar as configurações enviadas.');
    }
  };

  const handleSaveFromFormFields = () => {
    try {
      if (!firebaseFormFields.apiKey.trim()) {
        throw new Error("A chave 'API Key' é obrigatória.");
      }
      if (!firebaseFormFields.projectId.trim()) {
        throw new Error("O 'Project ID' é obrigatório.");
      }

      const validatedConfig = {
        apiKey: firebaseFormFields.apiKey.trim(),
        authDomain: (firebaseFormFields.authDomain.trim() || `${firebaseFormFields.projectId.trim()}.firebaseapp.com`),
        projectId: firebaseFormFields.projectId.trim(),
        storageBucket: (firebaseFormFields.storageBucket.trim() || `${firebaseFormFields.projectId.trim()}.appspot.com`),
        messagingSenderId: firebaseFormFields.messagingSenderId.trim(),
        appId: firebaseFormFields.appId.trim(),
        measurementId: firebaseFormFields.measurementId.trim()
      };

      localStorage.setItem('custom_firebase_config', JSON.stringify(validatedConfig));
      setFirebaseSaveStatus('success');
      setFirebaseSaveError('');

      addNotification({
        title: 'Configurações Salvas',
        desc: `Projeto '${validatedConfig.projectId}' salvo com sucesso! Reiniciando...`,
        icon: 'CheckCircle2',
        color: 'emerald'
      });

      setTimeout(() => {
        window.location.reload();
      }, 1200);
    } catch (err: any) {
      setFirebaseSaveStatus('error');
      setFirebaseSaveError(err.message || 'Erro ao salvar os campos do formulário.');
    }
  };

  const handleFillDemoTemplate = () => {
    setFirebaseInputJson(JSON.stringify(defaultFirebaseConfig, null, 2));
    setFirebaseFormFields({ ...defaultFirebaseConfig });
    addNotification({
      title: 'Modelo de Exemplo Carregado',
      desc: 'Campos preenchidos com o modelo padrão do Firebase.',
      icon: 'Info',
      color: 'sky'
    });
  };
  const [isSavingReport, setIsSavingReport] = useState(false);
  const [webSearchQuery, setWebSearchQuery] = useState('');
  const [isWebSearching, setIsWebSearching] = useState(false);
  const [webSearchResults, setWebSearchResults] = useState<string[]>([]);
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [newUser, setNewUser] = useState<Partial<User>>({
    name: '',
    email: '',
    role: UserRole.VIEWER,
    avatarUrl: ''
  });

  // Password Protection
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [password, setPassword] = useState('');
  const [passwordError, setPasswordError] = useState(false);

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const correctPassword = config.adminPassword || '112233';
    if (password === correctPassword) {
      setIsAuthenticated(true);
      setPasswordError(false);
    } else {
      setPasswordError(true);
      setPassword('');
    }
  };

  // Estados locais para o form de White Label
  const [formConfig, setFormConfig] = useState<TenantConfig>(config);
  const location = useLocation();
  const navigate = useNavigate();

  React.useEffect(() => {
    setFormConfig(config);
  }, [config]);

  React.useEffect(() => {
    if (isAuthenticated && location.state?.editReportId) {
      const reportToEdit = reports.find(r => r.id === location.state.editReportId);
      if (reportToEdit) {
        setEditingReport(reportToEdit);
        setIsModalOpen(true);
        setActiveTab('reports');
        // Clear state so it doesn't reopen if the user closes it
        navigate(location.pathname, { replace: true, state: {} });
      }
    }
  }, [isAuthenticated, location.state, reports, navigate]);

  if (!isAuthenticated) {
    return (
      <div className="max-w-md mx-auto mt-20 p-8 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl animate-in zoom-in-95 duration-300">
        <div className="flex flex-col items-center text-center mb-8">
          <div className="w-16 h-16 bg-sky-100 dark:bg-sky-900/30 rounded-2xl flex items-center justify-center mb-4">
            <ShieldAlert className="w-8 h-8 text-sky-600" />
          </div>
          <h2 className="text-2xl font-bold dark:text-white">Área Restrita</h2>
          <p className="text-slate-500 text-sm mt-2">Insira a senha de administrador para acessar as configurações.</p>
        </div>

        <form onSubmit={handlePasswordSubmit} className="space-y-4">
          <div>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Senha de acesso"
              className={`w-full px-4 py-3 bg-slate-100 dark:bg-slate-800 rounded-xl border-2 outline-none transition-all dark:text-white ${
                passwordError ? 'border-rose-500 focus:ring-rose-500' : 'border-transparent focus:border-sky-500'
              }`}
              autoFocus
            />
            {passwordError && (
              <p className="text-rose-500 text-xs font-bold mt-2 ml-1">Senha incorreta. Tente novamente.</p>
            )}
          </div>
          <button
            type="submit"
            className="w-full py-3 bg-sky-600 text-white font-bold rounded-xl shadow-lg hover:bg-sky-500 transition-all active:scale-95"
            style={{ backgroundColor: config.primaryColor }}
          >
            Acessar Painel
          </button>
        </form>
      </div>
    );
  }

  const handleSaveWhiteLabel = async () => {
    const success = await setConfig(formConfig);
    const now = new Date();
    const timeStr = now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const dateStr = now.toLocaleDateString('pt-BR');

    if (success) {
      addNotification({
        title: 'Identidade Salva',
        desc: `Configurações de marca salvas em ${dateStr} às ${timeStr}.`,
        icon: 'CheckCircle2',
        color: 'emerald'
      });
    } else {
      addNotification({
        title: 'Erro de Sincronização',
        desc: 'Não foi possível salvar as configurações. Verifique seu login e se o domínio está autorizado.',
        icon: 'ShieldAlert',
        color: 'rose'
      });
    }
  };

  const handleSyncCurrentMoment = async () => {
    let currentReports = [...reports];
    if (editingReport && editingReport.id) {
      const exists = currentReports.some(r => r.id === editingReport.id);
      if (exists) {
        currentReports = currentReports.map(r => r.id === editingReport.id ? { ...r, ...editingReport } as Report : r);
      } else if (editingReport.name) {
        currentReports.push({
          ...editingReport,
          id: editingReport.id || `rep-${crypto.randomUUID()}`,
          tenantId: 't1',
          isFavorite: false,
          tags: editingReport.tags || [],
          riskLevel: editingReport.riskLevel || 'BAIXO',
          accessCount: 0
        } as Report);
      }
    }

    let currentUsers = [...users];
    if (editingUser && editingUser.id) {
      const exists = currentUsers.some(u => u.id === editingUser.id);
      if (exists) {
        currentUsers = currentUsers.map(u => u.id === editingUser.id ? { ...u, ...editingUser } as User : u);
      } else if (editingUser.name && editingUser.email) {
        currentUsers.push({
          ...editingUser,
          id: editingUser.id || `u-${Math.random().toString(36).substr(2, 9)}`,
          tenantId: 't1',
          avatarUrl: editingUser.avatarUrl || `https://i.pravatar.cc/150?u=${encodeURIComponent(editingUser.email)}`
        } as User);
      }
    } else if (newUser && newUser.name && newUser.email) {
      currentUsers.push({
        ...newUser,
        id: `u-${Math.random().toString(36).substr(2, 9)}`,
        tenantId: 't1',
        avatarUrl: newUser.avatarUrl || `https://i.pravatar.cc/150?u=${encodeURIComponent(newUser.email)}`
      } as User);
    }

    await syncData(formConfig, currentReports, currentUsers);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>, callback: (base64: string) => void) => {
    const file = e.target.files?.[0];
    if (file) {
      // Check original file size - if it's massive (e.g. > 10MB), we should still warn
      if (file.size > 10 * 1024 * 1024) {
        addNotification({
          title: 'Arquivo muito grande',
          desc: 'O arquivo original excede o limite de 10MB. Escolha uma imagem menor.',
          icon: 'ShieldAlert',
          color: 'rose'
        });
        return;
      }

      const reader = new FileReader();
      reader.onloadend = () => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;

          // Max dimensions for thumbnails - keeping it reasonable for Firestore
          const MAX_WIDTH = 1024;
          const MAX_HEIGHT = 768;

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

          // Try to compress with different qualities to fit under 800KB (leaving room for other doc data)
          let quality = 0.8;
          let compressedBase64 = canvas.toDataURL('image/jpeg', quality);

          // If still too large, reduce quality further
          while (compressedBase64.length > 800 * 1024 && quality > 0.1) {
            quality -= 0.1;
            compressedBase64 = canvas.toDataURL('image/jpeg', quality);
          }

          if (compressedBase64.length > 1024 * 1024) {
            addNotification({
              title: 'Imagem excedeu limite',
              desc: 'Mesmo comprimida, a imagem excedeu o limite. Use uma imagem mais simples.',
              icon: 'ShieldAlert',
              color: 'rose'
            });
            return;
          }

          callback(compressedBase64);
        };
        img.src = reader.result as string;
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemoveReport = async (id: string) => {
    try {
      const deleted = JSON.parse(localStorage.getItem('bi_deleted_reports') || '[]');
      if (!deleted.includes(id)) {
        deleted.push(id);
        localStorage.setItem('bi_deleted_reports', JSON.stringify(deleted));
      }
    } catch (e) {}

    const updatedReports = reports.filter(r => r.id !== id);
    const success = await setReports(updatedReports);
    const now = new Date();
    const timeStr = now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const dateStr = now.toLocaleDateString('pt-BR');

    if (success) {
      addNotification({
        title: 'Relatório Removido',
        desc: `Relatório removido em ${dateStr} às ${timeStr}.`,
        icon: 'CheckCircle2',
        color: 'emerald'
      });
    } else {
      addNotification({
        title: 'Erro de Sincronização',
        desc: 'Não foi possível remover o relatório. Verifique seu login.',
        icon: 'ShieldAlert',
        color: 'rose'
      });
    }
  };

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();

    const userToSave = editingUser || newUser;

    if (!userToSave.name || !userToSave.email) {
      addNotification({
        title: 'Campos Obrigatórios',
        desc: 'Nome e E-mail são obrigatórios para salvar.',
        icon: 'ShieldAlert',
        color: 'rose'
      });
      return;
    }

    // Use a seeded avatar if none provided to avoid random changes
    const avatarUrl = userToSave.avatarUrl || `https://i.pravatar.cc/150?u=${encodeURIComponent(userToSave.email)}`;

    let updatedUsers: User[];

    if (editingUser && editingUser.id) {
      updatedUsers = users.map(u => u.id === editingUser.id ? { ...u, ...editingUser, avatarUrl } as User : u);
    } else {
      const userToAdd = {
        ...userToSave,
        id: `u-${Math.random().toString(36).substr(2, 9)}`,
        tenantId: 't1',
        avatarUrl
      } as User;
      updatedUsers = [...users, userToAdd];
    }

    const success = await setUsers(updatedUsers);
    const now = new Date();
    const timeStr = now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const dateStr = now.toLocaleDateString('pt-BR');

    if (success) {
      setIsUserModalOpen(false);
      setEditingUser(null);
      setNewUser({ name: '', email: '', role: UserRole.VIEWER, avatarUrl: '' });
      addNotification({
        title: editingUser ? 'Usuário Atualizado' : 'Usuário Adicionado',
        desc: editingUser ? `${userToSave.name} atualizado em ${dateStr} às ${timeStr}.` : `Usuário ${userToSave.name} cadastrado em ${dateStr} às ${timeStr}.`,
        icon: 'CheckCircle2',
        color: 'emerald'
      });
    } else {
      addNotification({
        title: 'Erro de Sincronização',
        desc: 'Erro ao salvar usuário. Verifique seu login e configuração do Firebase.',
        icon: 'ShieldAlert',
        color: 'rose'
      });
    }
  };

  const handleRemoveUser = async (id: string) => {
    if (id === currentUser.id) {
      addNotification({
        title: 'Operação Inválida',
        desc: 'Você não pode remover a si mesmo.',
        icon: 'ShieldAlert',
        color: 'rose'
      });
      return;
    }
    try {
      const deleted = JSON.parse(localStorage.getItem('bi_deleted_users') || '[]');
      if (!deleted.includes(id)) {
        deleted.push(id);
        localStorage.setItem('bi_deleted_users', JSON.stringify(deleted));
      }
    } catch (e) {}

    const success = await setUsers(users.filter(u => u.id !== id));
    const now = new Date();
    const timeStr = now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const dateStr = now.toLocaleDateString('pt-BR');

    if (success) {
      addNotification({
        title: 'Usuário Removido',
        desc: `Usuário removido em ${dateStr} às ${timeStr}.`,
        icon: 'CheckCircle2',
        color: 'emerald'
      });
    } else {
      addNotification({
        title: 'Erro de Sincronização',
        desc: 'Não foi possível remover o usuário. Verifique seu login.',
        icon: 'ShieldAlert',
        color: 'rose'
      });
    }
  };

  const handleSaveReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingReport) return;

    setIsSavingReport(true);
    let success = false;
    try {
      let cleanVideoUrl = (editingReport.videoUrl || '').trim();
      const rawThumbnailUrl = (editingReport.thumbnailUrl || '').trim();
      const cleanThumbnailUrl = normalizeImageUrl(rawThumbnailUrl);
      const cleanPublicUrl = (editingReport.publicUrl || '').trim();

      if (cleanVideoUrl && (cleanVideoUrl === cleanThumbnailUrl || /\.(png|jpg|jpeg|gif|webp|svg)(\?.*)?$/i.test(cleanVideoUrl))) {
        cleanVideoUrl = '';
      }

      const formattedReport = {
        ...editingReport,
        publicUrl: cleanPublicUrl,
        thumbnailUrl: cleanThumbnailUrl,
        videoUrl: cleanVideoUrl,
        updatedAt: Date.now()
      };

      // Automatically register any new public URL into system URLs and config
      if (formattedReport.publicUrl && formattedReport.publicUrl.trim().startsWith('http')) {
        const cleanUrl = formattedReport.publicUrl.trim();
        const urlName = formattedReport.name?.trim() || 'Link Adicionado';
        try {
          const currentSaved: { name: string; url: string }[] = JSON.parse(localStorage.getItem('bi_system_urls') || '[]');
          const normalized = cleanUrl.toLowerCase().replace(/\/+$/, '');
          if (!currentSaved.some(item => item.url.toLowerCase().replace(/\/+$/, '') === normalized)) {
            currentSaved.unshift({ name: urlName, url: cleanUrl });
            localStorage.setItem('bi_system_urls', JSON.stringify(currentSaved));
          }
        } catch (e) {}

        const normalized = cleanUrl.toLowerCase().replace(/\/+$/, '');
        if (!config.customDefaultUrls?.some(item => item.url.toLowerCase().replace(/\/+$/, '') === normalized)) {
          const newCustomUrls = [{ name: urlName, url: cleanUrl }, ...(config.customDefaultUrls || [])];
          setConfig({ ...config, customDefaultUrls: newCustomUrls });
        }
      }

      const exists = reports.some(r => r.id === formattedReport.id);
      if (exists) {
        success = await setReports(reports.map(r => r.id === formattedReport.id ? { ...r, ...formattedReport } as Report : r)) as any;
      } else {
        const newReport = {
          ...formattedReport,
          id: formattedReport.id || `rep-${crypto.randomUUID()}`,
          tenantId: 't1',
          isFavorite: false,
          tags: formattedReport.tags || [],
          riskLevel: formattedReport.riskLevel || 'BAIXO',
          accessCount: 0
        } as Report;
        success = await setReports([...reports, newReport]) as any;
      }

      if (success) {
        setIsModalOpen(false);
        setEditingReport(null);
        const now = new Date();
        const timeStr = now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        const dateStr = now.toLocaleDateString('pt-BR');
        const reportName = formattedReport.name || 'Relatório';

        addNotification({
          title: 'Relatório Salvo',
          desc: `${reportName} salvo em ${dateStr} às ${timeStr}.`,
          icon: 'CheckCircle2',
          color: 'emerald'
        });
      } else {
        addNotification({
          title: 'Erro de Sincronização',
          desc: 'Não foi possível salvar relatório. Verifique seu login.',
          icon: 'ShieldAlert',
          color: 'rose'
        });
      }
    } catch (error) {
      console.error("Error saving report:", error);
      addNotification({
        title: 'Erro Interno',
        desc: 'Ocorreu um erro inesperado ao salvar o relatório.',
        icon: 'ShieldAlert',
        color: 'rose'
      });
    } finally {
      setIsSavingReport(false);
    }
  };

  // Fix: Added missing handleToggleCapacity function
  const handleToggleCapacity = () => {
    setCapacityActive(!capacityActive);
  };

  const handleProcessBatchImport = async () => {
    if (!batchInputText.trim()) return;
    setIsProcessingBatch(true);

    try {
      let createdReports: Report[] = [];
      const trimmed = batchInputText.trim();

      // Check if input is JSON
      if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
        try {
          const parsed = JSON.parse(trimmed);
          if (Array.isArray(parsed)) {
            createdReports = parsed.map((item: any, idx: number) => ({
              id: item.id || `rep-${crypto.randomUUID()}`,
              tenantId: item.tenantId || 't1',
              name: item.name || item.nome || `Relatório Importado ${idx + 1}`,
              description: item.description || item.descricao || 'Relatório adicionado via importação em lote.',
              publicUrl: item.publicUrl || item.url || item.link || '',
              thumbnailUrl: item.thumbnailUrl || 'https://images.unsplash.com/photo-1551288049-bbbda536339a?auto=format&fit=crop&q=80&w=800',
              type: item.type || batchType || ReportType.EMBEDDED,
              category: item.category || item.categoria || batchCategory || 'Vendas',
              riskLevel: item.riskLevel || 'BAIXO',
              tags: Array.isArray(item.tags) ? item.tags : ['Importado'],
              isFavorite: false,
              isUnderDevelopment: false,
              isTesting: false,
              accessCount: 0,
              updatedAt: Date.now()
            }));
          }
        } catch (e) {}
      }

      // If not JSON, process as line-by-line (e.g. "Nome | URL" or "URL" or CSV "Nome, URL")
      if (createdReports.length === 0) {
        const lines = trimmed.split('\n').map(l => l.trim()).filter(l => l.length > 0);
        createdReports = lines.map((line, idx) => {
          let name = '';
          let url = '';

          if (line.includes('|')) {
            const parts = line.split('|');
            name = parts[0].trim();
            url = parts.slice(1).join('|').trim();
          } else if (line.includes(',') && line.includes('http')) {
            const parts = line.split(',');
            name = parts[0].trim();
            url = parts.slice(1).join(',').trim();
          } else if (line.startsWith('http')) {
            url = line;
            name = `Relatório ${reports.length + idx + 1}`;
          } else {
            name = line;
            url = '';
          }

          return {
            id: `rep-${crypto.randomUUID()}`,
            tenantId: 't1',
            name: name || `Relatório ${reports.length + idx + 1}`,
            description: 'Relatório cadastrado via importação em lote.',
            publicUrl: url,
            thumbnailUrl: 'https://images.unsplash.com/photo-1551288049-bbbda536339a?auto=format&fit=crop&q=80&w=800',
            type: batchType || ReportType.EMBEDDED,
            category: batchCategory || 'Vendas',
            riskLevel: 'BAIXO',
            tags: ['Lote'],
            isFavorite: false,
            isUnderDevelopment: false,
            isTesting: false,
            accessCount: 0,
            updatedAt: Date.now()
          };
        });
      }

      if (createdReports.length === 0) {
        addNotification({
          title: 'Nenhum Relatório Identificado',
          desc: 'Verifique o formato do texto inserido.',
          icon: 'AlertCircle',
          color: 'amber'
        });
        setIsProcessingBatch(false);
        return;
      }

      // Merge newly created reports with existing reports (100% dynamic)
      const updatedList = [...createdReports, ...reports];
      await setReports(updatedList);

      addNotification({
        title: 'Importação Concluída com Sucesso',
        desc: `${createdReports.length} novos relatórios foram adicionados e salvos automaticamente (Total: ${updatedList.length}).`,
        icon: 'CheckCircle2',
        color: 'emerald'
      });

      setBatchInputText('');
      setIsBatchModalOpen(false);
    } catch (err: any) {
      addNotification({
        title: 'Erro na Importação',
        desc: err.message || 'Falha ao processar dados.',
        icon: 'ShieldAlert',
        color: 'rose'
      });
    } finally {
      setIsProcessingBatch(false);
    }
  };

  const handleDownloadReportImage = async (url: string, filename: string = 'capa-relatorio.jpg') => {
    if (!url) return;
    try {
      if (url.startsWith('data:image')) {
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        addNotification({
          title: 'Download Concluído',
          desc: `Imagem salva como "${filename}".`,
          icon: 'Download',
          color: 'emerald'
        });
        return;
      }
      const response = await fetch(url, { mode: 'cors' }).catch(() => null);
      if (response && response.ok) {
        const blob = await response.blob();
        const blobUrl = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = blobUrl;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(blobUrl);
      } else {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          const canvas = document.createElement('canvas');
          canvas.width = img.naturalWidth || 1280;
          canvas.height = img.naturalHeight || 720;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0);
            canvas.toBlob((blob) => {
              if (blob) {
                const blobUrl = window.URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.href = blobUrl;
                link.download = filename;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                window.URL.revokeObjectURL(blobUrl);
              } else {
                window.open(url, '_blank');
              }
            }, 'image/jpeg', 0.95);
          }
        };
        img.onerror = () => {
          window.open(url, '_blank');
        };
        img.src = url;
      }
      addNotification({
        title: 'Download Iniciado',
        desc: `Imagem baixada para seu computador com sucesso!`,
        icon: 'Download',
        color: 'emerald'
      });
    } catch (e) {
      window.open(url, '_blank');
    }
  };

  const handleWebSearch = async () => {
    if (!webSearchQuery.trim()) return;
    setIsWebSearching(true);
    setWebSearchResults([]); // Clear previous results
    try {
      const apiKey = (typeof process !== 'undefined' && (process.env.GEMINI_API_KEY || process.env.API_KEY)) || '';
      if (!apiKey) throw new Error("Chave de API não configurada");

      const ai = new GoogleGenAI({ 
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } }
      });
      const response = await ai.models.generateContent({
        model: "gemini-3.7-flash",
        contents: `Encontre 9 URLs diretas de imagens de alta qualidade (preferencialmente Unsplash ou Pexels) relacionadas a "${webSearchQuery}". Retorne apenas um array JSON de strings com as URLs.`,
        config: {
          tools: [{ googleSearch: {} }],
          responseMimeType: "application/json",
        }
      });

      const results = JSON.parse(response.text?.trim() || '[]');
      if (Array.isArray(results) && results.length > 0) {
        // Ensure it's a flat array of strings
        const flatResults = results.map(item => Array.isArray(item) ? item[0] : item).filter(item => typeof item === 'string');
        setWebSearchResults(flatResults);
      } else {
        throw new Error("Formato de resposta inesperado");
      }
    } catch (error: any) {
      console.warn("Web search fallback:", error?.message || error);
      // Fallback to loremflickr / curated image pool if Gemini fails or quota is exhausted
      const keywords = encodeURIComponent(webSearchQuery.split(' ').join(','));
      const fallbackResults = Array.from({ length: 9 }).map((_, i) =>
        `https://images.unsplash.com/photo-${1551288049 + (i * 1000)}?auto=format&fit=crop&q=80&w=800`
      );
      setWebSearchResults(fallbackResults);
    } finally {
      setIsWebSearching(false);
    }
  };

  const handleGenerateImage = async (target: 'report' | 'logo' | 'favicon') => {
    if (!webSearchQuery.trim()) return;
    setIsGeneratingImage(true);
    try {
      const apiKey = (typeof process !== 'undefined' && (process.env.GEMINI_API_KEY || process.env.API_KEY)) || '';
      if (!apiKey) throw new Error("Chave de API não configurada");

      const ai = new GoogleGenAI({ 
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } }
      });
      const prompt = target === 'report'
        ? `Uma capa profissional para um relatório de dashboard sobre: ${webSearchQuery}. Estilo moderno, corporativo, alta resolução.`
        : target === 'logo'
        ? `Um logo minimalista e moderno para uma empresa chamada: ${webSearchQuery}. Fundo transparente ou sólido, design vetorial.`
        : `Um ícone de favicon minimalista para: ${webSearchQuery}. Design simples e legível em tamanhos pequenos.`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.1-flash-lite-image',
        contents: {
          parts: [{ text: prompt }],
        },
      });

      if (response.candidates?.[0]?.content?.parts) {
        for (const part of response.candidates[0].content.parts) {
          if (part.inlineData) {
            const base64EncodeString = part.inlineData.data;
            const imageUrl = `data:image/png;base64,${base64EncodeString}`;

            if (target === 'report') {
              setEditingReport(prev => prev ? { ...prev, thumbnailUrl: imageUrl } : null);
            } else if (target === 'logo') {
              setFormConfig(prev => ({ ...prev, logoUrl: imageUrl }));
            } else {
              setFormConfig(prev => ({ ...prev, faviconUrl: imageUrl }));
            }
            break;
          }
        }
      }
    } catch (error: any) {
      console.warn("Image generation fallback:", error?.message || error);
      addNotification({
        title: 'Aviso de Geração com IA',
        desc: 'Limite de cota de IA atingido temporariamente. Você pode selecionar imagens pré-definidas na galeria.',
        icon: 'Info',
        color: 'amber'
      });
    } finally {
      setIsGeneratingImage(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="max-w-6xl mx-auto space-y-8 pb-20"
    >
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="flex items-center gap-4">
          <button
            onClick={() => setIsAuthenticated(false)}
            className="p-2 bg-slate-100 dark:bg-slate-800 rounded-xl text-slate-500 hover:text-rose-500 transition-colors"
            title="Sair do Painel"
          >
            <LogOut className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-3">
              <Settings className="w-6 h-6" style={{ color: config.primaryColor }} /> Painel de Administração
            </h1>
            <p className="text-slate-500 text-sm mt-1">Gestão de infraestrutura, marca e governança de acessos.</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex flex-col items-end gap-1">
            <button
              onClick={handleSyncCurrentMoment}
              disabled={isSyncing}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-2xl text-xs font-bold transition-all active:scale-95 disabled:opacity-50 shadow-md cursor-pointer border ${
                isSyncing 
                  ? 'bg-sky-500/20 text-sky-400 border-sky-400/50 shadow-sky-500/20' 
                  : 'bg-slate-900 text-white dark:bg-sky-500/20 dark:text-sky-300 border-slate-700 dark:border-sky-400/40 hover:bg-slate-800 dark:hover:bg-sky-500/30'
              }`}
              title="Sincronizar e salvar o momento atual de tudo que está na tela"
            >
              <Database className={`w-4 h-4 text-sky-400 ${isSyncing ? 'animate-spin' : ''}`} />
              <span className="font-bold">{isSyncing ? 'Sincronizando...' : 'Sincronizar'}</span>
            </button>
            {(config.lastSyncedAt || localStorage.getItem('bi_last_sync')) && (
              <span className="text-[10px] text-sky-500 dark:text-sky-400 font-bold px-1 whitespace-nowrap">
                Sincronizado: {config.lastSyncedAt || localStorage.getItem('bi_last_sync')}
              </span>
            )}
          </div>

          <button
            onClick={async () => {
              const success = await persistToWorkspace();
              if (success) {
                addNotification({
                  title: 'Salvo no Código',
                  desc: 'Alterações gravadas em (database/constants) com sucesso!',
                  icon: 'CheckCircle2',
                  color: 'emerald'
                });
              } else {
                addNotification({
                  title: 'Erro de Gravação',
                  desc: 'Não foi possível gravar no workspace local.',
                  icon: 'ShieldAlert',
                  color: 'rose'
                });
              }
            }}
            className="flex items-center gap-2 px-5 py-2.5 bg-slate-900 text-white dark:bg-emerald-500/20 dark:text-emerald-300 border border-slate-700 dark:border-emerald-400/40 rounded-2xl text-xs font-bold hover:bg-slate-800 dark:hover:bg-emerald-500/30 transition-all active:scale-95 shadow-md cursor-pointer whitespace-nowrap"
            title="Salvar alterações permanentemente no código fonte e banco de dados"
          >
            <Save className="w-4 h-4 text-emerald-400" />
            <span className="font-bold">Salvar no Código</span>
          </button>

          <div className="flex bg-slate-100 dark:bg-slate-800 p-1.5 rounded-2xl overflow-x-auto max-w-full gap-1">
          {[
            { id: 'reports', label: 'Relatórios', icon: Database },
            { id: 'users', label: 'Usuários', icon: Users },
            { id: 'whitelabel', label: 'Marca', icon: Palette },
            { id: 'capacity', label: 'Capacidade', icon: Power },
            { id: 'firebase', label: 'Firebase', icon: ShieldCheck },
            { id: 'backup', label: 'Backup & Remix', icon: HardDrive },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap relative group ${
                activeTab === tab.id
                  ? 'text-white'
                  : 'text-slate-500 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {activeTab === tab.id && (
                <motion.div
                  layoutId="activeTab"
                  className="absolute inset-0 rounded-xl shadow-lg shadow-indigo-500/20"
                  style={{ backgroundColor: config.primaryColor }}
                  transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                />
              )}
              <tab.icon className={`w-4 h-4 relative z-10 transition-transform ${activeTab === tab.id ? 'scale-110' : 'group-hover:scale-110'}`} />
              <span className="relative z-10">{tab.label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>

    <AnimatePresence mode="wait">
        {activeTab === 'users' && (
          <motion.div
            key="users"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
            className="space-y-6"
          >
            <div className="flex justify-between items-center">
               <h2 className="text-xl font-bold dark:text-white">Usuários com Acesso</h2>
               <button
                 onClick={() => setIsUserModalOpen(true)}
                 className="flex items-center gap-2 px-6 py-2.5 text-white rounded-xl text-sm font-bold shadow-lg transition-transform active:scale-95"
                 style={{ backgroundColor: config.primaryColor }}
               >
                 <UserPlus className="w-4 h-4" /> Adicionar Usuário
               </button>
            </div>

            <div className="bg-white/60 dark:bg-slate-900/40 backdrop-blur-md rounded-3xl border border-slate-200/50 dark:border-slate-800/50 overflow-hidden shadow-sm">
               <table className="w-full text-left">
                 <thead>
                   <tr className="bg-slate-50/50 dark:bg-slate-800/30">
                      <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">Usuário</th>
                      <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">E-mail</th>
                      <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">Cargo</th>
                      <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">Status BI</th>
                      <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase text-center">Ações</th>
                   </tr>
                 </thead>
                 <tbody className="divide-y divide-slate-100/50 dark:divide-slate-800/50">
                   {users.map(u => (
                     <tr key={u.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <img src={u.avatarUrl} className="w-8 h-8 rounded-full object-cover" alt="" />
                            <span className="text-sm font-bold dark:text-white">{u.name} {u.id === currentUser.id && <span className="text-[10px] bg-sky-100 text-sky-600 px-1.5 rounded ml-1 font-bold uppercase">Admin Master</span>}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-sm text-slate-500">{u.email}</td>
                        <td className="px-6 py-4">
                           <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                             u.role === UserRole.ADMIN ? 'bg-indigo-100 text-indigo-700' :
                             u.role === UserRole.EDITOR ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-700'
                           }`}>
                             {u.role}
                           </span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                             <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                             <span className="text-xs text-emerald-600 font-bold italic">Online</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-center">
                          <div className="flex justify-center gap-2">
                            <button
                              onClick={() => {
                                setEditingUser(u);
                                setIsUserModalOpen(true);
                              }}
                              className="p-2 text-slate-400 hover:text-sky-500 transition-colors"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            {userToDelete === u.id ? (
                               <span className="flex items-center gap-1.5 animate-pulse">
                                 <button onClick={async () => { await handleRemoveUser(u.id); setUserToDelete(null); }} className="px-2 py-1 bg-rose-600 text-white rounded text-[10px] font-bold hover:bg-rose-700 transition-all active:scale-95 shadow-sm">Sim</button>
                                 <button onClick={() => setUserToDelete(null)} className="px-2 py-1 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded text-[10px] font-bold hover:bg-slate-200 border border-slate-200 dark:border-slate-700">Não</button>
                               </span>
                             ) : (
                               <button onClick={() => setUserToDelete(u.id)} className="p-2 text-slate-400 hover:text-rose-500 transition-colors" title="Excluir usuário"><Trash2 className="w-4 h-4" /></button>
                             )}
                          </div>
                        </td>
                     </tr>
                   ))}
                 </tbody>
               </table>
            </div>
          </motion.div>
        )}

        {activeTab === 'reports' && (
          <motion.div
            key="reports"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
            className="space-y-6"
          >
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
               <div>
                 <div className="flex items-center gap-3">
                   <h2 className="text-xl font-bold dark:text-white">Repositório de Relatórios & Apps</h2>
                   <span className="px-2.5 py-1 bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 rounded-lg text-xs font-black">
                     {reports.length} Ativos • Salvamento 100% Dinâmico
                   </span>
                 </div>
                 <p className="text-xs text-slate-500 mt-0.5">Gerenciamento dinâmico e ilimitado de relatórios, links e parâmetros com persistência automática.</p>
               </div>
               <div className="flex items-center gap-3 flex-wrap">
                 <button
                   type="button"
                   onClick={() => setIsBatchModalOpen(true)}
                   className="flex items-center gap-2 px-4 py-2.5 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 border border-indigo-500/30 rounded-xl text-xs font-bold transition-all active:scale-95 cursor-pointer shadow-xs"
                   title="Cadastre múltiplos relatórios e links de uma só vez (CSV, JSON ou URLs)"
                 >
                   <Upload className="w-3.5 h-3.5" /> Importação em Lote
                 </button>
                 <button
                   type="button"
                   onClick={async () => {
                     const now = Date.now();
                     const nowDt = new Date();
                     const timeStr = nowDt.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
                     const dateStr = nowDt.toLocaleDateString('pt-BR');
                     const nowMoment = `${dateStr} às ${timeStr}`;

                     const updatedReports = reports.map(r => {
                       // Find if there is a matching system default or custom url
                       const customMatch = config.customDefaultUrls?.find(c => c.name.toLowerCase() === r.name.toLowerCase() || (r.name.toLowerCase().includes(c.name.toLowerCase()) || c.name.toLowerCase().includes(r.name.toLowerCase())));
                       const defaultMatch = DEFAULT_URLS.find(d => d.name.toLowerCase() === r.name.toLowerCase() || (r.name.toLowerCase().includes(d.name.toLowerCase()) || d.name.toLowerCase().includes(r.name.toLowerCase())));
                       const targetUrl = customMatch?.url || (r.publicUrl && r.publicUrl.trim().startsWith('http') ? r.publicUrl : defaultMatch?.url);

                       return {
                         ...r,
                         publicUrl: targetUrl || r.publicUrl || '',
                         updatedAt: now
                       };
                     });

                     await setReports(updatedReports);
                     addNotification({
                       title: 'Links Sincronizados',
                       desc: `Todos os ${updatedReports.length} relatórios foram reconciliados e atualizados em ${nowMoment}!`,
                       icon: 'CheckCircle2',
                       color: 'emerald'
                     });
                   }}
                   className="flex items-center gap-2 px-4 py-2.5 bg-sky-500/10 hover:bg-sky-500/20 text-sky-600 dark:text-sky-400 border border-sky-500/30 rounded-xl text-xs font-bold transition-all active:scale-95 cursor-pointer shadow-xs"
                 >
                   <RefreshCw className="w-3.5 h-3.5" /> Sincronizar Todos os Links
                 </button>
                 <button
                   onClick={() => {
                     setEditingReport({
                       id: crypto.randomUUID(),
                       name: '',
                       description: '',
                       thumbnailUrl: 'https://images.unsplash.com/photo-1551288049-bbbda536339a?auto=format&fit=crop&q=80&w=800',
                       type: ReportType.EMBEDDED,
                       category: 'Vendas',
                       riskLevel: 'MÉDIO',
                       tags: [],
                       isFavorite: false,
                       isUnderDevelopment: false,
                       isTesting: false,
                       accessCount: 0
                     });
                     setIsModalOpen(true);
                   }}
                   className="flex items-center gap-2 px-6 py-2.5 text-white rounded-xl text-sm font-bold shadow-lg transition-transform active:scale-95 cursor-pointer"
                   style={{ backgroundColor: config.primaryColor }}
                 >
                   <Plus className="w-4 h-4" /> Novo Relatório
                 </button>
               </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
               <motion.button
                 whileHover={{ scale: 1.02 }}
                 whileTap={{ scale: 0.98 }}
                 onClick={() => {
                   setEditingReport({
                     id: crypto.randomUUID(),
                     name: '',
                     description: '',
                     thumbnailUrl: 'https://images.unsplash.com/photo-1551288049-bbbda536339a?auto=format&fit=crop&q=80&w=800',
                     type: ReportType.EMBEDDED,
                     category: 'Vendas',
                     riskLevel: 'MÉDIO',
                     tags: [],
                     isFavorite: false,
                     isUnderDevelopment: false,
                     isTesting: false,
                     accessCount: 0
                   });
                   setIsModalOpen(true);
                 }}
                 className="h-56 border-2 border-dashed rounded-[2rem] flex flex-col items-center justify-center gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-all group bg-white/40 dark:bg-slate-900/20 backdrop-blur-sm cursor-pointer"
                 style={{ borderColor: config.primaryColor + '40' }}
               >
                 <div className="w-12 h-12 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform" style={{ backgroundColor: config.primaryColor + '20' }}>
                   <Plus className="w-6 h-6" style={{ color: config.primaryColor }} />
                 </div>
                 <span className="font-bold text-sm" style={{ color: config.primaryColor }}>Cadastrar Novo Relatório</span>
               </motion.button>

               {reports.map((report) => (
                 <motion.div
                   layout
                   key={report.id}
                   className="bg-white/60 dark:bg-slate-900/40 backdrop-blur-md p-6 rounded-[2rem] border border-slate-200/50 dark:border-slate-800/50 shadow-sm relative group flex flex-col justify-between"
                 >
                   <div>
                     <div className="flex justify-between items-start mb-3">
                       <div className="w-10 h-10 bg-sky-50 dark:bg-sky-900/30 rounded-lg flex items-center justify-center">
                         <Database className="w-5 h-5 text-sky-600" />
                       </div>
                       <div className="flex items-center gap-2">
                         <span className={`px-2 py-1 text-[10px] font-bold rounded ${report.type === ReportType.EMBEDDED ? 'bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400' : 'bg-amber-100 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400'}`}>
                           {report.type}
                         </span>
                       </div>
                     </div>
                     <h4 className={`font-bold dark:text-white line-clamp-2 leading-tight ${report.name.length > 20 ? 'text-sm' : 'text-base'}`} title={report.name}>{report.name}</h4>
                     <p className="text-[10px] text-slate-500 mt-1 uppercase font-bold tracking-wider">{report.category}</p>
                     
                     {/* Active URL badge & quick preview button */}
                     {report.publicUrl && (
                       <div className="mt-3 p-2 bg-slate-100/70 dark:bg-slate-800/50 rounded-xl border border-slate-200/60 dark:border-slate-700/60 flex items-center justify-between gap-2">
                         <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono truncate max-w-[180px]" title={report.publicUrl}>
                           {report.publicUrl.replace(/^https?:\/\//, '')}
                         </span>
                         <button
                           type="button"
                           onClick={(e) => {
                             e.stopPropagation();
                             window.open(report.publicUrl, '_blank');
                           }}
                           className="p-1 text-sky-600 dark:text-sky-400 hover:text-sky-700 hover:bg-sky-100 dark:hover:bg-sky-950 rounded-lg transition-colors cursor-pointer shrink-0"
                           title="Testar e abrir link em nova aba"
                         >
                           <ExternalLink className="w-3.5 h-3.5" />
                         </button>
                       </div>
                     )}
                   </div>

                   <div className="mt-6 flex items-center justify-between gap-2">
                     <button onClick={() => { setEditingReport(report); setIsModalOpen(true); }} className="flex-1 py-2.5 bg-slate-100 dark:bg-slate-800 rounded-xl text-xs font-bold hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors dark:text-white cursor-pointer">Editar</button>
                     
                     {/* 1-Click Duplicate/Clone Action */}
                     <button
                       type="button"
                       onClick={async () => {
                         const clonedReport: Report = {
                           ...report,
                           id: `rep-${crypto.randomUUID()}`,
                           name: `${report.name} (Cópia)`,
                           updatedAt: Date.now(),
                           accessCount: 0
                         };
                         const updated = [clonedReport, ...reports];
                         await setReports(updated);
                         addNotification({
                           title: 'Relatório Duplicado',
                           desc: `"${clonedReport.name}" foi criado e salvo automaticamente.`,
                           icon: 'Copy',
                           color: 'sky'
                         });
                       }}
                       className="p-2.5 bg-sky-50 dark:bg-sky-950/30 text-sky-600 dark:text-sky-400 rounded-xl hover:bg-sky-100 dark:hover:bg-sky-900/40 transition-colors cursor-pointer"
                       title="Duplicar / Clonar Relatório com 1 clique"
                     >
                       <Copy className="w-4 h-4" />
                     </button>

                     {reportToDelete === report.id ? (
                        <span className="flex items-center gap-1.5 animate-pulse">
                          <button onClick={async () => { await handleRemoveReport(report.id); setReportToDelete(null); }} className="px-3 py-2 bg-rose-600 text-white rounded-xl text-[10px] font-bold hover:bg-rose-700 transition-all active:scale-95 shadow-sm cursor-pointer">Excluir?</button>
                          <button onClick={() => setReportToDelete(null)} className="px-2.5 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl text-[10px] font-bold hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors border border-slate-200 dark:border-slate-700 cursor-pointer">Não</button>
                        </span>
                     ) : (
                        <button onClick={() => setReportToDelete(report.id)} className="p-2.5 bg-rose-50 dark:bg-rose-950/20 text-rose-600 dark:text-rose-400 rounded-xl hover:bg-rose-100 dark:hover:bg-rose-900/30 transition-colors cursor-pointer" title="Excluir relatório"><Trash2 className="w-4 h-4" /></button>
                     )}
                   </div>
                 </motion.div>
               ))}
            </div>
          </motion.div>
        )}

        {activeTab === 'whitelabel' && (
          <motion.div
            key="whitelabel"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
            className="grid grid-cols-1 lg:grid-cols-3 gap-8"
          >
            <div className="lg:col-span-2 space-y-6">
              <div className="bg-white/60 dark:bg-slate-900/40 backdrop-blur-md p-8 rounded-[3rem] border border-slate-200/50 dark:border-slate-800/50 shadow-sm">
                 <h3 className="text-lg font-bold mb-6 flex items-center gap-2 dark:text-white">
                   <Palette className="w-5 h-5 text-indigo-500" /> Identidade Visual & White Label
                 </h3>

                 <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                   <div className="col-span-2 grid grid-cols-1 md:grid-cols-2 gap-6">
                     <div>
                       <label className="block text-xs font-bold text-slate-500 mb-2 uppercase">Nome da Plataforma</label>
                       <input
                         type="text"
                         value={formConfig.companyName}
                         onChange={e => setFormConfig({...formConfig, companyName: e.target.value})}
                         className="w-full bg-slate-50 dark:bg-slate-800 p-3 rounded-xl border-none outline-none focus:ring-2 focus:ring-indigo-500 text-sm dark:text-white"
                       />
                     </div>
                     <div>
                       <label className="block text-xs font-bold text-slate-500 mb-2 uppercase">Subtítulo (Ex: Viação UNI)</label>
                       <input
                         type="text"
                         value={formConfig.subtitle || ''}
                         onChange={e => setFormConfig({...formConfig, subtitle: e.target.value})}
                         className="w-full bg-slate-50 dark:bg-slate-800 p-3 rounded-xl border-none outline-none focus:ring-2 focus:ring-indigo-500 text-sm dark:text-white"
                         placeholder="Ex: Viação UNI"
                       />
                     </div>
                     <div className="col-span-1 md:col-span-2">
                       <label className="block text-xs font-bold text-slate-500 mb-2 uppercase">Descrição / Slogan com Efeitos</label>
                       <textarea
                         rows={2}
                         value={formConfig.description || ''}
                         onChange={e => setFormConfig({...formConfig, description: e.target.value})}
                         className="w-full bg-slate-50 dark:bg-slate-800 p-3 rounded-xl border-none outline-none focus:ring-2 focus:ring-indigo-500 text-sm dark:text-white resize-none"
                         placeholder="Uma plataforma camaleônica (white-label) com inteligência de alto nível para tomar decisões e gerar insights."
                       />
                     </div>
                   </div>

                   <div className="space-y-4">
                     <label className="block text-xs font-bold text-slate-500 mb-2 uppercase">Logo da Plataforma</label>
                     <div className="flex flex-wrap gap-2 mb-3">
                        {[
                          'https://raw.githubusercontent.com/Buenotec/Logo_UNI/main/logo_uni.png',
                          'https://raw.githubusercontent.com/Buenotec/Logo_UNI_Roxo/main/Logo_Roxo.png',
                          'https://raw.githubusercontent.com/Buenotec/Logo_UNI_Azul/main/Logo_Azul.png',
                          'https://raw.githubusercontent.com/Buenotec/Logo_Diferente-1/main/Logo_Diferente%201.png',
                          'https://raw.githubusercontent.com/Buenotec/Logo_Diferente-2/main/Logo_Diferente%202.png'
                        ].map((url, idx) => (
                          <button
                            key={idx}
                            type="button"
                            title="Escolher este logo"
                            onClick={() => setFormConfig({...formConfig, logoUrl: url})}
                            className={`w-12 h-12 rounded-xl flex-shrink-0 border-2 overflow-hidden flex items-center justify-center bg-slate-900 transition-all ${formConfig.logoUrl === url ? 'border-sky-500 scale-110 shadow-[0_0_15px_rgba(14,165,233,0.5)] z-10 relative' : 'border-slate-800 hover:border-slate-500 opacity-70 hover:opacity-100'}`}
                          >
                             <img src={url} alt={`Preset ${idx + 1}`} className="w-8 h-8 object-contain" />
                          </button>
                        ))}
                     </div>
                     <div className="flex gap-2">
                       <input
                         type="text"
                         value={formConfig.logoUrl}
                         onChange={e => setFormConfig({...formConfig, logoUrl: e.target.value})}
                         className="flex-1 bg-slate-50 dark:bg-slate-800 p-3 rounded-xl border-none outline-none focus:ring-2 focus:ring-indigo-500 text-sm dark:text-white"
                       />
                       <label className="cursor-pointer p-3 bg-slate-100 dark:bg-slate-800 rounded-xl hover:bg-slate-200 transition-colors" title="Upload">
                         <ImageIcon className="w-5 h-5 text-slate-500" />
                         <input type="file" className="hidden" accept="image/*" onChange={e => handleFileUpload(e, (b) => setFormConfig({...formConfig, logoUrl: b}))} />
                       </label>
                     </div>
                     <button
                       onClick={() => { setWebSearchQuery(formConfig.companyName); handleGenerateImage('logo'); }}
                       disabled={isGeneratingImage || !formConfig.companyName}
                       className="w-full py-2.5 bg-slate-100 dark:bg-slate-800 rounded-xl text-xs font-bold hover:bg-slate-200 transition-all flex items-center justify-center gap-2 dark:text-white disabled:opacity-50 border border-slate-200 dark:border-slate-700"
                     >
                       {isGeneratingImage ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3 text-indigo-500" />}
                       Gerar Logo com IA
                     </button>
                   </div>

                   <div className="space-y-4">
                     <label className="block text-xs font-bold text-slate-500 mb-2 uppercase">Favicon (Ícone do Navegador)</label>
                     <div className="flex gap-2">
                       <input
                         type="text"
                         value={formConfig.faviconUrl}
                         onChange={e => setFormConfig({...formConfig, faviconUrl: e.target.value})}
                         className="flex-1 bg-slate-50 dark:bg-slate-800 p-3 rounded-xl border-none outline-none focus:ring-2 focus:ring-indigo-500 text-sm dark:text-white"
                       />
                       <label className="cursor-pointer p-3 bg-slate-100 dark:bg-slate-800 rounded-xl hover:bg-slate-200 transition-colors" title="Upload">
                         <ImageIcon className="w-5 h-5 text-slate-500" />
                         <input type="file" className="hidden" accept="image/*" onChange={e => handleFileUpload(e, (b) => setFormConfig({...formConfig, faviconUrl: b}))} />
                       </label>
                     </div>
                     <button
                       onClick={() => { setWebSearchQuery(formConfig.companyName); handleGenerateImage('favicon'); }}
                       disabled={isGeneratingImage || !formConfig.companyName}
                       className="w-full py-2.5 bg-slate-100 dark:bg-slate-800 rounded-xl text-xs font-bold hover:bg-slate-200 transition-all flex items-center justify-center gap-2 dark:text-white disabled:opacity-50 border border-slate-200 dark:border-slate-700"
                     >
                       {isGeneratingImage ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3 text-indigo-500" />}
                       Gerar Favicon com IA
                     </button>
                   </div>

                   <div>
                     <label className="block text-xs font-bold text-slate-500 mb-2 uppercase">Cor Primária</label>
                     <div className="flex gap-3">
                       <input
                         type="color"
                         value={formConfig.primaryColor}
                         onChange={e => setFormConfig({...formConfig, primaryColor: e.target.value})}
                         className="h-11 w-20 rounded-lg overflow-hidden border-none cursor-pointer"
                       />
                       <input
                         type="text"
                         value={formConfig.primaryColor}
                         onChange={e => setFormConfig({...formConfig, primaryColor: e.target.value})}
                         className="flex-1 bg-slate-50 dark:bg-slate-800 p-3 rounded-xl border-none text-sm dark:text-white"
                       />
                     </div>
                   </div>
                   <div>
                     <label className="block text-xs font-bold text-slate-500 mb-2 uppercase">Cor Secundária</label>
                     <div className="flex gap-3">
                       <input
                         type="color"
                         value={formConfig.secondaryColor}
                         onChange={e => setFormConfig({...formConfig, secondaryColor: e.target.value})}
                         className="h-11 w-20 rounded-lg overflow-hidden border-none cursor-pointer"
                       />
                       <input
                         type="text"
                         value={formConfig.secondaryColor}
                         onChange={e => setFormConfig({...formConfig, secondaryColor: e.target.value})}
                         className="flex-1 bg-slate-50 dark:bg-slate-800 p-3 rounded-xl border-none text-sm dark:text-white"
                       />
                     </div>
                   </div>
                   <div className="col-span-2">
                     <label className="block text-xs font-bold text-slate-500 mb-2 uppercase">Senha do Painel Admin</label>
                     <div className="flex gap-3">
                       <input
                         type="text"
                         value={formConfig.adminPassword || ''}
                         onChange={e => setFormConfig({...formConfig, adminPassword: e.target.value})}
                         className="w-full bg-slate-50 dark:bg-slate-800 p-3 rounded-xl border-none outline-none focus:ring-2 focus:ring-indigo-500 text-sm dark:text-white"
                         placeholder="Senha de acesso"
                       />
                     </div>
                   </div>

                   <div className="col-span-2 pt-4 border-t border-slate-200/50 dark:border-slate-800/50">
                     <label className="block text-xs font-bold text-slate-500 mb-1 uppercase flex items-center gap-2">
                       <Sparkles className="w-4 h-4 text-sky-500" />
                       Animação Padrão de Início do Sistema
                     </label>
                     <p className="text-xs text-slate-500 mb-3">
                       Escolha qual animação interativa holográfica será iniciada como padrão quando o sistema abrir (Dashboard):
                     </p>
                     
                     <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                       {[
                         { id: 'neural', name: 'NEURAL', desc: 'Holografia de dados e conexões neurais', icon: Brain, color: 'text-cyan-400', border: 'border-cyan-500/50 bg-cyan-500/10' },
                         { id: 'telemetry', name: 'TELEMETRIA', desc: 'Indicadores operacionais e métricas em tempo real', icon: Activity, color: 'text-emerald-400', border: 'border-emerald-500/50 bg-emerald-500/10' },
                         { id: 'matrix', name: 'QUANTUM', desc: 'Matriz quântica e fluxo cibernético', icon: Cpu, color: 'text-purple-400', border: 'border-purple-500/50 bg-purple-500/10' },
                         { id: 'fleet', name: 'ÔNIBUS UNI', desc: 'Animação do Ônibus Futurista Viação UNI em movimento com buzina real', icon: Bus, color: 'text-amber-400', border: 'border-amber-500/50 bg-amber-500/10' },
                       ].map((anim) => {
                         const isSelected = (formConfig.defaultAnimation || 'neural') === anim.id;
                         const IconComp = anim.icon;
                         return (
                           <button
                             key={anim.id}
                             type="button"
                             onClick={() => setFormConfig({ ...formConfig, defaultAnimation: anim.id as any })}
                             className={`flex items-start gap-3 p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                               isSelected
                                 ? `${anim.border} shadow-lg ring-2 ring-sky-500/30`
                                 : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700/60 hover:border-slate-300 dark:hover:border-slate-600'
                             }`}
                           >
                             <div className={`p-2.5 rounded-xl ${isSelected ? 'bg-slate-900/80' : 'bg-slate-200 dark:bg-slate-700/50'} ${anim.color}`}>
                               <IconComp className="w-5 h-5" />
                             </div>
                             <div className="flex-1 min-w-0">
                               <div className="flex items-center justify-between">
                                 <span className="text-xs font-black dark:text-white uppercase tracking-wider">{anim.name}</span>
                                 {isSelected && (
                                   <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-sky-500 text-white uppercase">Padrão</span>
                                 )}
                               </div>
                               <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug line-clamp-2">{anim.desc}</p>
                             </div>
                           </button>
                         );
                       })}
                     </div>
                   </div>
                 </div>

                 <div className="mt-8 flex justify-end">
                   <button
                     onClick={handleSaveWhiteLabel}
                     disabled={isSyncing}
                     className="px-8 py-3 bg-indigo-600 text-white font-bold rounded-xl hover:bg-indigo-500 transition-all flex items-center gap-2 shadow-lg shadow-indigo-500/20 active:scale-95 disabled:opacity-50"
                     style={{ backgroundColor: config.primaryColor }}
                   >
                     {isSyncing ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <Save className="w-4 h-4" />}
                     {isSyncing ? 'Salvando...' : 'Salvar Alterações'}
                   </button>
                 </div>
              </div>
            </div>

            <div className="space-y-6">
              <div className="bg-white/60 dark:bg-slate-900/40 backdrop-blur-md p-6 rounded-3xl border border-slate-200/50 dark:border-slate-800/50 shadow-sm">
                 <h3 className="text-sm font-bold mb-4 dark:text-white uppercase tracking-wider">Preview Mobile</h3>
                 <div className="aspect-[9/16] bg-white dark:bg-slate-950 rounded-[2.5rem] border-[8px] border-slate-900 overflow-hidden relative shadow-2xl">
                    <div className="h-12 flex items-center px-4 gap-2" style={{ backgroundColor: formConfig.primaryColor }}>
                       <img src={formConfig.logoUrl} className="w-6 h-6 rounded-lg bg-white p-0.5 object-contain" alt="" />
                       <span className="text-xs font-bold text-white uppercase truncate">{formConfig.companyName}</span>
                    </div>
                    <div className="p-4 space-y-4">
                      <div className="h-32 bg-slate-100 dark:bg-slate-800 rounded-2xl shadow-inner flex items-center justify-center">
                         <ImageIcon className="w-8 h-8 text-slate-300" />
                      </div>
                      <div className="space-y-2">
                        <div className="h-3 w-2/3 bg-slate-200 dark:bg-slate-800 rounded-full" />
                        <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full" />
                        <div className="h-2 w-3/4 bg-slate-100 dark:bg-slate-800 rounded-full" />
                      </div>
                      <div className="grid grid-cols-2 gap-3 pt-2">
                         <div className="h-24 bg-slate-100 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700" />
                         <div className="h-24 bg-slate-100 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700" />
                      </div>
                    </div>
                    <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-24 h-1 bg-slate-800 rounded-full" />
                 </div>
               </div>
            </div>
          </motion.div>
        )}

        {activeTab === 'firebase' && (
          <motion.div
            key="firebase"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
            className="space-y-6"
          >
            {/* Top Firebase Health & Status Card */}
            <div className="bg-white dark:bg-slate-900 p-6 md:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-start gap-4">
                  {/* Big Glowing Traffic Light Icon */}
                  <div className={`p-4 rounded-2xl border transition-all ${
                    firebaseHealth.status === 'healthy'
                      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 shadow-[0_0_20px_rgba(16,185,129,0.2)]'
                      : firebaseHealth.status === 'warning'
                      ? 'bg-amber-500/10 border-amber-500/30 text-amber-400 shadow-[0_0_20px_rgba(245,158,11,0.2)]'
                      : 'bg-rose-500/10 border-rose-500/30 text-rose-400 shadow-[0_0_20px_rgba(244,63,94,0.2)]'
                  }`}>
                    <div className="relative">
                      <Radio className="w-8 h-8 animate-pulse" />
                      <span className={`absolute -top-1 -right-1 w-3 h-3 rounded-full border-2 border-slate-900 ${
                        firebaseHealth.status === 'healthy' ? 'bg-emerald-400' : firebaseHealth.status === 'warning' ? 'bg-amber-400' : 'bg-rose-400'
                      }`} />
                    </div>
                  </div>

                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-xl font-black dark:text-white flex items-center gap-2">
                        Central de Conexão Firebase & Nuvem
                      </h3>
                      <span className={`px-2.5 py-0.5 text-xs font-black rounded-full uppercase tracking-wider ${
                        firebaseHealth.status === 'healthy'
                          ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                          : firebaseHealth.status === 'warning'
                          ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-500/30'
                          : 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-500/30'
                      }`}>
                        {isTestingHealth ? 'Testando...' : firebaseHealth.status === 'healthy' ? 'Conexão Saudável' : firebaseHealth.status === 'warning' ? 'Atenção' : 'Erro de Conexão'}
                      </span>
                      <span className={`px-2.5 py-0.5 text-xs font-bold rounded-full ${
                        localStorage.getItem('custom_firebase_config')
                          ? 'bg-sky-100 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 border border-sky-500/30'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                      }`}>
                        {localStorage.getItem('custom_firebase_config') ? 'Projeto Customizado' : 'Projeto Demonstração'}
                      </span>
                    </div>

                    <p className="text-slate-500 dark:text-slate-400 text-xs mt-1.5 leading-relaxed">
                      {firebaseHealth.message}
                    </p>

                    <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-slate-500 dark:text-slate-400 mt-3">
                      <span className="flex items-center gap-1.5 font-mono">
                        <Activity className="w-3.5 h-3.5 text-sky-400" />
                        Ping Latência: <strong className="text-slate-900 dark:text-white">{firebaseHealth.latencyMs > 0 ? `${firebaseHealth.latencyMs}ms` : 'N/A'}</strong>
                      </span>
                      <span className="flex items-center gap-1.5">
                        <Cloud className="w-3.5 h-3.5 text-indigo-400" />
                        Firestore: <strong className="text-slate-900 dark:text-white capitalize">{firebaseHealth.firestoreState}</strong>
                      </span>
                      <span className="flex items-center gap-1.5 font-mono">
                        <RefreshCw className="w-3.5 h-3.5 text-emerald-400" />
                        Última Checagem: <strong className="text-slate-900 dark:text-white">{firebaseHealth.lastCheckedAt}</strong>
                      </span>
                    </div>
                  </div>
                </div>

                {/* Test Action Buttons */}
                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  <button
                    onClick={handleTestConnectionNow}
                    disabled={isTestingHealth}
                    className="px-4 py-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold rounded-xl text-xs flex items-center gap-2 border border-slate-300 dark:border-slate-700 transition-all active:scale-95 shadow-sm"
                  >
                    <RefreshCw className={`w-4 h-4 ${isTestingHealth ? 'animate-spin text-sky-400' : ''}`} />
                    <span>{isTestingHealth ? 'Medindo Ping...' : 'Testar Conexão e Latência'}</span>
                  </button>

                  <button
                    onClick={() => {
                      syncData();
                      handleTestConnectionNow();
                    }}
                    disabled={isSyncing}
                    className="px-5 py-2.5 bg-sky-500 hover:bg-sky-450 text-white font-bold rounded-xl text-xs flex items-center gap-2 transition-all active:scale-95 shadow-md shadow-sky-500/20"
                  >
                    <Zap className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} />
                    <span>{isSyncing ? 'Sincronizando...' : 'Sincronizar Nuvem Agora'}</span>
                  </button>
                </div>
              </div>

              {/* Verified Project Identification Card */}
              <div className="pt-6">
                <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-sky-500/10 via-indigo-500/5 to-purple-500/10 border border-sky-500/25 dark:border-sky-500/20 shadow-sm">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-start gap-3.5">
                      <div className="p-2.5 rounded-xl bg-sky-500 text-white shadow-md shadow-sky-500/25 shrink-0 mt-0.5">
                        <FolderKanban className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider">
                            Projeto Firebase Conectado
                          </h4>
                          <span className="px-2 py-0.5 text-[10px] font-black rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                            Ativo
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                          Confira se você está visualizando exatamente este mesmo projeto no seu console do Firebase:
                        </p>
                      </div>
                    </div>

                    <a
                      href={`https://console.firebase.google.com/project/${firebaseConfig.projectId || 'bi-explorer-pro'}/overview`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-2 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-sky-600 dark:text-sky-400 border border-sky-300 dark:border-slate-700 font-bold rounded-xl text-xs flex items-center justify-center gap-2 transition-all shadow-sm shrink-0"
                    >
                      <span>Abrir Este Projeto no Console</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-4 pt-3 border-t border-sky-500/15 dark:border-slate-800">
                    <div className="p-3 bg-white/80 dark:bg-slate-900/80 rounded-xl border border-slate-200/80 dark:border-slate-800">
                      <div className="text-[10px] uppercase font-bold text-slate-400">Nome / ID do Projeto</div>
                      <div className="text-xs font-mono font-black text-sky-600 dark:text-sky-400 mt-0.5 select-all truncate">
                        {firebaseConfig.projectId || 'Nenhum'}
                      </div>
                    </div>

                    <div className="p-3 bg-white/80 dark:bg-slate-900/80 rounded-xl border border-slate-200/80 dark:border-slate-800">
                      <div className="text-[10px] uppercase font-bold text-slate-400">Número do Projeto (Sender ID)</div>
                      <div className="text-xs font-mono font-black text-indigo-600 dark:text-indigo-400 mt-0.5 select-all truncate">
                        {firebaseConfig.messagingSenderId || 'Não informado'}
                      </div>
                    </div>

                    <div className="p-3 bg-white/80 dark:bg-slate-900/80 rounded-xl border border-slate-200/80 dark:border-slate-800">
                      <div className="text-[10px] uppercase font-bold text-slate-400">ID do App (Web App ID)</div>
                      <div className="text-xs font-mono font-black text-slate-700 dark:text-slate-300 mt-0.5 select-all truncate" title={firebaseConfig.appId}>
                        {firebaseConfig.appId || 'Não informado'}
                      </div>
                    </div>

                    <div className="p-3 bg-white/80 dark:bg-slate-900/80 rounded-xl border border-slate-200/80 dark:border-slate-800">
                      <div className="text-[10px] uppercase font-bold text-slate-400">Domínio de Autenticação</div>
                      <div className="text-xs font-mono font-black text-slate-700 dark:text-slate-300 mt-0.5 select-all truncate">
                        {firebaseConfig.authDomain || 'Não informado'}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Fast 1-Click Deep Links into Firebase Console */}
              <div className="pt-6">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-3 flex items-center gap-1.5">
                  <Flame className="w-4 h-4 text-amber-500" /> Atalhos Rápidos para o Firebase Console (1-Clique)
                </h4>
                {(() => {
                  const links = getFirebaseConsoleLinks(firebaseConfig.projectId);
                  return (
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                      <a
                        href={links.firestoreData}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-3 bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-800 text-left transition-all group flex flex-col justify-between"
                      >
                        <div className="flex items-center justify-between text-sky-500 mb-1.5">
                          <Database className="w-4 h-4" />
                          <ExternalLink className="w-3 h-3 text-slate-400 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                        </div>
                        <div className="text-xs font-bold dark:text-white">Firestore Data</div>
                        <div className="text-[10px] text-slate-400 truncate">Coleções & Documentos</div>
                      </a>

                      <a
                        href={links.firestoreRules}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-3 bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-800 text-left transition-all group flex flex-col justify-between"
                      >
                        <div className="flex items-center justify-between text-indigo-500 mb-1.5">
                          <ShieldCheck className="w-4 h-4" />
                          <ExternalLink className="w-3 h-3 text-slate-400 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                        </div>
                        <div className="text-xs font-bold dark:text-white">Regras Firestore</div>
                        <div className="text-[10px] text-slate-400 truncate">Permissões de Leitura</div>
                      </a>

                      <a
                        href={links.authUsers}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-3 bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-800 text-left transition-all group flex flex-col justify-between"
                      >
                        <div className="flex items-center justify-between text-emerald-500 mb-1.5">
                          <Users className="w-4 h-4" />
                          <ExternalLink className="w-3 h-3 text-slate-400 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                        </div>
                        <div className="text-xs font-bold dark:text-white">Usuários & Auth</div>
                        <div className="text-[10px] text-slate-400 truncate">Contas Cadastradas</div>
                      </a>

                      <a
                        href={links.authSettings}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-3 bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-800 text-left transition-all group flex flex-col justify-between"
                      >
                        <div className="flex items-center justify-between text-amber-500 mb-1.5">
                          <Globe className="w-4 h-4" />
                          <ExternalLink className="w-3 h-3 text-slate-400 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                        </div>
                        <div className="text-xs font-bold dark:text-white">Domínios OAuth</div>
                        <div className="text-[10px] text-slate-400 truncate">Configurar URLs</div>
                      </a>

                      <a
                        href={links.storage}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-3 bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-800 text-left transition-all group flex flex-col justify-between"
                      >
                        <div className="flex items-center justify-between text-purple-500 mb-1.5">
                          <FolderKanban className="w-4 h-4" />
                          <ExternalLink className="w-3 h-3 text-slate-400 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                        </div>
                        <div className="text-xs font-bold dark:text-white">Cloud Storage</div>
                        <div className="text-[10px] text-slate-400 truncate">Logos e Imagens</div>
                      </a>

                      <a
                        href={links.projectSettings}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-3 bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-800 text-left transition-all group flex flex-col justify-between"
                      >
                        <div className="flex items-center justify-between text-teal-500 mb-1.5">
                          <Settings className="w-4 h-4" />
                          <ExternalLink className="w-3 h-3 text-slate-400 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                        </div>
                        <div className="text-xs font-bold dark:text-white">Config Geral</div>
                        <div className="text-[10px] text-slate-400 truncate">Chaves e Credenciais</div>
                      </a>
                    </div>
                  );
                })()}
              </div>
            </div>

            {/* Main Configuration Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left Column (Configuration Forms) */}
              <div className="lg:col-span-7 space-y-6">
                {/* Configuration Mode Card */}
                <div className="bg-white dark:bg-slate-900 p-6 md:p-7 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h4 className="font-bold text-base dark:text-white flex items-center gap-2">
                        <Key className="w-5 h-5 text-sky-500" /> Assistente de Conexão com o Firebase
                      </h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Escolha se prefere colar o snippet inteiro do console ou preencher os campos separadamente.
                      </p>
                    </div>

                    {/* Mode Selector Pill */}
                    <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-slate-700">
                      <button
                        onClick={() => setFirebaseConfigMode('paste')}
                        className={`px-3 py-1 text-xs font-bold rounded-lg transition-all ${
                          firebaseConfigMode === 'paste'
                            ? 'bg-sky-500 text-white shadow-sm'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        Colar Código / JSON
                      </button>
                      <button
                        onClick={() => setFirebaseConfigMode('form')}
                        className={`px-3 py-1 text-xs font-bold rounded-lg transition-all ${
                          firebaseConfigMode === 'form'
                            ? 'bg-sky-500 text-white shadow-sm'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        Campos Guiados
                      </button>
                    </div>
                  </div>

                  {/* Mode 1: Paste Snippet */}
                  {firebaseConfigMode === 'paste' && (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-500 font-medium">
                          Cole o bloco <code className="text-sky-400 font-mono">const firebaseConfig = &#123; ... &#125;</code>:
                        </span>
                        <button
                          onClick={handleFillDemoTemplate}
                          className="text-sky-500 hover:text-sky-400 font-bold flex items-center gap-1 transition-colors"
                        >
                          <Sparkles className="w-3.5 h-3.5" /> Preencher Modelo de Exemplo
                        </button>
                      </div>

                      <div className="relative">
                        <textarea
                          value={firebaseInputJson}
                          onChange={(e) => setFirebaseInputJson(e.target.value)}
                          placeholder={`const firebaseConfig = {
  apiKey: "AIzaSy...",
  authDomain: "seu-projeto.firebaseapp.com",
  projectId: "seu-projeto",
  storageBucket: "seu-projeto.firebasestorage.app",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:abcd1234ef",
  measurementId: "G-XXXXXXXXXX"
};`}
                          rows={9}
                          className="w-full bg-slate-950 border border-slate-800 text-slate-200 p-4 rounded-2xl font-mono text-xs focus:outline-none focus:border-sky-500/80 transition-colors placeholder:text-slate-600 shadow-inner"
                        />
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                        <div className="text-xs">
                          {firebaseSaveStatus === 'idle' && (
                            <span className="text-slate-400">Pressione "Salvar Conexão" para gravar e recarregar.</span>
                          )}
                          {firebaseSaveStatus === 'success' && (
                            <span className="text-emerald-400 font-bold flex items-center gap-1">✓ Conexão salva com sucesso! Reiniciando...</span>
                          )}
                          {firebaseSaveStatus === 'error' && (
                            <span className="text-rose-400 font-semibold">{firebaseSaveError}</span>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          {localStorage.getItem('custom_firebase_config') && (
                            <button
                              onClick={() => {
                                localStorage.removeItem('custom_firebase_config');
                                setFirebaseInputJson('');
                                setFirebaseSaveStatus('success');
                                setTimeout(() => window.location.reload(), 1000);
                              }}
                              className="px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-bold transition-all active:scale-95"
                            >
                              Resetar Padrão
                            </button>
                          )}
                          <button
                            onClick={handleSaveFirebaseConfig}
                            className="px-5 py-2 bg-sky-500 hover:bg-sky-450 text-white rounded-xl text-xs font-bold transition-all active:scale-95 shadow-md shadow-sky-500/20"
                          >
                            Salvar Conexão e Reiniciar
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Mode 2: Individual Form Fields */}
                  {firebaseConfigMode === 'form' && (
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                            API Key *
                          </label>
                          <input
                            type="text"
                            value={firebaseFormFields.apiKey}
                            onChange={(e) => setFirebaseFormFields({ ...firebaseFormFields, apiKey: e.target.value })}
                            placeholder="AIzaSy..."
                            className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white px-3.5 py-2.5 rounded-xl text-xs font-mono focus:outline-none focus:border-sky-500"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                            Project ID *
                          </label>
                          <input
                            type="text"
                            value={firebaseFormFields.projectId}
                            onChange={(e) => setFirebaseFormFields({ ...firebaseFormFields, projectId: e.target.value })}
                            placeholder="meu-projeto-bi"
                            className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white px-3.5 py-2.5 rounded-xl text-xs font-mono focus:outline-none focus:border-sky-500"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                            Auth Domain
                          </label>
                          <input
                            type="text"
                            value={firebaseFormFields.authDomain}
                            onChange={(e) => setFirebaseFormFields({ ...firebaseFormFields, authDomain: e.target.value })}
                            placeholder="meu-projeto.firebaseapp.com"
                            className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white px-3.5 py-2.5 rounded-xl text-xs font-mono focus:outline-none focus:border-sky-500"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                            Storage Bucket
                          </label>
                          <input
                            type="text"
                            value={firebaseFormFields.storageBucket}
                            onChange={(e) => setFirebaseFormFields({ ...firebaseFormFields, storageBucket: e.target.value })}
                            placeholder="meu-projeto.firebasestorage.app"
                            className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white px-3.5 py-2.5 rounded-xl text-xs font-mono focus:outline-none focus:border-sky-500"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                            Messaging Sender ID
                          </label>
                          <input
                            type="text"
                            value={firebaseFormFields.messagingSenderId}
                            onChange={(e) => setFirebaseFormFields({ ...firebaseFormFields, messagingSenderId: e.target.value })}
                            placeholder="123456789"
                            className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white px-3.5 py-2.5 rounded-xl text-xs font-mono focus:outline-none focus:border-sky-500"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                            App ID
                          </label>
                          <input
                            type="text"
                            value={firebaseFormFields.appId}
                            onChange={(e) => setFirebaseFormFields({ ...firebaseFormFields, appId: e.target.value })}
                            placeholder="1:123456:web:abcd123"
                            className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white px-3.5 py-2.5 rounded-xl text-xs font-mono focus:outline-none focus:border-sky-500"
                          />
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                        <button
                          onClick={handleFillDemoTemplate}
                          className="text-xs text-sky-500 hover:text-sky-400 font-bold flex items-center gap-1"
                        >
                          <Sparkles className="w-3.5 h-3.5" /> Preencher com Modelo Padrão
                        </button>

                        <button
                          onClick={handleSaveFromFormFields}
                          className="px-5 py-2 bg-sky-500 hover:bg-sky-450 text-white rounded-xl text-xs font-bold transition-all active:scale-95 shadow-md shadow-sky-500/20"
                        >
                          Salvar Campos e Reiniciar
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Firestore Toolbox & Write Test Card */}
                <div className="bg-white dark:bg-slate-900 p-6 md:p-7 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
                  <h4 className="font-bold text-base dark:text-white flex items-center gap-2 mb-2">
                    <Server className="w-5 h-5 text-indigo-500" /> Ferramentas & Diagnósticos do Banco de Dados
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
                    Execute testes de gravação em tempo real e sincronização de dados estruturados.
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col justify-between">
                      <div>
                        <div className="text-xs font-bold dark:text-white flex items-center gap-1.5 mb-1">
                          <CheckCircle2 className="w-4 h-4 text-emerald-500" /> Teste de Permissão de Escrita
                        </div>
                        <p className="text-[11px] text-slate-500 leading-snug">
                          Grava um batimento cardíaco (<code className="font-mono text-sky-400">settings/heartbeat</code>) para confirmar que o Firestore aceita gravações.
                        </p>
                      </div>

                      <div className="mt-4">
                        <button
                          onClick={handleTestFirestoreWrite}
                          disabled={isTestingFirestoreWrite}
                          className="w-full py-2 px-3 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-500 border border-emerald-500/30 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all active:scale-95"
                        >
                          <Terminal className={`w-3.5 h-3.5 ${isTestingFirestoreWrite ? 'animate-spin' : ''}`} />
                          <span>{isTestingFirestoreWrite ? 'Gravando no Firestore...' : 'Testar Escrita Agora'}</span>
                        </button>
                      </div>
                    </div>

                    <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col justify-between">
                      <div>
                        <div className="text-xs font-bold dark:text-white flex items-center gap-1.5 mb-1">
                          <Zap className="w-4 h-4 text-sky-500" /> Forçar Sincronização Completa
                        </div>
                        <p className="text-[11px] text-slate-500 leading-snug">
                          Gera um snapshot integral de relatórios, usuários e layout visual e grava diretamente no documento global da nuvem.
                        </p>
                      </div>

                      <div className="mt-4">
                        <button
                          onClick={() => {
                            syncData();
                            addNotification({
                              title: 'Sincronização Nuvem',
                              desc: 'Dados completos gravados no Firestore com sucesso.',
                              icon: 'Zap',
                              color: 'sky'
                            });
                          }}
                          disabled={isSyncing}
                          className="w-full py-2 px-3 bg-sky-500/10 hover:bg-sky-500/20 text-sky-500 border border-sky-500/30 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all active:scale-95"
                        >
                          <Zap className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                          <span>{isSyncing ? 'Enviando Dados...' : 'Forçar Envio Total'}</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Write test feedback banner */}
                  {writeTestResult && (
                    <div className={`mt-4 p-3.5 rounded-2xl border flex items-start gap-3 ${
                      writeTestResult.success
                        ? 'bg-emerald-950/30 border-emerald-500/30 text-emerald-200'
                        : 'bg-rose-950/30 border-rose-500/30 text-rose-200'
                    }`}>
                      {writeTestResult.success ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      ) : (
                        <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                      )}
                      <div className="text-xs">
                        <strong>{writeTestResult.success ? 'Sucesso na Escrita:' : 'Erro na Escrita:'}</strong> {writeTestResult.message}
                        {writeTestResult.timestamp && (
                          <div className="text-[10px] opacity-75 mt-0.5 font-mono">Timestamp: {writeTestResult.timestamp}</div>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Authorized Domains Section */}
                <div className="bg-white dark:bg-slate-900 p-6 md:p-7 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="font-bold text-base dark:text-white flex items-center gap-2">
                      <Globe className="w-5 h-5 text-emerald-500" /> Domínios Autorizados no Firebase
                    </h4>
                    <button
                      onClick={() => {
                        const currentDomain = window.location.hostname;
                        const required = [currentDomain, 'localhost'];
                        if (currentDomain.includes('ais-dev-')) {
                          required.push(currentDomain.replace('ais-dev-', 'ais-pre-'));
                        } else if (currentDomain.includes('ais-pre-')) {
                          required.push(currentDomain.replace('ais-pre-', 'ais-dev-'));
                        }
                        const text = Array.from(new Set(required)).join('\n');
                        navigator.clipboard.writeText(text);
                        addNotification({
                          title: 'Domínios Copiados',
                          desc: 'Lista de domínios copiada com sucesso!',
                          icon: 'CheckCircle2',
                          color: 'emerald'
                        });
                      }}
                      className="text-xs font-bold text-sky-500 hover:text-sky-400 flex items-center gap-1"
                    >
                      <Copy className="w-3.5 h-3.5" /> Copiar Todos
                    </button>
                  </div>

                  <p className="text-xs text-slate-500 dark:text-slate-400 mb-4 leading-relaxed">
                    Para permitir login com o Google ou Microsoft sem o erro <code className="text-amber-400">auth/unauthorized-domain</code>, copie e adicione estes domínios no Firebase Console:
                  </p>

                  <div className="space-y-2">
                    {(() => {
                      const currentDomain = window.location.hostname;
                      const required = [currentDomain, 'localhost'];
                      if (currentDomain.includes('ais-dev-')) {
                        required.push(currentDomain.replace('ais-dev-', 'ais-pre-'));
                      } else if (currentDomain.includes('ais-pre-')) {
                        required.push(currentDomain.replace('ais-pre-', 'ais-dev-'));
                      }
                      return Array.from(new Set(required));
                    })().map(domain => (
                      <div key={domain} className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-800 group transition-all">
                        <code className="text-xs text-sky-400 font-mono font-bold truncate shrink">{domain}</code>
                        <button
                          onClick={() => {
                            navigator.clipboard.writeText(domain);
                            addNotification({
                              title: 'Copiado',
                              desc: `Domínio ${domain} copiado!`,
                              icon: 'CheckCircle2',
                              color: 'sky'
                            });
                          }}
                          className="text-[10px] font-bold bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-3 py-1 rounded-lg hover:bg-sky-500 hover:text-white transition-colors shrink-0 shadow-sm border border-slate-200 dark:border-slate-700"
                        >
                          COPIAR DOMÍNIO
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right Column (Security Rules, Credentials, Schema) */}
              <div className="lg:col-span-5 space-y-6">
                {/* Security Rules Card */}
                <div className="bg-white dark:bg-slate-900 p-6 md:p-7 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="font-bold text-base dark:text-white flex items-center gap-2">
                      <ShieldAlert className="w-5 h-5 text-amber-500" /> Regras de Segurança (Firestore)
                    </h4>
                    
                    <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg border border-slate-200 dark:border-slate-700">
                      <button
                        onClick={() => setSecurityRulesMode('production')}
                        className={`px-2 py-1 text-[10px] font-bold rounded-md transition-all ${
                          securityRulesMode === 'production'
                            ? 'bg-sky-500 text-white'
                            : 'text-slate-500 hover:text-slate-300'
                        }`}
                      >
                        Produção
                      </button>
                      <button
                        onClick={() => setSecurityRulesMode('development')}
                        className={`px-2 py-1 text-[10px] font-bold rounded-md transition-all ${
                          securityRulesMode === 'development'
                            ? 'bg-amber-500 text-white'
                            : 'text-slate-500 hover:text-slate-300'
                        }`}
                      >
                        Desenvolvimento
                      </button>
                    </div>
                  </div>

                  <p className="text-xs text-slate-500 dark:text-slate-400 mb-3 leading-relaxed">
                    {securityRulesMode === 'production' 
                      ? 'Regras seguras: Leitura pública dos relatórios e escrita restrita aos usuários autenticados.'
                      : 'Regras abertas: Leitura e escrita totalmente livres para prototipagem rápida e remixes.'}
                  </p>

                  <div className="relative">
                    <pre className="text-[11px] bg-slate-950 p-4 rounded-2xl text-emerald-400 font-mono overflow-x-auto border border-slate-800 shadow-inner">
{securityRulesMode === 'production' ? `rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /settings/{document=**} {
      allow read: if true;
      allow write: if request.auth != null;
    }
    match /users/{userId} {
      allow read, write: if request.auth != null
        && request.auth.uid == userId;
    }
  }
}` : `rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if true;
    }
  }
}`}
                    </pre>

                    <button
                      onClick={() => {
                        const code = securityRulesMode === 'production' ? `rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /settings/{document=**} {
      allow read: if true;
      allow write: if request.auth != null;
    }
    match /users/{userId} {
      allow read, write: if request.auth != null
        && request.auth.uid == userId;
    }
  }
}` : `rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if true;
    }
  }
}`;
                        navigator.clipboard.writeText(code);
                        addNotification({
                          title: 'Regras Copiadas',
                          desc: 'Código de regras do Firestore copiado para a área de transferência!',
                          icon: 'CheckCircle2',
                          color: 'emerald'
                        });
                      }}
                      className="mt-3 w-full py-2 px-3 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all border border-slate-300 dark:border-slate-700 active:scale-95"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copiar Regras do Firestore</span>
                    </button>
                  </div>
                </div>

                {/* Active Credentials Summary */}
                <div className="bg-white dark:bg-slate-900 p-6 md:p-7 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
                  <h4 className="font-bold text-sm dark:text-white mb-4 uppercase tracking-wider flex items-center gap-2">
                    <FileCode className="w-4 h-4 text-sky-500" /> Credenciais em Execução
                  </h4>
                  <div className="space-y-2.5 text-xs">
                    <div className="flex justify-between items-center py-1.5 border-b border-slate-100 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                      <span>Projeto Ativo:</span>
                      <span className="font-mono text-slate-900 dark:text-white font-bold max-w-[180px] truncate" title={firebaseConfig.projectId}>
                        {firebaseConfig.projectId || 'Nenhum'}
                      </span>
                    </div>
                    <div className="flex justify-between items-center py-1.5 border-b border-slate-100 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                      <span>API Key:</span>
                      <span className="font-mono text-slate-900 dark:text-white font-bold">
                        {firebaseConfig.apiKey ? `${firebaseConfig.apiKey.substring(0, 10)}...` : '✗ Nenhum'}
                      </span>
                    </div>
                    <div className="flex justify-between items-center py-1.5 border-b border-slate-100 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                      <span>Auth Domain:</span>
                      <span className="font-mono text-slate-900 dark:text-white font-bold max-w-[180px] truncate" title={firebaseConfig.authDomain}>
                        {firebaseConfig.authDomain || 'Não configurado'}
                      </span>
                    </div>
                    <div className="flex justify-between items-center py-1.5 border-b border-slate-100 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                      <span>Storage Bucket:</span>
                      <span className="font-mono text-slate-900 dark:text-white font-bold max-w-[180px] truncate" title={firebaseConfig.storageBucket}>
                        {firebaseConfig.storageBucket || 'Não configurado'}
                      </span>
                    </div>
                    <div className="flex justify-between items-center py-1.5 text-slate-500 dark:text-slate-400">
                      <span>Origem da Configuração:</span>
                      <span className={`font-bold ${localStorage.getItem('custom_firebase_config') ? 'text-sky-500' : 'text-slate-500'}`}>
                        {localStorage.getItem('custom_firebase_config') ? 'Painel Admin (Salvo Local)' : 'Demonstração (Embutido)'}
                      </span>
                    </div>
                  </div>

                  <div className="pt-5">
                    <a
                      href="https://console.firebase.google.com/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center gap-2 w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl transition-all shadow-md active:scale-95"
                    >
                      Abrir Console do Firebase <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>

                {/* Collections Schema Overview */}
                <div className="bg-white dark:bg-slate-900 p-6 md:p-7 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
                  <h4 className="font-bold text-sm dark:text-white mb-3 uppercase tracking-wider flex items-center gap-2">
                    <Layers className="w-4 h-4 text-indigo-500" /> Estrutura de Coleções Firestore
                  </h4>
                  <div className="space-y-2 text-xs">
                    <div className="p-2.5 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-800">
                      <div className="font-mono text-sky-400 font-bold">/settings/global</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">Armazena relatórios, usuários, identidade visual e customizações.</div>
                    </div>
                    <div className="p-2.5 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-800">
                      <div className="font-mono text-emerald-400 font-bold">/users/&#123;uid&#125;</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">Perfis individuais e preferências de cada usuário autenticado.</div>
                    </div>
                    <div className="p-2.5 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-800">
                      <div className="font-mono text-amber-400 font-bold">/settings/heartbeat</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">Logs de teste de latência e diagnóstico de escrita em tempo real.</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}

      {activeTab === 'capacity' && (
        <motion.div
          key="capacity"
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          transition={{ duration: 0.3 }}
          className="space-y-6"
        >
          <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="flex justify-between items-center mb-8">
              <div>
                <h3 className="text-xl font-bold dark:text-white">Capacidade Power BI Embedded (Azure)</h3>
                <p className="text-slate-500 text-sm">Monitore o consumo da SKU A1 e custos estimados.</p>
              </div>
              <button
                onClick={handleToggleCapacity}
                className={`flex items-center gap-2 px-6 py-2 rounded-full text-sm font-bold transition-all shadow-md active:scale-95 ${
                  capacityActive ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                }`}
              >
                <Power className="w-4 h-4" /> {capacityActive ? 'Capacidade Ativa' : 'Capacidade Pausada'}
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
               <StatCardSmall label="SKU Atual" value="A1" color={config.primaryColor} />
               <StatCardSmall label="Uso de Memória" value="1.4 GB / 3GB" />
               <StatCardSmall label="Consumo Mensal" value="R$ 3.840,00" />
               <div className="p-5 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800">
                 <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Sincronização</p>
                 <p className="text-sm font-bold text-emerald-500 mt-3 flex items-center gap-2">
                   <CheckCircle2 className="w-4 h-4" /> Azure SDK OK
                 </p>
               </div>
            </div>

            <div className="mt-12 p-8 bg-sky-50 dark:bg-sky-900/20 border border-dashed rounded-3xl relative overflow-hidden" style={{ borderColor: config.primaryColor + '40' }}>
               <div className="flex gap-6 relative z-10">
                 <div className="w-16 h-16 rounded-2xl bg-white dark:bg-slate-800 flex items-center justify-center shadow-xl shrink-0">
                    <ShieldAlert className="w-8 h-8" style={{ color: config.primaryColor }} />
                 </div>
                 <div>
                   <h4 className="font-bold text-lg text-slate-900 dark:text-white">Otimização de Custos Inteligente</h4>
                   <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
                     Detectamos baixa atividade entre 22:00 e 06:00. <br />Ativar o <strong>Auto-Pause</strong> pode gerar uma economia de até <strong>R$ 1.200,00/mês</strong>.
                   </p>
                   <button className="mt-6 px-8 py-3 bg-indigo-600 text-white text-xs font-bold rounded-xl hover:shadow-xl transition-all active:scale-95" style={{ backgroundColor: config.primaryColor }}>
                     Ativar Auto-Pause Agora
                   </button>
                 </div>
               </div>
               <div className="absolute top-0 right-0 w-32 h-32 bg-sky-500/5 -mr-10 -mt-10 rounded-full blur-3xl" />
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="flex justify-between items-center mb-8">
              <div>
                <h3 className="text-xl font-bold dark:text-white">Status do Banco de Dados (Firebase)</h3>
                <p className="text-slate-500 text-sm">Infraestrutura de dados e sincronização em tempo real.</p>
              </div>
              <div className="flex items-center gap-2 px-4 py-2 bg-emerald-100 text-emerald-700 rounded-full text-xs font-bold">
                <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
                Firebase Online
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
               <div className="p-6 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800">
                 <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Projeto Atual</p>
                 <p className="text-sm font-mono text-slate-900 dark:text-white break-all">
                   {import.meta.env.VITE_FIREBASE_PROJECT_ID || 'biexplorer-pro-demo'}
                 </p>
                 <div className="mt-4 flex gap-2">
                    <span className="px-2 py-0.5 bg-sky-100 text-sky-700 text-[10px] font-bold rounded uppercase">Spark (Grátis)</span>
                    <span className="px-2 py-0.5 bg-emerald-100 text-emerald-700 text-[10px] font-bold rounded uppercase">Ativo</span>
                 </div>
               </div>

               <div className="p-6 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800">
                 <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Consumo Estimado (Free Tier)</p>
                 <div className="space-y-3 mt-4">
                    <div>
                      <div className="flex justify-between text-[10px] font-bold mb-1">
                        <span className="text-slate-500">ARMAZENAMENTO</span>
                        <span className="text-slate-900 dark:text-white">12%</span>
                      </div>
                      <div className="h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                        <div className="h-full bg-sky-500 rounded-full" style={{ width: '12%' }} />
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between text-[10px] font-bold mb-1">
                        <span className="text-slate-500">LEITURAS/DIA</span>
                        <span className="text-slate-900 dark:text-white">4.2k / 50k</span>
                      </div>
                      <div className="h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                        <div className="h-full bg-emerald-500 rounded-full" style={{ width: '8.4%' }} />
                      </div>
                    </div>
                 </div>
               </div>

               <div className="p-6 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800 flex flex-col justify-between">
                 <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4">Atalhos de Configuração</p>
                 <div className="grid grid-cols-2 gap-2">
                    <a href="https://console.firebase.google.com/project/_/database" target="_blank" className="p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-[10px] font-bold text-center hover:bg-slate-50 transition-colors dark:text-white">FIRESTORE</a>
                    <a href="https://console.firebase.google.com/project/_/authentication" target="_blank" className="p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-[10px] font-bold text-center hover:bg-slate-50 transition-colors dark:text-white">AUTH</a>
                    <a href="https://console.firebase.google.com/project/_/storage" target="_blank" className="p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-[10px] font-bold text-center hover:bg-slate-50 transition-colors dark:text-white">STORAGE</a>
                    <a href="https://console.firebase.google.com/project/_/usage" target="_blank" className="p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-[10px] font-bold text-center hover:bg-slate-50 transition-colors dark:text-white">USO</a>
                 </div>
               </div>
            </div>
          </div>
        </motion.div>
      )}

      {activeTab === 'backup' && (
        <motion.div
          key="backup"
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          transition={{ duration: 0.3 }}
          className="space-y-6"
        >
          <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
              <div>
                <div className="flex items-center gap-3">
                  <div className="p-3 bg-sky-500/10 text-sky-500 rounded-2xl">
                    <HardDrive className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold dark:text-white">Backup & Persistência do Remix</h3>
                    <p className="text-slate-500 text-sm">Garante que todas as personalizações, links, imagens e relatórios permaneçam ativos após o Remix e atualizações.</p>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <button
                  onClick={async () => {
                    setIsBackingUp(true);
                    const ok = await persistToWorkspace();
                    setIsBackingUp(false);
                    if (ok) {
                      addNotification({
                        title: 'Estado Fixado com Sucesso',
                        desc: 'O arquivo permanente de snapshot foi atualizado no workspace.',
                        icon: 'CheckCircle2',
                        color: 'emerald'
                      });
                    }
                  }}
                  disabled={isBackingUp || isSyncing}
                  className="flex items-center gap-2 px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition-all shadow-lg shadow-emerald-500/20 active:scale-95 disabled:opacity-50"
                >
                  {isBackingUp ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  Fixar Estado para Remix
                </button>
              </div>
            </div>

            {/* Informational Alert */}
            <div className="p-5 bg-sky-500/10 border border-sky-500/20 rounded-2xl mb-8 flex items-start gap-4">
              <div className="p-2 bg-sky-500/20 text-sky-400 rounded-xl shrink-0 mt-0.5">
                <Info className="w-5 h-5" />
              </div>
              <div className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                <p className="font-bold text-sky-600 dark:text-sky-400 text-sm mb-1">Como funciona a preservação do Remix:</p>
                <p>
                  Ao clicar em <strong>"Fixar Estado para Remix"</strong> ou <strong>"Salvar no Código"</strong>, o sistema grava automaticamente o snapshot completo em <code className="font-mono text-sky-400">public/bi_state_snapshot.json</code>.
                  Quando você realizar um novo Remix ou abrir em outra aba, o sistema detecta esse snapshot e restaura imediatamente todos os seus dados configurados (links, logos, categorias, abas e imagens).
                </p>
              </div>
            </div>

            {/* Backup Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Export Backup Card */}
              <div className="p-6 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-slate-100 dark:border-slate-800 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400 font-bold text-sm uppercase tracking-wider mb-2">
                    <Download className="w-4 h-4" /> Exportar Backup (.JSON)
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mb-6 leading-relaxed">
                    Faça o download de um arquivo seguro com todos os {reports.length} relatórios cadastrados, configurações de marca ({config.companyName || 'Viação UNI'}), usuários e URLs do sistema.
                  </p>
                </div>

                <button
                  onClick={() => {
                    try {
                      const jsonString = exportStateBackupJSON();
                      const blob = new Blob([jsonString], { type: 'application/json' });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      const now = new Date();
                      const dateStr = now.toISOString().slice(0, 10);
                      const timeStr = `${now.getHours().toString().padStart(2, '0')}${now.getMinutes().toString().padStart(2, '0')}`;
                      a.href = url;
                      a.download = `chameleon_backup_${dateStr}_${timeStr}.json`;
                      document.body.appendChild(a);
                      a.click();
                      document.body.removeChild(a);
                      URL.revokeObjectURL(url);

                      addNotification({
                        title: 'Backup Exportado',
                        desc: 'Arquivo JSON gerado e baixado com sucesso.',
                        icon: 'CheckCircle2',
                        color: 'indigo'
                      });
                    } catch (err: any) {
                      addNotification({
                        title: 'Erro ao Exportar',
                        desc: err.message || 'Falha ao gerar arquivo de backup.',
                        icon: 'ShieldAlert',
                        color: 'rose'
                      });
                    }
                  }}
                  className="flex items-center justify-center gap-2 w-full py-3 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl transition-all shadow-md shadow-indigo-600/20 active:scale-95 cursor-pointer"
                >
                  <FileJson className="w-4 h-4" /> Baixar Arquivo de Backup
                </button>
              </div>

              {/* Import Backup Card */}
              <div className="p-6 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-slate-100 dark:border-slate-800 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-bold text-sm uppercase tracking-wider mb-2">
                    <Upload className="w-4 h-4" /> Restaurar Backup (.JSON)
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mb-4 leading-relaxed">
                    Restabeleça instantaneamente um estado anterior carregando um arquivo JSON de backup salvo.
                  </p>
                </div>

                <div>
                  {importStatus && (
                    <p className="text-xs text-emerald-500 font-medium mb-3 bg-emerald-500/10 p-2 rounded-lg text-center">
                      {importStatus}
                    </p>
                  )}

                  <label className="flex items-center justify-center gap-2 w-full py-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-emerald-500 dark:hover:border-emerald-500 text-slate-700 dark:text-slate-200 text-xs font-bold rounded-xl transition-all shadow-sm cursor-pointer active:scale-95">
                    <Upload className="w-4 h-4 text-emerald-500" /> Selecionar Arquivo .JSON
                    <input
                      type="file"
                      accept=".json"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const reader = new FileReader();
                        reader.onload = async (event) => {
                          const content = event.target?.result as string;
                          if (content) {
                            const result = await importStateBackupJSON(content);
                            if (result.success) {
                              setImportStatus(result.message);
                              setTimeout(() => setImportStatus(null), 5000);
                            } else {
                              addNotification({
                                title: 'Erro ao Restaurar',
                                desc: result.message,
                                icon: 'ShieldAlert',
                                color: 'rose'
                              });
                            }
                          }
                        };
                        reader.readAsText(file);
                        e.target.value = '';
                      }}
                    />
                  </label>
                </div>
              </div>
            </div>

            {/* Current Snapshot Metrics */}
            <div className="mt-8 pt-6 border-t border-slate-100 dark:border-slate-800">
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4">Informações do Snapshot Atual</h4>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="p-4 bg-slate-50 dark:bg-slate-800/30 rounded-xl border border-slate-100 dark:border-slate-800/50">
                  <span className="text-[10px] font-bold text-slate-400 block mb-1">RELATÓRIOS SALVOS</span>
                  <span className="text-lg font-black text-slate-900 dark:text-white">{reports.length}</span>
                </div>
                <div className="p-4 bg-slate-50 dark:bg-slate-800/30 rounded-xl border border-slate-100 dark:border-slate-800/50">
                  <span className="text-[10px] font-bold text-slate-400 block mb-1">EMPRESA / MARCA</span>
                  <span className="text-sm font-bold text-slate-900 dark:text-white truncate block">{config.companyName || 'Viação UNI'}</span>
                </div>
                <div className="p-4 bg-slate-50 dark:bg-slate-800/30 rounded-xl border border-slate-100 dark:border-slate-800/50">
                  <span className="text-[10px] font-bold text-slate-400 block mb-1">STATUS DO SNAPSHOT</span>
                  <span className="text-xs font-bold text-emerald-500 flex items-center gap-1.5 mt-1">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" /> Ativo & Protegido
                  </span>
                </div>
                <div className="p-4 bg-slate-50 dark:bg-slate-800/30 rounded-xl border border-slate-100 dark:border-slate-800/50">
                  <span className="text-[10px] font-bold text-slate-400 block mb-1">ÚLTIMO SALVAMENTO</span>
                  <span className="text-xs font-mono text-slate-600 dark:text-slate-300 truncate block mt-1">{config.lastSyncedAt || lastSnapshotTime || 'Agora'}</span>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      )}
      </AnimatePresence>

      {/* Modal Importação em Lote de Relatórios & Links */}
      {isBatchModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[200] flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 w-full max-w-2xl rounded-3xl p-8 shadow-2xl animate-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <div>
                <h2 className="text-2xl font-bold dark:text-white flex items-center gap-2">
                  <Upload className="w-6 h-6 text-indigo-500" /> Importação / Cadastro em Lote
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Adicione dezenas ou centenas de relatórios e links de uma só vez. Tudo será salvo automaticamente em 100% do sistema.
                </p>
              </div>
              <button
                onClick={() => setIsBatchModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 transition-colors p-2"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1 uppercase">Categoria Padrão</label>
                  <select
                    value={batchCategory}
                    onChange={(e) => setBatchCategory(e.target.value)}
                    className="w-full px-4 py-3 bg-slate-100 dark:bg-slate-800 rounded-xl border-none text-sm dark:text-white outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="Vendas">Vendas</option>
                    <option value="Financeiro">Financeiro</option>
                    <option value="Operacional">Operacional</option>
                    <option value="RH">RH</option>
                    <option value="Marketing">Marketing</option>
                    <option value="Diretoria">Diretoria</option>
                    <option value="Logística">Logística</option>
                    <option value="Apps & Sistemas">Apps & Sistemas</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1 uppercase">Tipo de Exibição Padrão</label>
                  <select
                    value={batchType}
                    onChange={(e) => setBatchType(e.target.value as ReportType)}
                    className="w-full px-4 py-3 bg-slate-100 dark:bg-slate-800 rounded-xl border-none text-sm dark:text-white outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value={ReportType.EMBEDDED}>EMBEDDED (Power BI / Iframe)</option>
                    <option value={ReportType.EXTERNAL}>EXTERNAL (Link Externo)</option>
                  </select>
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="block text-xs font-bold text-slate-500 uppercase">Cole a Lista de Relatórios, URLs ou JSON</label>
                  <span className="text-[10px] text-indigo-500 font-bold">Formatos: Nome | URL, URL por linha, CSV ou JSON</span>
                </div>
                <textarea
                  rows={8}
                  value={batchInputText}
                  onChange={(e) => setBatchInputText(e.target.value)}
                  placeholder={`Exemplos aceitos:
1) Nome | URL:
DRE Gerencial 2026 | https://app.powerbi.com/view?r=eyJrIjoi...
Fluxo de Caixa Diário | https://app.powerbi.com/view?r=eyJrIjoi...

2) Apenas URLs (uma por linha):
https://app.powerbi.com/view?r=123...
https://app.powerbi.com/view?r=456...

3) JSON completo [ { "name": "...", "publicUrl": "..." } ]`}
                  className="w-full p-4 bg-slate-100 dark:bg-slate-800 rounded-2xl border-none text-xs font-mono dark:text-white outline-none focus:ring-2 focus:ring-indigo-500 resize-none leading-relaxed"
                />
              </div>

              <div className="p-4 bg-indigo-500/10 border border-indigo-500/20 rounded-2xl flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-indigo-500 shrink-0 mt-0.5" />
                <p className="text-xs text-indigo-700 dark:text-indigo-300 leading-relaxed">
                  Os relatórios importados serão imediatamente persistidos no <strong>localStorage</strong>, sincronizados com o <strong>Firebase</strong> e salvos no <strong>Snapshot Permanente de Inicialização</strong>.
                </p>
              </div>

              <div className="flex gap-4 pt-2">
                <button
                  type="button"
                  onClick={() => setIsBatchModalOpen(false)}
                  className="flex-1 py-3 text-slate-500 font-bold hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors text-sm cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleProcessBatchImport}
                  disabled={isProcessingBatch || !batchInputText.trim()}
                  className="flex-1 py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl shadow-lg transition-all active:scale-95 disabled:opacity-50 text-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  {isProcessingBatch ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" /> Processando...
                    </>
                  ) : (
                    <>
                      <Upload className="w-4 h-4" /> Processar & Salvar em Lote
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Adicionar/Editar Usuário */}
      {isUserModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[200] flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-3xl p-8 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold dark:text-white">{editingUser ? 'Editar Usuário' : 'Adicionar Usuário'}</h2>
              <button
                onClick={() => {
                  setIsUserModalOpen(false);
                  setEditingUser(null);
                }}
                className="text-slate-400 hover:text-slate-600 transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <form onSubmit={handleAddUser} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1 uppercase">Nome Completo</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2">
                    <Users className="w-4 h-4 text-slate-400" />
                  </span>
                  <input
                    required
                    type="text"
                    value={editingUser ? editingUser.name : newUser.name}
                    onChange={e => editingUser ? setEditingUser({...editingUser, name: e.target.value}) : setNewUser({...newUser, name: e.target.value})}
                    className="w-full pl-10 pr-4 py-3 bg-slate-100 dark:bg-slate-800 rounded-xl border-none text-sm dark:text-white outline-none focus:ring-2"
                    style={{'--tw-ring-color': config.primaryColor} as any}
                    placeholder="Ex: Rodrigo Bueno"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1 uppercase">E-mail</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2">
                    <Mail className="w-4 h-4 text-slate-400" />
                  </span>
                  <input
                    required
                    type="email"
                    value={editingUser ? editingUser.email : newUser.email}
                    onChange={e => editingUser ? setEditingUser({...editingUser, email: e.target.value}) : setNewUser({...newUser, email: e.target.value})}
                    className="w-full pl-10 pr-4 py-3 bg-slate-100 dark:bg-slate-800 rounded-xl border-none text-sm dark:text-white outline-none focus:ring-2"
                    style={{'--tw-ring-color': config.primaryColor} as any}
                    placeholder="rodrigo@exemplo.com"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1 uppercase">Cargo / Perfil</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2">
                    <UserCog className="w-4 h-4 text-slate-400" />
                  </span>
                  <select
                    value={editingUser ? editingUser.role : newUser.role}
                    onChange={e => editingUser ? setEditingUser({...editingUser, role: e.target.value as UserRole}) : setNewUser({...newUser, role: e.target.value as UserRole})}
                    className="w-full pl-10 pr-4 py-3 bg-slate-100 dark:bg-slate-800 rounded-xl border-none text-sm dark:text-white appearance-none outline-none focus:ring-2"
                    style={{'--tw-ring-color': config.primaryColor} as any}
                  >
                    <option value={UserRole.VIEWER}>Visualizador</option>
                    <option value={UserRole.EDITOR}>Editor</option>
                    <option value={UserRole.ADMIN}>Administrador</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1 uppercase">URL do Avatar (Opcional)</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={editingUser ? editingUser.avatarUrl : newUser.avatarUrl}
                    onChange={e => editingUser ? setEditingUser({...editingUser, avatarUrl: e.target.value}) : setNewUser({...newUser, avatarUrl: e.target.value})}
                    className="flex-1 px-4 py-3 bg-slate-100 dark:bg-slate-800 rounded-xl border-none text-sm dark:text-white outline-none focus:ring-2"
                    style={{'--tw-ring-color': config.primaryColor} as any}
                    placeholder="https://..."
                  />
                  <label className="cursor-pointer p-3 bg-slate-100 dark:bg-slate-800 rounded-xl hover:bg-slate-200 transition-colors">
                    <ImageIcon className="w-5 h-5 text-slate-500" />
                    <input
                      type="file"
                      className="hidden"
                      accept="image/*"
                      onChange={e => handleFileUpload(e, (b) => editingUser ? setEditingUser({...editingUser, avatarUrl: b}) : setNewUser({...newUser, avatarUrl: b}))}
                    />
                  </label>
                </div>
              </div>

              <div className="p-4 bg-sky-50 dark:bg-sky-900/20 rounded-2xl flex gap-3 items-start border border-sky-100 dark:border-sky-800">
                 <ShieldCheck className="w-5 h-5 text-sky-600 shrink-0" />
                 <p className="text-[10px] text-sky-700 dark:text-sky-300 leading-tight">
                   {editingUser ? 'As alterações serão aplicadas imediatamente ao perfil do usuário.' : `O usuário receberá um convite por e-mail com as credenciais de acesso ao ${config.companyName || 'CHAMELEON IQ-BI'}.`}
                 </p>
              </div>

              <div className="flex gap-4 pt-4">
                 <button
                  type="button"
                  onClick={() => {
                    setIsUserModalOpen(false);
                    setEditingUser(null);
                  }}
                  className="flex-1 py-3 text-slate-500 font-bold hover:bg-slate-50 rounded-xl transition-colors"
                >
                  Cancelar
                </button>
                 <button type="submit" className="flex-1 py-3 text-white font-bold rounded-xl shadow-lg active:scale-95 transition-transform" style={{ backgroundColor: config.primaryColor }}>
                   {editingUser ? 'Salvar' : 'Adicionar'}
                 </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Relatórios (Restauração da funcionalidade Editar/Salvar) */}
      {isModalOpen && editingReport && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[200] flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 w-full max-w-2xl rounded-3xl p-8 shadow-2xl animate-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold dark:text-white">{editingReport.id ? 'Editar Relatório' : 'Registrar Relatório'}</h2>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600 transition-colors">
                <X className="w-6 h-6" />
              </button>
            </div>

            <form onSubmit={handleSaveReport} className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="block text-xs font-bold text-slate-500 mb-1 uppercase tracking-wider">Nome do Relatório</label>
                  <input type="text" required value={editingReport.name} onChange={e => setEditingReport({...editingReport, name: e.target.value})} className="w-full bg-slate-100 dark:bg-slate-800 p-3 rounded-xl border-none outline-none focus:ring-2 text-sm dark:text-white" style={{ '--tw-ring-color': config.primaryColor } as any} />
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-bold text-slate-500 mb-1 uppercase tracking-wider">Descrição (Texto sobre a imagem)</label>
                  <textarea
                    value={editingReport.description}
                    onChange={e => setEditingReport({...editingReport, description: e.target.value})}
                    className="w-full bg-slate-100 dark:bg-slate-800 p-3 rounded-xl border-none outline-none focus:ring-2 text-sm dark:text-white h-20 resize-none"
                    style={{ '--tw-ring-color': config.primaryColor } as any}
                    placeholder="Descreva o relatório aqui..."
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1 uppercase tracking-wider">Tipo</label>
                  <select value={editingReport.type} onChange={e => setEditingReport({...editingReport, type: e.target.value as ReportType})} className="w-full bg-slate-100 dark:bg-slate-800 p-3 rounded-xl border-none outline-none focus:ring-2 text-sm dark:text-white appearance-none">
                    <option value={ReportType.EMBEDDED}>Power BI Embedded</option>
                    <option value={ReportType.PUBLIC}>Link Público</option>
                    <option value={ReportType.EXTERNAL}>Dashboard Externo</option>
                    <option value={ReportType.APP}>Aplicação Web</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1 uppercase tracking-wider">Categoria</label>
                  <select value={editingReport.category} onChange={e => setEditingReport({...editingReport, category: e.target.value})} className="w-full bg-slate-100 dark:bg-slate-800 p-3 rounded-xl border-none outline-none focus:ring-2 text-sm dark:text-white appearance-none">
                    <option>Comercial</option>
                    <option>Financeiro</option>
                    <option> RH</option>
                    <option>Logística</option>
                    <option>Operacional</option>
                    <option>Apps</option>
                  </select>
                </div>
                <div className="col-span-2">
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">URL Pública ou do App</label>
                    {editingReport.publicUrl && editingReport.publicUrl.trim().startsWith('http') && (
                      <button
                        type="button"
                        onClick={() => window.open(editingReport.publicUrl.trim(), '_blank')}
                        className="text-[10px] font-bold text-sky-500 hover:text-sky-600 flex items-center gap-1 hover:underline cursor-pointer"
                      >
                        <ExternalLink className="w-3 h-3" /> Testar Link no Navegador
                      </button>
                    )}
                  </div>
                  <div className="flex gap-2 mb-2">
                    <input 
                      type="text" 
                      value={editingReport.publicUrl} 
                      onChange={e => setEditingReport({...editingReport, publicUrl: e.target.value})} 
                      className="w-full bg-slate-100 dark:bg-slate-800 p-3 rounded-xl border-none outline-none focus:ring-2 text-sm dark:text-white" 
                      style={{ '--tw-ring-color': config.primaryColor } as any} 
                      placeholder="https://..."
                    />
                    {editingReport.publicUrl && (
                      <button
                        type="button"
                        onClick={() => setEditingReport({...editingReport, publicUrl: ''})}
                        className="px-3 bg-slate-200 dark:bg-slate-700 text-slate-500 hover:text-rose-500 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                        title="Limpar URL"
                      >
                        ✕
                      </button>
                    )}
                  </div>

                  <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-200 dark:border-slate-700">
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                        <Globe className="w-3 h-3 text-sky-500" />
                        URLs Padrão do Sistema ({systemUrls.length})
                      </p>
                      <span className="text-[9px] text-slate-400 font-medium">Clique para preencher</span>
                    </div>
                    <div className="flex flex-col gap-1.5 max-h-40 overflow-y-auto custom-scrollbar pr-1">
                      {systemUrls.map((item, i) => {
                        const isSelected = editingReport.publicUrl === item.url;
                        return (
                          <div
                            key={`url-${i}-${item.url}`}
                            onClick={() => setEditingReport({...editingReport, publicUrl: item.url})}
                            className={`flex items-center justify-between p-2 rounded-xl cursor-pointer transition-all border ${isSelected ? 'bg-sky-50 dark:bg-sky-500/10 border-sky-300 dark:border-sky-500/40 shadow-xs' : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700/60 hover:border-sky-300 dark:hover:border-sky-500/30'}`}
                          >
                            <div className="flex items-center gap-2 min-w-0 flex-1 mr-2">
                              <span className={`text-[9px] px-1.5 py-0.5 rounded-md font-bold uppercase shrink-0 ${item.source === 'Padrão' ? 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400' : item.source === 'Novo' ? 'bg-emerald-500/10 text-emerald-500 font-extrabold' : 'bg-sky-500/10 text-sky-500'}`}>
                                {item.source || 'Sistema'}
                              </span>
                              <span className="text-[11px] font-medium text-slate-700 dark:text-slate-200 truncate">{item.name}</span>
                            </div>
                            <span className="text-[9px] text-slate-400 dark:text-slate-500 font-mono truncate max-w-[140px] text-right">
                              {item.url.replace(/^https?:\/\//, '')}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-bold text-slate-500 mb-1 uppercase tracking-wider">Tags (Separadas por vírgula)</label>
                  <input
                    type="text"
                    value={editingReport.tags?.join(', ')}
                    onChange={e => setEditingReport({...editingReport, tags: e.target.value.split(',').map(t => t.trim()).filter(t => t !== '')})}
                    className="w-full bg-slate-100 dark:bg-slate-800 p-3 rounded-xl border-none outline-none focus:ring-2 text-sm dark:text-white"
                    style={{ '--tw-ring-color': config.primaryColor } as any}
                    placeholder="Ex: BI, PowerBI, Operacional"
                  />
                </div>
                <div className="col-span-2 grid grid-cols-2 gap-4">
                  <label className="flex items-center gap-3 p-4 bg-amber-50 dark:bg-amber-900/20 rounded-2xl border border-amber-100 dark:border-amber-800 cursor-pointer group hover:border-amber-500 transition-all">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${editingReport.isUnderDevelopment ? 'bg-amber-500 text-white shadow-lg shadow-amber-500/40' : 'bg-slate-200 dark:bg-slate-700 text-slate-400'}`}>
                      <Hammer className={`w-5 h-5 ${editingReport.isUnderDevelopment ? 'animate-bounce' : ''}`} />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-bold text-slate-800 dark:text-white">Under Work</p>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400">Aviso de manutenção.</p>
                    </div>
                    <div className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editingReport.isUnderDevelopment || false}
                        onChange={e => setEditingReport({...editingReport, isUnderDevelopment: e.target.checked})}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-amber-500"></div>
                    </div>
                  </label>

                  <label className="flex items-center gap-3 p-4 bg-sky-50 dark:bg-sky-900/20 rounded-2xl border border-sky-100 dark:border-sky-800 cursor-pointer group hover:border-sky-500 transition-all">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${editingReport.isTesting ? 'bg-sky-500 text-white shadow-lg shadow-sky-500/40' : 'bg-slate-200 dark:bg-slate-700 text-slate-400'}`}>
                      <Info className={`w-5 h-5 ${editingReport.isTesting ? 'animate-pulse' : ''}`} />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-bold text-slate-800 dark:text-white">In Testing</p>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400">Aviso de validação.</p>
                    </div>
                    <div className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editingReport.isTesting || false}
                        onChange={e => setEditingReport({...editingReport, isTesting: e.target.checked})}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-sky-500"></div>
                    </div>
                  </label>
                </div>

                <div className="col-span-2 space-y-4">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-black text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                      <ImageIcon className="w-4 h-4 text-sky-500" />
                      Capa do Relatório (Busca Rápida, IA & Download)
                    </label>
                    <button
                      type="button"
                      onClick={() => setIsImagePickerModalOpen(true)}
                      className="px-3 py-1.5 bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-450 hover:to-indigo-550 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shadow-md shadow-sky-500/20 active:scale-95 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      Central Avançada de Imagens HD
                    </button>
                  </div>

                  {/* Active Thumbnail & Download Panel */}
                  <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200 dark:border-slate-700/80 space-y-3">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                      <div className="relative aspect-video w-full sm:w-48 rounded-xl overflow-hidden border-2 border-slate-300 dark:border-slate-600 bg-slate-950 shrink-0 shadow-md group">
                        {editingReport.thumbnailUrl ? (
                          <>
                            <img
                              key={editingReport.thumbnailUrl}
                              src={editingReport.thumbnailUrl}
                              alt=""
                              className="w-full h-full object-cover transition-transform group-hover:scale-105"
                              referrerPolicy="no-referrer"
                              onError={(e) => {
                                (e.target as HTMLImageElement).src = getFallbackCover(editingReport.name, editingReport.category);
                              }}
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent flex items-end p-2">
                              <span className="text-[10px] font-bold text-white truncate max-w-full">
                                {editingReport.name || 'Capa Atual'}
                              </span>
                            </div>
                          </>
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center text-slate-500 text-xs">
                            <ImageIcon className="w-6 h-6 mb-1 opacity-50" />
                            <span>Sem Capa</span>
                          </div>
                        )}
                      </div>

                      <div className="flex-1 min-w-0 space-y-2 w-full">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            disabled={!editingReport.thumbnailUrl}
                            onClick={() => handleDownloadReportImage(editingReport.thumbnailUrl || '', `${editingReport.name ? editingReport.name.toLowerCase().replace(/[^a-z0-9]/g, '-') : 'capa-relatorio'}.jpg`)}
                            className="px-3.5 py-2 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer disabled:opacity-40"
                            title="Baixar a imagem atual diretamente no seu computador"
                          >
                            <Download className="w-3.5 h-3.5" />
                            Baixar Imagem no PC
                          </button>

                          {editingReport.thumbnailUrl && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  navigator.clipboard.writeText(editingReport.thumbnailUrl || '');
                                  addNotification({
                                    title: 'Link Copiado',
                                    desc: 'URL da imagem copiada para a área de transferência!',
                                    icon: 'Copy',
                                    color: 'sky'
                                  });
                                }}
                                className="px-3 py-2 bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-bold flex items-center gap-1.5 hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors cursor-pointer"
                                title="Copiar URL"
                              >
                                <Copy className="w-3.5 h-3.5" />
                                Copiar Link
                              </button>

                              <button
                                type="button"
                                onClick={() => window.open(editingReport.thumbnailUrl, '_blank')}
                                className="px-3 py-2 bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-bold flex items-center gap-1.5 hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors cursor-pointer"
                                title="Abrir imagem original em nova aba"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                                Ver HD
                              </button>
                            </>
                          )}
                        </div>

                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={editingReport.thumbnailUrl || ''}
                            onChange={e => setEditingReport({...editingReport, thumbnailUrl: e.target.value})}
                            onBlur={e => setEditingReport({...editingReport, thumbnailUrl: normalizeImageUrl(e.target.value)})}
                            placeholder="https://... URL da imagem"
                            className="flex-1 bg-white dark:bg-slate-900 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 outline-none focus:ring-2 text-xs font-mono dark:text-white"
                            style={{ '--tw-ring-color': config.primaryColor } as any}
                          />
                          <label className="cursor-pointer px-3.5 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex items-center gap-1.5 text-xs font-bold" title="Fazer upload do seu computador">
                            <Upload className="w-4 h-4 text-sky-500" />
                            <span className="hidden sm:inline">Upload</span>
                            <input type="file" className="hidden" accept="image/*" onChange={e => handleFileUpload(e, (b) => setEditingReport({...editingReport, thumbnailUrl: b}))} />
                          </label>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Inline Smart Search & Generator */}
                  <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-3">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                        <Search className="w-3.5 h-3.5 text-sky-500" />
                        Busca Inteligente & Geração de Capas
                      </p>
                      <span className="text-[10px] text-slate-400 font-medium">Digite qualquer tema (ex: multa moderna, frota, radar)</span>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-2">
                      <div className="relative flex-1">
                        <input
                          type="text"
                          placeholder="Ex: multa moderna, frota de ônibus, logística, DRE, vendas..."
                          value={webSearchQuery}
                          onChange={e => setWebSearchQuery(e.target.value)}
                          onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), handleWebSearch())}
                          className="w-full bg-white dark:bg-slate-900 pl-9 pr-3 py-2.5 rounded-xl text-xs border border-slate-200 dark:border-slate-700 outline-none focus:ring-2 dark:text-white"
                          style={{ '--tw-ring-color': config.primaryColor } as any}
                        />
                        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                      </div>
                      <button
                        type="button"
                        onClick={handleWebSearch}
                        disabled={isWebSearching || isGeneratingImage}
                        className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-bold transition-all disabled:opacity-50 flex items-center justify-center gap-1.5 shrink-0 active:scale-95"
                      >
                        {isWebSearching ? <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-400" /> : <Search className="w-3.5 h-3.5 text-sky-400" />}
                        Buscar Imagens
                      </button>
                      <button
                        type="button"
                        onClick={() => handleGenerateImage('report')}
                        disabled={isWebSearching || isGeneratingImage || !webSearchQuery.trim()}
                        className="px-4 py-2.5 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-xl text-xs font-bold hover:from-indigo-600 hover:to-purple-700 transition-all shadow-md disabled:opacity-50 flex items-center justify-center gap-1.5 shrink-0 active:scale-95"
                      >
                        {isGeneratingImage ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                        Gerar com IA
                      </button>
                    </div>

                    {(isWebSearching || isGeneratingImage) && (
                      <div className="flex flex-col items-center justify-center py-6 gap-2 bg-white/40 dark:bg-slate-900/40 rounded-xl border border-dashed border-slate-300 dark:border-slate-700">
                        <Loader2 className="w-6 h-6 text-sky-500 animate-spin" />
                        <p className="text-xs text-slate-500 font-medium animate-pulse">
                          {isGeneratingImage ? 'A Inteligência Artificial está renderizando sua imagem em alta definição...' : 'Localizando imagens de alta resolução...'}
                        </p>
                      </div>
                    )}

                    <AnimatePresence>
                      {webSearchResults.length > 0 && !isWebSearching && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          className="space-y-1.5"
                        >
                          <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 px-1">
                            <span>Resultados Encontrados ({webSearchResults.length})</span>
                            <span className="text-emerald-500">Clique para aplicar ou baixe no PC</span>
                          </div>
                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-56 overflow-y-auto p-1 custom-scrollbar">
                            {webSearchResults.map((url, i) => (
                              <div
                                key={i}
                                className={`relative aspect-video rounded-xl overflow-hidden border-2 transition-all group bg-slate-950 ${
                                  editingReport.thumbnailUrl === url ? 'border-sky-500 ring-2 ring-sky-500/30' : 'border-slate-200 dark:border-slate-700 hover:border-sky-400'
                                }`}
                              >
                                <img
                                  src={url}
                                  alt={`Busca ${i}`}
                                  className="w-full h-full object-cover transition-transform group-hover:scale-110"
                                  referrerPolicy="no-referrer"
                                  loading="lazy"
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end justify-between p-2">
                                  <button
                                    type="button"
                                    onClick={() => setEditingReport({...editingReport, thumbnailUrl: url})}
                                    className="px-2 py-1 bg-sky-500 hover:bg-sky-450 text-white rounded-lg text-[10px] font-bold flex items-center gap-1 shadow-sm"
                                  >
                                    <Check className="w-3 h-3" /> Usar
                                  </button>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleDownloadReportImage(url, `imagem-busca-${i + 1}.jpg`);
                                    }}
                                    className="p-1 bg-slate-800 hover:bg-slate-700 text-emerald-400 rounded-lg text-[10px] font-bold shadow-sm"
                                    title="Baixar imagem no seu PC"
                                  >
                                    <Download className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  {/* Curated Presets Grid */}
                  <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                        <FolderHeart className="w-3.5 h-3.5 text-purple-500" />
                        Galeria de Capas Curadas HD
                      </p>
                      <button
                        type="button"
                        onClick={() => setIsImagePickerModalOpen(true)}
                        className="text-[11px] font-bold text-sky-500 hover:text-sky-450 flex items-center gap-1"
                      >
                        Ver Todas ({CURATED_PRESETS.length}) <ExternalLink className="w-3 h-3" />
                      </button>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 max-h-44 overflow-y-auto custom-scrollbar pr-1">
                      {CURATED_PRESETS.slice(0, 8).map((preset, i) => (
                        <div
                          key={`preset-${i}`}
                          onClick={() => setEditingReport({...editingReport, thumbnailUrl: preset.url})}
                          className={`relative aspect-video rounded-xl overflow-hidden border-2 transition-all cursor-pointer group bg-slate-950 ${
                            editingReport.thumbnailUrl === preset.url ? 'border-sky-500 ring-2 ring-sky-500/30' : 'border-transparent hover:border-slate-300 dark:hover:border-slate-600'
                          }`}
                          title={preset.title}
                        >
                          <img
                            src={preset.url}
                            alt=""
                            className="w-full h-full object-cover transition-transform group-hover:scale-110"
                            referrerPolicy="no-referrer"
                            loading="lazy"
                            onError={(e) => {
                              (e.target as HTMLImageElement).src = getFallbackCover(preset.title, preset.category);
                            }}
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-transparent flex flex-col justify-end p-1.5">
                            <span className="text-[9px] font-bold text-white truncate">{preset.title}</span>
                            <div className="flex items-center justify-between mt-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                              <span className="text-[8px] text-sky-300 font-bold uppercase">{preset.category}</span>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDownloadReportImage(preset.url, `${preset.title.toLowerCase().replace(/[^a-z0-9]/g, '-')}.jpg`);
                                }}
                                className="p-1 bg-slate-900/80 hover:bg-slate-800 text-emerald-400 rounded transition-colors"
                                title="Baixar imagem no PC"
                              >
                                <Download className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Video URL */}
                  <div>
                    <label className="block text-xs font-bold text-slate-500 mb-1 uppercase tracking-wider">
                      Vídeo URL de Fundo (MP4, WebM - Opcional)
                    </label>
                    <input
                      type="text"
                      placeholder="https://... URL do vídeo para reprodução animada"
                      value={editingReport.videoUrl || ''}
                      onChange={e => setEditingReport({...editingReport, videoUrl: e.target.value})}
                      className="w-full bg-slate-100 dark:bg-slate-800 p-3 rounded-xl border-none outline-none focus:ring-2 text-sm dark:text-white font-mono"
                      style={{ '--tw-ring-color': config.primaryColor } as any}
                    />
                  </div>
                </div>
              </div>

              <div className="flex gap-4 pt-4">
                <button type="button" onClick={() => setIsModalOpen(false)} className="flex-1 py-3 text-slate-500 font-bold hover:bg-slate-100 rounded-xl">Cancelar</button>
                <button
                  type="submit"
                  disabled={isSavingReport}
                  className="flex-1 py-3 text-white font-bold rounded-xl shadow-lg transition-transform active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2"
                  style={{ backgroundColor: config.primaryColor }}
                >
                  {isSavingReport ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  {isSavingReport ? 'Salvando...' : 'Salvar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Full Featured ImagePickerEngine Modal */}
      {isImagePickerModalOpen && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-md z-[300] flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-200">
          <div className="w-full max-w-4xl max-h-[90vh] flex flex-col animate-in zoom-in-95 duration-200">
            <ImagePickerEngine
              currentUrl={editingReport?.thumbnailUrl || ''}
              reportName={editingReport?.name || 'relatorio'}
              onSelect={(selectedUrl) => {
                if (editingReport) {
                  setEditingReport({ ...editingReport, thumbnailUrl: selectedUrl });
                }
              }}
              onClose={() => setIsImagePickerModalOpen(false)}
            />
          </div>
        </div>
      )}
    </motion.div>
  );
};

const StatCardSmall = ({ label, value, color }: any) => (
  <div className="p-5 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800">
    <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">{label}</p>
    <p className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1" style={color ? {color} : {}}>{value}</p>
  </div>
);
