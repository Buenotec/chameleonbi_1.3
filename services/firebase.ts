
import { initializeApp, getApps, getApp } from "firebase/app";
import { getFirestore, initializeFirestore, setLogLevel, doc, setDoc, getDoc, onSnapshot } from "firebase/firestore";
import { getAuth, GoogleAuthProvider, OAuthProvider, signInWithPopup, signOut, onAuthStateChanged, signInAnonymously, signInWithEmailAndPassword, createUserWithEmailAndPassword, updateProfile } from "firebase/auth";
import { getAnalytics } from "firebase/analytics";

export interface FirebaseHealthInfo {
  isConfigured: boolean;
  isInitialized: boolean;
  status: 'healthy' | 'warning' | 'error' | 'testing';
  latencyMs: number;
  projectId: string;
  authDomain: string;
  isCustomConfig: boolean;
  lastCheckedAt: string;
  firestoreState: 'connected' | 'unreachable' | 'permission-denied' | 'idle';
  authState: 'ready' | 'error' | 'idle';
  message: string;
  stats?: {
    reportsCount?: number;
    usersCount?: number;
    lastSyncedAt?: string;
  };
}

// Base Firebase configuration representing 'bi-explorer-pro'
export const defaultFirebaseConfig = {
  apiKey: "AIzaSyClkak8tDFwcHT83TTHf4nmaBXckEOJRLI",
  authDomain: "bi-explorer-pro.firebaseapp.com",
  projectId: "bi-explorer-pro",
  storageBucket: "bi-explorer-pro.firebasestorage.app",
  messagingSenderId: "12603027732",
  appId: "1:12603027732:web:8fb636059c2729d776d201",
  measurementId: "G-FBZ61HW8LK"
};

let firebaseConfig = { ...defaultFirebaseConfig };
let isCustomConfigActive = false;

// Dynamic override from UI settings input
if (typeof window !== "undefined") {
  try {
    const customConfigStr = localStorage.getItem("custom_firebase_config");
    if (customConfigStr) {
      const parsed = JSON.parse(customConfigStr);
      if (parsed && parsed.apiKey) {
        firebaseConfig = {
          apiKey: parsed.apiKey,
          authDomain: parsed.authDomain || "",
          projectId: parsed.projectId || "",
          storageBucket: parsed.storageBucket || "",
          messagingSenderId: parsed.messagingSenderId || "",
          appId: parsed.appId || "",
          measurementId: parsed.measurementId || defaultFirebaseConfig.measurementId
        };
        isCustomConfigActive = true;
        console.log("Firebase: Usando credenciais personalizadas de localStorage.", firebaseConfig.projectId);
      }
    }
  } catch (err) {
    console.warn("Could not read custom_firebase_config from localStorage:", err);
  }
}

// Check if Firebase is configured
export const isFirebaseConfigured = !!firebaseConfig.apiKey;

let app: any;
let db: any;
let auth: any;
let analytics: any;
let isFirebaseInitialized = false;
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
  prompt: 'select_account'
});

const microsoftProvider = new OAuthProvider('microsoft.com');
microsoftProvider.setCustomParameters({
  prompt: 'select_account'
});

if (isFirebaseConfigured) {
  try {
    app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
    
    try {
      db = initializeFirestore(app, {
        experimentalAutoDetectLongPolling: true,
      });
    } catch {
      db = getFirestore(app);
    }
    
    // Suppress warning-level logs about unreachable/unconfigured backends to keep console output clean.
    setLogLevel("silent");
    
    auth = getAuth(app);

    isFirebaseInitialized = true;
    if (typeof window !== "undefined") {
      try {
        analytics = getAnalytics(app);
      } catch (e) {
        // Analytics not supported in all sandboxes
      }
    }
  } catch (error) {
    console.error("Firebase initialization error:", error);
    isFirebaseInitialized = false;
  }
}

// Utility to parse Firebase config from raw JS snippet, JSON, or template
export function parseFirebaseConfigString(raw: string): { success: boolean; config?: typeof defaultFirebaseConfig; error?: string } {
  try {
    if (!raw || !raw.trim()) {
      return { success: false, error: "O texto de configuração está vazio." };
    }

    let cleaned = raw.trim();

    // Remove const firebaseConfig = or var / let
    cleaned = cleaned.replace(/^(const|let|var)\s+\w+\s*=\s*/i, '');
    cleaned = cleaned.replace(/;?\s*$/, '');

    // If it looks like a JS object literal without JSON quotes on keys, fix quotes
    // e.g. apiKey: "xxx" -> "apiKey": "xxx"
    let jsonFormatted = cleaned;
    if (!cleaned.startsWith('{')) {
      const firstBrace = cleaned.indexOf('{');
      const lastBrace = cleaned.lastIndexOf('}');
      if (firstBrace !== -1 && lastBrace !== -1) {
        jsonFormatted = cleaned.slice(firstBrace, lastBrace + 1);
      }
    }

    // Convert JS object keys to valid JSON keys
    jsonFormatted = jsonFormatted
      .replace(/([{,]\s*)([a-zA-Z0-9_]+)\s*:/g, '$1"$2":')
      .replace(/'/g, '"')
      .replace(/,\s*([}\]])/g, '$1');

    const parsed = JSON.parse(jsonFormatted);
    if (!parsed || typeof parsed !== 'object') {
      return { success: false, error: "Formato de objeto inválido." };
    }

    if (!parsed.apiKey && !parsed.projectId) {
      return { success: false, error: "Não foi possível identificar 'apiKey' ou 'projectId' no texto colado." };
    }

    const validatedConfig = {
      apiKey: (parsed.apiKey || '').trim(),
      authDomain: (parsed.authDomain || (parsed.projectId ? `${parsed.projectId}.firebaseapp.com` : '')).trim(),
      projectId: (parsed.projectId || '').trim(),
      storageBucket: (parsed.storageBucket || (parsed.projectId ? `${parsed.projectId}.appspot.com` : '')).trim(),
      messagingSenderId: (parsed.messagingSenderId || '').trim(),
      appId: (parsed.appId || '').trim(),
      measurementId: (parsed.measurementId || '').trim()
    };

    return { success: true, config: validatedConfig };
  } catch (err: any) {
    return { success: false, error: `Erro ao processar: ${err.message || 'formato inválido'}` };
  }
}

// Generate direct deep links to Firebase Console
export function getFirebaseConsoleLinks(projectId?: string) {
  const pId = projectId || firebaseConfig.projectId || 'bi-explorer-pro';
  return {
    consoleHome: `https://console.firebase.google.com/project/${pId}/overview`,
    firestoreData: `https://console.firebase.google.com/project/${pId}/firestore/databases/-default-/data`,
    firestoreRules: `https://console.firebase.google.com/project/${pId}/firestore/databases/-default-/rules`,
    firestoreIndexes: `https://console.firebase.google.com/project/${pId}/firestore/databases/-default-/indexes`,
    authUsers: `https://console.firebase.google.com/project/${pId}/authentication/users`,
    authProviders: `https://console.firebase.google.com/project/${pId}/authentication/providers`,
    authSettings: `https://console.firebase.google.com/project/${pId}/authentication/settings`,
    storage: `https://console.firebase.google.com/project/${pId}/storage`,
    projectSettings: `https://console.firebase.google.com/project/${pId}/settings/general`
  };
}

// Live Firebase Health & Latency Checker
export async function checkFirebaseHealth(): Promise<FirebaseHealthInfo> {
  const startTime = performance.now();
  const now = new Date();
  const timeStr = now.toLocaleTimeString('pt-BR');

  const baseResult: FirebaseHealthInfo = {
    isConfigured: isFirebaseConfigured,
    isInitialized: isFirebaseInitialized,
    status: 'testing',
    latencyMs: 0,
    projectId: firebaseConfig.projectId || 'Nenhum',
    authDomain: firebaseConfig.authDomain || 'Não configurado',
    isCustomConfig: isCustomConfigActive,
    lastCheckedAt: timeStr,
    firestoreState: 'idle',
    authState: auth ? 'ready' : 'idle',
    message: 'Testando conexão...'
  };

  if (!isFirebaseConfigured || !isFirebaseInitialized || !db) {
    return {
      ...baseResult,
      status: 'warning',
      latencyMs: 0,
      firestoreState: 'unreachable',
      message: 'Firebase não inicializado ou usando armazenamento local.'
    };
  }

  try {
    // Attempt a quick lightweight Firestore document read with timeout
    const docRef = doc(db, 'settings', 'global');
    const readPromise = getDoc(docRef);
    const timeoutPromise = new Promise((_, reject) => 
      setTimeout(() => reject(new Error('TIMEOUT_PING')), 4000)
    );

    const docSnap: any = await Promise.race([readPromise, timeoutPromise]);
    const latencyMs = Math.round(performance.now() - startTime);

    let docStats: any = undefined;
    if (docSnap && docSnap.exists && docSnap.exists()) {
      const data = docSnap.data();
      docStats = {
        reportsCount: Array.isArray(data?.reports) ? data.reports.length : undefined,
        usersCount: Array.isArray(data?.users) ? data.users.length : undefined,
        lastSyncedAt: data?.lastSyncedAt || data?.config?.lastSyncedAt
      };
    }

    return {
      ...baseResult,
      status: latencyMs < 2000 ? 'healthy' : 'warning',
      latencyMs: Math.max(12, latencyMs),
      firestoreState: 'connected',
      authState: auth ? 'ready' : 'idle',
      message: latencyMs < 2000 
        ? `Conexão 100% saudável com Firestore (${latencyMs}ms)` 
        : `Conectado com latência moderada (${latencyMs}ms)`,
      stats: docStats
    };
  } catch (err: any) {
    const latencyMs = Math.round(performance.now() - startTime);
    const isPermissionError = err?.code === 'permission-denied' || String(err).includes('permission-denied');
    const isTimeout = err?.message === 'TIMEOUT_PING';

    if (isPermissionError) {
      return {
        ...baseResult,
        status: 'warning',
        latencyMs,
        firestoreState: 'permission-denied',
        message: 'Conectado ao Firebase, mas as Regras do Firestore bloquearam a leitura pública.'
      };
    }

    if (isTimeout) {
      return {
        ...baseResult,
        status: 'warning',
        latencyMs: 4000,
        firestoreState: 'unreachable',
        message: 'Tempo limite excedido na resposta do Firestore (> 4s). Verifique sua conexão de rede.'
      };
    }

    return {
      ...baseResult,
      status: 'error',
      latencyMs,
      firestoreState: 'unreachable',
      message: `Erro ao comunicar com Firestore: ${err?.message || 'Falha de rede'}`
    };
  }
}

export { db, auth, googleProvider, microsoftProvider, analytics, isFirebaseInitialized, firebaseConfig, isCustomConfigActive };
export { doc, setDoc, getDoc, onSnapshot, signInWithPopup, signOut, onAuthStateChanged, signInAnonymously, signInWithEmailAndPassword, createUserWithEmailAndPassword, updateProfile };
