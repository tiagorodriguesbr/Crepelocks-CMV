import React, { useState } from 'react';
import { Copy, ArrowRight, Store, CheckSquare, Square, AlertTriangle, X, Check } from 'lucide-react';
import { StoreData } from '../services/storage';

interface StoreReplicationModalProps {
  isOpen: boolean;
  onClose: () => void;
  stores: Record<string, StoreData>;
  currentStoreId: string;
  onReplicate: (
    targetStoreId: string,
    modules: {
      products: boolean;
      ingredients: boolean;
      subRecipes: boolean;
      markupConfig: boolean;
      categories: boolean;
    }
  ) => void;
}

export const StoreReplicationModal: React.FC<StoreReplicationModalProps> = ({
  isOpen,
  onClose,
  stores,
  currentStoreId,
  onReplicate,
}) => {
  const sourceStore = stores[currentStoreId];
  const targetOptions = Object.values(stores).filter((s) => s.id !== currentStoreId);

  const [targetStoreId, setTargetStoreId] = useState<string>(
    targetOptions[0]?.id || ''
  );

  const [modules, setModules] = useState({
    products: true,
    ingredients: true,
    subRecipes: true,
    markupConfig: true,
    categories: true,
  });

  const [confirmedRisk, setConfirmedRisk] = useState(false);
  const [successMsg, setSuccessMsg] = useState(false);

  if (!isOpen) return null;

  const toggleModule = (key: keyof typeof modules) => {
    setModules((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const hasSelectedModules = Object.values(modules).some(Boolean);
  const targetStore = stores[targetStoreId];

  const handleExecute = () => {
    if (!targetStoreId || !hasSelectedModules) return;

    onReplicate(targetStoreId, modules);
    setSuccessMsg(true);
    setTimeout(() => {
      setSuccessMsg(false);
      onClose();
    }, 1200);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
    >
      <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden border border-slate-100 flex flex-col">
        {/* Header */}
        <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-amber-50/60">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-600 text-white flex items-center justify-center shadow-sm shadow-amber-200">
              <Copy className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-800">Replicar Dados Entre Lojas</h3>
              <p className="text-xs text-slate-500">
                Copie fichas, insumos ou parâmetros da loja atual para outra filial
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-200/60 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Source & Destination Display */}
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200/80 flex items-center justify-between gap-3">
            {/* Origin */}
            <div className="flex-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                Loja de Origem
              </span>
              <div className="flex items-center gap-2 text-slate-800 font-bold">
                <Store className="w-4 h-4 text-amber-600" />
                <span className="truncate">{sourceStore?.name || currentStoreId}</span>
              </div>
            </div>

            <div className="p-2 bg-white rounded-full border border-slate-200 text-slate-400 shrink-0">
              <ArrowRight className="w-4 h-4" />
            </div>

            {/* Destination */}
            <div className="flex-1">
              <label htmlFor="target-store-select" className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                Loja de Destino
              </label>
              <select
                id="target-store-select"
                aria-label="Loja de Destino"
                value={targetStoreId}
                onChange={(e) => setTargetStoreId(e.target.value)}
                className="w-full px-2.5 py-1.5 bg-white border border-amber-300 rounded-lg font-semibold text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
              >
                {targetOptions.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Module selection */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Selecione os módulos a replicar:
              </label>
              <button
                type="button"
                onClick={() => {
                  const allSelected = Object.values(modules).every(Boolean);
                  setModules({
                    products: !allSelected,
                    ingredients: !allSelected,
                    subRecipes: !allSelected,
                    markupConfig: !allSelected,
                    categories: !allSelected,
                  });
                }}
                className="text-xs text-amber-600 hover:text-amber-700 font-semibold"
              >
                {Object.values(modules).every(Boolean) ? 'Desmarcar todos' : 'Selecionar todos'}
              </button>
            </div>

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => toggleModule('products')}
                className={`w-full p-3 rounded-xl border text-left flex items-start gap-3 transition-colors ${
                  modules.products
                    ? 'bg-amber-50/50 border-amber-300 text-slate-800'
                    : 'bg-white border-slate-200 text-slate-500'
                }`}
              >
                <div className="mt-0.5 text-amber-600">
                  {modules.products ? (
                    <CheckSquare className="w-4 h-4" />
                  ) : (
                    <Square className="w-4 h-4 text-slate-300" />
                  )}
                </div>
                <div>
                  <div className="font-semibold text-sm">Fichas Técnicas & Produtos</div>
                  <div className="text-xs text-slate-500">
                    Todas as receitas, composições por canal (Delivery, Loja Padrão, Express) e preços
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => toggleModule('ingredients')}
                className={`w-full p-3 rounded-xl border text-left flex items-start gap-3 transition-colors ${
                  modules.ingredients
                    ? 'bg-amber-50/50 border-amber-300 text-slate-800'
                    : 'bg-white border-slate-200 text-slate-500'
                }`}
              >
                <div className="mt-0.5 text-amber-600">
                  {modules.ingredients ? (
                    <CheckSquare className="w-4 h-4" />
                  ) : (
                    <Square className="w-4 h-4 text-slate-300" />
                  )}
                </div>
                <div>
                  <div className="font-semibold text-sm">Base de Custos de Insumos</div>
                  <div className="text-xs text-slate-500">
                    Todos os ingredientes, custos unitários, fatores de perda e fornecedores
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => toggleModule('subRecipes')}
                className={`w-full p-3 rounded-xl border text-left flex items-start gap-3 transition-colors ${
                  modules.subRecipes
                    ? 'bg-amber-50/50 border-amber-300 text-slate-800'
                    : 'bg-white border-slate-200 text-slate-500'
                }`}
              >
                <div className="mt-0.5 text-amber-600">
                  {modules.subRecipes ? (
                    <CheckSquare className="w-4 h-4" />
                  ) : (
                    <Square className="w-4 h-4 text-slate-300" />
                  )}
                </div>
                <div>
                  <div className="font-semibold text-sm">Cálculos de Sub-receitas</div>
                  <div className="text-xs text-slate-500">
                    Bases pré-prontas, perda de peso em preparo e custos calculados
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => toggleModule('markupConfig')}
                className={`w-full p-3 rounded-xl border text-left flex items-start gap-3 transition-colors ${
                  modules.markupConfig
                    ? 'bg-amber-50/50 border-amber-300 text-slate-800'
                    : 'bg-white border-slate-200 text-slate-500'
                }`}
              >
                <div className="mt-0.5 text-amber-600">
                  {modules.markupConfig ? (
                    <CheckSquare className="w-4 h-4" />
                  ) : (
                    <Square className="w-4 h-4 text-slate-300" />
                  )}
                </div>
                <div>
                  <div className="font-semibold text-sm">Parâmetros de Markup & Custos Fixos</div>
                  <div className="text-xs text-slate-500">
                    Custos operacionais, despesas, impostos, taxas e kit viagem
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => toggleModule('categories')}
                className={`w-full p-3 rounded-xl border text-left flex items-start gap-3 transition-colors ${
                  modules.categories
                    ? 'bg-amber-50/50 border-amber-300 text-slate-800'
                    : 'bg-white border-slate-200 text-slate-500'
                }`}
              >
                <div className="mt-0.5 text-amber-600">
                  {modules.categories ? (
                    <CheckSquare className="w-4 h-4" />
                  ) : (
                    <Square className="w-4 h-4 text-slate-300" />
                  )}
                </div>
                <div>
                  <div className="font-semibold text-sm">Categorias Cadastradas</div>
                  <div className="text-xs text-slate-500">
                    Lista de categorias personalizadas para filtros e relatórios
                  </div>
                </div>
              </button>
            </div>
          </div>

          {/* Warning box */}
          <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-2.5 text-amber-800 text-xs leading-relaxed">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <strong>Atenção:</strong> Os módulos marcados na loja{' '}
              <span className="font-bold underline">{targetStore?.name}</span> serão substituídos
              pelos dados da loja <span className="font-bold">{sourceStore?.name}</span>. Esta ação
              ficará registrada no log de auditoria do sistema.
            </div>
          </div>

          {/* Confirm checkbox */}
          <label className="flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={confirmedRisk}
              onChange={(e) => setConfirmedRisk(e.target.checked)}
              className="rounded text-amber-600 focus:ring-amber-500 w-4 h-4 border-slate-300"
            />
            <span className="text-xs font-semibold text-slate-700">
              Estou ciente e desejo sobrescrever os dados em {targetStore?.name}
            </span>
          </label>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-100 transition-colors"
          >
            Cancelar
          </button>

          <button
            type="button"
            disabled={!hasSelectedModules || !targetStoreId || !confirmedRisk}
            onClick={handleExecute}
            className="px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-40 text-white text-xs font-bold transition-all shadow-sm shadow-amber-200 flex items-center gap-2"
          >
            {successMsg ? (
              <>
                <Check className="w-4 h-4 text-white" />
                Dados Replicados!
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                Replicar para {targetStore?.name}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
