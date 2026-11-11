import React, { useState } from 'react';
import { SystemUser, AuditLog } from '../data/initialData';
import { Users, ShieldCheck, Plus, Trash2, Edit2, Check, X, Key, Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { ConfirmModal } from './ConfirmModal';

interface UsersAndAuditViewProps {
  currentUser: SystemUser;
  users: SystemUser[];
  stores?: { id: string; name: string }[];
  auditLogs: AuditLog[];
  onAddUser: (user: Omit<SystemUser, 'id' | 'createdAt'>) => void;
  onUpdateUser: (id: string, updates: Partial<SystemUser>) => void;
  onDeleteUser: (id: string) => void;
  onToggleTwoFactor: (enabled: boolean) => void;
}

export const UsersAndAuditView: React.FC<UsersAndAuditViewProps> = ({
  currentUser,
  users,
  stores = [],
  auditLogs,
  onAddUser,
  onUpdateUser,
  onDeleteUser,
  onToggleTwoFactor,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'users' | 'audit'>('users');
  const [isAddUserOpen, setIsAddUserOpen] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);

  // New User Form State
  const [newUserForm, setNewUserForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'franqueado' as 'admin_master' | 'admin' | 'franqueado',
    storeAccess: (stores[0]?.id || 'all') as 'all' | string,
  });

  // Edit User Modal State
  const [editingUser, setEditingUser] = useState<SystemUser | null>(null);
  const [editForm, setEditForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'franqueado' as 'admin_master' | 'admin' | 'franqueado',
    storeAccess: 'all' as 'all' | string,
  });
  const [showEditPassword, setShowEditPassword] = useState(false);
  const [revealedPasswords, setRevealedPasswords] = useState<Record<string, boolean>>({});
  const [userToDelete, setUserToDelete] = useState<SystemUser | null>(null);
  const [genericConfirm, setGenericConfirm] = useState<{
    title: string;
    message: string;
    confirmLabel?: string;
    variant?: 'danger' | 'warning' | 'primary';
    action: () => void;
  } | null>(null);

  const isAdmin =
    currentUser.role === 'admin_master' ||
    currentUser.role === 'admin' ||
    currentUser.role === 'gerente';

  const handleCreateUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserForm.name.trim() || !newUserForm.email.trim()) return;

    const dataToAdd = {
      name: newUserForm.name.trim(),
      email: newUserForm.email.toLowerCase().trim(),
      password: newUserForm.password.trim() || '123456',
      role: newUserForm.role,
      storeAccess: newUserForm.storeAccess,
      twoFactorEnabled: false,
    };

    // Close user form modal so ConfirmModal displays without z-index/overlay conflict
    setIsAddUserOpen(false);

    setGenericConfirm({
      title: 'Confirmar Criação de Usuário',
      message: `Deseja criar a conta de "${dataToAdd.name}" (${dataToAdd.email}) com o nível "${
        dataToAdd.role === 'admin_master'
          ? 'Administrador Master'
          : dataToAdd.role === 'admin'
          ? 'Administrador'
          : 'Franqueado'
      }"?`,
      confirmLabel: 'Sim, Criar Conta',
      variant: 'primary',
      action: () => {
        onAddUser(dataToAdd);
        setNewUserForm({
          name: '',
          email: '',
          password: '',
          role: 'franqueado',
          storeAccess: stores[0]?.id || 'all',
        });
      },
    });
  };

  const startEditUser = (user: SystemUser) => {
    setEditingUser(user);
    setEditForm({
      name: user.name,
      email: user.email,
      password: user.password || '',
      role: (user.role === 'admin_master'
        ? 'admin_master'
        : user.role === 'admin'
        ? 'admin'
        : 'franqueado') as 'admin_master' | 'admin' | 'franqueado',
      storeAccess: user.storeAccess || 'all',
    });
    setShowEditPassword(false);
  };

  const handleSaveEditUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser || !editForm.name.trim() || !editForm.email.trim()) return;

    const targetId = editingUser.id;
    const targetName = editForm.name.trim();
    const updates = {
      name: editForm.name.trim(),
      email: editForm.email.toLowerCase().trim(),
      password: editForm.password.trim(),
      role: editForm.role,
      storeAccess: editForm.storeAccess,
    };

    // Close editing modal so ConfirmModal displays cleanly
    setEditingUser(null);

    setGenericConfirm({
      title: 'Confirmar Alterações de Usuário',
      message: `Deseja salvar as alterações cadastrais do usuário "${targetName}" (${updates.email})?`,
      confirmLabel: 'Sim, Salvar Alterações',
      variant: 'primary',
      action: () => {
        onUpdateUser(targetId, updates);
      },
    });
  };

  const toggleRevealPassword = (userId: string) => {
    setRevealedPasswords((prev) => ({
      ...prev,
      [userId]: !prev[userId],
    }));
  };

  return (
    <div className="space-y-6">
      {/* Sub Tabs */}
      <div className="flex border-b border-slate-200 dark:border-slate-800">
        <button
          onClick={() => setActiveSubTab('users')}
          className={`flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 transition -mb-px ${
            activeSubTab === 'users'
              ? 'border-amber-500 text-amber-600 dark:text-amber-400'
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
          }`}
        >
          <Users className="w-4 h-4" />
          Usuários & Permissões ({users.length})
        </button>
        <button
          onClick={() => setActiveSubTab('audit')}
          className={`flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 transition -mb-px ${
            activeSubTab === 'audit'
              ? 'border-amber-500 text-amber-600 dark:text-amber-400'
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
          }`}
        >
          <span>Logs de Auditoria ({auditLogs.length})</span>
        </button>
      </div>

      {activeSubTab === 'users' ? (
        <div className="space-y-6">
          {/* 2FA Security Banner */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
            <div className="flex items-start gap-3">
              <div
                className={`p-2.5 rounded-lg shrink-0 ${
                  currentUser.twoFactorEnabled
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400'
                    : 'bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400'
                }`}
              >
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  Autenticação em Duas Etapas (2FA / MFA)
                  {currentUser.twoFactorEnabled ? (
                    <span className="text-[10px] uppercase font-semibold px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-300">
                      Ativado
                    </span>
                  ) : (
                    <span className="text-[10px] uppercase font-semibold px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-300">
                      Recomendado
                    </span>
                  )}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Protege operações críticas como exclusão de fichas técnicas e alteração de preços do cardápio solicitando confirmação de 6 dígitos.
                </p>
              </div>
            </div>

            <button
              onClick={() => onToggleTwoFactor(!currentUser.twoFactorEnabled)}
              className={`px-4 py-2 text-xs font-semibold rounded-lg border transition shrink-0 ${
                currentUser.twoFactorEnabled
                  ? 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700'
                  : 'bg-amber-500 hover:bg-amber-400 text-slate-950 border-amber-600 font-bold'
              }`}
            >
              {currentUser.twoFactorEnabled ? 'Desativar 2FA' : 'Ativar 2FA para minha conta'}
            </button>
          </div>

          {/* User Management Toolbar */}
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Membros da Equipe & Papéis
              </h3>
              <p className="text-xs text-slate-500">
                Gerencie quem pode visualizar, editar custos ou administrar o sistema.
              </p>
            </div>

            {isAdmin && (
              <button
                onClick={() => setIsAddUserOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-amber-500 text-slate-950 hover:bg-amber-400 transition"
              >
                <Plus className="w-3.5 h-3.5" />
                Adicionar Usuário
              </button>
            )}
          </div>

          {/* Users Table */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 text-xs uppercase tracking-wider">
                    <th className="py-3 px-4 font-semibold">Usuário</th>
                    <th className="py-3 px-3 font-semibold">E-mail</th>
                    <th className="py-3 px-3 font-semibold">Senha</th>
                    <th className="py-3 px-3 font-semibold">Nível de Acesso (Role)</th>
                    <th className="py-3 px-3 font-semibold">Lojas Permitidas</th>
                    <th className="py-3 px-3 font-semibold">Permissões Efetivas</th>
                    <th className="py-3 px-3 font-semibold text-center">2FA</th>
                    <th className="py-3 px-4 font-semibold text-center w-24">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-normal">
                  {users.map((u) => {
                    const isCurrent = u.id === currentUser.id;
                    const storeName =
                      !u.storeAccess || u.storeAccess === 'all'
                        ? 'Todas as Lojas'
                        : stores.find((s) => s.id === u.storeAccess)?.name || u.storeAccess;
                    const isPasswordRevealed = revealedPasswords[u.id];

                    return (
                      <tr
                        key={u.id}
                        className={`hover:bg-slate-50/80 dark:hover:bg-slate-800/30 transition ${
                          isCurrent ? 'bg-amber-50/30 dark:bg-amber-950/10' : ''
                        }`}
                      >
                        {/* Name */}
                        <td className="py-3 px-4 font-medium text-slate-900 dark:text-slate-100 flex items-center gap-2">
                          <span>{u.name}</span>
                          {isCurrent && (
                            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
                              Você
                            </span>
                          )}
                        </td>

                        {/* Email */}
                        <td className="py-3 px-3 text-slate-600 dark:text-slate-400 font-mono text-xs">
                          {u.email}
                        </td>

                        {/* Password (with toggle reveal) */}
                        <td className="py-3 px-3 font-mono text-xs text-slate-600 dark:text-slate-400">
                          <div className="flex items-center gap-1.5">
                            <span>
                              {isPasswordRevealed
                                ? u.password || '123456'
                                : '••••••••'}
                            </span>
                            <button
                              onClick={() => toggleRevealPassword(u.id)}
                              className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                              title={isPasswordRevealed ? 'Ocultar senha' : 'Ver senha'}
                            >
                              {isPasswordRevealed ? (
                                <EyeOff className="w-3.5 h-3.5" />
                              ) : (
                                <Eye className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                        </td>

                        {/* Role */}
                        <td className="py-3 px-3">
                          <span
                            className={`text-xs px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wide ${
                              u.role === 'admin_master'
                                ? 'bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 ring-1 ring-amber-400/40'
                                : u.role === 'admin'
                                ? 'bg-blue-100 dark:bg-blue-950/80 text-blue-800 dark:text-blue-300 ring-1 ring-blue-400/40'
                                : 'bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 ring-1 ring-emerald-400/40'
                            }`}
                          >
                            {u.role === 'admin_master'
                              ? 'Admin Master'
                              : u.role === 'admin'
                              ? 'Administrador'
                              : 'Franqueado'}
                          </span>
                        </td>

                        {/* Store Access Column */}
                        <td className="py-3 px-3">
                          <span className="text-xs font-semibold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                            📍 {storeName}
                          </span>
                        </td>

                        {/* Permissions Description */}
                        <td className="py-3 px-3 text-xs text-slate-500">
                          {u.role === 'admin_master'
                            ? 'Edita tudo, vincula lojas, replica tudo e cria acessos'
                            : u.role === 'admin'
                            ? 'Edita tudo de qualquer loja (sem criar acessos ou replicar)'
                            : `Edita tudo apenas das lojas vinculadas (${storeName})`}
                        </td>

                        {/* 2FA Status */}
                        <td className="py-3 px-3 text-center">
                          {u.twoFactorEnabled ? (
                            <span className="text-emerald-500 text-xs font-semibold">Ativo</span>
                          ) : (
                            <span className="text-slate-400 text-xs">Desativado</span>
                          )}
                        </td>

                        {/* Actions */}
                        <td className="py-3 px-4 text-center">
                          {isAdmin ? (
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                onClick={() => startEditUser(u)}
                                title="Editar Usuário (Nome, E-mail, Senha e Permissões)"
                                className="p-1.5 rounded text-slate-400 hover:text-amber-600 dark:hover:text-amber-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              {!isCurrent && (
                                <button
                                  onClick={() => setUserToDelete(u)}
                                  title="Excluir Usuário"
                                  className="p-1.5 rounded text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          ) : (
                            <span className="text-slate-300 dark:text-slate-700 text-xs">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        /* Audit Logs Tab */
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex items-center justify-between shadow-xs">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Trilha de Auditoria & Segurança
              </h3>
              <p className="text-xs text-slate-500">
                Registro cronológico imutável de todas as alterações de preço, ficha técnica e configurações do Crepelocks.
              </p>
            </div>
            <div className="text-xs text-slate-400 font-mono">
              Total de registros: {auditLogs.length}
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 text-xs uppercase tracking-wider">
                    <th className="py-3 px-4 font-semibold w-40">Data & Hora</th>
                    <th className="py-3 px-3 font-semibold w-48">Usuário</th>
                    <th className="py-3 px-3 font-semibold w-36">Ação</th>
                    <th className="py-3 px-4 font-semibold">Detalhes da Modificação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-normal">
                  {auditLogs.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-8 text-center text-slate-400 text-xs">
                        Nenhum registro de auditoria encontrado.
                      </td>
                    </tr>
                  ) : (
                    auditLogs.map((log) => (
                      <tr
                        key={log.id}
                        className="hover:bg-slate-50/80 dark:hover:bg-slate-800/30 transition text-xs"
                      >
                        <td className="py-3 px-4 font-mono text-slate-500">
                          {new Date(log.timestamp).toLocaleString('pt-BR')}
                        </td>
                        <td className="py-3 px-3 font-medium text-slate-800 dark:text-slate-200">
                          {log.userEmail}
                        </td>
                        <td className="py-3 px-3">
                          <span
                            className={`px-2 py-0.5 rounded text-[11px] font-semibold uppercase ${
                              log.action.includes('PRECO')
                                ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                                : log.action.includes('TAXA')
                                ? 'bg-blue-100 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300'
                                : log.action.includes('EXCLUIR')
                                ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                            }`}
                          >
                            {log.action}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-slate-700 dark:text-slate-300 font-mono">
                          {log.entityName} {log.details ? `— ${log.details}` : ''}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Adicionar Novo Usuário */}
      {isAddUserOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 mb-4">
              Criar Novo Usuário
            </h3>

            <form onSubmit={handleCreateUser} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Nome Completo
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: João da Silva"
                  value={newUserForm.name}
                  onChange={(e) => setNewUserForm({ ...newUserForm, name: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  E-mail de Acesso
                </label>
                <input
                  type="email"
                  required
                  placeholder="Ex: joao@crepelocks.com.br"
                  value={newUserForm.email}
                  onChange={(e) => setNewUserForm({ ...newUserForm, email: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Senha de Acesso
                </label>
                <div className="relative">
                  <input
                    type={showNewPassword ? 'text' : 'password'}
                    required
                    placeholder="Defina a senha (mínimo 4 caracteres)"
                    value={newUserForm.password}
                    onChange={(e) => setNewUserForm({ ...newUserForm, password: e.target.value })}
                    className="w-full pl-3 pr-10 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                    title={showNewPassword ? 'Ocultar senha' : 'Ver senha'}
                  >
                    {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <p className="text-[11px] text-slate-400 mt-1">
                  Caso deixe em branco, será definida a senha padrão <strong>123456</strong>.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Nível de Acesso (Papel)
                </label>
                <select
                  value={newUserForm.role}
                  onChange={(e) => {
                    const nextRole = e.target.value as 'admin_master' | 'admin' | 'franqueado';
                    setNewUserForm({
                      ...newUserForm,
                      role: nextRole,
                      storeAccess: nextRole === 'franqueado' ? (stores[0]?.id || 'all') : 'all',
                    });
                  }}
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer"
                >
                  <option value="admin_master">Administrador Master (Edita tudo, vincula lojas, replica e cria acessos)</option>
                  <option value="admin">Administrador (Edita tudo de qualquer loja, sem replicar/criar acessos)</option>
                  <option value="franqueado">Franqueado (Edita apenas lojas vinculadas)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Acesso às Lojas
                </label>
                <select
                  value={newUserForm.storeAccess}
                  onChange={(e) => setNewUserForm({ ...newUserForm, storeAccess: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer"
                >
                  <option value="all">Todas as Lojas (Acesso Completo à Rede)</option>
                  {stores.map((s) => (
                    <option key={s.id} value={s.id}>
                      Apenas Loja {s.name}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-slate-400 mt-1">
                  Selecione se o novo usuário poderá alternar entre todas as unidades ou se terá acesso restrito a uma filial específica.
                </p>
              </div>

              <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsAddUserOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-lg cursor-pointer transition shadow-xs"
                >
                  Criar Conta
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Editar Usuário (Nome, E-mail, Senha e Papel) */}
      {editingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                Editar Dados do Usuário
              </h3>
              <button
                onClick={() => setEditingUser(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEditUser} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Nome Completo
                </label>
                <input
                  type="text"
                  required
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  E-mail de Acesso
                </label>
                <input
                  type="email"
                  required
                  value={editForm.email}
                  onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Senha de Acesso
                </label>
                <div className="relative">
                  <input
                    type={showEditPassword ? 'text' : 'password'}
                    required
                    placeholder="Digite a nova senha..."
                    value={editForm.password}
                    onChange={(e) => setEditForm({ ...editForm, password: e.target.value })}
                    className="w-full pl-3 pr-10 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setShowEditPassword(!showEditPassword)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                    title={showEditPassword ? 'Ocultar senha' : 'Ver senha'}
                  >
                    {showEditPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <p className="text-[11px] text-slate-400 mt-1">
                  Altere a senha digitando uma nova combinação acima.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Nível de Acesso (Papel)
                </label>
                <select
                  value={editForm.role}
                  onChange={(e) => {
                    const nextRole = e.target.value as 'admin_master' | 'admin' | 'franqueado';
                    setEditForm({
                      ...editForm,
                      role: nextRole,
                      storeAccess: nextRole === 'franqueado' && editForm.storeAccess === 'all' ? (stores[0]?.id || 'all') : editForm.storeAccess,
                    });
                  }}
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer"
                >
                  <option value="admin_master">Administrador Master (Edita tudo, vincula lojas, replica e cria acessos)</option>
                  <option value="admin">Administrador (Edita tudo de qualquer loja, sem replicar/criar acessos)</option>
                  <option value="franqueado">Franqueado (Edita apenas lojas vinculadas)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Acesso às Lojas
                </label>
                <select
                  value={editForm.storeAccess}
                  onChange={(e) => setEditForm({ ...editForm, storeAccess: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer"
                >
                  <option value="all">Todas as Lojas (Acesso Completo à Rede)</option>
                  {stores.map((s) => (
                    <option key={s.id} value={s.id}>
                      Apenas Loja {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-lg cursor-pointer transition shadow-xs"
                >
                  Salvar Alterações
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirmation Modal for User Deletion */}
      <ConfirmModal
        isOpen={!!userToDelete}
        title="Excluir Usuário"
        message={
          userToDelete
            ? `Deseja realmente remover o acesso do usuário "${userToDelete.name}" (${userToDelete.email})? Esta ação não pode ser desfeita.`
            : ''
        }
        confirmLabel="Sim, Remover Usuário"
        onConfirm={() => {
          if (userToDelete) {
            onDeleteUser(userToDelete.id);
            setUserToDelete(null);
          }
        }}
        onCancel={() => setUserToDelete(null)}
      />

      {/* Generic Confirmation Modal */}
      {genericConfirm && (
        <ConfirmModal
          isOpen={true}
          title={genericConfirm.title}
          message={genericConfirm.message}
          confirmLabel={genericConfirm.confirmLabel || 'Confirmar'}
          variant={genericConfirm.variant || 'primary'}
          onConfirm={() => {
            const act = genericConfirm.action;
            setGenericConfirm(null);
            act();
          }}
          onCancel={() => setGenericConfirm(null)}
        />
      )}
    </div>
  );
};
