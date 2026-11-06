import React, { useState, useMemo } from 'react';
import { SubRecipe, SubRecipeItem, Ingredient, Product } from '../data/initialData';
import {
  ChefHat,
  Search,
  Plus,
  Trash2,
  Edit2,
  Check,
  X,
  Scale,
  DollarSign,
  Wheat,
  Link as LinkIcon,
  Unlink,
  Layers,
  ChevronRight,
  Filter,
} from 'lucide-react';

interface SubRecipesViewProps {
  subRecipes: SubRecipe[];
  ingredients: Ingredient[];
  products: Product[];
  onUpdateSubRecipe: (subRecipe: SubRecipe) => void;
  onAddSubRecipe: (subRecipe: SubRecipe) => void;
  onDeleteSubRecipe: (id: string) => void;
  onUpdateProduct?: (product: Product) => void;
  canEdit: boolean;
}

export const SubRecipesView: React.FC<SubRecipesViewProps> = ({
  subRecipes,
  ingredients,
  products,
  onUpdateSubRecipe,
  onAddSubRecipe,
  onDeleteSubRecipe,
  onUpdateProduct,
  canEdit,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('todos');

  // Full-width Landscape view: selectedSubRecipe is modal/overlay when clicked
  const [selectedSubRecipe, setSelectedSubRecipe] = useState<SubRecipe | null>(null);

  // Rename sub-recipe inline
  const [isEditingName, setIsEditingName] = useState(false);
  const [nameInput, setNameInput] = useState('');

  // Modal / tab for linking management
  const [isLinkingModalOpen, setIsLinkingModalOpen] = useState(false);
  const [productSearchTerm, setProductSearchTerm] = useState('');
  const [linkingGrams, setLinkingGrams] = useState<number>(50);

  // Add item to sub-recipe form (from Base de Custos)
  const [isAddingItem, setIsAddingItem] = useState(false);
  const [selectedIngredientId, setSelectedIngredientId] = useState<string>('');
  const [newItemName, setNewItemName] = useState('');
  const [newItemUnit, setNewItemUnit] = useState('g');
  const [newItemQuantity, setNewItemQuantity] = useState<number>(100);
  const [newItemCost, setNewItemCost] = useState<number>(5.0);

  // New Sub-recipe modal
  const [isCreatingNew, setIsCreatingNew] = useState(false);
  const [newSubName, setNewSubName] = useState('');
  const [newSubCat, setNewSubCat] = useState('Recheios Salgados');
  const [newSubRendimento, setNewSubRendimento] = useState<number>(1000);
  const [newSubUnit, setNewSubUnit] = useState('g');

  const categories = useMemo(() => {
    const set = new Set(subRecipes.map((sr) => sr.category || 'Geral'));
    return Array.from(set).sort();
  }, [subRecipes]);

  const filteredSubRecipes = useMemo(() => {
    return subRecipes.filter((sr) => {
      const matchSearch =
        sr.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        sr.category.toLowerCase().includes(searchTerm.toLowerCase());
      const matchCat = selectedCategory === 'todos' || sr.category === selectedCategory;
      return matchSearch && matchCat;
    });
  }, [subRecipes, searchTerm, selectedCategory]);

  // Recalculate item cost or quantity
  const handleItemCostChange = (itemIdx: number, newCost: number) => {
    if (!selectedSubRecipe || !canEdit) return;
    const nextItems = [...selectedSubRecipe.items];
    nextItems[itemIdx] = { ...nextItems[itemIdx], cost: newCost };
    const totalCost = Number(nextItems.reduce((acc, it) => acc + it.cost, 0).toFixed(2));
    const costPerUnit =
      selectedSubRecipe.rendimento > 0
        ? Number((totalCost / selectedSubRecipe.rendimento).toFixed(4))
        : 0;

    const updated: SubRecipe = {
      ...selectedSubRecipe,
      items: nextItems,
      totalCost,
      costPerUnit,
    };
    setSelectedSubRecipe(updated);
    onUpdateSubRecipe(updated);
  };

  const handleItemQuantityChange = (itemIdx: number, newQty: number) => {
    if (!selectedSubRecipe || !canEdit) return;
    const nextItems = [...selectedSubRecipe.items];
    nextItems[itemIdx] = { ...nextItems[itemIdx], quantity: newQty };
    const updated: SubRecipe = {
      ...selectedSubRecipe,
      items: nextItems,
    };
    setSelectedSubRecipe(updated);
    onUpdateSubRecipe(updated);
  };

  const handleRendimentoChange = (newRend: number) => {
    if (!selectedSubRecipe || !canEdit) return;
    const costPerUnit =
      newRend > 0 ? Number((selectedSubRecipe.totalCost / newRend).toFixed(4)) : 0;
    const updated: SubRecipe = {
      ...selectedSubRecipe,
      rendimento: newRend,
      costPerUnit,
    };
    setSelectedSubRecipe(updated);
    onUpdateSubRecipe(updated);
  };

  const handleRemoveItem = (itemIdx: number) => {
    if (!selectedSubRecipe || !canEdit) return;
    const nextItems = selectedSubRecipe.items.filter((_, idx) => idx !== itemIdx);
    const totalCost = Number(nextItems.reduce((acc, it) => acc + it.cost, 0).toFixed(2));
    const costPerUnit =
      selectedSubRecipe.rendimento > 0
        ? Number((totalCost / selectedSubRecipe.rendimento).toFixed(4))
        : 0;

    const updated: SubRecipe = {
      ...selectedSubRecipe,
      items: nextItems,
      totalCost,
      costPerUnit,
    };
    setSelectedSubRecipe(updated);
    onUpdateSubRecipe(updated);
  };

  // When an ingredient from the Base de Custos is selected, auto-fill unit & compute item cost
  const handleSelectBaseIngredient = (ingId: string) => {
    setSelectedIngredientId(ingId);
    const found = ingredients.find((i) => i.id === ingId);
    if (found) {
      setNewItemName(found.name);
      setNewItemUnit(found.unit);
      const computedCost = Number((found.cost * newItemQuantity).toFixed(2));
      setNewItemCost(computedCost);
    }
  };

  const handleItemQuantityInput = (qty: number) => {
    setNewItemQuantity(qty);
    const found = ingredients.find((i) => i.id === selectedIngredientId);
    if (found) {
      const computedCost = Number((found.cost * qty).toFixed(2));
      setNewItemCost(computedCost);
    }
  };

  const handleAddItemSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSubRecipe || !newItemName) return;

    const newItem: SubRecipeItem = {
      ingredientName: newItemName,
      unit: newItemUnit,
      quantity: newItemQuantity,
      cost: newItemCost,
    };

    const nextItems = [...selectedSubRecipe.items, newItem];
    const totalCost = Number(nextItems.reduce((acc, it) => acc + it.cost, 0).toFixed(2));
    const costPerUnit =
      selectedSubRecipe.rendimento > 0
        ? Number((totalCost / selectedSubRecipe.rendimento).toFixed(4))
        : 0;

    const updated: SubRecipe = {
      ...selectedSubRecipe,
      items: nextItems,
      totalCost,
      costPerUnit,
    };

    setSelectedSubRecipe(updated);
    onUpdateSubRecipe(updated);
    setIsAddingItem(false);
    setSelectedIngredientId('');
    setNewItemName('');
    setNewItemCost(5.0);
    setNewItemQuantity(100);
  };

  // Products linked to this sub-recipe
  const linkedProducts = useMemo(() => {
    if (!selectedSubRecipe) return [];
    const nameNorm = selectedSubRecipe.name.toLowerCase().trim();
    return products.filter((p) =>
      p.items.some((it) => it.ingredientName.toLowerCase().trim() === nameNorm)
    );
  }, [selectedSubRecipe, products]);

  // Link or unlink this sub-recipe to a product
  const handleToggleProductLink = (product: Product) => {
    if (!selectedSubRecipe || !onUpdateProduct || !canEdit) return;
    const nameNorm = selectedSubRecipe.name.toLowerCase().trim();
    const isLinked = product.items.some((it) => it.ingredientName.toLowerCase().trim() === nameNorm);

    if (isLinked) {
      // Unlink
      const nextItems = product.items.filter(
        (it) => it.ingredientName.toLowerCase().trim() !== nameNorm
      );
      onUpdateProduct({ ...product, items: nextItems });
    } else {
      // Link with current sub-recipe cost and specified grams
      const cost = Number((selectedSubRecipe.costPerUnit * linkingGrams).toFixed(4));
      const newItem = {
        ingredientName: selectedSubRecipe.name,
        weight: linkingGrams,
        unit: selectedSubRecipe.unit,
        cost,
      };
      onUpdateProduct({ ...product, items: [...product.items, newItem] });
    }
  };

  const handleCreateNewSubRecipe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubName) return;

    const created: SubRecipe = {
      id: `sub_${Date.now()}`,
      name: newSubName.toUpperCase(),
      category: newSubCat,
      unit: newSubUnit,
      rendimento: newSubRendimento,
      totalCost: 0,
      costPerUnit: 0,
      items: [],
    };

    onAddSubRecipe(created);
    setSelectedSubRecipe(created);
    setIsCreatingNew(false);
    setNewSubName('');
  };

  const saveRenamedSubRecipe = () => {
    if (!selectedSubRecipe || !nameInput.trim()) return;
    const updated = {
      ...selectedSubRecipe,
      name: nameInput.trim().toUpperCase(),
    };
    setSelectedSubRecipe(updated);
    onUpdateSubRecipe(updated);
    setIsEditingName(false);
  };

  return (
    <div className="space-y-6">
      {/* Intro Header */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <ChefHat className="w-5 h-5 text-amber-500" />
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Cálculo de Receitas & Sub-Receitas Próprias
            </h2>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Aqui você define massas, recheios desfiados, cremes e molhos. Os ingredientes puxam os valores diretamente da <strong>Base de Custos</strong> e o custo por grama é integrado automaticamente nos crepes vinculados.
          </p>
        </div>

        {canEdit && (
          <button
            onClick={() => setIsCreatingNew(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 transition shadow-xs cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Nova Receita / Base</span>
          </button>
        )}
      </div>

      {/* Filter and Search Bar across full width */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative flex-1 w-full sm:w-auto">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar receita ou recheio próprio..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:border-amber-500"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Filter className="w-4 h-4 text-slate-400 shrink-0" />
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="w-full sm:w-64 px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-700 dark:text-slate-300 focus:outline-none focus:border-amber-500 cursor-pointer"
          >
            <option value="todos">Todas as Categorias ({filteredSubRecipes.length})</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Full-width Landscape Table (Matches user's desired style) */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 text-xs font-semibold">
                <th className="py-4 px-6">Receita / Preparação</th>
                <th className="py-4 px-4">Categoria</th>
                <th className="py-4 px-4 text-right">Rendimento Batelada</th>
                <th className="py-4 px-4 text-right">Custo Total</th>
                <th className="py-4 px-4 text-right">Custo Efetivo Final</th>
                <th className="py-4 px-6 text-center">Produtos Vinculados</th>
                <th className="py-4 px-4 text-center w-24">Composição</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-normal">
              {filteredSubRecipes.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    Nenhuma receita encontrada.
                  </td>
                </tr>
              ) : (
                filteredSubRecipes.map((sr) => {
                  const costPerKg =
                    sr.unit === 'g' || sr.unit === 'ml' ? sr.costPerUnit * 1000 : sr.costPerUnit;
                  const linkedCount = products.filter((p) =>
                    p.items.some(
                      (it) => it.ingredientName.toLowerCase().trim() === sr.name.toLowerCase().trim()
                    )
                  ).length;

                  return (
                    <tr
                      key={sr.id}
                      onClick={() => {
                        setSelectedSubRecipe(sr);
                        setIsEditingName(false);
                      }}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition cursor-pointer group"
                    >
                      {/* Nome */}
                      <td className="py-4 px-6 font-bold text-slate-900 dark:text-slate-100 group-hover:text-amber-500 transition-colors">
                        <div className="flex items-center gap-2">
                          <span>{sr.name}</span>
                          <span className="text-[10px] text-slate-400 font-normal">
                            ({sr.items.length} ingredientes)
                          </span>
                        </div>
                      </td>

                      {/* Categoria */}
                      <td className="py-4 px-4">
                        <span className="text-xs px-2.5 py-1 rounded-full font-semibold bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200/60 dark:border-amber-900/40">
                          {sr.category}
                        </span>
                      </td>

                      {/* Rendimento */}
                      <td className="py-4 px-4 text-right font-mono text-slate-700 dark:text-slate-300">
                        {sr.rendimento} {sr.unit}
                      </td>

                      {/* Custo Total */}
                      <td className="py-4 px-4 text-right font-mono text-slate-600 dark:text-slate-400">
                        R$ {sr.totalCost.toFixed(2)}
                      </td>

                      {/* Custo Efetivo Final */}
                      <td className="py-4 px-4 text-right font-mono font-black text-amber-600 dark:text-amber-400 text-base">
                        R$ {costPerKg.toFixed(2)}/{sr.unit === 'g' ? 'kg' : sr.unit}
                        <div className="text-[10px] font-normal text-slate-400">
                          (R$ {sr.costPerUnit.toFixed(4)}/{sr.unit})
                        </div>
                      </td>

                      {/* Produtos Vinculados */}
                      <td className="py-4 px-6 text-center">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-md font-mono font-bold text-xs border ${
                            linkedCount > 0
                              ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-900/50'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-500 border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          {linkedCount} crepes
                        </span>
                      </td>

                      {/* Ação Composição */}
                      <td className="py-4 px-4 text-center">
                        <span className="text-xs font-bold text-amber-600 dark:text-amber-400 group-hover:underline flex items-center justify-center gap-1">
                          <span>Ver Ficha</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="p-4 border-t border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-900/50 text-[11px] text-slate-400">
          *Clique em qualquer preparação da tabela para abrir e editar a composição completa da batelada e vincular aos produtos.
        </div>
      </div>

      {/* Modal / Overlay: Composição Detalhada da Receita Selecionada */}
      {selectedSubRecipe && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-4xl w-full p-6 shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4 shrink-0">
              <div className="min-w-0">
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300">
                  {selectedSubRecipe.category}
                </span>

                {isEditingName ? (
                  <div className="flex items-center gap-1.5 mt-2">
                    <input
                      type="text"
                      value={nameInput}
                      onChange={(e) => setNameInput(e.target.value)}
                      className="px-2.5 py-1 text-base font-bold bg-white dark:bg-slate-800 border border-amber-500 rounded-lg text-slate-900 dark:text-slate-100 uppercase"
                      autoFocus
                    />
                    <button
                      onClick={saveRenamedSubRecipe}
                      className="p-1.5 bg-emerald-600 text-white rounded-lg hover:bg-emerald-500 cursor-pointer"
                      title="Salvar Nome"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setIsEditingName(false)}
                      className="p-1.5 bg-slate-200 dark:bg-slate-700 rounded-lg text-slate-600 dark:text-slate-300 cursor-pointer"
                      title="Cancelar"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <div
                    onClick={() => {
                      if (canEdit) {
                        setIsEditingName(true);
                        setNameInput(selectedSubRecipe.name);
                      }
                    }}
                    className="cursor-pointer flex items-center gap-2 group mt-1"
                    title="Clique para renomear esta receita"
                  >
                    <h3 className="text-xl font-extrabold text-slate-900 dark:text-slate-100 group-hover:text-amber-500 transition-colors truncate">
                      {selectedSubRecipe.name}
                    </h3>
                    {canEdit && (
                      <Edit2 className="w-3.5 h-3.5 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                    )}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => setIsLinkingModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/20 border border-emerald-300 dark:border-emerald-800 transition cursor-pointer"
                  title="Definir em quais produtos e crepes esta receita está vinculada"
                >
                  <LinkIcon className="w-3.5 h-3.5" />
                  <span>Vincular a Produtos ({linkedProducts.length})</span>
                </button>

                {canEdit && (
                  <button
                    onClick={() => {
                      if (confirm(`Excluir o cálculo da receita "${selectedSubRecipe.name}"?`)) {
                        onDeleteSubRecipe(selectedSubRecipe.id);
                        setSelectedSubRecipe(null);
                      }
                    }}
                    className="p-2 text-slate-400 hover:text-rose-500 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/30 transition cursor-pointer"
                    title="Excluir Receita"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
                <button
                  onClick={() => setSelectedSubRecipe(null)}
                  className="p-2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg cursor-pointer"
                  title="Fechar"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* KPIs Rendimento & Custo Final */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 py-4 border-b border-slate-200 dark:border-slate-800 shrink-0">
              <div className="p-3.5 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-800">
                <div className="text-[10px] uppercase font-bold text-slate-400">
                  Custo Total da Batelada
                </div>
                <div className="text-xl font-extrabold font-mono text-slate-900 dark:text-slate-100 mt-0.5">
                  R$ {selectedSubRecipe.totalCost.toFixed(2)}
                </div>
              </div>

              <div className="p-3.5 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-800">
                <div className="text-[10px] uppercase font-bold text-slate-400">
                  Rendimento Final
                </div>
                <div className="flex items-center gap-1.5 mt-0.5">
                  {canEdit ? (
                    <input
                      type="number"
                      step="1"
                      value={selectedSubRecipe.rendimento}
                      onChange={(e) => handleRendimentoChange(parseFloat(e.target.value) || 1)}
                      className="w-24 px-2 py-0.5 text-base font-extrabold font-mono bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg"
                    />
                  ) : (
                    <span className="text-xl font-extrabold font-mono">
                      {selectedSubRecipe.rendimento}
                    </span>
                  )}
                  <span className="text-xs font-mono text-slate-400">
                    {selectedSubRecipe.unit}
                  </span>
                </div>
              </div>

              <div className="p-3.5 bg-amber-50 dark:bg-amber-950/30 rounded-xl border border-amber-200 dark:border-amber-900/40">
                <div className="text-[10px] uppercase font-bold text-amber-800 dark:text-amber-300">
                  Custo Efetivo Final
                </div>
                <div className="text-xl font-extrabold font-mono text-amber-700 dark:text-amber-400 mt-0.5">
                  R${' '}
                  {(selectedSubRecipe.unit === 'g' || selectedSubRecipe.unit === 'ml'
                    ? selectedSubRecipe.costPerUnit * 1000
                    : selectedSubRecipe.costPerUnit
                  ).toFixed(2)}
                  <span className="text-xs font-normal text-amber-600 dark:text-amber-300">
                    /{selectedSubRecipe.unit === 'g' ? 'kg' : selectedSubRecipe.unit}
                  </span>
                </div>
                <div className="text-[10px] font-mono text-amber-600/80">
                  (R$ {selectedSubRecipe.costPerUnit.toFixed(4)}/{selectedSubRecipe.unit})
                </div>
              </div>
            </div>

            {/* Scrollable Ingredients Breakdown Table */}
            <div className="flex-1 overflow-y-auto py-4 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Ingredientes da Batelada ({selectedSubRecipe.items.length})
                </h4>
                {canEdit && (
                  <button
                    onClick={() => setIsAddingItem(true)}
                    className="inline-flex items-center gap-1 px-3 py-1 text-xs font-bold rounded-lg bg-amber-500/15 text-amber-800 dark:text-amber-300 hover:bg-amber-500/25 border border-amber-300 dark:border-amber-800 transition cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Adicionar Insumo da Base
                  </button>
                )}
              </div>

              <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-slate-500 font-semibold">
                      <th className="py-2.5 px-3">Ingrediente</th>
                      <th className="py-2.5 px-3 text-right">Qtd Utilizada</th>
                      <th className="py-2.5 px-3 text-right">Custo Total (R$)</th>
                      <th className="py-2.5 px-3 text-center w-12">Excluir</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-normal">
                    {selectedSubRecipe.items.map((item, idx) => (
                      <tr
                        key={`${item.ingredientName}-${idx}`}
                        className="hover:bg-slate-50/60 dark:hover:bg-slate-800/20"
                      >
                        <td className="py-2.5 px-3 font-medium text-slate-900 dark:text-slate-100">
                          {item.ingredientName}
                        </td>

                        <td className="py-2.5 px-3 text-right">
                          {canEdit ? (
                            <div className="flex items-center justify-end gap-1">
                              <input
                                type="number"
                                step="1"
                                value={item.quantity}
                                onChange={(e) =>
                                  handleItemQuantityChange(idx, parseFloat(e.target.value) || 0)
                                }
                                className="w-16 px-1.5 py-0.5 text-right font-mono bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded"
                              />
                              <span className="text-[11px] text-slate-400 font-mono">
                                {item.unit}
                              </span>
                            </div>
                          ) : (
                            <span className="font-mono">
                              {item.quantity} {item.unit}
                            </span>
                          )}
                        </td>

                        <td className="py-2.5 px-3 text-right">
                          {canEdit ? (
                            <div className="flex items-center justify-end gap-1">
                              <span className="text-slate-400 font-mono">R$</span>
                              <input
                                type="number"
                                step="0.01"
                                value={item.cost}
                                onChange={(e) =>
                                  handleItemCostChange(idx, parseFloat(e.target.value) || 0)
                                }
                                className="w-20 px-1.5 py-0.5 text-right font-mono font-bold bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100"
                              />
                            </div>
                          ) : (
                            <span className="font-mono font-bold">
                              R$ {item.cost.toFixed(2)}
                            </span>
                          )}
                        </td>

                        <td className="py-2.5 px-3 text-center">
                          {canEdit && (
                            <button
                              onClick={() => handleRemoveItem(idx)}
                              className="p-1 text-slate-400 hover:text-rose-500 transition cursor-pointer"
                              title="Remover"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="flex items-center justify-between pt-4 border-t border-slate-200 dark:border-slate-800 shrink-0">
              <span className="text-xs text-slate-400">
                O custo calculado alimenta automaticamente todos os crepes vinculados.
              </span>
              <button
                onClick={() => setSelectedSubRecipe(null)}
                className="px-5 py-2 text-xs font-bold rounded-xl bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 hover:opacity-90 cursor-pointer"
              >
                Concluir Visualização
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Adicionar Item da Base à Sub-receita */}
      {isAddingItem && selectedSubRecipe && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 mb-1">
              Adicionar Insumo da Batelada
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Puxe diretamente o valor da <strong>Base de Custos</strong> ou digite um insumo avulso.
            </p>

            <form onSubmit={handleAddItemSubmit} className="space-y-4">
              {/* Select from Base de Custos */}
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1 flex items-center gap-1.5">
                  <Wheat className="w-3.5 h-3.5 text-amber-500" />
                  <span>Selecionar da Base de Custos</span>
                </label>
                <select
                  value={selectedIngredientId}
                  onChange={(e) => handleSelectBaseIngredient(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-amber-500"
                >
                  <option value="">-- Escolha um insumo da base --</option>
                  {ingredients
                    .filter((i) => !i.isSubRecipe)
                    .map((ing) => (
                      <option key={ing.id} value={ing.id}>
                        {ing.name} (R$ {ing.costPerKg.toFixed(2)}/{ing.unit === 'g' ? 'kg' : ing.unit})
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Nome do Ingrediente
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Frango Desfiado, Farinha de Trigo..."
                  value={newItemName}
                  onChange={(e) => setNewItemName(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    Quantidade Utilizada
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    value={newItemQuantity}
                    onChange={(e) => handleItemQuantityInput(parseFloat(e.target.value) || 0)}
                    className="w-full px-3 py-1.5 text-sm font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    Unidade
                  </label>
                  <select
                    value={newItemUnit}
                    onChange={(e) => setNewItemUnit(e.target.value)}
                    className="w-full px-3 py-1.5 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                  >
                    <option value="g">Gramas (g)</option>
                    <option value="ml">Mililitros (ml)</option>
                    <option value="un">Unidade (un)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Custo Total deste Ingrediente (R$)
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={newItemCost}
                  onChange={(e) => setNewItemCost(parseFloat(e.target.value) || 0)}
                  className="w-full px-3 py-1.5 text-sm font-mono font-bold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setIsAddingItem(false);
                    setSelectedIngredientId('');
                  }}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-lg cursor-pointer transition shadow-xs"
                >
                  Confirmar Inclusão
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Vincular Receita a Produtos / Crepes */}
      {isLinkingModalOpen && selectedSubRecipe && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-2xl w-full p-6 shadow-2xl flex flex-col max-h-[85vh]">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <LinkIcon className="w-5 h-5 text-emerald-500" />
                  <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                    Vincular "{selectedSubRecipe.name}" aos Produtos
                  </h3>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Selecione exatamente em quais crepes esta receita será usada. O custo proporcional será computado automaticamente na ficha técnica.
                </p>
              </div>
              <button
                onClick={() => setIsLinkingModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Config grams per product */}
            <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl my-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div>
                <span className="font-bold text-slate-800 dark:text-slate-200">
                  Porção Padrão ao Vincular:
                </span>
                <span className="text-slate-500 ml-1.5">
                  (Custo unitário: R$ {selectedSubRecipe.costPerUnit.toFixed(4)}/{selectedSubRecipe.unit})
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  step="1"
                  value={linkingGrams}
                  onChange={(e) => setLinkingGrams(parseFloat(e.target.value) || 1)}
                  className="w-20 px-2 py-1 text-center font-mono font-bold bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg"
                />
                <span className="font-mono text-slate-500">{selectedSubRecipe.unit}</span>
                <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400 ml-2">
                  = R$ {(selectedSubRecipe.costPerUnit * linkingGrams).toFixed(2)}
                </span>
              </div>
            </div>

            {/* Search Products */}
            <div className="relative mb-3">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Filtrar por nome do crepe ou categoria..."
                value={productSearchTerm}
                onChange={(e) => setProductSearchTerm(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
              />
            </div>

            {/* List of Products */}
            <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl">
              {products
                .filter(
                  (p) =>
                    p.name.toLowerCase().includes(productSearchTerm.toLowerCase()) ||
                    p.category.toLowerCase().includes(productSearchTerm.toLowerCase())
                )
                .map((prod) => {
                  const isLinked = prod.items.some(
                    (it) =>
                      it.ingredientName.toLowerCase().trim() ===
                      selectedSubRecipe.name.toLowerCase().trim()
                  );
                  const linkedItem = prod.items.find(
                    (it) =>
                      it.ingredientName.toLowerCase().trim() ===
                      selectedSubRecipe.name.toLowerCase().trim()
                  );

                  return (
                    <div
                      key={prod.id}
                      className={`p-3 flex items-center justify-between transition ${
                        isLinked
                          ? 'bg-emerald-50/50 dark:bg-emerald-950/20'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/30'
                      }`}
                    >
                      <div>
                        <div className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                          <span>{prod.name}</span>
                          <span className="text-[10px] font-semibold text-slate-400 uppercase">
                            ({prod.category})
                          </span>
                        </div>
                        {isLinked && linkedItem && (
                          <div className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400 mt-0.5">
                            Vinculado: {linkedItem.weight} {linkedItem.unit} (R${' '}
                            {linkedItem.cost.toFixed(2)})
                          </div>
                        )}
                      </div>

                      <button
                        onClick={() => handleToggleProductLink(prod)}
                        className={`px-3 py-1 text-xs font-bold rounded-lg border transition cursor-pointer flex items-center gap-1.5 ${
                          isLinked
                            ? 'bg-rose-50 hover:bg-rose-100 text-rose-700 border-rose-300 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800'
                            : 'bg-emerald-600 hover:bg-emerald-500 text-white border-transparent shadow-xs'
                        }`}
                      >
                        {isLinked ? (
                          <>
                            <Unlink className="w-3.5 h-3.5" />
                            <span>Desvincular</span>
                          </>
                        ) : (
                          <>
                            <LinkIcon className="w-3.5 h-3.5" />
                            <span>Vincular (+{linkingGrams} {selectedSubRecipe.unit})</span>
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
            </div>

            <div className="flex justify-end pt-3 mt-3 border-t border-slate-200 dark:border-slate-800">
              <button
                onClick={() => setIsLinkingModalOpen(false)}
                className="px-5 py-2 text-xs font-bold bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 rounded-xl cursor-pointer"
              >
                Concluir
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Criar Nova Sub-Receita */}
      {isCreatingNew && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 mb-4">
              Cadastrar Nova Sub-Receita / Base
            </h3>

            <form onSubmit={handleCreateNewSubRecipe} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Nome da Receita / Recheio
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: RECHEIO DE CARNE SECA"
                  value={newSubName}
                  onChange={(e) => setNewSubName(e.target.value)}
                  className="w-full px-3 py-2 text-sm uppercase bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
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
                    placeholder="Ex: Recheios Salgados"
                    value={newSubCat}
                    onChange={(e) => setNewSubCat(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    Rendimento Final
                  </label>
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      step="1"
                      required
                      value={newSubRendimento}
                      onChange={(e) => setNewSubRendimento(parseFloat(e.target.value) || 1)}
                      className="w-full px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                    />
                    <select
                      value={newSubUnit}
                      onChange={(e) => setNewSubUnit(e.target.value)}
                      className="px-2 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                    >
                      <option value="g">g</option>
                      <option value="ml">ml</option>
                      <option value="un">un</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsCreatingNew(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-lg"
                >
                  Criar Receita
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
