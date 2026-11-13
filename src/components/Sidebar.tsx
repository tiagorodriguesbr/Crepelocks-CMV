import React, { useState } from 'react';
import {
  DollarSign,
  Percent,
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
  ChefHat,
  Menu,
  X,
  ChevronRight,
  LogOut,
  ShieldCheck,
  Store,
  KeyRound,
} from 'lucide-react';
import { SystemUser } from '../data/initialData';
import { ConfirmModal } from './ConfirmModal';

interface SidebarProps {
  currentTab: string;
  setCurrentTab: (tab: string) => void;
  stores: { id: string; name: string }[];
  currentStoreId: string;
  onSelectStore: (storeId: string) => void;
  onAddStore?: (storeName: string) => void;
  onOpenReplication?: () => void;
  isDarkMode: boolean;
  setIsDarkMode: (val: boolean) => void;
  isOnline: boolean;
  isSyncing: boolean;
  onSync: () => void;
  onOpenImport: () => void;
  onExportExcel: () => void;
  onExportPdf: () => void;
  currentUser: SystemUser | null;
  onLogout: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentTab,
  setCurrentTab,
  stores,
  currentStoreId,
  onSelectStore,
  onAddStore,
  onOpenReplication,
  isDarkMode,
  setIsDarkMode,
  isOnline,
  isSyncing,
  onSync,
  onOpenImport,
  onExportExcel,
  onExportPdf,
  currentUser,
  onLogout,
}) => {
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isAddingStoreModal, setIsAddingStoreModal] = useState(false);
  const [newStoreInput, setNewStoreInput] = useState('');
  const [confirmStoreName, setConfirmStoreName] = useState<string | null>(null);
  const [pendingSwitchStoreId, setPendingSwitchStoreId] = useState<string | null>(null);

  const isMaster = currentUser?.role === 'admin_master';
  const isAdmin = currentUser?.role === 'admin';
  const isFranqueado = currentUser?.role === 'franqueado';

  const navItems = [
    {
      id: 'pricing',
      label: 'Precificação',
      description: 'Balcão & Delivery',
      icon: DollarSign,
      badge: '2 Abas',
    },
    {
      id: 'markup',
      label: 'Markup',
      description: 'Calculadora de Taxas',
      icon: Percent,
      badge: '4 Cards',
    },
    {
      id: 'recipes',
      label: 'Fichas Técnicas',
      description: 'Loja, Delivery e Express',
      icon: BookOpen,
      badge: '3 Abas',
    },
    {
      id: 'subrecipes',
      label: 'Cálculo de Receitas',
      description: 'Bases, Recheios e Molhos',
      icon: ChefHat,
      badge: 'Integrado',
    },
    {
      id: 'ingredients',
      label: 'Base de Custos',
      description: 'Preço por Kg / Unidade',
      icon: Wheat,
    },
    // Only Administrador Master can view and manage user accesses and audit logs
    ...(isMaster
      ? [
          {
            id: 'users',
            label: 'Acessos & Auditoria',
            description: 'Controle de Usuários',
            icon: Users,
          },
        ]
      : []),
  ];

  return (
    <>
      {/* Mobile Top Bar */}
      <div className="lg:hidden sticky top-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setIsMobileOpen(!isMobileOpen)}
            className="p-2 rounded-xl text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            {isMobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-amber-500 text-slate-950 flex items-center justify-center font-black text-sm">
              C
            </div>
            <span className="font-extrabold text-sm text-slate-900 dark:text-slate-100">
              Crepelocks
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={onSync}
            disabled={isSyncing}
            className="p-2 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 rounded-lg"
          >
            <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin text-amber-500' : ''}`} />
          </button>
          <button
            onClick={() => setIsDarkMode(!isDarkMode)}
            className="p-2 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 rounded-lg"
          >
            {isDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Backdrop for mobile */}
      {isMobileOpen && (
        <div
          onClick={() => setIsMobileOpen(false)}
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-xs lg:hidden"
        />
      )}

      {/* Main Sidebar Desktop + Drawer Mobile */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 w-64 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col justify-between transition-transform duration-200 ease-in-out lg:translate-x-0 ${
          isMobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Top Header */}
        <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center font-black text-xl shadow-xs">
              C
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-base font-extrabold text-slate-900 dark:text-slate-100 tracking-tight leading-none">
                  Crepelocks
                </span>
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-800 dark:text-amber-400 font-mono">
                  PRO
                </span>
              </div>
              <p className="text-[11px] text-slate-500 font-medium">Gestão & Precificação</p>
            </div>
          </div>

          <button
            onClick={() => setIsMobileOpen(false)}
            className="lg:hidden p-1.5 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Store Selector Dropdown (Filtered by user storeAccess) */}
        {(() => {
          const userAllowedStores =
            !currentUser?.storeAccess || currentUser.storeAccess === 'all'
              ? stores
              : stores.filter((s) => s.id === currentUser.storeAccess);

          // User role rules: Only Admin Master can create new stores or replicate data across stores
          const canAddStore = isMaster && onAddStore;
          const canReplicate = isMaster && onOpenReplication;

          return (
            <div className="px-3 pt-3">
              <div className="bg-slate-100 dark:bg-slate-800/80 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700/60">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Loja Ativa
                  </span>
                  <div className="flex items-center gap-2">
                    {canReplicate && (
                      <button
                        onClick={onOpenReplication}
                        className="text-[10px] font-bold text-slate-500 hover:text-amber-600 dark:hover:text-amber-400 hover:underline cursor-pointer"
                        title="Replicar dados para outra loja (Exclusivo Master)"
                      >
                        Replicar
                      </button>
                    )}
                    {canAddStore && (
                      <button
                        onClick={() => setIsAddingStoreModal(true)}
                        className="text-[10px] font-bold text-amber-600 dark:text-amber-400 hover:underline flex items-center gap-0.5 cursor-pointer"
                        title="Criar nova loja (replica toda a base de dados)"
                      >
                        + Nova Loja
                      </button>
                    )}
                  </div>
                </div>
                {userAllowedStores.length <= 1 ? (
                  <div className="px-2 py-1.5 text-xs font-bold bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100">
                    📍 Loja {userAllowedStores[0]?.name || stores.find((s) => s.id === currentStoreId)?.name || 'Ativa'}
                  </div>
                ) : (
                  <select
                    value={currentStoreId}
                    onChange={(e) => {
                      const nextStoreId = e.target.value;
                      if (nextStoreId && nextStoreId !== currentStoreId) {
                        setPendingSwitchStoreId(nextStoreId);
                      }
                    }}
                    className="w-full px-2 py-1.5 text-xs font-bold bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-amber-500 cursor-pointer"
                  >
                    {userAllowedStores.map((s) => (
                      <option key={s.id} value={s.id}>
                        📍 Loja {s.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>
          );
        })()}

        {/* Navigation Items */}
        <div className="flex-1 overflow-y-auto px-3 py-3 space-y-1.5">
          <div className="px-3 pb-1 text-[10px] uppercase font-bold tracking-wider text-slate-400">
            Módulos do Sistema
          </div>

          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setCurrentTab(item.id);
                  setIsMobileOpen(false);
                }}
                className={`w-full text-left p-2.5 rounded-xl transition flex items-center justify-between group ${
                  isActive
                    ? 'bg-amber-500 text-slate-950 shadow-xs font-bold'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800/60'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`p-1.5 rounded-lg shrink-0 ${
                      isActive
                        ? 'bg-slate-950/15 text-slate-950'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-500 group-hover:text-slate-900 dark:group-hover:text-slate-100'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold truncate leading-tight">{item.label}</div>
                    <div
                      className={`text-[10px] truncate ${
                        isActive ? 'text-slate-900/80' : 'text-slate-400'
                      }`}
                    >
                      {item.description}
                    </div>
                  </div>
                </div>

                {item.badge && (
                  <span
                    className={`text-[9px] px-1.5 py-0.5 rounded-md font-mono shrink-0 ${
                      isActive
                        ? 'bg-slate-950 text-white font-bold'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Bottom Actions & User Profile */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-3 bg-slate-50/50 dark:bg-slate-900/50">
          {/* Quick Exports */}
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={onExportExcel}
              className="flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg transition shadow-2xs"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
              <span>Excel</span>
            </button>
            <button
              onClick={onExportPdf}
              className="flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg transition shadow-2xs"
            >
              <FileText className="w-3.5 h-3.5 text-rose-500" />
              <span>PDF</span>
            </button>
          </div>

          {/* Sync & Theme bar */}
          <div className="flex items-center justify-between pt-1">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500">
              {isOnline ? (
                <Wifi className="w-3.5 h-3.5 text-emerald-500" />
              ) : (
                <WifiOff className="w-3.5 h-3.5 text-amber-500" />
              )}
              <span>{isOnline ? 'Conectado' : 'Offline'}</span>
            </div>

            <div className="flex items-center gap-1">
              <button
                onClick={onSync}
                disabled={isSyncing}
                title="Sincronizar com Firebase"
                className="p-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-lg transition"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin text-amber-500' : ''}`}
                />
              </button>
              <button
                onClick={() => setIsDarkMode(!isDarkMode)}
                title="Alternar tema escuro/claro"
                className="p-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-lg transition"
              >
                {isDarkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          {/* Current User Bar & Logout */}
          {currentUser && (
            <div className="p-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-between text-left shadow-2xs">
              <div className="flex items-center gap-2 min-w-0">
                <div
                  className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 ${
                    isMaster
                      ? 'bg-amber-500 text-slate-950 font-black'
                      : isAdmin
                      ? 'bg-blue-600 text-white'
                      : 'bg-emerald-600 text-white'
                  }`}
                >
                  {currentUser.name.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                    {currentUser.name}
                  </div>
                  <div className="text-[10px] font-semibold truncate">
                    {isMaster && (
                      <span className="text-amber-600 dark:text-amber-400">Admin Master</span>
                    )}
                    {isAdmin && (
                      <span className="text-blue-600 dark:text-blue-400">Administrador</span>
                    )}
                    {isFranqueado && (
                      <span className="text-emerald-600 dark:text-emerald-400">
                        Franqueado ({stores.find((s) => s.id === currentUser.storeAccess)?.name || 'Loja'})
                      </span>
                    )}
                    {!isMaster && !isAdmin && !isFranqueado && (
                      <span className="text-slate-400 capitalize">{currentUser.role}</span>
                    )}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={onLogout}
                title="Sair do Sistema / Encerrar Sessão"
                className="p-1.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition cursor-pointer shrink-0"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* Modal: Adicionar Nova Loja */}
      {isAddingStoreModal && onAddStore && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-sm w-full p-6 shadow-2xl">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 mb-1">
              Criar Nova Loja / Filial
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              A nova loja replicará imediatamente todos os crepes, insumos e markups atuais, funcionando com uma base 100% independente.
            </p>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (newStoreInput.trim()) {
                  setConfirmStoreName(newStoreInput.trim());
                }
              }}
              className="space-y-4"
            >
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Nome da Nova Loja
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Ipanema, Tijuca, Niterói..."
                  value={newStoreInput}
                  onChange={(e) => setNewStoreInput(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-amber-500"
                  autoFocus
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsAddingStoreModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-lg cursor-pointer transition shadow-xs"
                >
                  Replicar & Criar Loja
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirm Modal for Store Creation */}
      <ConfirmModal
        isOpen={!!confirmStoreName}
        title="Criar Nova Loja"
        message={
          confirmStoreName
            ? `Deseja realmente criar a unidade "${confirmStoreName}"? Ela replicará toda a base atual de crepes, insumos e markups de forma independente.`
            : ''
        }
        confirmLabel="Sim, Criar Loja"
        variant="primary"
        onConfirm={() => {
          if (confirmStoreName && onAddStore) {
            onAddStore(confirmStoreName);
            setConfirmStoreName(null);
            setNewStoreInput('');
            setIsAddingStoreModal(false);
          }
        }}
        onCancel={() => setConfirmStoreName(null)}
      />

      {/* Confirm Modal for Store Switching */}
      <ConfirmModal
        isOpen={!!pendingSwitchStoreId}
        title="Trocar de Loja Ativa"
        message={(() => {
          const currentName =
            stores.find((s) => s.id === currentStoreId)?.name || currentStoreId;
          const nextName =
            stores.find((s) => s.id === pendingSwitchStoreId)?.name ||
            pendingSwitchStoreId ||
            '';
          return `Deseja realmente mudar a loja em edição de "${currentName}" para "${nextName}"?\nTodas as telas passarão a exibir e editar os dados da unidade "${nextName}".`;
        })()}
        confirmLabel="Sim, Trocar de Loja"
        cancelLabel="Permanecer na Atual"
        variant="warning"
        onConfirm={() => {
          if (pendingSwitchStoreId) {
            onSelectStore(pendingSwitchStoreId);
            setPendingSwitchStoreId(null);
            setIsMobileOpen(false);
          }
        }}
        onCancel={() => setPendingSwitchStoreId(null)}
      />
    </>
  );
};
