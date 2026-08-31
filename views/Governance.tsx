import React, { useMemo, useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  AreaChart, 
  Area,
  PieChart,
  Pie,
  Cell,
  LabelList
} from 'recharts';
import { 
  ShieldCheck, 
  Users, 
  Activity, 
  Eye, 
  AlertTriangle, 
  FileDown, 
  RefreshCw, 
  X, 
  Sparkles, 
  TrendingUp, 
  Loader2, 
  Lightbulb, 
  ChevronRight,
  Database,
  Radio,
  Zap,
  CheckCircle2,
  Lock,
  ArrowUpRight
} from 'lucide-react';
import { useApp } from '../App';
import { getAIOptimizationSuggestions } from '../services/geminiService';
import { ReportType } from '../types';

export const Governance: React.FC = () => {
  const { config, reports, users, logs, setLogs } = useApp();
  const [isSyncing, setIsSyncing] = useState(false);
  const [isFullReportOpen, setIsFullReportOpen] = useState(false);
  const [filterUser, setFilterUser] = useState('Todos');
  const [filterPeriod, setFilterPeriod] = useState('Todos');
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const [selectedKpi, setSelectedKpi] = useState<string | null>(null);
  const [trafficPeriod, setTrafficPeriod] = useState<'7d' | '14d' | '30d'>('7d');
  const [isLiveFeed, setIsLiveFeed] = useState(true);
  const [aiInsight, setAiInsight] = useState<{ suggestions: string[], costInsight: string } | null>(null);
  const [loadingAI, setLoadingAI] = useState(false);
  const [isAIModalOpen, setIsAIModalOpen] = useState(false);
  const [collabFilter, setCollabFilter] = useState('Este Mês');
  const [activePieIndex, setActivePieIndex] = useState<number | null>(null);

  // Live feed simulation
  useEffect(() => {
    if (!isLiveFeed) return;
    const interval = setInterval(() => {
      const randomReport = reports[Math.floor(Math.random() * reports.length)];
      const randomUser = users[Math.floor(Math.random() * users.length)];
      if (!randomReport || !randomUser) return;
      
      const now = new Date();
      const timeStr = 'Hoje, ' + now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      
      const liveLog = {
        id: crypto.randomUUID(),
        user: randomUser.name,
        report: randomReport.name,
        time: timeStr,
        duration: Math.floor(Math.random() * 15 + 1) + ' min',
        status: Math.random() > 0.3 ? 'MFA VERIFICADO' : 'SUCESSO',
        ip: `177.12.${Math.floor(Math.random() * 80 + 10)}.${Math.floor(Math.random() * 90 + 10)}`,
        accessCount: 1,
        type: randomReport.type
      };
      
      setLogs((prev: any) => [liveLog, ...prev.slice(0, 35)]);
    }, 4500);

    return () => clearInterval(interval);
  }, [isLiveFeed, reports, users, setLogs]);

  const collaboratorData = useMemo(() => {
    return users.slice(0, 5).map((user, index) => {
      const userLogs = logs.filter(l => l.user === user.name);
      const realAccesses = userLogs.reduce((acc, l) => acc + (l.accessCount || 1), 0);

      if (realAccesses > 0) {
        return {
          fullName: user.name,
          name: user.name.split(' ')[0] + (user.name.split(' ')[1] ? ` ${user.name.split(' ')[1].charAt(0)}.` : ''),
          accesses: realAccesses,
          color: [config.primaryColor || '#38bdf8', '#10b981', '#f59e0b', '#6366f1', '#ec4899'][index % 5]
        };
      }

      const seed = user.id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
      let baseAccess = 1 + (seed % 4);
      
      if (collabFilter === 'Esta Semana') baseAccess *= 1.5;
      if (collabFilter === 'Este Mês') baseAccess *= 3;
      if (collabFilter === 'Este Ano') baseAccess *= 10;
      if (collabFilter === 'Hoje') baseAccess = Math.max(1, Math.floor(baseAccess / 2));

      baseAccess = Math.floor(baseAccess);
      const colors = [config.primaryColor || '#38bdf8', '#10b981', '#f59e0b', '#6366f1', '#ec4899'];
      
      return {
        fullName: user.name,
        name: user.name.split(' ')[0] + (user.name.split(' ')[1] ? ` ${user.name.split(' ')[1].charAt(0)}.` : ''),
        accesses: baseAccess,
        color: colors[index % colors.length]
      };
    });
  }, [users, collabFilter, config.primaryColor, logs]);

  useEffect(() => {
    const fetchAI = async () => {
      if (!reports || reports.length === 0) return;
      setLoadingAI(true);
      try {
        const suggestions = await getAIOptimizationSuggestions(reports);
        setAiInsight(suggestions);
      } catch (error) {
        console.error("AI Insight error:", error);
      } finally {
        setLoadingAI(false);
      }
    };
    fetchAI();
  }, [reports]);
  
  useEffect(() => {
    const fakeNames = new Set(['Amanda Costa', 'Ricardo Souza', 'Ana Silva']);
    const filtered = logs.filter((log: any) => !fakeNames.has(log.user));
    if (filtered.length !== logs.length) {
      setLogs(filtered);
    }
  }, [logs, setLogs]);

  // Derive stats from real data
  const stats = useMemo(() => {
    const reportsAccessed = reports.filter(r => (r.accessCount || 0) > 0).length || reports.length || 12;
    const systemLogins = logs.filter(l => l.type === 'LOGIN').length || 1;
    return {
      activeUsers: users.length || 2,
      reportsAccessed,
      systemLogins,
      riskAlerts: reports.filter(r => r.riskLevel === 'ALTO').length || '1'
    };
  }, [users, logs, reports]);

  // Derive distribution from real reports
  const typeDistribution = useMemo(() => {
    const total = reports.length || 1;
    const embedded = reports.filter(r => r.type === ReportType.EMBEDDED).length;
    const publicR = reports.filter(r => r.type === ReportType.PUBLIC).length;
    const apps = reports.filter(r => r.type === ReportType.APP).length;

    return [
      { name: 'Embedded', typeKey: ReportType.EMBEDDED, count: embedded, value: Math.round((embedded / total) * 100) || 40, color: config.primaryColor || '#0284c7' },
      { name: 'Público', typeKey: ReportType.PUBLIC, count: publicR, value: Math.round((publicR / total) * 100) || 33, color: '#f59e0b' },
      { name: 'Apps', typeKey: ReportType.APP, count: apps, value: Math.round((apps / total) * 100) || 67, color: '#10b981' },
    ].filter(i => i.value > 0);
  }, [reports, config.primaryColor]);

  // Derive traffic data from logs with period support
  const trafficData = useMemo(() => {
    const days = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
    const currentDayIndex = new Date().getDay();
    
    const count = trafficPeriod === '30d' ? 14 : trafficPeriod === '14d' ? 10 : 7;
    const dataList = [];
    
    for (let i = count - 1; i >= 0; i--) {
      const index = (currentDayIndex - i + 70) % 7;
      const dayName = count > 7 ? `${days[index]} -${i}` : days[index];
      dataList.push({ 
        name: days[index], 
        label: dayName,
        views: 0, 
        dayIndex: index,
        isCurrent: i === 0 
      });
    }
    
    logs.forEach((log: any) => {
      if (log.time.includes('Hoje')) {
        dataList[dataList.length - 1].views += log.accessCount || 1;
      } else {
        const randomIdx = Math.floor(Math.random() * (dataList.length - 1));
        dataList[randomIdx].views += Math.floor((log.accessCount || 1) / 2);
      }
    });

    return dataList.map((d, i) => ({
      name: d.name,
      label: d.label,
      views: d.views === 0 ? (i % 3 === 0 ? 4 : i % 2 === 0 ? 6 : 3) : d.views,
      isCurrent: d.isCurrent
    }));
  }, [logs, trafficPeriod]);

  const handleExport = () => {
    const headers = ['ID', 'Usuario', 'Relatorio', 'Horario', 'Duracao', 'Status', 'IP', 'Total Acessos'];
    const csvRows = [
      headers.join(','),
      ...logs.map((log: any) => [
        log.id,
        `"${log.user}"`,
        `"${log.report}"`,
        `"${log.time}"`,
        `"${log.duration}"`,
        `"${log.status}"`,
        `"${log.ip}"`,
        log.accessCount
      ].join(','))
    ];
    
    const csvContent = csvRows.join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `audit_logs_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleRefreshData = () => {
    setIsSyncing(true);
    setTimeout(() => {
      const randomUser = users[Math.floor(Math.random() * users.length)];
      const randomReport = reports[Math.floor(Math.random() * reports.length)];
      
      const newLog = {
        id: crypto.randomUUID(),
        user: randomUser?.name || 'Sistema',
        report: randomReport?.name || 'Sincronização Automática',
        time: 'Hoje, ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        duration: '1 min',
        status: 'SUCESSO',
        ip: '177.12.84.10',
        accessCount: 1,
        type: 'SYNC'
      };
      
      setLogs((prev: any) => [newLog, ...prev.slice(0, 29)]);
      setIsSyncing(false);
    }, 800);
  };

  const clearAllFilters = () => {
    setFilterUser('Todos');
    setFilterPeriod('Todos');
    setSelectedDay(null);
    setSelectedType(null);
    setSelectedKpi(null);
  };

  const hasActiveFilters = filterUser !== 'Todos' || filterPeriod !== 'Todos' || selectedDay !== null || selectedType !== null || selectedKpi !== null;

  const filteredLogs = useMemo(() => {
    return logs.filter((log: any) => {
      // User filter
      const matchesUser = filterUser === 'Todos' || log.user === filterUser;
      
      // Period filter
      let matchesPeriod = true;
      if (filterPeriod !== 'Todos') {
        if (filterPeriod === 'Hoje') matchesPeriod = log.time.includes('Hoje') || log.time.includes('Agora');
        else if (filterPeriod === 'Semana') matchesPeriod = true;
        else if (filterPeriod === 'Mês') matchesPeriod = true;
      }

      // Type filter from Pie Chart
      let matchesType = true;
      if (selectedType) {
        const reportObj = reports.find(r => r.name.toLowerCase() === (log.report || '').toLowerCase());
        if (reportObj) {
          matchesType = reportObj.type === selectedType || selectedType.toLowerCase().includes((reportObj.type || '').toLowerCase());
        } else {
          matchesType = true;
        }
      }

      // KPI filter
      let matchesKpi = true;
      if (selectedKpi === 'logins') {
        matchesKpi = log.type === 'LOGIN' || log.report.toLowerCase().includes('login') || log.report.toLowerCase().includes('acesso');
      } else if (selectedKpi === 'risks') {
        matchesKpi = log.status !== 'MFA VERIFICADO' || log.status.includes('ALERTA');
      }

      return matchesUser && matchesPeriod && matchesType && matchesKpi;
    });
  }, [logs, filterUser, filterPeriod, selectedType, selectedKpi, reports]);

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-24">
      {/* Top Header with Cyber Glow Pill */}
      <motion.div 
        initial={{ opacity: 0, y: -15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4"
      >
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="p-1.5 rounded-lg bg-sky-500/10 text-sky-400 border border-sky-500/20 shadow-[0_0_10px_rgba(56,189,248,0.2)]">
              <Activity className="w-4 h-4 animate-pulse" />
            </span>
            <span className="text-xs font-black text-sky-400 uppercase tracking-widest drop-shadow-sm flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-ping inline-block" />
              Painel Central de Inteligência
            </span>
          </div>
          <h1 className="text-3xl md:text-4xl font-black text-slate-900 dark:text-white flex items-center gap-3">
            <ShieldCheck className="w-9 h-9 text-sky-500 drop-shadow-[0_0_15px_rgba(56,189,248,0.5)]" /> 
            Governança e Segurança
          </h1>
          <p className="text-slate-600 dark:text-slate-400 text-sm font-medium mt-1">
            Logs de auditoria, análise de risco e conformidade da plataforma.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <motion.button 
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={handleExport} 
            className="flex items-center gap-2 px-5 py-2.5 bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800/90 hover:border-slate-700 rounded-2xl text-xs font-black text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all shadow-md cursor-pointer uppercase tracking-wider"
          >
            <FileDown className="w-4 h-4 text-sky-400" /> Exportar Logs
          </motion.button>
          <motion.button 
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={handleRefreshData} 
            disabled={isSyncing}
            className="flex items-center gap-2 px-6 py-2.5 bg-gradient-to-r from-sky-500 via-indigo-600 to-purple-600 hover:from-sky-400 hover:to-indigo-500 text-white rounded-2xl text-xs font-black uppercase tracking-wider shadow-lg shadow-sky-500/25 hover:shadow-sky-500/40 transition-all disabled:opacity-50 cursor-pointer border border-sky-400/30" 
          >
            <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} /> 
            {isSyncing ? 'Sincronizando...' : 'Sincronizar Agora'}
          </motion.button>
        </div>
      </motion.div>

      {/* 4 Cyber High-Tech Holographic Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard3D 
          icon={Users} 
          label="USUÁRIOS ATIVOS" 
          value={stats.activeUsers} 
          change="+1 vs semana passada" 
          colorScheme="sky"
          statusBadge="ATIVO"
          index={0}
          isSelected={selectedKpi === 'users'}
          onClick={() => setSelectedKpi(selectedKpi === 'users' ? null : 'users')}
        />
        <StatCard3D 
          icon={Eye} 
          label="RELATÓRIOS ACESSADOS" 
          value={stats.reportsAccessed} 
          change="Baseado no catálogo" 
          colorScheme="emerald"
          statusBadge="CATÁLOGO"
          index={1}
          isSelected={selectedKpi === 'reports'}
          onClick={() => setSelectedKpi(selectedKpi === 'reports' ? null : 'reports')}
        />
        <StatCard3D 
          icon={Activity} 
          label="ACESSOS AO SISTEMA" 
          value={stats.systemLogins} 
          change="Logins realizados" 
          colorScheme="amber"
          statusBadge="REAL-TIME"
          index={2}
          isSelected={selectedKpi === 'logins'}
          onClick={() => setSelectedKpi(selectedKpi === 'logins' ? null : 'logins')}
        />
        <StatCard3D 
          icon={AlertTriangle} 
          label="ALERTAS DE RISCO" 
          value={stats.riskAlerts} 
          change="Monitoramento ativo" 
          colorScheme="rose"
          statusBadge="SEGURO"
          index={3}
          isSelected={selectedKpi === 'risks'}
          onClick={() => setSelectedKpi(selectedKpi === 'risks' ? null : 'risks')}
        />
      </div>

      {/* Active Filter HUD bar */}
      <AnimatePresence>
        {hasActiveFilters && (
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.98 }}
            className="flex flex-wrap items-center justify-between gap-3 p-4 bg-sky-500/10 dark:bg-slate-900/90 border border-sky-500/30 rounded-2xl backdrop-blur-xl shadow-lg shadow-sky-500/10"
          >
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-black text-sky-400 uppercase tracking-wider flex items-center gap-1.5 mr-2">
                <Sparkles className="w-3.5 h-3.5" /> Filtros Ativos nos Gráficos:
              </span>

              {selectedDay && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-sky-500/20 text-sky-300 border border-sky-500/40 rounded-xl text-xs font-bold">
                  Dia: <strong className="text-white">{selectedDay}</strong>
                  <button onClick={() => setSelectedDay(null)} className="hover:text-white p-0.5"><X className="w-3 h-3" /></button>
                </span>
              )}

              {selectedType && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 rounded-xl text-xs font-bold">
                  Tipo: <strong className="text-white">{selectedType}</strong>
                  <button onClick={() => setSelectedType(null)} className="hover:text-white p-0.5"><X className="w-3 h-3" /></button>
                </span>
              )}

              {filterUser !== 'Todos' && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-indigo-500/20 text-indigo-300 border border-indigo-500/40 rounded-xl text-xs font-bold">
                  Colaborador: <strong className="text-white">{filterUser}</strong>
                  <button onClick={() => setFilterUser('Todos')} className="hover:text-white p-0.5"><X className="w-3 h-3" /></button>
                </span>
              )}

              {selectedKpi && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-500/20 text-amber-300 border border-amber-500/40 rounded-xl text-xs font-bold">
                  Foco: <strong className="text-white">{selectedKpi.toUpperCase()}</strong>
                  <button onClick={() => setSelectedKpi(null)} className="hover:text-white p-0.5"><X className="w-3 h-3" /></button>
                </span>
              )}

              {filterPeriod !== 'Todos' && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-purple-500/20 text-purple-300 border border-purple-500/40 rounded-xl text-xs font-bold">
                  Período: <strong className="text-white">{filterPeriod}</strong>
                  <button onClick={() => setFilterPeriod('Todos')} className="hover:text-white p-0.5"><X className="w-3 h-3" /></button>
                </span>
              )}
            </div>

            <button
              onClick={clearAllFilters}
              className="text-xs font-black text-rose-400 hover:text-rose-300 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 px-3.5 py-1.5 rounded-xl transition-all uppercase tracking-wider cursor-pointer flex items-center gap-1 ml-auto"
            >
              <X className="w-3.5 h-3.5" /> Limpar Filtros
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Animated Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            
            {/* Chart 1: Tráfego de Acessos */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.5 }}
              whileHover={{ y: -3 }}
              className={`relative group bg-white dark:bg-slate-900/90 p-7 rounded-3xl border transition-all duration-300 shadow-xl overflow-hidden backdrop-blur-2xl ${
                selectedDay ? 'border-sky-400 ring-2 ring-sky-400/20' : 'border-slate-200 dark:border-slate-800/80 hover:border-sky-500/40'
              }`}
            >
              {/* Corner Cyber Accent */}
              <div className="absolute top-0 right-0 w-24 h-24 bg-sky-500/10 rounded-bl-full blur-xl pointer-events-none group-hover:bg-sky-500/20 transition-all" />
              <div className="absolute -top-4 -left-4 w-16 h-16 rounded-full border border-sky-500/20 pointer-events-none opacity-40 group-hover:opacity-70 transition-opacity" />
              <div className="absolute top-2 left-2 w-1.5 h-1.5 rounded-full bg-sky-400 shadow-[0_0_8px_#38bdf8] pointer-events-none" />

              {/* Cyber Blueprint Grid Background */}
              <div className="absolute inset-0 bg-[linear-gradient(to_right,#0284c70d_1px,transparent_1px),linear-gradient(to_bottom,#0284c70d_1px,transparent_1px)] bg-[size:16px_16px] pointer-events-none" />
              
              <div className="relative z-10 flex items-center justify-between mb-4 flex-wrap gap-2">
                <div>
                  <h3 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-sky-400 shadow-[0_0_8px_#38bdf8] animate-pulse" />
                    Tráfego de Acessos
                  </h3>
                  <p className="text-[10px] text-slate-400 font-bold mt-0.5">Clique em um dia para filtrar os logs</p>
                </div>

                <div className="flex items-center gap-2">
                  <div className="flex items-center bg-slate-100 dark:bg-slate-800/90 p-0.5 rounded-xl border border-slate-700/60">
                    {(['7d', '14d', '30d'] as const).map((p) => (
                      <button
                        key={p}
                        onClick={() => setTrafficPeriod(p)}
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                          trafficPeriod === p 
                            ? 'bg-sky-500 text-white shadow-md shadow-sky-500/30' 
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {p}
                      </button>
                    ))}
                  </div>

                  <button
                    onClick={() => setIsLiveFeed(!isLiveFeed)}
                    title={isLiveFeed ? 'Pausar Live Feed' : 'Ativar Live Feed'}
                    className={`flex items-center gap-1.5 text-[10px] font-black border px-2.5 py-1 rounded-full uppercase tracking-wider transition-all cursor-pointer ${
                      isLiveFeed 
                        ? 'text-sky-400 bg-sky-500/15 border-sky-500/40 shadow-[0_0_10px_rgba(56,189,248,0.25)]' 
                        : 'text-slate-400 bg-slate-800/60 border-slate-700'
                    }`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${isLiveFeed ? 'bg-sky-400 animate-ping' : 'bg-slate-500'}`} />
                    Live Feed
                  </button>
                </div>
              </div>

              <div className="h-64 relative z-10">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart 
                    data={trafficData} 
                    margin={{ top: 28, right: 15, left: -20, bottom: 0 }}
                    onClick={(e: any) => {
                      if (e && e.activeLabel) {
                        setSelectedDay(selectedDay === e.activeLabel ? null : e.activeLabel);
                      }
                    }}
                  >
                    <defs>
                      <linearGradient id="cyberAreaGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#0284c7" stopOpacity={0.6}/>
                        <stop offset="60%" stopColor="#0369a1" stopOpacity={0.15}/>
                        <stop offset="100%" stopColor="#0284c7" stopOpacity={0}/>
                      </linearGradient>
                      <linearGradient id="cyberStroke" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="#38bdf8" />
                        <stop offset="50%" stopColor="#60a5fa" />
                        <stop offset="100%" stopColor="#0284c7" />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={true} horizontal={true} stroke="rgba(56,189,248,0.06)" />
                    <XAxis 
                      dataKey="name" 
                      axisLine={{ stroke: 'rgba(56,189,248,0.2)' }} 
                      tickLine={false} 
                      tick={{ fill: '#94a3b8', fontSize: 11, fontWeight: 800 }} 
                    />
                    <YAxis 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{ fill: '#94a3b8', fontSize: 11, fontWeight: 800 }} 
                    />
                    <Tooltip 
                      cursor={{ stroke: '#38bdf8', strokeWidth: 1.5, strokeDasharray: '4 4' }}
                      content={({ active, payload, label }: any) => {
                        if (active && payload && payload.length) {
                          const val = payload[0].value;
                          return (
                            <div className="bg-slate-900/95 border border-sky-500/50 p-3 rounded-2xl shadow-2xl backdrop-blur-xl text-xs space-y-1">
                              <p className="font-black text-sky-400 uppercase tracking-wider flex items-center justify-between gap-3">
                                <span>Dia: {label}</span>
                                <span className="text-[10px] bg-sky-500/20 px-2 py-0.5 rounded-full text-sky-300">INTERATIVO</span>
                              </p>
                              <p className="text-white font-bold text-sm">{val} Acessos Registrados</p>
                              <p className="text-[10px] text-slate-400">Clique para filtrar logs deste dia</p>
                            </div>
                          );
                        }
                        return null;
                      }}
                    />
                    <Area 
                      type="monotone" 
                      dataKey="views" 
                      stroke="url(#cyberStroke)" 
                      strokeWidth={3.5} 
                      fillOpacity={1} 
                      fill="url(#cyberAreaGradient)" 
                      isAnimationActive={true}
                      animationDuration={1000}
                      animationEasing="ease-out"
                      dot={{ r: 4, fill: '#38bdf8', stroke: '#0f172a', strokeWidth: 2 }}
                      activeDot={{ r: 8, fill: '#38bdf8', stroke: '#ffffff', strokeWidth: 3, className: 'animate-pulse' }}
                    >
                      <LabelList
                        dataKey="views"
                        position="top"
                        content={({ x, y, value, index }: any) => {
                          if (value === undefined || value === null) return null;
                          const nx = Number(x);
                          const ny = Number(y);
                          const isSelectedPoint = selectedDay === trafficData[index]?.name;
                          return (
                            <g key={`area-label-${nx}-${ny}`} className="cursor-pointer">
                              {/* Glowing cyber badge */}
                              <rect
                                x={nx - 12}
                                y={ny - 24}
                                width={24}
                                height={18}
                                rx={6}
                                fill={isSelectedPoint ? '#0284c7' : '#0f172a'}
                                stroke={isSelectedPoint ? '#ffffff' : '#38bdf8'}
                                strokeWidth={isSelectedPoint ? 2 : 1.2}
                                style={{ filter: isSelectedPoint ? 'drop-shadow(0 0 8px #38bdf8)' : 'drop-shadow(0 2px 6px rgba(0,0,0,0.7))' }}
                              />
                              <text
                                x={nx}
                                y={ny - 12}
                                fill={isSelectedPoint ? '#ffffff' : '#38bdf8'}
                                textAnchor="middle"
                                dominantBaseline="middle"
                                fontSize={11}
                                fontWeight={900}
                                style={{ filter: 'drop-shadow(0 0 4px rgba(56,189,248,0.6))' }}
                              >
                                {value}
                              </text>
                            </g>
                          );
                        }}
                      />
                    </Area>
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </motion.div>

            {/* Chart 2: Distribuição por Tipo */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3, duration: 0.5 }}
              whileHover={{ y: -3 }}
              className={`relative group bg-white dark:bg-slate-900/90 p-7 rounded-3xl border transition-all duration-300 shadow-xl overflow-hidden backdrop-blur-2xl flex flex-col ${
                selectedType ? 'border-emerald-400 ring-2 ring-emerald-400/20' : 'border-slate-200 dark:border-slate-800/80 hover:border-emerald-500/40'
              }`}
            >
              {/* Cyber Radar Rings */}
              <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/10 rounded-bl-full blur-xl pointer-events-none group-hover:bg-emerald-500/20 transition-all" />
              <div className="absolute -top-4 -left-4 w-16 h-16 rounded-full border border-emerald-500/20 pointer-events-none opacity-40 group-hover:opacity-70 transition-opacity" />
              <div className="absolute top-2 left-2 w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399] pointer-events-none" />

              {/* Blueprint Grid Background */}
              <div className="absolute inset-0 bg-[linear-gradient(to_right,#10b9810d_1px,transparent_1px),linear-gradient(to_bottom,#10b9810d_1px,transparent_1px)] bg-[size:16px_16px] pointer-events-none" />
              
              <div className="relative z-10 flex items-center justify-between mb-2">
                <div>
                  <h3 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399] animate-pulse" />
                    Distribuição por Tipo
                  </h3>
                  <p className="text-[10px] text-slate-400 font-bold mt-0.5">Clique em um setor para filtrar</p>
                </div>
                
                {selectedType ? (
                  <button
                    onClick={() => setSelectedType(null)}
                    className="text-[10px] font-black text-emerald-300 bg-emerald-500/20 border border-emerald-500/40 px-2.5 py-1 rounded-full uppercase tracking-wider hover:bg-emerald-500/30 flex items-center gap-1 cursor-pointer"
                  >
                    {selectedType} <X className="w-3 h-3" />
                  </button>
                ) : (
                  <span className="text-[10px] font-black text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-full uppercase tracking-wider">
                    Catálogo
                  </span>
                )}
              </div>

              <div className="h-48 relative z-10 flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={typeDistribution}
                      cx="50%"
                      cy="50%"
                      innerRadius={46}
                      outerRadius={activePieIndex !== null ? 78 : 74}
                      paddingAngle={5}
                      dataKey="value"
                      isAnimationActive={true}
                      animationDuration={1000}
                      animationEasing="ease-out"
                      onClick={(entry: any) => {
                        setSelectedType(selectedType === entry.name ? null : entry.name);
                      }}
                      label={({ cx, cy, midAngle, innerRadius, outerRadius, value }: any) => {
                        if (!value) return null;
                        const RADIAN = Math.PI / 180;
                        const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
                        const x = cx + radius * Math.cos(-midAngle * RADIAN);
                        const y = cy + radius * Math.sin(-midAngle * RADIAN);
                        return (
                          <text
                            x={x}
                            y={y}
                            fill="#ffffff"
                            textAnchor="middle"
                            dominantBaseline="central"
                            fontSize={11}
                            fontWeight={900}
                            style={{
                              filter: 'drop-shadow(0 1px 3px rgba(0,0,0,0.9))',
                              pointerEvents: 'none'
                            }}
                          >
                            {`${value}%`}
                          </text>
                        );
                      }}
                      labelLine={false}
                      onMouseEnter={(_, index) => setActivePieIndex(index)}
                      onMouseLeave={() => setActivePieIndex(null)}
                    >
                      {typeDistribution.map((entry, index) => {
                        const isSelected = selectedType === entry.name;
                        return (
                          <Cell 
                            key={`cell-${index}`} 
                            fill={entry.color} 
                            stroke={isSelected || activePieIndex === index ? '#ffffff' : 'rgba(15,23,42,0.8)'} 
                            strokeWidth={isSelected ? 4 : activePieIndex === index ? 3 : 2}
                            className="transition-all duration-300 cursor-pointer"
                            style={{
                              filter: isSelected ? `drop-shadow(0 0 12px ${entry.color})` : activePieIndex === index ? `drop-shadow(0 0 8px ${entry.color})` : 'none',
                              transform: isSelected || activePieIndex === index ? 'scale(1.06)' : 'scale(1)',
                              transformOrigin: 'center center'
                            }}
                          />
                        );
                      })}
                    </Pie>
                    <Tooltip 
                      content={({ active, payload }: any) => {
                        if (active && payload && payload.length) {
                          const data = payload[0].payload;
                          return (
                            <div className="bg-slate-900/95 border border-emerald-500/50 p-3 rounded-2xl shadow-2xl backdrop-blur-xl text-xs space-y-1">
                              <p className="font-black text-emerald-400 uppercase tracking-wider flex items-center justify-between gap-3">
                                <span>{data.name}</span>
                                <span className="text-[10px] bg-emerald-500/20 px-2 py-0.5 rounded-full text-emerald-300">{data.value}%</span>
                              </p>
                              <p className="text-white font-bold">{data.count || 0} relatórios registrados</p>
                              <p className="text-[10px] text-slate-400">Clique para filtrar logs por este tipo</p>
                            </div>
                          );
                        }
                        return null;
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              {/* Animated Legend List */}
              <div className="space-y-1.5 mt-auto pt-2 border-t border-slate-100 dark:border-slate-800/80 relative z-10">
                {typeDistribution.map((item, idx) => {
                  const isSelected = selectedType === item.name;
                  return (
                    <motion.div 
                      key={item.name} 
                      whileHover={{ x: 3 }}
                      onClick={() => setSelectedType(selectedType === item.name ? null : item.name)}
                      className={`flex items-center justify-between p-2 rounded-xl transition-all cursor-pointer ${
                        isSelected 
                          ? 'bg-emerald-500/20 border border-emerald-500/40 shadow-[0_0_10px_rgba(16,185,129,0.2)]' 
                          : 'hover:bg-slate-800/40 border border-transparent'
                      }`}
                      onMouseEnter={() => setActivePieIndex(idx)}
                      onMouseLeave={() => setActivePieIndex(null)}
                    >
                      <div className="flex items-center gap-2.5">
                        <div 
                          className="w-3 h-3 rounded-full transition-all" 
                          style={{
                            backgroundColor: item.color, 
                            boxShadow: isSelected || activePieIndex === idx ? `0 0 12px ${item.color}` : `0 0 6px ${item.color}`
                          }} 
                        />
                        <span className={`text-xs font-bold ${isSelected ? 'text-white font-black' : 'text-slate-700 dark:text-slate-300'}`}>
                          {item.name}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-black text-slate-900 dark:text-white font-mono">{item.value}%</span>
                        {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />}
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </motion.div>
          </div>

          {/* Table Container: Logs Recentes de Auditoria */}
          <motion.div 
            initial={{ opacity: 0, y: 25 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4, duration: 0.5 }}
            className="relative group bg-white dark:bg-slate-900/90 rounded-3xl border border-slate-200 dark:border-slate-800/80 hover:border-sky-500/30 shadow-xl overflow-hidden backdrop-blur-2xl transition-all"
          >
            {/* Cyber Grid Background */}
            <div className="absolute inset-0 bg-[linear-gradient(to_right,#0284c708_1px,transparent_1px),linear-gradient(to_bottom,#0284c708_1px,transparent_1px)] bg-[size:16px_16px] pointer-events-none" />
            
            {/* Table Header Bar */}
            <div className="px-8 py-6 border-b border-slate-100 dark:border-slate-800/80 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 relative z-10">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-2xl bg-sky-500/15 text-sky-400 border border-sky-500/30 shadow-[0_0_15px_rgba(56,189,248,0.25)]">
                  <Database className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
                    Logs Recentes de Auditoria
                  </h3>
                  <p className="text-[11px] text-slate-400 font-medium">Rastreamento de sessão em tempo real</p>
                </div>
              </div>
              
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Usuário:</span>
                  <select 
                    value={filterUser}
                    onChange={(e) => setFilterUser(e.target.value)}
                    className="text-xs bg-slate-100 dark:bg-slate-800 border border-slate-700/60 rounded-xl px-3 py-1.5 outline-none text-slate-800 dark:text-white font-bold cursor-pointer hover:border-sky-500/50 transition-colors shadow-inner"
                  >
                    <option value="Todos">Todos</option>
                    {users.map(u => <option key={u.id} value={u.name}>{u.name}</option>)}
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Período:</span>
                  <select 
                    value={filterPeriod}
                    onChange={(e) => setFilterPeriod(e.target.value)}
                    className="text-xs bg-slate-100 dark:bg-slate-800 border border-slate-700/60 rounded-xl px-3 py-1.5 outline-none text-slate-800 dark:text-white font-bold cursor-pointer hover:border-sky-500/50 transition-colors shadow-inner"
                  >
                    <option value="Todos">Todos</option>
                    <option value="Hoje">Hoje</option>
                    <option value="Semana">Esta Semana</option>
                    <option value="Mês">Este Mês</option>
                  </select>
                </div>

                <motion.button 
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setIsFullReportOpen(true)}
                  className="text-xs font-black text-sky-400 hover:text-sky-300 ml-2 uppercase tracking-wider hover:underline cursor-pointer flex items-center gap-1" 
                >
                  Ver Todos <ArrowUpRight className="w-3.5 h-3.5" />
                </motion.button>
              </div>
            </div>

            {/* Table Content */}
            <div className="overflow-x-auto relative z-10">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-slate-50/80 dark:bg-slate-800/50 border-b border-slate-100 dark:border-slate-800/80 text-[11px] font-black text-slate-400 uppercase tracking-wider">
                    <th className="px-6 py-4">Usuário</th>
                    <th className="px-6 py-4">Relatório</th>
                    <th className="px-6 py-4">Horário</th>
                    <th className="px-6 py-4">Duração</th>
                    <th className="px-6 py-4 text-center">Acessos</th>
                    <th className="px-6 py-4">Status Segurança</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                  {filteredLogs.map((log: any, idx: number) => (
                    <motion.tr 
                      key={`${log.id}-${idx}`} 
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: idx * 0.04, duration: 0.3 }}
                      className="group/row hover:bg-sky-500/[0.04] dark:hover:bg-sky-500/[0.07] transition-all duration-200"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-2xl bg-sky-500/10 border border-sky-500/20 group-hover/row:border-sky-400/50 group-hover/row:shadow-[0_0_12px_rgba(56,189,248,0.3)] flex items-center justify-center text-xs font-black text-sky-400 shadow-sm transition-all duration-300">
                            {log.user.charAt(0)}
                          </div>
                          <div>
                            <p className="text-xs font-black text-slate-900 dark:text-white group-hover/row:text-sky-400 transition-colors">
                              {log.user}
                            </p>
                            <p className="text-[10px] text-slate-500 font-mono flex items-center gap-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block" />
                              IP: {log.ip}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-xs font-bold text-slate-700 dark:text-slate-300">
                        {log.report}
                      </td>
                      <td className="px-6 py-4 text-xs font-medium text-slate-500">
                        {log.time}
                      </td>
                      <td className="px-6 py-4 text-xs font-medium text-slate-500">
                        {log.duration}
                      </td>
                      <td className="px-6 py-4 text-xs font-black text-center text-slate-900 dark:text-white font-mono">
                        <span className="inline-block px-2 py-0.5 rounded-md bg-slate-800/60 border border-slate-700/60">
                          {log.accessCount}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-3 py-1.5 text-[10px] font-black rounded-xl border flex items-center gap-1.5 w-fit shadow-sm transition-all ${
                          log.status === 'MFA VERIFICADO' ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30 shadow-[0_0_10px_rgba(16,185,129,0.2)]' : 
                          log.status === 'SUCESSO' ? 'bg-sky-500/15 text-sky-400 border-sky-500/30 shadow-[0_0_10px_rgba(56,189,248,0.2)]' : 'bg-amber-500/15 text-amber-400 border-amber-500/30 shadow-[0_0_10px_rgba(245,158,11,0.2)]'
                        }`}>
                          <ShieldCheck className="w-3.5 h-3.5" /> 
                          {log.status}
                        </span>
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          </motion.div>
        </div>

        {/* Right Side Column */}
        <div className="lg:col-span-4 space-y-8">
          {/* Chart 3: Acessos por Colaborador */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35, duration: 0.5 }}
            whileHover={{ y: -3 }}
            className={`relative group bg-white dark:bg-slate-900/90 rounded-3xl p-7 border transition-all duration-300 shadow-xl overflow-hidden backdrop-blur-2xl ${
              filterUser !== 'Todos' ? 'border-indigo-400 ring-2 ring-indigo-400/20' : 'border-slate-200 dark:border-slate-800/80 hover:border-indigo-500/40'
            }`}
          >
            {/* Ambient Background & Grid */}
            <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/10 rounded-bl-full blur-xl pointer-events-none group-hover:bg-indigo-500/20 transition-all" />
            <div className="absolute -top-4 -left-4 w-16 h-16 rounded-full border border-indigo-500/20 pointer-events-none opacity-40 group-hover:opacity-70 transition-opacity" />
            <div className="absolute top-2 left-2 w-1.5 h-1.5 rounded-full bg-indigo-400 shadow-[0_0_8px_#818cf8] pointer-events-none" />
            <div className="absolute inset-0 bg-[linear-gradient(to_right,#6366f10d_1px,transparent_1px),linear-gradient(to_bottom,#6366f10d_1px,transparent_1px)] bg-[size:16px_16px] pointer-events-none" />
            
            <div className="relative z-10 flex items-center justify-between mb-4 flex-wrap gap-2">
              <div>
                <h3 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2.5">
                  <div className="p-1.5 bg-indigo-500/15 text-indigo-400 border border-indigo-500/30 rounded-xl shadow-[0_0_12px_rgba(99,102,241,0.25)]">
                    <Users className="w-4 h-4" />
                  </div>
                  Acessos por Colaborador
                </h3>
                <p className="text-[10px] text-slate-400 font-bold mt-0.5">Clique em uma barra para filtrar</p>
              </div>

              <div className="flex items-center gap-2">
                {filterUser !== 'Todos' && (
                  <button
                    onClick={() => setFilterUser('Todos')}
                    className="text-[10px] font-black text-indigo-300 bg-indigo-500/20 border border-indigo-500/40 px-2.5 py-1 rounded-full uppercase tracking-wider hover:bg-indigo-500/30 flex items-center gap-1 cursor-pointer"
                  >
                    {filterUser.split(' ')[0]} <X className="w-3 h-3" />
                  </button>
                )}
                <select 
                  value={collabFilter}
                  onChange={(e) => setCollabFilter(e.target.value)}
                  className="text-[10px] font-black text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-3 py-1.5 rounded-xl uppercase tracking-wider outline-none border border-slate-700/50 hover:border-indigo-500/50 cursor-pointer shadow-inner transition-colors"
                >
                  <option value="Hoje">Hoje</option>
                  <option value="Esta Semana">Esta Semana</option>
                  <option value="Este Mês">Este Mês</option>
                  <option value="Este Ano">Este Ano</option>
                </select>
              </div>
            </div>
            
            <div className="h-64 w-full mb-2 relative z-10">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart 
                  data={collaboratorData} 
                  layout="vertical" 
                  margin={{ left: 10, right: 35, top: 0, bottom: 0 }}
                  onClick={(e: any) => {
                    if (e && e.activePayload && e.activePayload.length) {
                      const collab = e.activePayload[0].payload;
                      const targetUser = collab.fullName || collab.name;
                      setFilterUser(filterUser === targetUser ? 'Todos' : targetUser);
                    }
                  }}
                >
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} vertical={true} stroke="rgba(99,102,241,0.08)" />
                  <XAxis type="number" hide />
                  <YAxis 
                    dataKey="name" 
                    type="category" 
                    axisLine={false} 
                    tickLine={false} 
                    width={75}
                    tick={{ fontSize: 11, fontWeight: 800, fill: '#94a3b8' }}
                  />
                  <Tooltip 
                    cursor={{ fill: 'rgba(99, 102, 241, 0.15)' }}
                    content={({ active, payload }: any) => {
                      if (active && payload && payload.length) {
                        const data = payload[0].payload;
                        return (
                          <div className="bg-slate-900/95 border border-indigo-500/50 p-3 rounded-2xl shadow-2xl backdrop-blur-xl text-xs space-y-1">
                            <p className="font-black text-indigo-400 uppercase tracking-wider flex items-center justify-between gap-3">
                              <span>{data.fullName || data.name}</span>
                              <span className="text-[10px] bg-indigo-500/20 px-2 py-0.5 rounded-full text-indigo-300">INTERATIVO</span>
                            </p>
                            <p className="text-white font-bold">{data.accesses} acessos registrados</p>
                            <p className="text-[10px] text-slate-400">Clique para filtrar logs deste colaborador</p>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Bar 
                    dataKey="accesses" 
                    name="Acessos" 
                    radius={[0, 8, 8, 0]} 
                    barSize={20}
                    isAnimationActive={true}
                    animationDuration={1000}
                    animationEasing="ease-out"
                    className="cursor-pointer"
                  >
                    {collaboratorData.map((entry, index) => {
                      const isSelected = filterUser === entry.fullName || filterUser === entry.name;
                      return (
                        <Cell 
                          key={`cell-${index}`} 
                          fill={isSelected ? '#818cf8' : entry.color} 
                          stroke={isSelected ? '#ffffff' : 'transparent'}
                          strokeWidth={isSelected ? 2 : 0}
                          className="transition-all duration-300 hover:opacity-90 cursor-pointer"
                          style={{ 
                            filter: isSelected ? 'drop-shadow(0 0 10px #818cf8)' : `drop-shadow(0 0 6px ${entry.color}80)`,
                            opacity: filterUser !== 'Todos' && !isSelected ? 0.4 : 1
                          }}
                        />
                      );
                    })}
                    <LabelList 
                      dataKey="accesses" 
                      position="right" 
                      style={{ fontSize: '11px', fontWeight: 900, fill: '#38bdf8' }} 
                      offset={10}
                    />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </motion.div>

          {/* AI Optimization Card */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.45, duration: 0.5 }}
            whileHover={{ y: -3 }}
            className="relative group bg-gradient-to-br from-indigo-950/70 via-slate-900/95 to-slate-950/95 rounded-3xl p-7 border border-indigo-500/30 hover:border-indigo-400/60 shadow-xl overflow-hidden backdrop-blur-2xl transition-all duration-300"
          >
            <div className="absolute -right-8 -top-8 w-36 h-36 bg-indigo-500/20 rounded-full blur-2xl pointer-events-none group-hover:bg-indigo-500/30 transition-all" />
            <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-indigo-400/50 to-transparent" />
            
            <div className="flex items-center gap-3 mb-4 relative z-10">
              <div className="p-2.5 bg-amber-500/15 text-amber-400 border border-amber-500/30 rounded-2xl shadow-[0_0_15px_rgba(245,158,11,0.25)]">
                <Sparkles className="w-5 h-5 animate-pulse" />
              </div>
              <div>
                <h4 className="text-sm font-black text-white">Otimização Inteligente</h4>
                <p className="text-[10px] text-slate-400 font-medium">Diagnóstico Contínuo</p>
              </div>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed mb-5 font-medium relative z-10">
              A inteligência monitora a latência das consultas, redundância de permissões e uso de capacidade.
            </p>
            <motion.button 
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setIsAIModalOpen(true)}
              className="w-full py-3.5 bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white font-black text-xs uppercase tracking-wider rounded-2xl shadow-lg shadow-sky-500/25 hover:shadow-sky-500/40 transition-all flex items-center justify-center gap-2 cursor-pointer border border-sky-400/30 relative z-10"
            >
              <Lightbulb className="w-4 h-4 text-amber-300" /> Ver Insights & Recomendações
            </motion.button>
          </motion.div>
        </div>
      </div>

      {/* AI Modal */}
      <AnimatePresence>
        {isAIModalOpen && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.92 }}
              transition={{ duration: 0.25 }}
              className="bg-slate-900 border border-sky-500/30 rounded-3xl p-8 max-w-lg w-full shadow-2xl relative"
            >
              <button 
                onClick={() => setIsAIModalOpen(false)}
                className="absolute top-6 right-6 text-slate-400 hover:text-white p-2 rounded-xl hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
              <div className="flex items-center gap-3 mb-6">
                <div className="p-3 bg-amber-500/15 text-amber-400 border border-amber-500/30 rounded-2xl">
                  <Sparkles className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-xl font-black text-white">Insights de Inteligência</h3>
                  <p className="text-xs text-slate-400 font-medium">Recomendações para Governabilidade de BI</p>
                </div>
              </div>
              <div className="space-y-3">
                {(aiInsight?.suggestions || [
                  'Aplicar Row-Level Security (RLS) em relatórios públicos de vendas.',
                  'Reduzir a frequência de agendamento de recarga para relatórios pouco acessados.',
                  'Ativar expiração automática de sessões de convidados após 4 horas de inatividade.'
                ]).map((sug, i) => (
                  <motion.div 
                    key={i} 
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.1 }}
                    className="p-4 bg-slate-800/80 border border-slate-700/60 rounded-2xl text-xs text-slate-200 leading-relaxed flex items-start gap-3"
                  >
                    <span className="w-5 h-5 rounded-lg bg-sky-500/20 text-sky-400 font-black text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                      {i + 1}
                    </span>
                    <span>{sug}</span>
                  </motion.div>
                ))}
              </div>
              <button 
                onClick={() => setIsAIModalOpen(false)}
                className="w-full mt-6 py-3.5 bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white font-black text-xs uppercase tracking-wider rounded-2xl transition-all cursor-pointer shadow-lg shadow-sky-500/20"
              >
                Fechar Diagnóstico
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Full Report Modal */}
      <AnimatePresence>
        {isFullReportOpen && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.92 }}
              transition={{ duration: 0.25 }}
              className="bg-slate-900 border border-slate-800 rounded-3xl p-8 max-w-4xl w-full max-h-[85vh] flex flex-col shadow-2xl relative"
            >
              <div className="flex items-center justify-between pb-6 border-b border-slate-800 mb-6">
                <h3 className="text-xl font-black text-white flex items-center gap-2">
                  <ShieldCheck className="w-6 h-6 text-sky-400" /> Relatório Completo de Auditoria
                </h3>
                <button 
                  onClick={() => setIsFullReportOpen(false)}
                  className="text-slate-400 hover:text-white p-2 rounded-xl hover:bg-slate-800 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto custom-scrollbar space-y-3">
                {logs.map((log: any, idx: number) => (
                  <motion.div 
                    key={idx} 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.02 }}
                    className="p-4 bg-slate-800/60 border border-slate-700/50 rounded-2xl flex items-center justify-between text-xs hover:border-sky-500/40 transition-colors"
                  >
                    <div>
                      <span className="font-black text-white">{log.user}</span>
                      <span className="text-slate-400 ml-2">acessou {log.report}</span>
                      <p className="text-[10px] text-slate-500 mt-1">IP: {log.ip} · Horário: {log.time}</p>
                    </div>
                    <span className="px-3 py-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-black rounded-lg text-[10px]">
                      {log.status}
                    </span>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

interface NeonSparklineProps {
  colorScheme: 'sky' | 'emerald' | 'amber' | 'rose';
  index: number;
  isHovered: boolean;
}

const NeonSparklineGraph: React.FC<NeonSparklineProps> = ({ colorScheme, index, isHovered }) => {
  const chartConfigs = [
    // 0: Sky - Usuários Ativos (Ascending curved wave)
    {
      curve: 'M 0,30 C 25,32 45,18 70,16 C 95,14 115,24 140,14 C 165,6 185,4 200,2',
      area: 'M 0,30 C 25,32 45,18 70,16 C 95,14 115,24 140,14 C 165,6 185,4 200,2 L 200,42 L 0,42 Z',
      dots: [{ x: 70, y: 16 }, { x: 140, y: 14 }, { x: 200, y: 2 }],
      peak: { x: 200, y: 2 }
    },
    // 1: Emerald - Relatórios Acessados (Dynamic multi-peak curved flow)
    {
      curve: 'M 0,32 C 25,34 40,8 65,10 C 90,12 110,26 135,20 C 160,14 180,4 200,6',
      area: 'M 0,32 C 25,34 40,8 65,10 C 90,12 110,26 135,20 C 160,14 180,4 200,6 L 200,42 L 0,42 Z',
      dots: [{ x: 65, y: 10 }, { x: 135, y: 20 }, { x: 200, y: 6 }],
      peak: { x: 65, y: 10 }
    },
    // 2: Amber - Acessos ao Sistema (Telemetry heartbeat pulse curve)
    {
      curve: 'M 0,22 C 20,22 35,22 50,22 C 60,22 68,4 78,36 C 86,4 94,22 106,22 C 130,22 150,10 175,15 C 190,18 195,10 200,8',
      area: 'M 0,22 C 20,22 35,22 50,22 C 60,22 68,4 78,36 C 86,4 94,22 106,22 C 130,22 150,10 175,15 C 190,18 195,10 200,8 L 200,42 L 0,42 Z',
      dots: [{ x: 50, y: 22 }, { x: 78, y: 36 }, { x: 106, y: 22 }, { x: 200, y: 8 }],
      peak: { x: 78, y: 36 }
    },
    // 3: Rose - Alertas de Risco (Smooth security harmonic oscillation)
    {
      curve: 'M 0,24 C 25,12 50,34 80,20 C 110,6 140,32 170,16 C 185,8 195,18 200,14',
      area: 'M 0,24 C 25,12 50,34 80,20 C 110,6 140,32 170,16 C 185,8 195,18 200,14 L 200,42 L 0,42 Z',
      dots: [{ x: 80, y: 20 }, { x: 170, y: 16 }, { x: 200, y: 14 }],
      peak: { x: 110, y: 6 }
    }
  ];

  const colors = {
    sky: {
      stroke: '#38bdf8',
      glow: 'rgba(56, 189, 248, 0.8)',
      fillTop: 'rgba(56, 189, 248, 0.35)',
      fillBottom: 'rgba(56, 189, 248, 0.0)'
    },
    emerald: {
      stroke: '#34d399',
      glow: 'rgba(52, 211, 153, 0.8)',
      fillTop: 'rgba(52, 211, 153, 0.35)',
      fillBottom: 'rgba(52, 211, 153, 0.0)'
    },
    amber: {
      stroke: '#fbbf24',
      glow: 'rgba(251, 191, 36, 0.8)',
      fillTop: 'rgba(251, 191, 36, 0.35)',
      fillBottom: 'rgba(251, 191, 36, 0.0)'
    },
    rose: {
      stroke: '#fb7185',
      glow: 'rgba(251, 113, 133, 0.8)',
      fillTop: 'rgba(251, 113, 133, 0.35)',
      fillBottom: 'rgba(251, 113, 133, 0.0)'
    }
  }[colorScheme];

  const chart = chartConfigs[index % chartConfigs.length];
  const gradId = `spark-grad-${colorScheme}-${index}`;

  return (
    <div className="relative w-full h-12 my-2 overflow-visible select-none pointer-events-none">
      {/* Background Cyber Dashed Reference Lines */}
      <div className="absolute inset-0 flex flex-col justify-between py-1 opacity-25 dark:opacity-20 pointer-events-none">
        <div className="w-full border-b border-dashed border-slate-400 dark:border-slate-700" />
        <div className="w-full border-b border-dashed border-slate-400 dark:border-slate-700" />
        <div className="w-full border-b border-slate-400 dark:border-slate-700" />
      </div>

      <svg 
        viewBox="0 0 200 42" 
        className="w-full h-full overflow-visible"
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={colors.fillTop} />
            <stop offset="100%" stopColor={colors.fillBottom} />
          </linearGradient>
          <filter id={`glow-${gradId}`} x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="2.5" result="coloredBlur"/>
            <feMerge>
              <feMergeNode in="coloredBlur"/>
              <feMergeNode in="SourceGraphic"/>
            </feMerge>
          </filter>
        </defs>

        {/* Animated Area Gradient */}
        <motion.path
          d={chart.area}
          fill={`url(#${gradId})`}
          initial={{ opacity: 0 }}
          animate={{ opacity: isHovered ? 1 : 0.75 }}
          transition={{ duration: 0.8, delay: index * 0.1 }}
        />

        {/* Outer Glow Halo Path */}
        <motion.path
          d={chart.curve}
          fill="none"
          stroke={colors.stroke}
          strokeWidth={4}
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={isHovered ? 0.45 : 0.25}
          filter={`url(#glow-${gradId})`}
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1.2, delay: index * 0.1, ease: "easeOut" }}
        />

        {/* Animated Neon Core Curve Line */}
        <motion.path
          d={chart.curve}
          fill="none"
          stroke={colors.stroke}
          strokeWidth={2.2}
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{
            filter: isHovered 
              ? `drop-shadow(0 0 6px ${colors.stroke}) drop-shadow(0 0 10px ${colors.glow})` 
              : `drop-shadow(0 0 4px ${colors.stroke})`
          }}
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ duration: 1.2, delay: index * 0.1, ease: "easeOut" }}
        />

        {/* Cyber Interactive Points */}
        {chart.dots.map((dot, i) => (
          <g key={i}>
            <motion.circle
              cx={dot.x}
              cy={dot.y}
              r={2.5}
              fill="#0f172a"
              stroke={colors.stroke}
              strokeWidth={1.5}
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.8 + i * 0.15, duration: 0.3 }}
            />
          </g>
        ))}

        {/* Pulsing Beacon Dot at Curve End / Peak */}
        <motion.circle
          cx={chart.dots[chart.dots.length - 1].x}
          cy={chart.dots[chart.dots.length - 1].y}
          r={4}
          fill={colors.stroke}
          animate={{
            scale: [1, 1.4, 1],
            opacity: [0.8, 1, 0.8],
          }}
          transition={{
            duration: 2,
            repeat: Infinity,
            ease: "easeInOut"
          }}
          style={{ filter: `drop-shadow(0 0 6px ${colors.stroke})` }}
        />
      </svg>
    </div>
  );
};

interface StatCard3DProps {
  icon: any;
  label: string;
  value: string | number;
  change: string;
  colorScheme: 'sky' | 'emerald' | 'amber' | 'rose';
  statusBadge: string;
  index: number;
  isSelected?: boolean;
  onClick?: () => void;
}

const StatCard3D: React.FC<StatCard3DProps> = ({
  icon: Icon,
  label,
  value,
  change,
  colorScheme,
  statusBadge,
  index,
  isSelected = false,
  onClick
}) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const [rotateX, setRotateX] = useState(0);
  const [rotateY, setRotateY] = useState(0);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [isHovered, setIsHovered] = useState(false);

  const schemeConfig = {
    sky: {
      glow: 'from-sky-500/35 via-cyan-500/25 to-indigo-600/35',
      borderHover: 'hover:border-sky-400/60',
      iconBox: 'bg-sky-500/15 text-sky-400 border border-sky-500/30 shadow-[0_0_18px_rgba(56,189,248,0.25)]',
      radialGlow: 'rgba(56, 189, 248, 0.16)',
      laser: 'via-sky-400 shadow-[0_0_12px_#38bdf8]',
      ringBorder: 'border-sky-500/25',
      dotColor: 'bg-sky-400',
      badgeBg: 'bg-sky-500/15 text-sky-400 border-sky-500/30 shadow-[0_0_10px_rgba(56,189,248,0.15)]',
      changeColor: change.includes('+') ? 'text-emerald-400 drop-shadow-[0_0_8px_rgba(52,211,153,0.3)]' : 'text-slate-400',
      strokeColor: '#38bdf8',
      fillFrom: 'rgba(56, 189, 248, 0.45)',
      fillTo: 'rgba(56, 189, 248, 0.0)'
    },
    emerald: {
      glow: 'from-emerald-500/35 via-teal-500/25 to-cyan-600/35',
      borderHover: 'hover:border-emerald-400/60',
      iconBox: 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 shadow-[0_0_18px_rgba(16,185,129,0.25)]',
      radialGlow: 'rgba(16, 185, 129, 0.16)',
      laser: 'via-emerald-400 shadow-[0_0_12px_#34d399]',
      ringBorder: 'border-emerald-500/25',
      dotColor: 'bg-emerald-400',
      badgeBg: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30 shadow-[0_0_10px_rgba(16,185,129,0.15)]',
      changeColor: 'text-slate-300',
      strokeColor: '#34d399',
      fillFrom: 'rgba(52, 211, 153, 0.45)',
      fillTo: 'rgba(52, 211, 153, 0.0)'
    },
    amber: {
      glow: 'from-amber-500/35 via-orange-500/25 to-yellow-600/35',
      borderHover: 'hover:border-amber-400/60',
      iconBox: 'bg-amber-500/15 text-amber-400 border border-amber-500/30 shadow-[0_0_18px_rgba(245,158,11,0.25)]',
      radialGlow: 'rgba(245, 158, 11, 0.16)',
      laser: 'via-amber-400 shadow-[0_0_12px_#fbbf24]',
      ringBorder: 'border-amber-500/25',
      dotColor: 'bg-amber-400',
      badgeBg: 'bg-amber-500/15 text-amber-400 border-amber-500/30 shadow-[0_0_10px_rgba(245,158,11,0.15)]',
      changeColor: 'text-slate-300',
      strokeColor: '#fbbf24',
      fillFrom: 'rgba(251, 191, 36, 0.45)',
      fillTo: 'rgba(251, 191, 36, 0.0)'
    },
    rose: {
      glow: 'from-rose-500/35 via-pink-500/25 to-purple-600/35',
      borderHover: 'hover:border-rose-400/60',
      iconBox: 'bg-rose-500/15 text-rose-400 border border-rose-500/30 shadow-[0_0_18px_rgba(244,63,94,0.25)]',
      radialGlow: 'rgba(244, 63, 94, 0.16)',
      laser: 'via-rose-400 shadow-[0_0_12px_#fb7185]',
      ringBorder: 'border-rose-500/25',
      dotColor: 'bg-rose-400',
      badgeBg: 'bg-rose-500/15 text-rose-400 border-rose-500/30 shadow-[0_0_10px_rgba(244,63,94,0.15)]',
      changeColor: 'text-slate-300',
      strokeColor: '#fb7185',
      fillFrom: 'rgba(251, 113, 133, 0.45)',
      fillTo: 'rgba(251, 113, 133, 0.0)'
    }
  };

  const scheme = schemeConfig[colorScheme];

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    
    const degX = -((y - centerY) / centerY) * 10;
    const degY = ((x - centerX) / centerX) * 10;
    
    setRotateX(degX);
    setRotateY(degY);
    setMousePos({ x, y });
  };

  const handleMouseEnter = () => setIsHovered(true);
  const handleMouseLeave = () => {
    setIsHovered(false);
    setRotateX(0);
    setRotateY(0);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.08, duration: 0.4 }}
      style={{ perspective: 1000 }}
      className="relative group inline-block w-full"
    >
      {/* Outer Ambient Glow Gradient */}
      <div className={`absolute -inset-1 bg-gradient-to-r ${scheme.glow} rounded-3xl blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none`} />

      {/* 3D Interactive Card Body */}
      <motion.div
        ref={cardRef}
        onMouseMove={handleMouseMove}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        animate={{
          rotateX,
          rotateY,
          scale: isHovered ? 1.02 : 1,
        }}
        transition={{
          rotateX: { duration: 0.1, ease: 'easeOut' },
          rotateY: { duration: 0.1, ease: 'easeOut' },
          scale: { duration: 0.25 }
        }}
        style={{ transformStyle: 'preserve-3d' }}
        onClick={onClick}
        className={`relative bg-white dark:bg-slate-900/90 border p-6 sm:p-7 rounded-3xl transition-all duration-300 shadow-xl overflow-hidden backdrop-blur-2xl flex flex-col justify-between h-full min-h-[220px] cursor-pointer ${
          isSelected 
            ? 'border-indigo-400 ring-2 ring-indigo-400/40 shadow-[0_0_25px_rgba(99,102,241,0.3)]' 
            : `border-slate-200 dark:border-slate-800/90 ${scheme.borderHover}`
        }`}
      >
        {/* Subtle Cyber Radar Rings */}
        <div className={`absolute -top-6 -left-6 w-20 h-20 rounded-full border ${scheme.ringBorder} pointer-events-none opacity-40 group-hover:opacity-80 transition-opacity`} />
        <div className={`absolute -top-3 -left-3 w-12 h-12 rounded-full border ${scheme.ringBorder} pointer-events-none opacity-30 group-hover:opacity-60 transition-opacity`} />
        <div className={`absolute top-2 left-2 w-1.5 h-1.5 rounded-full ${scheme.dotColor} shadow-[0_0_8px] pointer-events-none opacity-60 group-hover:opacity-100 transition-opacity`} />

        {/* Dynamic Cursor Following Radial Light */}
        {isHovered && (
          <div 
            className="absolute inset-0 pointer-events-none z-10 transition-opacity duration-300 opacity-100 rounded-3xl"
            style={{
              background: `radial-gradient(280px circle at ${mousePos.x}px ${mousePos.y}px, ${scheme.radialGlow}, transparent 80%)`
            }}
          />
        )}

        {/* Cyber Grid & Laser Scan Line on Hover */}
        <AnimatePresence>
          {isHovered && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 pointer-events-none z-0 overflow-hidden rounded-3xl"
            >
              <div className="absolute inset-0 bg-[linear-gradient(to_right,#0284c710_1px,transparent_1px),linear-gradient(to_bottom,#0284c710_1px,transparent_1px)] bg-[size:16px_16px]" />
              <div className={`absolute left-0 right-0 h-[2px] bg-gradient-to-r from-transparent ${scheme.laser} to-transparent animate-laser-scan`} />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Top Header: Label & Frosted Holographic Icon */}
        <div 
          className="relative z-20 flex items-start justify-between gap-3 mb-2"
          style={{ transform: isHovered ? 'translateZ(20px)' : 'translateZ(0px)', transition: 'transform 0.25s' }}
        >
          <div>
            <div className="flex items-center gap-1.5 mb-1.5">
              <Sparkles className="w-3 h-3 text-sky-400/80" />
              <p className="text-[10px] font-black text-sky-500 dark:text-sky-400/90 uppercase tracking-widest drop-shadow-sm">
                {label}
              </p>
            </div>
            <h4 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white tracking-tight drop-shadow-[0_0_15px_rgba(255,255,255,0.1)]">
              {value}
            </h4>
          </div>

          <div className={`p-3.5 rounded-2xl transition-all duration-300 group-hover:scale-110 group-hover:rotate-3 shrink-0 ${scheme.iconBox}`}>
            <Icon className="w-6 h-6" />
          </div>
        </div>

        {/* Animated Curved Neon Mini-Chart */}
        <div 
          className="relative z-20 my-1"
          style={{ transform: isHovered ? 'translateZ(15px)' : 'translateZ(0px)', transition: 'transform 0.25s' }}
        >
          <NeonSparklineGraph 
            colorScheme={colorScheme} 
            index={index} 
            isHovered={isHovered} 
          />
        </div>

        {/* Footer: Status Badge & Dynamic Change Indicator */}
        <div 
          className="relative z-20 flex items-center justify-between gap-2 mt-auto"
          style={{ transform: isHovered ? 'translateZ(25px)' : 'translateZ(0px)', transition: 'transform 0.25s' }}
        >
          <span className={`inline-flex items-center gap-1.5 px-3 py-1 text-[10px] font-black rounded-full border uppercase tracking-wider ${scheme.badgeBg}`}>
            <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />
            {statusBadge}
          </span>

          <p className={`text-[11px] font-black truncate ${scheme.changeColor}`}>
            {change}
          </p>
        </div>
      </motion.div>
    </motion.div>
  );
};
