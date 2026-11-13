import React, { useState, useEffect } from 'react';
import { Copy, ArrowRight, Store, CheckSquare, Square, AlertTriangle, X, Check } from 'lucide-react';
import { StoreData } from '../services/storage';

interface StoreReplicationModalProps {
  isOpen: boolean;
  onClose: () => void;
  stores: Record<string, StoreData>;
  currentStoreId: string;
  onReplicate: (
    targetStoreIds: string[],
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

  const [selectedTargetIds, setSelectedTargetIds] = useState<string[]>(() =>
    targetOptions[0]?.id ? [targetOptions[0].id] : []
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

  // Sync valid default selection whenever modal opens or currentStoreId changes
  useEffect(() => {
    if (isOpen) {
      const validIds = targetOptions.map((s) => s.id);
      setSelectedTargetIds((prev) => {
        const filtered = prev.filter((id) => validIds.includes(id));
        return filtered.length > 0 ? filtered : validIds[0] ? [validIds[0]] : [];
      });
      setConfirmedRisk(false);
      setSuccessMsg(false);
    }
  }, [isOpen, currentStoreId]);

  if (!isOpen) return null;

  const toggleTargetStore = (storeId: string) => {
    setSelectedTargetIds((prev) =>
      prev.includes(storeId) ? prev.filter((id) => id !== storeId) : [...prev, storeId]
    );
  };

  const toggleAllTargets = () => {
    if (selectedTargetIds.length === targetOptions.length) {
      setSelectedTargetIds([]);
    } else {
      setSelectedTargetIds(targetOptions.map((s) => s.id));
    }
  };

  const toggleModule = (key: keyof typeof modules) => {
    setModules((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const hasSelectedModules = Object.values(modules).some(Boolean);
  const selectedTargets = targetOptions.filter((s) => selectedTargetIds.includes(s.id));
  const targetNamesText = selectedTargets.map((s) => s.name).join(', ');
  const allTargetsSelected =
    targetOptions.length > 0 && selectedTargetIds.length === targetOptions.length;

  const handleExecute = () => {
    if (selectedTargetIds.length === 0 || !hasSelectedModules) return;

    onReplicate(selectedTargetIds, modules);
    setSuccessMsg(true);
    setTimeout(() => {
      setSuccessMsg(false);
      onClose();
    }, 1000);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
    >
      <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full max-h-[90vh] shadow-2xl overflow-hidden border border-slate-100 dark:border-slate-800 flex flex-col">
        {/* Header */}
        <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-amber-50/60 dark:bg-amber-950/20 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-600 text-white flex items-center justify-center shadow-sm shadow-amber-200 dark:shadow-none">
              <Copy className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">
                Replicar Dados Entre Lojas
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Copie fichas, insumos ou parâmetros da loja atual para uma ou mais filiais
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-5 space-y-5 overflow-y-auto flex-1">
          {/* Origin & Destinations */}
          <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200/80 dark:border-slate-700/80 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-0.5">
                  Loja de Origem
                </span>
                <div className="flex items-center gap-2 text-slate-800 dark:text-slate-100 font-bold text-sm">
                  <Store className="w-4 h-4 text-amber-600" />
                  <span>{sourceStore?.name || currentStoreId}</span>
                </div>
              </div>

              <div className="p-1.5 bg-white dark:bg-slate-900 rounded-full border border-slate-200 dark:border-slate-700 text-slate-400 shrink-0">
                <ArrowRight className="w-4 h-4" />
              </div>

              <div className="text-right">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-0.5">
                  Lojas de Destino
                </span>
                <span className="text-xs font-bold text-amber-600 dark:text-amber-400">
                  {selectedTargets.length} de {targetOptions.length} selecionada(s)
                </span>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-200/70 dark:border-slate-700/70">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  Marque uma ou mais filiais de destino:
                </span>
                {targetOptions.length > 1 && (
                  <button
                    type="button"
                    onClick={toggleAllTargets}
                    className="text-xs text-amber-600 dark:text-amber-400 hover:underline font-semibold cursor-pointer"
                  >
                    {allTargetsSelected ? 'Desmarcar todas' : 'Selecionar todas'}
                  </button>
                )}
              </div>

              {targetOptions.length === 0 ? (
                <p className="text-xs text-slate-400 italic py-2">
                  Não há outras lojas cadastradas para replicação.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {targetOptions.map((s) => {
                    const isChecked = selectedTargetIds.includes(s.id);
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => toggleTargetStore(s.id)}
                        className={`px-3 py-2 rounded-xl border text-left flex items-center gap-2.5 transition-colors cursor-pointer ${
                          isChecked
                            ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-400 dark:border-amber-700 text-slate-900 dark:text-slate-100'
                            : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-600'
                        }`}
                      >
                        <span className="text-amber-600 shrink-0">
                          {isChecked ? (
                            <CheckSquare className="w-4 h-4" />
                          ) : (
                            <Square className="w-4 h-4 text-slate-300 dark:text-slate-600" />
                          )}
                        </span>
                        <span className="text-xs font-bold truncate">📍 {s.name}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Module selection */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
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
                className="text-xs text-amber-600 dark:text-amber-400 hover:text-amber-700 font-semibold cursor-pointer"
              >
                {Object.values(modules).every(Boolean) ? 'Desmarcar todos' : 'Selecionar todos'}
              </button>
            </div>

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => toggleModule('products')}
                className={`w-full p-3 rounded-xl border text-left flex items-start gap-3 transition-colors cursor-pointer ${
                  modules.products
                    ? 'bg-amber-50/50 dark:bg-amber-950/30 border-amber-300 dark:border-amber-700 text-slate-800 dark:text-slate-100'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-500'
                }`}
              >
                <div className="mt-0.5 text-amber-600">
                  {modules.products ? (
                    <CheckSquare className="w-4 h-4" />
                  ) : (
                    <Square className="w-4 h-4 text-slate-300 dark:text-slate-600" />
                  )}
                </div>
                <div>
                  <div className="font-semibold text-sm">Fichas Técnicas & Produtos</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Todas as receitas, composições por canal (Delivery, Loja Padrão, Express) e preços
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => toggleModule('ingredients')}
                className={`w-full p-3 rounded-xl border text-left flex items-start gap-3 transition-colors cursor-pointer ${
                  modules.ingredients
                    ? 'bg-amber-50/50 dark:bg-amber-950/30 border-amber-300 dark:border-amber-700 text-slate-800 dark:text-slate-100'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-500'
                }`}
              >
                <div className="mt-0.5 text-amber-600">
                  {modules.ingredients ? (
                    <CheckSquare className="w-4 h-4" />
                  ) : (
                    <Square className="w-4 h-4 text-slate-300 dark:text-slate-600" />
                  )}
                </div>
                <div>
                  <div className="font-semibold text-sm">Base de Custos de Insumos</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Todos os ingredientes, custos unitários, fatores de perda e fornecedores
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => toggleModule('subRecipes')}
                className={`w-full p-3 rounded-xl border text-left flex items-start gap-3 transition-colors cursor-pointer ${
                  modules.subRecipes
                    ? 'bg-amber-50/50 dark:bg-amber-950/30 border-amber-300 dark:border-amber-700 text-slate-800 dark:text-slate-100'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-500'
                }`}
              >
                <div className="mt-0.5 text-amber-600">
                  {modules.subRecipes ? (
                    <CheckSquare className="w-4 h-4" />
                  ) : (
                    <Square className="w-4 h-4 text-slate-300 dark:text-slate-600" />
                  )}
                </div>
                <div>
                  <div className="font-semibold text-sm">Cálculos de Sub-receitas</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Bases pré-prontas, perda de peso em preparo e custos calculados
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => toggleModule('markupConfig')}
                className={`w-full p-3 rounded-xl border text-left flex items-start gap-3 transition-colors cursor-pointer ${
                  modules.markupConfig
                    ? 'bg-amber-50/50 dark:bg-amber-950/30 border-amber-300 dark:border-amber-700 text-slate-800 dark:text-slate-100'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-500'
                }`}
              >
                <div className="mt-0.5 text-amber-600">
                  {modules.markupConfig ? (
                    <CheckSquare className="w-4 h-4" />
                  ) : (
                    <Square className="w-4 h-4 text-slate-300 dark:text-slate-600" />
                  )}
                </div>
                <div>
                  <div className="font-semibold text-sm">Parâmetros de Markup & Custos Fixos</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Custos operacionais, despesas, impostos, taxas e kit viagem
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => toggleModule('categories')}
                className={`w-full p-3 rounded-xl border text-left flex items-start gap-3 transition-colors cursor-pointer ${
                  modules.categories
                    ? 'bg-amber-50/50 dark:bg-amber-950/30 border-amber-300 dark:border-amber-700 text-slate-800 dark:text-slate-100'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-500'
                }`}
              >
                <div className="mt-0.5 text-amber-600">
                  {modules.categories ? (
                    <CheckSquare className="w-4 h-4" />
                  ) : (
                    <Square className="w-4 h-4 text-slate-300 dark:text-slate-600" />
                  )}
                </div>
                <div>
                  <div className="font-semibold text-sm">Categorias Cadastradas</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Lista de categorias personalizadas para filtros e relatórios
                  </div>
                </div>
              </button>
            </div>
          </div>

          {/* Warning box */}
          <div className="p-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-xl flex items-start gap-2.5 text-amber-800 dark:text-amber-300 text-xs leading-relaxed">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <strong>Atenção:</strong> Os módulos marcados{' '}
              {selectedTargets.length > 0 ? (
                <>
                  em <span className="font-bold underline">{targetNamesText}</span>
                </>
              ) : (
                'nas lojas selecionadas'
              )}{' '}
              serão substituídos pelos dados da loja{' '}
              <span className="font-bold">{sourceStore?.name}</span>. Esta ação ficará
              registrada no log de auditoria do sistema.
            </div>
          </div>

          {/* Confirm checkbox */}
          <label className="flex items-start gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={confirmedRisk}
              onChange={(e) => setConfirmedRisk(e.target.checked)}
              className="rounded text-amber-600 focus:ring-amber-500 w-4 h-4 border-slate-300 mt-0.5"
            />
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              {selectedTargets.length === 0
                ? 'Selecione ao menos uma loja de destino acima'
                : selectedTargets.length === 1
                ? `Estou ciente e desejo sobrescrever os dados em ${targetNamesText}`
                : `Estou ciente e desejo sobrescrever os dados nas ${selectedTargets.length} lojas selecionadas (${targetNamesText})`}
            </span>
          </label>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 flex items-center justify-between shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            Cancelar
          </button>

          <button
            type="button"
            disabled={!hasSelectedModules || selectedTargetIds.length === 0 || !confirmedRisk}
            onClick={handleExecute}
            className="px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-40 text-white text-xs font-bold transition-all shadow-sm shadow-amber-200 dark:shadow-none flex items-center gap-2 cursor-pointer"
          >
            {successMsg ? (
              <>
                <Check className="w-4 h-4 text-white" />
                Dados Replicados!
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                {selectedTargets.length === 1
                  ? `Replicar para ${selectedTargets[0].name}`
                  : `Replicar para ${selectedTargets.length} Lojas`}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
