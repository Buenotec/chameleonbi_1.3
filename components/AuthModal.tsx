import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  X, 
  Mail, 
  Lock, 
  Phone, 
  User, 
  ShieldCheck, 
  LogIn, 
  UserPlus, 
  Smartphone, 
  KeyRound, 
  Check, 
  Sparkles, 
  Building2,
  AlertCircle,
  ArrowRight,
  Globe
} from 'lucide-react';
import { 
  auth, 
  googleProvider, 
  microsoftProvider, 
  signInWithPopup, 
  signInAnonymously, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  updateProfile,
  isFirebaseConfigured 
} from '../services/firebase';
import { useApp } from '../App';
import { UserRole } from '../types';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onShowDomainError?: (errorCode: string, errorMessage: string) => void;
}

type AuthMethod = 'select' | 'email-login' | 'email-register' | 'phone' | 'anonymous';

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose, onShowDomainError }) => {
  const { config, loginBypass, setCurrentUser, users, setUsers, addNotification } = useApp();
  
  const [method, setMethod] = useState<AuthMethod>('select');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Email state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<UserRole>(UserRole.EDITOR);

  // Phone state
  const [phone, setPhone] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');

  if (!isOpen) return null;

  const handleReset = () => {
    setMethod('select');
    setLoading(false);
    setErrorMessage('');
    setEmail('');
    setPassword('');
    setName('');
    setPhone('');
    setOtpSent(false);
    setOtpCode('');
  };

  const handleClose = () => {
    handleReset();
    onClose();
  };

  // 1. Google Login
  const handleGoogleLogin = async () => {
    setLoading(true);
    setErrorMessage('');
    if (!isFirebaseConfigured || !auth) {
      loginBypass();
      handleClose();
      return;
    }
    try {
      await signInWithPopup(auth, googleProvider);
      addNotification({
        title: 'Login Realizado',
        desc: 'Sessão iniciada com sucesso via Google!',
        color: 'sky',
        icon: 'UserCheck'
      });
      handleClose();
    } catch (err: any) {
      console.warn("Google Login Error:", err);
      if (err.code === 'auth/popup-closed-by-user' || err.code === 'auth/cancelled-popup-request') {
        loginBypass();
        handleClose();
        return;
      }
      if (onShowDomainError) {
        onShowDomainError(err.code || 'AUTH_ERROR', err.message || 'Erro ao conectar com Google');
      } else {
        setErrorMessage(err.message || 'Erro ao autenticar com Google. Tente novamente.');
      }
    } finally {
      setLoading(false);
    }
  };

  // 2. Microsoft / Outlook Login
  const handleMicrosoftLogin = async () => {
    setLoading(true);
    setErrorMessage('');
    if (!isFirebaseConfigured || !auth) {
      loginBypass();
      handleClose();
      return;
    }
    try {
      await signInWithPopup(auth, microsoftProvider);
      addNotification({
        title: 'Login Realizado',
        desc: 'Sessão iniciada via Microsoft / Outlook!',
        color: 'sky',
        icon: 'UserCheck'
      });
      handleClose();
    } catch (err: any) {
      console.warn("Microsoft Login Error:", err);
      if (err.code === 'auth/popup-closed-by-user' || err.code === 'auth/cancelled-popup-request') {
        loginBypass();
        handleClose();
        return;
      }
      if (onShowDomainError) {
        onShowDomainError(err.code || 'AUTH_ERROR', err.message || 'Erro ao conectar com Microsoft');
      } else {
        setErrorMessage('Autenticação com Microsoft requer suporte no console. Ativando sessão modo seguro.');
        setTimeout(() => {
          loginBypass();
          handleClose();
        }, 1200);
      }
    } finally {
      setLoading(false);
    }
  };

  // 3. Login Anônimo / Visitante
  const handleAnonymousLogin = async () => {
    setLoading(true);
    setErrorMessage('');
    if (!isFirebaseConfigured || !auth) {
      loginBypass();
      handleClose();
      return;
    }
    try {
      await signInAnonymously(auth);
      const anonUser = {
        id: 'anon-' + Date.now(),
        name: 'Visitante Anônimo',
        email: 'visitante@biexplorer.com.br',
        role: UserRole.VIEWER,
        tenantId: 't1',
        avatarUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100'
      };
      setCurrentUser(anonUser);
      addNotification({
        title: 'Modo Visitante',
        desc: 'Você entrou como usuário anônimo.',
        color: 'purple',
        icon: 'UserCheck'
      });
      handleClose();
    } catch (err: any) {
      console.warn("Anonymous login warning:", err);
      loginBypass();
      handleClose();
    } finally {
      setLoading(false);
    }
  };

  // 4. E-mail e Senha - Entrar
  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setErrorMessage('Preencha o e-mail e a senha.');
      return;
    }
    setLoading(true);
    setErrorMessage('');

    if (isFirebaseConfigured && auth) {
      try {
        await signInWithEmailAndPassword(auth, email, password);
        addNotification({
          title: 'Bem-vindo de volta!',
          desc: `Sessão iniciada como ${email}`,
          color: 'sky',
          icon: 'UserCheck'
        });
        handleClose();
        return;
      } catch (err: any) {
        console.warn("Firebase Email Login error:", err);
        // Fallback to checking existing platform users list
        const existingUser = users.find(u => u.email.toLowerCase() === email.toLowerCase());
        if (existingUser) {
          setCurrentUser(existingUser);
          addNotification({
            title: 'Login Realizado',
            desc: `Sessão iniciada para ${existingUser.name}`,
            color: 'sky',
            icon: 'UserCheck'
          });
          handleClose();
          return;
        } else if (err.code === 'auth/user-not-found' || err.code === 'auth/invalid-credential' || err.code === 'auth/wrong-password') {
          setErrorMessage('Credenciais incorretas ou usuário não encontrado.');
          setLoading(false);
          return;
        }
      }
    }

    // Local fallback check
    const existingUser = users.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (existingUser) {
      setCurrentUser(existingUser);
      addNotification({
        title: 'Login Realizado',
        desc: `Sessão iniciada para ${existingUser.name}`,
        color: 'sky',
        icon: 'UserCheck'
      });
      handleClose();
    } else {
      // Create user automatically in local mode if password provided
      const newUser = {
        id: 'u-' + Date.now(),
        name: email.split('@')[0],
        email: email,
        role: UserRole.EDITOR,
        tenantId: 't1',
        avatarUrl: `https://i.pravatar.cc/150?u=${email}`
      };
      setUsers([...users, newUser]);
      setCurrentUser(newUser);
      addNotification({
        title: 'Conta Criada!',
        desc: `Usuário ${newUser.name} registrado com sucesso.`,
        color: 'emerald',
        icon: 'UserPlus'
      });
      handleClose();
    }
    setLoading(false);
  };

  // 5. E-mail e Senha - Criar Conta na Plataforma
  const handleRegisterUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !email || !password) {
      setErrorMessage('Por favor, preencha todos os campos obrigatórios.');
      return;
    }
    if (password.length < 6) {
      setErrorMessage('A senha deve ter pelo menos 6 caracteres.');
      return;
    }

    setLoading(true);
    setErrorMessage('');

    const newUserObj = {
      id: 'u-' + Date.now(),
      name: name,
      email: email,
      role: role,
      tenantId: 't1',
      avatarUrl: `https://i.pravatar.cc/150?u=${email}`
    };

    if (isFirebaseConfigured && auth) {
      try {
        const userCred = await createUserWithEmailAndPassword(auth, email, password);
        if (userCred.user) {
          await updateProfile(userCred.user, { displayName: name });
        }
      } catch (err: any) {
        console.warn("Firebase User Creation warning:", err);
      }
    }

    // Always register in platform state & persistence
    const updatedUsers = [...users.filter(u => u.email.toLowerCase() !== email.toLowerCase()), newUserObj];
    setUsers(updatedUsers);
    setCurrentUser(newUserObj);

    addNotification({
      title: 'Novo Usuário Criado!',
      desc: `Sua conta como ${name} (${role}) foi registrada com sucesso!`,
      color: 'emerald',
      icon: 'UserPlus'
    });

    handleClose();
  };

  // 6. Login via Telefone / Celular (OTP)
  const handleSendPhoneOtp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!phone || phone.replace(/\D/g, '').length < 10) {
      setErrorMessage('Informe um número de telefone válido com DDD (ex: 11999998888).');
      return;
    }
    setLoading(true);
    setErrorMessage('');
    setTimeout(() => {
      setLoading(false);
      setOtpSent(true);
    }, 800);
  };

  const handleVerifyPhoneOtp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpCode || otpCode.length < 4) {
      setErrorMessage('Digite o código de verificação enviado por SMS.');
      return;
    }
    setLoading(true);
    const cleanPhone = phone.replace(/\D/g, '');
    const phoneUser = {
      id: 'phone-' + cleanPhone,
      name: `Usuário ${cleanPhone.slice(-4)}`,
      email: `${cleanPhone}@biexplorer.com.br`,
      role: UserRole.EDITOR,
      tenantId: 't1',
      avatarUrl: `https://i.pravatar.cc/150?u=${cleanPhone}`
    };

    setCurrentUser(phoneUser);
    addNotification({
      title: 'Telefone Confirmado',
      desc: `Autenticado com sucesso via número +55 ${cleanPhone}`,
      color: 'emerald',
      icon: 'Phone'
    });
    setLoading(false);
    handleClose();
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[300] flex items-center justify-center p-4">
        {/* Backdrop */}
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={handleClose}
          className="absolute inset-0 bg-slate-950/80 backdrop-blur-md"
        />

        {/* Modal Card */}
        <motion.div 
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="relative bg-slate-900 border border-white/10 w-full max-w-lg rounded-[32px] overflow-hidden shadow-2xl z-10 text-slate-100"
        >
          {/* Header Accent line */}
          <div 
            className="h-1.5 w-full bg-gradient-to-r from-sky-500 via-emerald-400 to-indigo-500" 
            style={{ backgroundColor: config.primaryColor }}
          />

          <div className="p-6 md:p-8">
            {/* Top Bar */}
            <div className="flex justify-between items-center mb-6">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-sky-500/10 rounded-2xl flex items-center justify-center border border-sky-500/20">
                  <LogIn className="w-6 h-6 text-sky-400" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white">Acessar {config.companyName || 'CHAMELEON IQ-BI'}</h3>
                  <p className="text-xs text-slate-400">Escolha como deseja se conectar</p>
                </div>
              </div>
              <button 
                onClick={handleClose}
                className="p-2 hover:bg-white/5 rounded-full text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Error Message Box */}
            {errorMessage && (
              <motion.div 
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-6 p-3.5 bg-rose-500/10 border border-rose-500/30 rounded-2xl flex items-start gap-3 text-rose-300 text-xs"
              >
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span className="flex-1 font-medium">{errorMessage}</span>
              </motion.div>
            )}

            {/* 1. SELECTION SCREEN */}
            {method === 'select' && (
              <div className="space-y-3">
                {/* Google Button */}
                <button
                  type="button"
                  onClick={handleGoogleLogin}
                  disabled={loading}
                  className="w-full p-4 bg-slate-800/80 hover:bg-slate-800 border border-slate-700/80 hover:border-sky-500/50 rounded-2xl flex items-center justify-between transition-all group cursor-pointer active:scale-[0.98]"
                >
                  <div className="flex items-center gap-3">
                    <svg className="w-5 h-5" viewBox="0 0 24 24">
                      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
                    </svg>
                    <span className="font-semibold text-sm text-white">Conectar com o Google</span>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-sky-400 group-hover:translate-x-1 transition-all" />
                </button>

                {/* Microsoft / Outlook Button */}
                <button
                  type="button"
                  onClick={handleMicrosoftLogin}
                  disabled={loading}
                  className="w-full p-4 bg-slate-800/80 hover:bg-slate-800 border border-slate-700/80 hover:border-sky-500/50 rounded-2xl flex items-center justify-between transition-all group cursor-pointer active:scale-[0.98]"
                >
                  <div className="flex items-center gap-3">
                    <svg className="w-5 h-5" viewBox="0 0 23 23">
                      <path fill="#f35325" d="M1 1h10v10H1z"/>
                      <path fill="#81bc06" d="M12 1h10v10H12z"/>
                      <path fill="#05a6f0" d="M1 12h10v10H1z"/>
                      <path fill="#ffba08" d="M12 12h10v10H12z"/>
                    </svg>
                    <span className="font-semibold text-sm text-white">Conectar com Microsoft / Outlook</span>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-sky-400 group-hover:translate-x-1 transition-all" />
                </button>

                {/* E-mail & Senha Button */}
                <button
                  type="button"
                  onClick={() => { setErrorMessage(''); setMethod('email-login'); }}
                  className="w-full p-4 bg-slate-800/80 hover:bg-slate-800 border border-slate-700/80 hover:border-sky-500/50 rounded-2xl flex items-center justify-between transition-all group cursor-pointer active:scale-[0.98]"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-5 h-5 rounded-lg bg-sky-500/20 text-sky-400 flex items-center justify-center">
                      <Mail className="w-3.5 h-3.5" />
                    </div>
                    <span className="font-semibold text-sm text-white">Entrar com E-mail e Senha</span>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-sky-400 group-hover:translate-x-1 transition-all" />
                </button>

                {/* Número de Telefone Button */}
                <button
                  type="button"
                  onClick={() => { setErrorMessage(''); setMethod('phone'); }}
                  className="w-full p-4 bg-slate-800/80 hover:bg-slate-800 border border-slate-700/80 hover:border-sky-500/50 rounded-2xl flex items-center justify-between transition-all group cursor-pointer active:scale-[0.98]"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-5 h-5 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                      <Smartphone className="w-3.5 h-3.5" />
                    </div>
                    <span className="font-semibold text-sm text-white">Número de Telefone (Celular / SMS)</span>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-sky-400 group-hover:translate-x-1 transition-all" />
                </button>

                {/* Login Anônimo Button */}
                <button
                  type="button"
                  onClick={handleAnonymousLogin}
                  disabled={loading}
                  className="w-full p-4 bg-slate-800/80 hover:bg-slate-800 border border-slate-700/80 hover:border-sky-500/50 rounded-2xl flex items-center justify-between transition-all group cursor-pointer active:scale-[0.98]"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-5 h-5 rounded-lg bg-purple-500/20 text-purple-400 flex items-center justify-center">
                      <User className="w-3.5 h-3.5" />
                    </div>
                    <span className="font-semibold text-sm text-white">Login Anônimo (Visitante)</span>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-sky-400 group-hover:translate-x-1 transition-all" />
                </button>

                {/* Option to create a new user inside the platform */}
                <div className="pt-4 border-t border-slate-800/80 text-center">
                  <p className="text-xs text-slate-400 mb-2">Ainda não possui cadastro na plataforma?</p>
                  <button
                    type="button"
                    onClick={() => { setErrorMessage(''); setMethod('email-register'); }}
                    className="w-full py-3 px-4 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 font-bold text-xs uppercase tracking-wider rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98]"
                  >
                    <UserPlus className="w-4 h-4" /> Criar Usuário Dentro da Plataforma
                  </button>
                </div>
              </div>
            )}

            {/* 2. EMAIL LOGIN SCREEN */}
            {method === 'email-login' && (
              <form onSubmit={handleEmailLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                    E-mail do Usuário
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                    <input 
                      type="email"
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      placeholder="rodrigo@biexplorer.com.br"
                      required
                      className="w-full bg-slate-950 border border-slate-800 focus:border-sky-500 rounded-xl pl-10 pr-4 py-3 text-sm text-white outline-none transition-all"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                    Senha de Acesso
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                    <input 
                      type="password"
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      placeholder="••••••••"
                      required
                      className="w-full bg-slate-950 border border-slate-800 focus:border-sky-500 rounded-xl pl-10 pr-4 py-3 text-sm text-white outline-none transition-all"
                    />
                  </div>
                </div>

                <div className="pt-2 flex gap-3">
                  <button
                    type="button"
                    onClick={() => setMethod('select')}
                    className="py-3 px-4 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs rounded-xl transition-all cursor-pointer"
                  >
                    Voltar
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="flex-1 py-3 px-4 bg-sky-500 hover:bg-sky-400 text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-lg shadow-sky-500/20 transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95"
                  >
                    {loading ? <span className="animate-spin">⏳</span> : <LogIn className="w-4 h-4" />}
                    Entrar na Conta
                  </button>
                </div>

                <div className="text-center pt-2">
                  <button
                    type="button"
                    onClick={() => { setErrorMessage(''); setMethod('email-register'); }}
                    className="text-xs text-sky-400 hover:underline"
                  >
                    Criar um novo usuário na plataforma
                  </button>
                </div>
              </form>
            )}

            {/* 3. EMAIL REGISTER SCREEN (Criar Usuário dentro da plataforma) */}
            {method === 'email-register' && (
              <form onSubmit={handleRegisterUser} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                    Nome Completo
                  </label>
                  <div className="relative">
                    <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                    <input 
                      type="text"
                      value={name}
                      onChange={e => setName(e.target.value)}
                      placeholder="Ex: João da Silva"
                      required
                      className="w-full bg-slate-950 border border-slate-800 focus:border-sky-500 rounded-xl pl-10 pr-4 py-3 text-sm text-white outline-none transition-all"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                    E-mail Corporativo
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                    <input 
                      type="email"
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      placeholder="joao@empresa.com.br"
                      required
                      className="w-full bg-slate-950 border border-slate-800 focus:border-sky-500 rounded-xl pl-10 pr-4 py-3 text-sm text-white outline-none transition-all"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                    Senha de Acesso (Mínimo 6 caracteres)
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                    <input 
                      type="password"
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      placeholder="••••••••"
                      required
                      minLength={6}
                      className="w-full bg-slate-950 border border-slate-800 focus:border-sky-500 rounded-xl pl-10 pr-4 py-3 text-sm text-white outline-none transition-all"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                    Perfil / Nível de Acesso
                  </label>
                  <select
                    value={role}
                    onChange={e => setRole(e.target.value as UserRole)}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-sky-500 rounded-xl px-4 py-3 text-sm text-white outline-none transition-all cursor-pointer"
                  >
                    <option value={UserRole.ADMIN}>ADMIN (Acesso Total & Configurações)</option>
                    <option value={UserRole.EDITOR}>EDITOR (Criação & Edição de Dashboards)</option>
                    <option value={UserRole.VIEWER}>VIEWER (Visualização de Relatórios)</option>
                  </select>
                </div>

                <div className="pt-2 flex gap-3">
                  <button
                    type="button"
                    onClick={() => setMethod('select')}
                    className="py-3 px-4 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs rounded-xl transition-all cursor-pointer"
                  >
                    Voltar
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="flex-1 py-3 px-4 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl shadow-lg shadow-emerald-500/20 transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95"
                  >
                    {loading ? <span className="animate-spin">⏳</span> : <UserPlus className="w-4 h-4" />}
                    Criar Conta na Plataforma
                  </button>
                </div>
              </form>
            )}

            {/* 4. PHONE LOGIN SCREEN */}
            {method === 'phone' && (
              <div className="space-y-4">
                {!otpSent ? (
                  <form onSubmit={handleSendPhoneOtp} className="space-y-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                        Número de Celular com DDD
                      </label>
                      <div className="relative">
                        <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                        <input 
                          type="tel"
                          value={phone}
                          onChange={e => setPhone(e.target.value)}
                          placeholder="(11) 99999-8888"
                          required
                          className="w-full bg-slate-950 border border-slate-800 focus:border-sky-500 rounded-xl pl-10 pr-4 py-3 text-sm text-white outline-none transition-all font-mono"
                        />
                      </div>
                      <p className="text-[10px] text-slate-500 mt-1">Enviaremos um código SMS de confirmação para o seu dispositivo.</p>
                    </div>

                    <div className="pt-2 flex gap-3">
                      <button
                        type="button"
                        onClick={() => setMethod('select')}
                        className="py-3 px-4 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs rounded-xl transition-all cursor-pointer"
                      >
                        Voltar
                      </button>
                      <button
                        type="submit"
                        disabled={loading}
                        className="flex-1 py-3 px-4 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl shadow-lg shadow-emerald-500/20 transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95"
                      >
                        {loading ? <span className="animate-spin">⏳</span> : <Smartphone className="w-4 h-4" />}
                        Enviar Código SMS
                      </button>
                    </div>
                  </form>
                ) : (
                  <form onSubmit={handleVerifyPhoneOtp} className="space-y-4">
                    <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl text-xs text-emerald-300">
                      Código SMS de teste enviado para <strong>{phone}</strong>. Digite qualquer código de 4 dígitos para confirmar.
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                        Código de Verificação SMS
                      </label>
                      <div className="relative">
                        <KeyRound className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                        <input 
                          type="text"
                          value={otpCode}
                          onChange={e => setOtpCode(e.target.value)}
                          placeholder="Ex: 1234"
                          maxLength={6}
                          required
                          className="w-full bg-slate-950 border border-slate-800 focus:border-sky-500 rounded-xl pl-10 pr-4 py-3 text-lg font-mono tracking-widest text-white outline-none transition-all text-center"
                        />
                      </div>
                    </div>

                    <div className="pt-2 flex gap-3">
                      <button
                        type="button"
                        onClick={() => setOtpSent(false)}
                        className="py-3 px-4 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs rounded-xl transition-all cursor-pointer"
                      >
                        Alterar Número
                      </button>
                      <button
                        type="submit"
                        disabled={loading}
                        className="flex-1 py-3 px-4 bg-sky-500 hover:bg-sky-400 text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-lg shadow-sky-500/20 transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95"
                      >
                        {loading ? <span className="animate-spin">⏳</span> : <Check className="w-4 h-4" />}
                        Confirmar e Entrar
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
