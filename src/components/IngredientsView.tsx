import React, { useState, useMemo } from 'react';
import { Ingredient } from '../data/initialData';
import {
  Search,
  Plus,
  Trash2,
  Edit2,
  Check,
  Filter,
  Wheat,
  X,
} from 'lucide-react';

interface IngredientsViewProps {
  ingredients: Ingredient[];
  onUpdateIngredient: (id: string, updates: Partial<Ingredient>) => void;
  onAddIngredient: (ingredient: Omit<Ingredient, 'id'>) => void;
  onDeleteIngredient: (id: string) => void;
  canEdit: boolean;
}

export const IngredientsView: React.FC<IngredientsViewProps> = ({
  ingredients,
  onUpdateIngredient,
  onAddIngredient,
  onDeleteIngredient,
  canEdit,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('todos');

  // Inline name editing state
  const [editingNameId, setEditingNameId] = useState<string | null>(null);
  const [editNameVal, setEditNameVal] = useState<string>('');
  const [editCatVal, setEditCatVal] = useState<string>('');

  // Modal states
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  // New ingredient form state
  const [newForm, setNewForm] = useState<Omit<Ingredient, 'id'>>({
    name: '',
    category: 'Geral',
    unit: 'kg',
    costPerKg: 20.0,
    cost: 0.02,
    isSubRecipe: false,
  });

  const categories = useMemo(() => {
    const set = new Set(ingredients.map((i) => i.category || 'Geral'));
    return Array.from(set).sort();
  }, [ingredients]);

  const filteredIngredients = useMemo(() => {
    return ingredients.filter((ing) => {
      // Exclude sub-recipes / manufactured preparations from Base de Custos as requested
      if (ing.isSubRecipe) return false;
      const matchesSearch = ing.name.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory = selectedCategory === 'todos' || ing.category === selectedCategory;
      return matchesSearch && matchesCategory;
    });
  }, [ingredients, searchTerm, selectedCategory]);

  const handlePriceChange = (id: string, unit: string, newPrice: number) => {
    const isPerUnit = unit === 'un';
    const costPerGram = isPerUnit ? newPrice : Number((newPrice / 1000).toFixed(4));
    onUpdateIngredient(id, {
      costPerKg: newPrice,
      cost: costPerGram,
    });
  };

  const startEditingName = (ing: Ingredient) => {
    if (!canEdit) return;
    setEditingNameId(ing.id);
    setEditNameVal(ing.name);
    setEditCatVal(ing.category || 'Geral');
  };

  const saveEditingName = (id: string) => {
    if (!editNameVal.trim()) return;
    onUpdateIngredient(id, {
      name: editNameVal.trim(),
      category: editCatVal.trim() || 'Geral',
    });
    setEditingNameId(null);
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newForm.name.trim()) return;
    const isPerUnit = newForm.unit === 'un';
    const costPerGram = isPerUnit
      ? newForm.costPerKg
      : Number((newForm.costPerKg / 1000).toFixed(4));

    onAddIngredient({
      ...newForm,
      cost: costPerGram,
    });
    setIsAddModalOpen(false);
    setNewForm({
      name: '',
      category: 'Geral',
      unit: 'kg',
      costPerKg: 20.0,
      cost: 0.02,
      isSubRecipe: false,
    });
  };

  return (
    <div className="space-y-6">
      {/* Intro Banner */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Wheat className="w-5 h-5 text-red-500" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              Base de Custos dos Insumos Brutos (Edição Direta Estilo Excel)
            </h2>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Digite o valor pago por <strong>Kg</strong>, <strong>Litro</strong> ou <strong>Unidade</strong> diretamente no campo da tabela. O sistema recalcula instantaneamente os custos de sub-receitas, fichas técnicas e precificação.
          </p>
        </div>

        {canEdit && (
          <button
            onClick={() => setIsAddModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl bg-red-600 hover:bg-red-500 text-white transition shadow-xs shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Cadastrar Insumo</span>
          </button>
        )}
      </div>

      {/* Control Toolbar */}
      <div className="bg-white dark:bg-slate-900 p-4 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar por insumo..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-1 focus:ring-red-500 text-slate-900 dark:text-slate-100"
          />
        </div>

        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-slate-400" />
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-700 dark:text-slate-300 focus:outline-none"
          >
            <option value="todos">Todas as Categorias ({ingredients.length} insumos)</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Clean Insumos Table (Focus on Name, Category, Unit, Cost per Kg, Cost per g, Actions) */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto max-h-[75vh] overflow-y-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead className="sticky top-0 z-10 bg-slate-100 dark:bg-slate-800/90 backdrop-blur-xs border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 text-xs uppercase tracking-wider font-semibold">
              <tr>
                <th className="py-3.5 px-4">Nome do Insumo (Clique p/ Editar)</th>
                <th className="py-3.5 px-3">Categoria</th>
                <th className="py-3.5 px-3 text-center">Unidade</th>
                <th className="py-3.5 px-3 text-right">Preço Custo por Kg / Un (R$)</th>
                <th className="py-3.5 px-3 text-right">Custo Efetivo / Grama</th>
                <th className="py-3.5 px-4 text-center w-20">Excluir</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-normal">
              {filteredIngredients.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    Nenhum insumo encontrado com os filtros atuais.
                  </td>
                </tr>
              ) : (
                filteredIngredients.map((ing) => {
                  const isEditingName = editingNameId === ing.id;
                  const displayCostKg = ing.costPerKg ? ing.costPerKg : ing.cost * (ing.unit === 'un' ? 1 : 1000);

                  return (
                    <tr
                      key={ing.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/30 transition-colors"
                    >
                      {/* Name with inline rename autonomy */}
                      <td className="py-3.5 px-4">
                        {isEditingName ? (
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              value={editNameVal}
                              onChange={(e) => setEditNameVal(e.target.value)}
                              className="px-2 py-1 text-xs font-bold bg-white dark:bg-slate-800 border border-red-500 rounded-lg text-slate-900 dark:text-slate-100 w-48"
                              autoFocus
                            />
                            <button
                              onClick={() => saveEditingName(ing.id)}
                              className="p-1.5 bg-emerald-600 text-white rounded-lg hover:bg-emerald-500 cursor-pointer"
                              title="Salvar"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => setEditingNameId(null)}
                              className="p-1.5 bg-slate-200 dark:bg-slate-700 rounded-lg text-slate-600 dark:text-slate-300 cursor-pointer"
                              title="Cancelar"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <div
                            onClick={() => startEditingName(ing)}
                            className="font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2 group cursor-pointer"
                            title="Clique para renomear este insumo"
                          >
                            <span className="group-hover:text-red-600 dark:group-hover:text-red-400 transition-colors">
                              {ing.name}
                            </span>
                            <Edit2 className="w-3 h-3 text-slate-300 dark:text-slate-600 opacity-0 group-hover:opacity-100 transition-opacity" />
                            {ing.isSubRecipe && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded font-bold uppercase bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300">
                                Sub-Receita
                              </span>
                            )}
                          </div>
                        )}
                      </td>

                      {/* Category */}
                      <td className="py-3.5 px-3">
                        <span className="text-xs px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                          {ing.category}
                        </span>
                      </td>

                      {/* Unit */}
                      <td className="py-3.5 px-3 text-center font-mono text-xs uppercase text-slate-500">
                        {ing.unit}
                      </td>

                      {/* Direct inline input for price per kg / unit (Excel style) */}
                      <td className="py-3.5 px-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <span className="text-xs text-slate-400 font-mono">R$</span>
                          <input
                            type="number"
                            step="0.01"
                            disabled={!canEdit}
                            value={displayCostKg}
                            onChange={(e) =>
                              handlePriceChange(
                                ing.id,
                                ing.unit,
                                parseFloat(e.target.value) || 0
                              )
                            }
                            className="w-28 px-2 py-1 text-right text-xs font-mono font-bold bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-emerald-600 dark:text-emerald-400 focus:outline-none focus:border-red-500"
                          />
                        </div>
                      </td>

                      {/* Cost per Gram */}
                      <td className="py-3.5 px-3 text-right font-mono text-xs text-slate-500 tabular-nums">
                        R$ {ing.cost.toFixed(4)}/{ing.unit === 'kg' ? 'g' : ing.unit === 'l' ? 'ml' : 'un'}
                      </td>

                      {/* Actions: Delete */}
                      <td className="py-3.5 px-4 text-center">
                        {canEdit && (
                          <button
                            onClick={() => {
                              if (confirm(`Deseja remover o insumo "${ing.name}" da base de custos?`)) {
                                onDeleteIngredient(ing.id);
                              }
                            }}
                            className="p-1.5 text-slate-400 hover:text-rose-500 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/30 transition cursor-pointer"
                            title="Excluir Insumo"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: Cadastrar Novo Insumo */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Cadastrar Novo Insumo Bruto
              </h3>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Nome do Insumo
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Queijo Muçarela Ralada"
                  value={newForm.name}
                  onChange={(e) => setNewForm({ ...newForm, name: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none"
                  autoFocus
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    Categoria
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Queijos, Carnes..."
                    value={newForm.category}
                    onChange={(e) =>
                      setNewForm({ ...newForm, category: e.target.value })
                    }
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    Unidade de Compra
                  </label>
                  <select
                    value={newForm.unit}
                    onChange={(e) =>
                      setNewForm({ ...newForm, unit: e.target.value })
                    }
                    className="w-full px-2.5 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                  >
                    <option value="kg">Quilo (kg)</option>
                    <option value="l">Litro (l)</option>
                    <option value="un">Unidade (un)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Preço Pago por Kg / Litro / Unidade (R$)
                </label>
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-mono text-slate-400">R$</span>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={newForm.costPerKg}
                    onChange={(e) =>
                      setNewForm({
                        ...newForm,
                        costPerKg: parseFloat(e.target.value) || 0,
                      })
                    }
                    className="w-full px-3 py-2 text-sm font-mono font-bold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold text-white bg-red-600 hover:bg-red-500 rounded-lg cursor-pointer transition shadow-xs"
                >
                  Confirmar Cadastro
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
