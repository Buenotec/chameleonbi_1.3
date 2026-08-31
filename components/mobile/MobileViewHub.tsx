import React, { useState, useMemo } from 'react';
import { 
  Home as HomeIcon, 
  PieChart, 
  AppWindow, 
  MonitorPlay, 
  Menu as MenuIcon,
  Search,
  Bell,
  Sun,
  Moon,
  Sparkles,
  TrendingUp,
  Star,
  Download,
  ShieldCheck,
  Settings,
  Briefcase,
  BookOpen,
  User as UserIcon,
  Database,
  Monitor,
  Smartphone,
  ChevronRight,
  ExternalLink,
  Activity,
  Layers,
  X,
  Plus,
  RefreshCw,
  LogOut,
  SlidersHorizontal,
  Flame,
  Clock
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useApp } from '../../App';
import { ReportType, Report } from '../../types';
import { CATEGORIES } from '../../constants';
import { MobileReportCard } from './MobileReportCard';
import { MobileViewToggle } from './MobileViewToggle';
import { FirebaseStatusBeacon } from '../FirebaseStatusBeacon';

type MobileTab = 'home' | 'reports' | 'apps' | 'hub' | 'menu';

export const MobileViewHub: React.FC = () => {
  const { 
    config, 
    reports, 
    setReports, 
    currentUser, 
    users,
    themeMode, 
    setThemeMode, 
    notifications, 
    syncData, 
    isSyncing,
    loginBypass,
    firebaseUser,
    addNotification,
    setViewMode,
    viewMode
  } = useApp();

  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<MobileTab>('home');
  const [selectedCategory, setSelectedCategory] = useState('Todos');
  const [searchQuery, setSearchQuery] = useState('');
  const [showOnlyFavorites, setShowOnlyFavorites] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isMenuDrawerOpen, setIsMenuDrawerOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);

  // Toggle favorite
  const handleToggleFavorite = (id: string) => {
    setReports(prev => prev.map(r => r.id === id ? { ...r, isFavorite: !r.isFavorite } : r));
  };

  // Metrics
  const biReports = useMemo(() => {
    return reports.filter(r => r.type !== ReportType.APP && r.id !== 'dash-3' && !r.name.toLowerCase().includes('portfólio'));
  }, [reports]);

  const webApps = useMemo(() => {
    return reports.filter(r => r.type === ReportType.APP);
  }, [reports]);

  const favoriteReports = useMemo(() => {
    return reports.filter(r => r.isFavorite);
  }, [reports]);

  const totalAccesses = useMemo(() => {
    return reports.reduce((acc, r) => acc + (r.accessCount || 0), 0);
  }, [reports]);

  // Filtered reports based on active tab & search
  const displayedReports = useMemo(() => {
    let list: Report[] = [];

    if (activeTab === 'home') {
      list = reports;
    } else if (activeTab === 'reports') {
      list = biReports;
    } else if (activeTab === 'apps') {
      list = webApps;
    } else {
      list = reports;
    }

    return list.filter(r => {
      if (showOnlyFavorites && !r.isFavorite) return false;
      const matchesCategory = selectedCategory === 'Todos' || r.category === selectedCategory;
      const matchesSearch = !searchQuery || 
        r.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (r.description && r.description.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (r.tags && r.tags.some(t => t.toLowerCase().includes(searchQuery.toLowerCase())));
      return matchesCategory && matchesSearch;
    });
  }, [reports, biReports, webApps, activeTab, selectedCategory, searchQuery, showOnlyFavorites]);

  const handleInstallApp = () => {
    window.dispatchEvent(new CustomEvent('open-pwa-install'));
  };

  return (
    <div className="min-h-screen bg-slate-950 dark:bg-slate-950 light:bg-slate-100 text-slate-100 dark:text-slate-100 light:text-slate-900 flex flex-col pb-24 transition-colors duration-300">
      
      {/* Top Mobile App Bar */}
      <header className="sticky top-0 z-40 bg-slate-900/90 dark:bg-slate-900/90 light:bg-white/95 backdrop-blur-xl border-b border-slate-800/80 dark:border-white/10 light:border-slate-200 px-4 py-3 shadow-md transition-colors">
        <div className="flex items-center justify-between gap-3">
          {/* Logo & Brand */}
          <div className="flex items-center gap-2.5 min-w-0">
            <div 
              onClick={() => setActiveTab('home')}
              className="w-10 h-10 rounded-xl p-1.5 flex items-center justify-center shrink-0 shadow-md cursor-pointer transition-transform active:scale-95"
              style={{ backgroundColor: config.primaryColor }}
            >
              <img 
                src={config.logoUrl} 
                alt="Logo" 
                className="w-full h-full object-contain" 
              />
            </div>
            <div className="min-w-0">
              <h1 className="font-extrabold text-sm sm:text-base text-slate-900 dark:text-white truncate leading-tight">
                {config.companyName || 'CHAMELEON BI'}
              </h1>
              <p className="text-[10px] text-sky-500 font-bold uppercase tracking-wider truncate">
                {config.subtitle || 'Mobile Hub'}
              </p>
            </div>
          </div>

          {/* Right Header Actions */}
          <div className="flex items-center gap-1.5 shrink-0">
            {/* View Mode Switcher Pill */}
            <button
              type="button"
              onClick={() => setViewMode && setViewMode('web')}
              className="flex items-center gap-1 px-2.5 py-1 bg-sky-500/15 hover:bg-sky-500/25 text-sky-400 border border-sky-400/30 rounded-xl text-[11px] font-bold active:scale-95 transition-all cursor-pointer"
              title="Alternar para visualização Web Desktop"
            >
              <Monitor className="w-3.5 h-3.5" />
              <span className="hidden xs:inline">Web</span>
            </button>

            {/* Dark/Light Toggle */}
            <button
              type="button"
              onClick={() => setThemeMode(themeMode === 'dark' ? 'light' : 'dark')}
              className="p-2 rounded-xl bg-slate-800/80 dark:bg-slate-800/80 light:bg-slate-200 text-slate-300 dark:text-slate-300 light:text-slate-700 active:scale-95 transition-all"
              title="Tema"
            >
              {themeMode === 'dark' ? <Moon className="w-4 h-4 text-sky-400" /> : <Sun className="w-4 h-4 text-amber-500" />}
            </button>

            {/* Search Trigger */}
            <button
              type="button"
              onClick={() => setIsSearchOpen(!isSearchOpen)}
              className={`p-2 rounded-xl transition-all ${
                isSearchOpen 
                  ? 'bg-sky-500 text-white' 
                  : 'bg-slate-800/80 dark:bg-slate-800/80 light:bg-slate-200 text-slate-300 dark:text-slate-300 light:text-slate-700'
              }`}
              title="Buscar"
            >
              <Search className="w-4 h-4" />
            </button>

            {/* Notifications */}
            <button
              type="button"
              onClick={() => setIsNotificationsOpen(!isNotificationsOpen)}
              className="p-2 rounded-xl bg-slate-800/80 dark:bg-slate-800/80 light:bg-slate-200 text-slate-300 dark:text-slate-300 light:text-slate-700 relative active:scale-95 transition-all"
              title="Notificações"
            >
              <Bell className="w-4 h-4" />
              {notifications.length > 0 && (
                <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-rose-500 rounded-full animate-pulse" />
              )}
            </button>
          </div>
        </div>

        {/* Expandable Search Input */}
        <AnimatePresence>
          {isSearchOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden pt-2.5"
            >
              <div className="relative">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Pesquisar relatórios, apps ou tags..."
                  className="w-full pl-10 pr-9 py-2.5 bg-slate-800/90 dark:bg-slate-800 light:bg-slate-100 border border-slate-700 dark:border-slate-700 light:border-slate-300 rounded-xl text-xs text-slate-100 dark:text-white light:text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-1"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Main Tab Content */}
      <main className="flex-1 px-4 pt-4 max-w-lg mx-auto w-full space-y-4">
        
        {/* TAB: HOME */}
        {activeTab === 'home' && (
          <div className="space-y-4 animate-in fade-in duration-300">
            {/* Welcome Banner Card */}
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-sky-900/60 via-indigo-900/40 to-slate-900/90 border border-sky-500/20 p-5 shadow-xl">
              <div className="absolute -right-4 -bottom-4 w-32 h-32 bg-sky-500/15 rounded-full blur-2xl pointer-events-none" />
              
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-black uppercase tracking-wider text-sky-400 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-teal-400 animate-spin" style={{ animationDuration: '6s' }} />
                  Inteligência de Dados
                </span>
                <FirebaseStatusBeacon variant="pill" showLabel={false} />
              </div>

              <h2 className="text-lg sm:text-xl font-extrabold text-white leading-tight">
                Olá, {currentUser?.name?.split(' ')[0] || 'Visitante'} 👋
              </h2>
              <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                Bem-vindo ao hub mobile {config.companyName}. Acesse seus dashboards executivos com alta performance.
              </p>

              {/* Quick action buttons */}
              <div className="flex items-center gap-2 mt-4">
                <button
                  type="button"
                  onClick={() => setActiveTab('reports')}
                  className="flex-1 py-2.5 px-3 rounded-xl text-xs font-bold text-white shadow-md flex items-center justify-center gap-1.5 active:scale-95 transition-transform cursor-pointer"
                  style={{ backgroundColor: config.primaryColor }}
                >
                  <PieChart className="w-3.5 h-3.5" />
                  <span>Ver Relatórios</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('apps')}
                  className="flex-1 py-2.5 px-3 rounded-xl text-xs font-bold bg-white/10 dark:bg-white/10 light:bg-slate-800 text-white flex items-center justify-center gap-1.5 active:scale-95 transition-transform cursor-pointer"
                >
                  <AppWindow className="w-3.5 h-3.5 text-teal-400" />
                  <span>Ver Apps Web</span>
                </button>
              </div>
            </div>

            {/* KPI Cards Carousel */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div className="bg-slate-900/60 dark:bg-slate-900/80 light:bg-white p-3.5 rounded-2xl border border-slate-800/80 dark:border-white/10 light:border-slate-200 shadow-sm flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-sky-500/15 flex items-center justify-center text-sky-400 shrink-0">
                  <PieChart className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-lg font-black text-slate-900 dark:text-white">{biReports.length}</div>
                  <div className="text-[10px] text-slate-400 font-bold uppercase">Painéis BI</div>
                </div>
              </div>

              <div className="bg-slate-900/60 dark:bg-slate-900/80 light:bg-white p-3.5 rounded-2xl border border-slate-800/80 dark:border-white/10 light:border-slate-200 shadow-sm flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-500/15 flex items-center justify-center text-indigo-400 shrink-0">
                  <AppWindow className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-lg font-black text-slate-900 dark:text-white">{webApps.length}</div>
                  <div className="text-[10px] text-slate-400 font-bold uppercase">Apps Web</div>
                </div>
              </div>

              <div className="bg-slate-900/60 dark:bg-slate-900/80 light:bg-white p-3.5 rounded-2xl border border-slate-800/80 dark:border-white/10 light:border-slate-200 shadow-sm flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/15 flex items-center justify-center text-amber-400 shrink-0">
                  <Star className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-lg font-black text-slate-900 dark:text-white">{favoriteReports.length}</div>
                  <div className="text-[10px] text-slate-400 font-bold uppercase">Favoritos</div>
                </div>
              </div>

              <div className="bg-slate-900/60 dark:bg-slate-900/80 light:bg-white p-3.5 rounded-2xl border border-slate-800/80 dark:border-white/10 light:border-slate-200 shadow-sm flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/15 flex items-center justify-center text-emerald-400 shrink-0">
                  <Flame className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-lg font-black text-slate-900 dark:text-white">{totalAccesses}</div>
                  <div className="text-[10px] text-slate-400 font-bold uppercase">Acessos</div>
                </div>
              </div>
            </div>

            {/* Quick Favorites Section (if any) */}
            {favoriteReports.length > 0 && (
              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                    Painéis Favoritos ({favoriteReports.length})
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowOnlyFavorites(!showOnlyFavorites)}
                    className="text-[11px] text-sky-400 font-semibold"
                  >
                    {showOnlyFavorites ? 'Ver todos' : 'Filtrar'}
                  </button>
                </div>

                <div className="flex gap-3 overflow-x-auto pb-2 -mx-4 px-4 no-scrollbar">
                  {favoriteReports.map(report => (
                    <div
                      key={report.id}
                      onClick={() => navigate(`/visualizar/${report.id}`)}
                      className="min-w-[170px] max-w-[170px] bg-slate-900/80 dark:bg-slate-900/90 light:bg-white p-3 rounded-2xl border border-slate-800 dark:border-white/10 light:border-slate-200 shadow-md shrink-0 cursor-pointer active:scale-95 transition-all"
                    >
                      <div className="w-full h-20 rounded-xl overflow-hidden mb-2 bg-slate-950">
                        <img 
                          src={report.thumbnailUrl} 
                          alt={report.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <h4 className="font-bold text-xs text-slate-900 dark:text-white truncate">
                        {report.name}
                      </h4>
                      <p className="text-[9px] text-slate-400 font-semibold uppercase mt-0.5">
                        {report.category}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Section Header & Filter Pills */}
            <div className="space-y-2.5 pt-2">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <TrendingUp className="w-3.5 h-3.5 text-sky-400" />
                  Todos os Projetos & Painéis ({displayedReports.length})
                </h3>
                <button
                  type="button"
                  onClick={() => setShowOnlyFavorites(!showOnlyFavorites)}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1 transition-colors ${
                    showOnlyFavorites 
                      ? 'bg-amber-500 text-slate-950' 
                      : 'bg-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  <Star className="w-3 h-3" />
                  <span>Favoritos</span>
                </button>
              </div>

              {/* Horizontal Category Scroll */}
              <div className="flex gap-1.5 overflow-x-auto pb-1 -mx-4 px-4 no-scrollbar">
                {CATEGORIES.map(cat => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all active:scale-95 ${
                      selectedCategory === cat
                        ? 'text-white shadow-md'
                        : 'bg-slate-800/80 dark:bg-slate-800/80 light:bg-slate-200 text-slate-400 dark:text-slate-400 light:text-slate-700'
                    }`}
                    style={selectedCategory === cat ? { backgroundColor: config.primaryColor } : {}}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Report Cards Feed */}
            <div className="space-y-3">
              {displayedReports.map(report => (
                <MobileReportCard
                  key={report.id}
                  report={report}
                  onToggleFavorite={handleToggleFavorite}
                />
              ))}

              {displayedReports.length === 0 && (
                <div className="py-16 text-center text-slate-400">
                  <Search className="w-8 h-8 mx-auto mb-2 opacity-40" />
                  <p className="text-sm font-semibold">Nenhum relatório encontrado</p>
                  <p className="text-xs text-slate-500 mt-1">Tente ajustar seus filtros ou busca</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB: REPORTS (POWER BI) */}
        {activeTab === 'reports' && (
          <div className="space-y-4 animate-in fade-in duration-300">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <PieChart className="w-5 h-5 text-sky-400" />
                  Central Power BI
                </h2>
                <p className="text-xs text-slate-400">
                  Dashboards e relatórios analíticos integrados
                </p>
              </div>
              <span className="px-2.5 py-1 bg-sky-500/15 text-sky-400 rounded-xl text-xs font-bold">
                {biReports.length} painéis
              </span>
            </div>

            {/* Category Filter */}
            <div className="flex gap-1.5 overflow-x-auto pb-1 -mx-4 px-4 no-scrollbar">
              {CATEGORIES.filter(c => c !== 'Apps').map(cat => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all active:scale-95 ${
                    selectedCategory === cat
                      ? 'text-white shadow-md'
                      : 'bg-slate-800/80 dark:bg-slate-800/80 light:bg-slate-200 text-slate-400 dark:text-slate-400 light:text-slate-700'
                  }`}
                  style={selectedCategory === cat ? { backgroundColor: config.primaryColor } : {}}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Reports List */}
            <div className="space-y-3">
              {displayedReports.map(report => (
                <MobileReportCard
                  key={report.id}
                  report={report}
                  onToggleFavorite={handleToggleFavorite}
                />
              ))}
            </div>
          </div>
        )}

        {/* TAB: APPS */}
        {activeTab === 'apps' && (
          <div className="space-y-4 animate-in fade-in duration-300">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <AppWindow className="w-5 h-5 text-teal-400" />
                  Aplicativos Web
                </h2>
                <p className="text-xs text-slate-400">
                  Soluções operacionais e ferramentas web
                </p>
              </div>
              <span className="px-2.5 py-1 bg-teal-500/15 text-teal-400 rounded-xl text-xs font-bold">
                {webApps.length} apps
              </span>
            </div>

            <div className="space-y-3">
              {webApps.map(report => (
                <MobileReportCard
                  key={report.id}
                  report={report}
                  onToggleFavorite={handleToggleFavorite}
                />
              ))}

              {webApps.length === 0 && (
                <div className="py-16 text-center text-slate-400">
                  <AppWindow className="w-8 h-8 mx-auto mb-2 opacity-40" />
                  <p className="text-sm font-semibold">Nenhum aplicativo web cadastrado</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB: HUB DE PROJETOS & APRESENTAÇÕES */}
        {activeTab === 'hub' && (
          <div className="space-y-4 animate-in fade-in duration-300">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <MonitorPlay className="w-5 h-5 text-indigo-400" />
                  Hub & Apresentações
                </h2>
                <p className="text-xs text-slate-400">
                  Módulos de exibição, portfólio e TV mode
                </p>
              </div>
            </div>

            {/* Quick Navigation Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div
                onClick={() => navigate('/hub')}
                className="bg-gradient-to-br from-indigo-900/40 to-slate-900 p-4 rounded-2xl border border-indigo-500/20 shadow-md cursor-pointer active:scale-95 transition-all"
              >
                <div className="flex items-center gap-3 mb-2">
                  <div className="p-2 bg-indigo-500/20 text-indigo-400 rounded-xl">
                    <MonitorPlay className="w-5 h-5" />
                  </div>
                  <h4 className="font-bold text-sm text-white">Hub de Slides & Roleta</h4>
                </div>
                <p className="text-xs text-slate-400">
                  Apresentação rotativa automatizada com snapshots e modo TV.
                </p>
              </div>

              <div
                onClick={() => navigate('/guia')}
                className="bg-gradient-to-br from-sky-900/40 to-slate-900 p-4 rounded-2xl border border-sky-500/20 shadow-md cursor-pointer active:scale-95 transition-all"
              >
                <div className="flex items-center gap-3 mb-2">
                  <div className="p-2 bg-sky-500/20 text-sky-400 rounded-xl">
                    <BookOpen className="w-5 h-5" />
                  </div>
                  <h4 className="font-bold text-sm text-white">Guia do Sistema & Manual</h4>
                </div>
                <p className="text-xs text-slate-400">
                  Passo a passo completo, funcionalidades e glossário técnico.
                </p>
              </div>

              <div
                onClick={() => navigate('/portfolio')}
                className="bg-gradient-to-br from-teal-900/40 to-slate-900 p-4 rounded-2xl border border-teal-500/20 shadow-md cursor-pointer active:scale-95 transition-all"
              >
                <div className="flex items-center gap-3 mb-2">
                  <div className="p-2 bg-teal-500/20 text-teal-400 rounded-xl">
                    <Briefcase className="w-5 h-5" />
                  </div>
                  <h4 className="font-bold text-sm text-white">Portfólio de Soluções</h4>
                </div>
                <p className="text-xs text-slate-400">
                  Galeria interativa de projetos desenvolvidos.
                </p>
              </div>

              <div
                onClick={() => navigate('/dashboard')}
                className="bg-gradient-to-br from-sky-900/40 to-slate-900 p-4 rounded-2xl border border-sky-500/20 shadow-md cursor-pointer active:scale-95 transition-all"
              >
                <div className="flex items-center gap-3 mb-2">
                  <div className="p-2 bg-sky-500/20 text-sky-400 rounded-xl">
                    <Activity className="w-5 h-5" />
                  </div>
                  <h4 className="font-bold text-sm text-white">Dashboard Analítico</h4>
                </div>
                <p className="text-xs text-slate-400">
                  Visão executiva e telemetria dos dados da frota.
                </p>
              </div>

              <div
                onClick={() => navigate('/governanca')}
                className="bg-gradient-to-br from-purple-900/40 to-slate-900 p-4 rounded-2xl border border-purple-500/20 shadow-md cursor-pointer active:scale-95 transition-all"
              >
                <div className="flex items-center gap-3 mb-2">
                  <div className="p-2 bg-purple-500/20 text-purple-400 rounded-xl">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <h4 className="font-bold text-sm text-white">Governança & RLS</h4>
                </div>
                <p className="text-xs text-slate-400">
                  Monitoramento de segurança, permissões e conformidade.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* TAB: MENU (SETTINGS & COLLAPSIBLE MODULES) */}
        {activeTab === 'menu' && (
          <div className="space-y-4 animate-in fade-in duration-300">
            {/* User Profile Card */}
            <div className="bg-slate-900/80 dark:bg-slate-900/90 light:bg-white p-4 rounded-3xl border border-slate-800 dark:border-white/10 light:border-slate-200 shadow-md flex items-center gap-3.5">
              <img
                src={currentUser?.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150'}
                alt="Avatar"
                className="w-14 h-14 rounded-2xl object-cover border-2 border-sky-400/40 shrink-0"
              />
              <div className="flex-1 min-w-0">
                <h3 className="font-bold text-sm text-slate-900 dark:text-white truncate">
                  {currentUser?.name || 'Visitante'}
                </h3>
                <p className="text-xs text-slate-400 truncate">
                  {currentUser?.email || 'Acesso Direto'}
                </p>
                <span className="inline-block mt-1 px-2 py-0.5 bg-sky-500/20 text-sky-400 text-[10px] font-black uppercase rounded-md">
                  {currentUser?.role || 'VIEWER'}
                </span>
              </div>
            </div>

            {/* Layout Toggle Banner */}
            <div className="p-4 bg-gradient-to-r from-sky-900/50 to-indigo-900/50 rounded-2xl border border-sky-500/30 flex items-center justify-between gap-3">
              <div>
                <h4 className="text-xs font-black uppercase text-white tracking-wider flex items-center gap-1.5">
                  <Monitor className="w-4 h-4 text-sky-400" />
                  Modo de Visualização
                </h4>
                <p className="text-[11px] text-slate-300 mt-0.5">
                  Alterne entre a experiência Desktop Web ou Mobile.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewMode && setViewMode('web')}
                className="px-3 py-2 bg-sky-500 text-white font-bold text-xs rounded-xl shadow-md active:scale-95 cursor-pointer whitespace-nowrap"
              >
                Ativar Web
              </button>
            </div>

            {/* Quick System Links */}
            <div className="bg-slate-900/60 dark:bg-slate-900/80 light:bg-white rounded-3xl border border-slate-800 dark:border-white/10 light:border-slate-200 overflow-hidden divide-y divide-slate-800 dark:divide-white/5 light:divide-slate-200">
              <button
                type="button"
                onClick={() => navigate('/administracao')}
                className="w-full p-4 flex items-center gap-3.5 text-left hover:bg-white/5 transition-colors cursor-pointer"
              >
                <div className="p-2.5 rounded-xl bg-indigo-500/15 text-indigo-400">
                  <Settings className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white">Painel de Administração</div>
                  <div className="text-[10px] text-slate-400">Gerenciar cadastros, links e cores da marca</div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => navigate('/governanca')}
                className="w-full p-4 flex items-center gap-3.5 text-left hover:bg-white/5 transition-colors cursor-pointer"
              >
                <div className="p-2.5 rounded-xl bg-purple-500/15 text-purple-400">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white">Governança & Segurança</div>
                  <div className="text-[10px] text-slate-400">Logs de acesso, capacidade e conformidade</div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => navigate('/guia')}
                className="w-full p-4 flex items-center gap-3.5 text-left hover:bg-white/5 transition-colors cursor-pointer"
              >
                <div className="p-2.5 rounded-xl bg-sky-500/15 text-sky-400">
                  <BookOpen className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white">Guia do Sistema & Manual</div>
                  <div className="text-[10px] text-slate-400">Todas as funcionalidades, como utilizar e termos técnicos</div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" />
              </button>

              <button
                type="button"
                onClick={handleInstallApp}
                className="w-full p-4 flex items-center gap-3.5 text-left hover:bg-white/5 transition-colors cursor-pointer"
              >
                <div className="p-2.5 rounded-xl bg-emerald-500/15 text-emerald-400">
                  <Download className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white">Instalar como Aplicativo PWA</div>
                  <div className="text-[10px] text-slate-400">Adicionar à tela inicial do celular</div>
                </div>
                <span className="px-2 py-0.5 bg-emerald-500/20 text-emerald-400 text-[9px] font-black rounded-full uppercase">PWA</span>
              </button>

              <button
                type="button"
                onClick={() => syncData()}
                disabled={isSyncing}
                className="w-full p-4 flex items-center gap-3.5 text-left hover:bg-white/5 transition-colors cursor-pointer"
              >
                <div className="p-2.5 rounded-xl bg-teal-500/15 text-teal-400">
                  <Database className={`w-5 h-5 ${isSyncing ? 'animate-spin' : ''}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white">Sincronizar Dados na Nuvem</div>
                  <div className="text-[10px] text-slate-400">Salvar snapshot e sincronizar Firestore</div>
                </div>
                <RefreshCw className={`w-4 h-4 text-slate-500 shrink-0 ${isSyncing ? 'animate-spin' : ''}`} />
              </button>
            </div>

            {/* Quick Switch User */}
            <div className="bg-slate-900/60 dark:bg-slate-900/80 light:bg-white p-4 rounded-3xl border border-slate-800 dark:border-white/10 light:border-slate-200">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center justify-between">
                <span>Alternar Perfil Ativo</span>
                <span className="text-[10px] text-sky-400 font-semibold">Dev Bypass</span>
              </h4>
              <div className="grid grid-cols-1 gap-2">
                {users.slice(0, 4).map(u => (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => {
                      loginBypass(u);
                      addNotification({
                        title: 'Usuário Alternado',
                        desc: `Ativo como ${u.name} (${u.role})`,
                        icon: 'UserIcon',
                        color: 'sky'
                      });
                    }}
                    className={`flex items-center gap-3 p-2.5 rounded-xl border text-left transition-all ${
                      currentUser.id === u.id
                        ? 'border-sky-500 bg-sky-500/10 text-sky-400 font-semibold'
                        : 'border-slate-800 hover:bg-slate-800/50 text-slate-300'
                    }`}
                  >
                    <img src={u.avatarUrl} className="w-7 h-7 rounded-full object-cover shrink-0" alt="" />
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-bold truncate">{u.name}</div>
                      <div className="text-[10px] text-slate-400 truncate">{u.email}</div>
                    </div>
                    {currentUser.id === u.id && (
                      <span className="text-[10px] text-sky-400 font-black uppercase">Ativo</span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Notifications Drawer */}
      <AnimatePresence>
        {isNotificationsOpen && (
          <div className="fixed inset-0 z-[150] flex items-end justify-center bg-black/60 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsNotificationsOpen(false)}
              className="absolute inset-0"
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-t-3xl p-6 shadow-2xl z-10 border-t border-slate-200 dark:border-slate-800 max-h-[75vh] flex flex-col"
            >
              <div className="w-12 h-1.5 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto mb-4" />
              
              <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100 dark:border-slate-800">
                <h4 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                  <Bell className="w-4 h-4 text-sky-400" />
                  Notificações ({notifications.length})
                </h4>
                <button
                  type="button"
                  onClick={() => setIsNotificationsOpen(false)}
                  className="p-1 text-slate-400 hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-2 overflow-y-auto flex-1 pr-1">
                {notifications.length === 0 ? (
                  <p className="text-center py-8 text-xs text-slate-400">Nenhuma notificação no momento</p>
                ) : (
                  notifications.map(n => (
                    <div
                      key={n.id}
                      className="p-3 rounded-2xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/60"
                    >
                      <div className="flex items-start gap-2.5">
                        <div className="p-2 rounded-xl bg-sky-500/20 text-sky-400 mt-0.5">
                          <Bell className="w-3.5 h-3.5" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="font-bold text-xs text-slate-900 dark:text-white">{n.title}</div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{n.desc}</div>
                          <div className="text-[9px] text-slate-400 mt-1">{n.time}</div>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Bottom Navigation Tab Bar (iOS / Android Native Style) */}
      <nav className="fixed bottom-0 left-0 right-0 z-50 bg-slate-950/95 dark:bg-slate-950/95 light:bg-white/95 backdrop-blur-2xl border-t border-slate-800/90 dark:border-white/10 light:border-slate-200 px-3 py-2 pb-safe shadow-2xl">
        <div className="max-w-lg mx-auto flex items-center justify-around">
          
          {/* Home Tab */}
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            className={`flex flex-col items-center justify-center py-1 px-3 rounded-2xl transition-all cursor-pointer ${
              activeTab === 'home'
                ? 'text-sky-400 font-bold scale-105'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <HomeIcon className={`w-5 h-5 ${activeTab === 'home' ? 'text-sky-400' : ''}`} />
            <span className="text-[10px] mt-1">Início</span>
            {activeTab === 'home' && (
              <motion.div layoutId="mobileTabDot" className="w-1 h-1 bg-sky-400 rounded-full mt-0.5" />
            )}
          </button>

          {/* Reports Tab */}
          <button
            type="button"
            onClick={() => setActiveTab('reports')}
            className={`flex flex-col items-center justify-center py-1 px-3 rounded-2xl transition-all cursor-pointer ${
              activeTab === 'reports'
                ? 'text-sky-400 font-bold scale-105'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <PieChart className={`w-5 h-5 ${activeTab === 'reports' ? 'text-sky-400' : ''}`} />
            <span className="text-[10px] mt-1">Relatórios</span>
            {activeTab === 'reports' && (
              <motion.div layoutId="mobileTabDot" className="w-1 h-1 bg-sky-400 rounded-full mt-0.5" />
            )}
          </button>

          {/* Apps Tab */}
          <button
            type="button"
            onClick={() => setActiveTab('apps')}
            className={`flex flex-col items-center justify-center py-1 px-3 rounded-2xl transition-all cursor-pointer ${
              activeTab === 'apps'
                ? 'text-sky-400 font-bold scale-105'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <AppWindow className={`w-5 h-5 ${activeTab === 'apps' ? 'text-sky-400' : ''}`} />
            <span className="text-[10px] mt-1">Apps</span>
            {activeTab === 'apps' && (
              <motion.div layoutId="mobileTabDot" className="w-1 h-1 bg-sky-400 rounded-full mt-0.5" />
            )}
          </button>

          {/* Hub Tab */}
          <button
            type="button"
            onClick={() => setActiveTab('hub')}
            className={`flex flex-col items-center justify-center py-1 px-3 rounded-2xl transition-all cursor-pointer ${
              activeTab === 'hub'
                ? 'text-sky-400 font-bold scale-105'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <MonitorPlay className={`w-5 h-5 ${activeTab === 'hub' ? 'text-sky-400' : ''}`} />
            <span className="text-[10px] mt-1">Hub</span>
            {activeTab === 'hub' && (
              <motion.div layoutId="mobileTabDot" className="w-1 h-1 bg-sky-400 rounded-full mt-0.5" />
            )}
          </button>

          {/* Menu Tab */}
          <button
            type="button"
            onClick={() => setActiveTab('menu')}
            className={`flex flex-col items-center justify-center py-1 px-3 rounded-2xl transition-all cursor-pointer ${
              activeTab === 'menu'
                ? 'text-sky-400 font-bold scale-105'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <MenuIcon className={`w-5 h-5 ${activeTab === 'menu' ? 'text-sky-400' : ''}`} />
            <span className="text-[10px] mt-1">Menu</span>
            {activeTab === 'menu' && (
              <motion.div layoutId="mobileTabDot" className="w-1 h-1 bg-sky-400 rounded-full mt-0.5" />
            )}
          </button>
        </div>
      </nav>
    </div>
  );
};
