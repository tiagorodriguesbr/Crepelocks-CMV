import React from 'react';
import {
  DollarSign,
  TrendingUp,
  BookOpen,
  Wheat,
  Calculator,
  Users,
  Moon,
  Sun,
  Wifi,
  WifiOff,
  RefreshCw,
  FileSpreadsheet,
  FileText,
  Percent,
} from 'lucide-react';
import { SystemUser } from '../data/initialData';

interface HeaderProps {
  currentTab: string;
  setCurrentTab: (tab: string) => void;
  isDarkMode: boolean;
  setIsDarkMode: (val: boolean) => void;
  isOnline: boolean;
  isSyncing: boolean;
  onSync: () => void;
  onOpenImport: () => void;
  onExportExcel: () => void;
  onExportPdf: () => void;
  currentUser: SystemUser | null;
  onSwitchUser: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentTab,
  setCurrentTab,
  isDarkMode,
  setIsDarkMode,
  isOnline,
  isSyncing,
  onSync,
  onOpenImport,
  onExportExcel,
  onExportPdf,
  currentUser,
  onSwitchUser,
}) => {
  const navItems = [
    { id: 'pricing', label: 'Precificação', icon: DollarSign },
    { id: 'markup', label: 'Markup', icon: Percent },
    { id: 'recipes', label: 'Fichas Técnicas', icon: BookOpen },
    { id: 'ingredients', label: 'Base de Custos Insumos', icon: Wheat },
    { id: 'simulator', label: 'Simulador Lucro', icon: Calculator },
    { id: 'users', label: 'Usuários & Logs', icon: Users },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          {/* Brand Logo & Title */}
          <div className="flex items-center gap-3 shrink-0">
            <div className="w-10 h-10 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center font-black text-xl shadow-xs">
              C
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h1 className="text-base font-extrabold text-slate-900 dark:text-slate-100 tracking-tight leading-none">
                  Crepelocks
                </h1>
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-800 dark:text-amber-400 font-mono">
                  PRO
                </span>
              </div>
              <p className="text-[11px] text-slate-500 font-medium">
                Custos, Fichas Técnicas & Precificação
              </p>
            </div>
          </div>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-1 overflow-x-auto no-scrollbar">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setCurrentTab(item.id)}
                  className={`flex items-center gap-2 px-3 py-2 text-xs font-bold rounded-xl transition shrink-0 ${
                    isActive
                      ? 'bg-amber-500 text-slate-950 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Top Actions: Offline/Online, Sync, Excel, Theme, User */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Online/Offline status badge */}
            <div
              className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-bold rounded-lg border ${
                isOnline
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                  : 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800'
              }`}
            >
              {isOnline ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
              <span>{isOnline ? 'Nuvem Conectada' : 'Modo Offline'}</span>
            </div>

            {/* Sync Cloud Button */}
            <button
              onClick={onSync}
              disabled={isSyncing}
              title="Sincronizar dados com Firebase"
              className="p-2 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition"
            >
              <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin text-amber-500' : ''}`} />
            </button>

            {/* Quick Export Excel */}
            <button
              onClick={onExportExcel}
              title="Exportar planilha Excel (.xlsx)"
              className="hidden lg:flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg transition"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
              <span>Excel</span>
            </button>

            {/* Quick Export PDF */}
            <button
              onClick={onExportPdf}
              title="Exportar relatório PDF"
              className="hidden lg:flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg transition"
            >
              <FileText className="w-3.5 h-3.5 text-rose-500" />
              <span>PDF</span>
            </button>

            {/* Dark / Light Toggle */}
            <button
              onClick={() => setIsDarkMode(!isDarkMode)}
              title={isDarkMode ? 'Alternar para Modo Claro' : 'Alternar para Modo Escuro'}
              className="p-2 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition"
            >
              {isDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {/* User Profile switcher */}
            {currentUser && (
              <button
                onClick={onSwitchUser}
                title="Trocar usuário"
                className="flex items-center gap-2 pl-2 border-l border-slate-200 dark:border-slate-800 text-left"
              >
                <div className="w-8 h-8 rounded-lg bg-slate-200 dark:bg-slate-700 flex items-center justify-center font-bold text-xs text-slate-700 dark:text-slate-300">
                  {currentUser.name.charAt(0)}
                </div>
                <div className="hidden xl:block">
                  <div className="text-xs font-bold text-slate-900 dark:text-slate-100 leading-tight">
                    {currentUser.name}
                  </div>
                  <div className="text-[10px] text-slate-400 capitalize">{currentUser.role}</div>
                </div>
              </button>
            )}
          </div>
        </div>

        {/* Mobile Navigation bar */}
        <div className="md:hidden flex items-center gap-1 pb-2 overflow-x-auto no-scrollbar">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setCurrentTab(item.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg transition shrink-0 ${
                  isActive
                    ? 'bg-amber-500 text-slate-950 font-bold'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
};
