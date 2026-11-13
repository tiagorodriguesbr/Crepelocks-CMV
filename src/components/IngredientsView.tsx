import React, { useState, useMemo } from 'react';
import { Ingredient, Product, RecipeItem } from '../data/initialData';
import {
  Search,
  Plus,
  Trash2,
  Edit2,
  Check,
  Filter,
  Wheat,
  X,
  Link as LinkIcon,
  Unlink,
  Zap,
  Truck,
  Store,
  Globe,
} from 'lucide-react';
import { ConfirmModal } from './ConfirmModal';
import { normalizeRecipeUnit } from '../services/storage';

interface IngredientsViewProps {
  ingredients: Ingredient[];
  products?: Product[];
  onUpdateProduct?: (product: Product) => void;
  onBatchUpdateProducts?: (products: Product[]) => void;
  onUpdateIngredient: (id: string, updates: Partial<Ingredient>) => void;
  onAddIngredient: (ingredient: Omit<Ingredient, 'id'>) => void;
  onDeleteIngredient: (id: string) => void;
  canEdit: boolean;
}

export const IngredientsView: React.FC<IngredientsViewProps> = ({
  ingredients,
  products = [],
  onUpdateProduct,
  onBatchUpdateProducts,
  onUpdateIngredient,
  onAddIngredient,
  onDeleteIngredient,
  canEdit,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('todos');

  // Deletion state using ConfirmModal (no window.confirm)
  const [ingToDelete, setIngToDelete] = useState<Ingredient | null>(null);

  // Inline name editing state
  const [editingNameId, setEditingNameId] = useState<string | null>(null);
  const [editNameVal, setEditNameVal] = useState<string>('');
  const [editCatVal, setEditCatVal] = useState<string>('');

  // Draft price inputs for table and confirmation state
  const [draftPrices, setDraftPrices] = useState<Record<string, string>>({});
  const [genericConfirm, setGenericConfirm] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    variant?: 'primary' | 'warning' | 'danger';
    confirmLabel?: string;
    cancelLabel?: string;
    onConfirm: () => void;
    onCancel?: () => void;
  } | null>(null);

  // Modal states
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  // Insumo bulk linking modal state
  const [linkingIngredient, setLinkingIngredient] = useState<Ingredient | null>(null);
  const [targetFicha, setTargetFicha] = useState<'all' | 'delivery' | 'loja' | 'express'>('all');
  const [onlyExpressInModal, setOnlyExpressInModal] = useState<boolean>(false);
  const [linkingWeight, setLinkingWeight] = useState<number>(50);
  const [linkingUnit, setLinkingUnit] = useState<string>('g');
  const [productSearch, setProductSearch] = useState<string>('');
  const [productClassificationFilter, setProductClassificationFilter] = useState<string>('todos');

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

  // Bulk linking helpers
  const getLinkedProductsCount = (ing: Ingredient, ficha?: 'all' | 'delivery' | 'loja' | 'express') => {
    if (!products) return 0;
    const ingNameNorm = ing.name.toLowerCase().trim();
    return products.filter((p) =>
      p.items.some((it) => {
        const matchesName =
          (it.ingredientId && it.ingredientId === ing.id) ||
          it.ingredientName.toLowerCase().trim() === ingNameNorm;
        if (!matchesName) return false;
        if (!ficha || ficha === 'all') return true;
        const itChan = it.channel || 'all';
        return itChan === 'all' || itChan === ficha;
      })
    ).length;
  };

  const productClassifications = useMemo(() => {
    if (!products) return [];
    const set = new Set(products.map((p) => p.classification || p.category));
    return Array.from(set).sort();
  }, [products]);

  const modalFilteredProducts = useMemo(() => {
    if (!products) return [];
    return products.filter((p) => {
      if (onlyExpressInModal) {
        const isExpress =
          p.classification === 'Crepe Midi' ||
          p.classification === 'Crepe Midi Doce' ||
          p.classification === 'Wraps' ||
          p.classification === 'Menu Café' ||
          p.name.toLowerCase().includes('express') ||
          p.name.toLowerCase().includes('midi');
        if (!isExpress) return false;
      }

      const matchSearch =
        p.name.toLowerCase().includes(productSearch.toLowerCase()) ||
        p.category.toLowerCase().includes(productSearch.toLowerCase());
      const matchClass =
        productClassificationFilter === 'todos' ||
        p.classification === productClassificationFilter ||
        p.category === productClassificationFilter;
      return matchSearch && matchClass;
    });
  }, [products, productSearch, productClassificationFilter, onlyExpressInModal]);

  const handleToggleLink = (product: Product, specificFicha?: 'all' | 'delivery' | 'loja' | 'express') => {
    if (!linkingIngredient || !onUpdateProduct || !canEdit) return;
    const ingNameNorm = linkingIngredient.name.toLowerCase().trim();
    const fichaToUse = specificFicha || targetFicha;

    const existingIndex = product.items.findIndex((it) => {
      const matchesName =
        (it.ingredientId && it.ingredientId === linkingIngredient.id) ||
        it.ingredientName.toLowerCase().trim() === ingNameNorm;
      if (!matchesName) return false;
      const itChan = it.channel || 'all';
      return fichaToUse === 'all' ? true : itChan === fichaToUse || itChan === 'all';
    });

    const isLinking = existingIndex < 0;

    if (!isLinking) {
      const nextItems = product.items.filter((_, idx) => idx !== existingIndex);
      onUpdateProduct({ ...product, items: nextItems });
    } else {
      const unitCost = linkingIngredient.cost;
      const lossMult = 1 + (linkingIngredient.lossFactor || 0);
      const computedCost = Number((unitCost * linkingWeight * lossMult).toFixed(2));
      const newItem: RecipeItem = {
        ingredientId: linkingIngredient.id,
        ingredientName: linkingIngredient.name,
        weight: linkingWeight,
        unit: normalizeRecipeUnit(linkingUnit),
        cost: computedCost,
        channel: fichaToUse,
      };
      onUpdateProduct({ ...product, items: [...product.items, newItem] });
    }
  };

  const handleUpdateLinkWeight = (product: Product, specificFicha?: 'all' | 'delivery' | 'loja' | 'express') => {
    if (!linkingIngredient || !onUpdateProduct || !canEdit) return;
    const ingNameNorm = linkingIngredient.name.toLowerCase().trim();
    const fichaToUse = specificFicha || targetFicha;
    const unitCost = linkingIngredient.cost;
    const lossMult = 1 + (linkingIngredient.lossFactor || 0);
    const computedCost = Number((unitCost * linkingWeight * lossMult).toFixed(2));

    const nextItems = product.items.map((it) => {
      const matchesName =
        (it.ingredientId && it.ingredientId === linkingIngredient.id) ||
        it.ingredientName.toLowerCase().trim() === ingNameNorm;
      const itChan = it.channel || 'all';
      if (matchesName && (fichaToUse === 'all' || itChan === fichaToUse || itChan === 'all')) {
        return {
          ...it,
          weight: linkingWeight,
          unit: normalizeRecipeUnit(linkingUnit),
          cost: computedCost,
          channel: fichaToUse,
        };
      }
      return it;
    });

    onUpdateProduct({ ...product, items: nextItems });
  };

  const handleBatchLinkAll = () => {
    if (!linkingIngredient || !canEdit || modalFilteredProducts.length === 0)
      return;
    const ingNameNorm = linkingIngredient.name.toLowerCase().trim();
    const unitCost = linkingIngredient.cost;
    const lossMult = 1 + (linkingIngredient.lossFactor || 0);
    const computedCost = Number((unitCost * linkingWeight * lossMult).toFixed(2));

    setGenericConfirm({
      isOpen: true,
      title: 'Vincular Insumo em Lote',
      message: `Deseja vincular o insumo "${linkingIngredient.name}" (${linkingWeight}${linkingUnit}) a todos os ${modalFilteredProducts.length} produtos filtrados?`,
      variant: 'primary',
      confirmLabel: 'Confirmar Vinculação em Lote',
      onConfirm: () => {
        const updatedProducts = modalFilteredProducts.map((p) => {
          const existingIndex = p.items.findIndex((it) => {
            const matchesName =
              (it.ingredientId && it.ingredientId === linkingIngredient.id) ||
              it.ingredientName.toLowerCase().trim() === ingNameNorm;
            if (!matchesName) return false;
            const itChan = it.channel || 'all';
            return targetFicha === 'all' ? true : itChan === targetFicha || itChan === 'all';
          });

          if (existingIndex >= 0) {
            const nextItems = [...p.items];
            nextItems[existingIndex] = {
              ...nextItems[existingIndex],
              weight: linkingWeight,
              unit: linkingUnit,
              cost: computedCost,
              channel: targetFicha,
            };
            return { ...p, items: nextItems };
          } else {
            const newItem: RecipeItem = {
              ingredientId: linkingIngredient.id,
              ingredientName: linkingIngredient.name,
              weight: linkingWeight,
              unit: linkingUnit,
              cost: computedCost,
              channel: targetFicha,
            };
            return { ...p, items: [...p.items, newItem] };
          }
        });

        if (onBatchUpdateProducts) {
          onBatchUpdateProducts(updatedProducts);
        } else if (onUpdateProduct) {
          updatedProducts.forEach((p) => onUpdateProduct(p));
        }
        setGenericConfirm(null);
      },
    });
  };

  const handleBatchUnlinkAll = () => {
    if (!linkingIngredient || !canEdit || modalFilteredProducts.length === 0)
      return;
    const ingNameNorm = linkingIngredient.name.toLowerCase().trim();

    setGenericConfirm({
      isOpen: true,
      title: 'Desvincular Insumo em Lote',
      message: `Deseja remover o insumo "${linkingIngredient.name}" de todos os produtos filtrados?`,
      variant: 'danger',
      confirmLabel: 'Sim, Desvincular Todos',
      onConfirm: () => {
        const updatedProducts = modalFilteredProducts
          .filter((p) =>
            p.items.some((it) => {
              const matchesName =
                (it.ingredientId && it.ingredientId === linkingIngredient.id) ||
                it.ingredientName.toLowerCase().trim() === ingNameNorm;
              if (!matchesName) return false;
              const itChan = it.channel || 'all';
              return targetFicha === 'all' ? true : itChan === targetFicha || itChan === 'all';
            })
          )
          .map((p) => {
            const nextItems = p.items.filter((it) => {
              const matchesName =
                (it.ingredientId && it.ingredientId === linkingIngredient.id) ||
                it.ingredientName.toLowerCase().trim() === ingNameNorm;
              if (!matchesName) return true;
              const itChan = it.channel || 'all';
              const shouldRemove = targetFicha === 'all' ? true : itChan === targetFicha || itChan === 'all';
              return !shouldRemove;
            });
            return { ...p, items: nextItems };
          });

        if (updatedProducts.length > 0) {
          if (onBatchUpdateProducts) {
            onBatchUpdateProducts(updatedProducts);
          } else if (onUpdateProduct) {
            updatedProducts.forEach((p) => onUpdateProduct(p));
          }
        }
        setGenericConfirm(null);
      },
    });
  };

  const handlePriceChange = (id: string, unit: string, newPrice: number) => {
    const isPerUnit = unit === 'un';
    const costPerGram = isPerUnit ? newPrice : Number((newPrice / 1000).toFixed(4));
    onUpdateIngredient(id, {
      costPerKg: Number(newPrice.toFixed(2)),
      cost: costPerGram,
    });
  };

  const handleCommitPrice = (ing: Ingredient) => {
    if (ing.isSubRecipe) return;
    const rawDraft = draftPrices[ing.id];
    if (rawDraft === undefined) return;

    const currentPrice =
      ing.costPerKg ?? (ing.unit === 'g' || ing.unit === 'ml' ? ing.cost * 1000 : ing.cost);
    const parsed = parseFloat(rawDraft.replace(',', '.'));

    if (isNaN(parsed) || parsed < 0 || Math.abs(parsed - currentPrice) < 0.005) {
      setDraftPrices((prev) => {
        const next = { ...prev };
        delete next[ing.id];
        return next;
      });
      return;
    }

    const newPrice = Number(parsed.toFixed(2));
    setGenericConfirm({
      isOpen: true,
      title: 'Alterar Custo do Insumo',
      message: `Deseja confirmar a alteração no custo de "${ing.name}"?\n- Custo anterior: R$ ${currentPrice.toFixed(2)}/${ing.unit === 'g' ? 'kg' : ing.unit}\n- Novo custo: R$ ${newPrice.toFixed(2)}/${ing.unit === 'g' ? 'kg' : ing.unit}\n\nIsso atualizará automaticamente o Cálculo de Receitas e todas as Fichas Técnicas vinculadas.`,
      variant: 'warning',
      confirmLabel: 'Confirmar Custo',
      onConfirm: () => {
        handlePriceChange(ing.id, ing.unit, newPrice);
        setDraftPrices((prev) => {
          const next = { ...prev };
          delete next[ing.id];
          return next;
        });
        setGenericConfirm(null);
      },
      onCancel: () => {
        setDraftPrices((prev) => {
          const next = { ...prev };
          delete next[ing.id];
          return next;
        });
        setGenericConfirm(null);
      },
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
    const currentIng = ingredients.find((i) => i.id === id);
    const newName = editNameVal.trim();
    const newCat = editCatVal.trim() || 'Geral';

    if (currentIng && currentIng.name === newName && currentIng.category === newCat) {
      setEditingNameId(null);
      return;
    }

    setGenericConfirm({
      isOpen: true,
      title: 'Alterar Dados do Insumo',
      message: `Deseja salvar as alterações no insumo "${currentIng?.name || id}"?\n- Nome: "${newName}"\n- Categoria: "${newCat}"`,
      variant: 'warning',
      confirmLabel: 'Confirmar Alteração',
      onConfirm: () => {
        onUpdateIngredient(id, {
          name: newName,
          category: newCat,
        });
        setEditingNameId(null);
        setGenericConfirm(null);
      },
    });
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newForm.name.trim()) return;
    const isPerUnit = newForm.unit === 'un';
    const costPerGram = isPerUnit
      ? newForm.costPerKg
      : Number((newForm.costPerKg / 1000).toFixed(4));

    setGenericConfirm({
      isOpen: true,
      title: 'Cadastrar Novo Insumo',
      message: `Confirmar cadastro do insumo "${newForm.name.trim()}"?\n- Categoria: ${newForm.category}\n- Custo: R$ ${newForm.costPerKg.toFixed(2)} por ${newForm.unit}`,
      variant: 'primary',
      confirmLabel: 'Confirmar Cadastro',
      onConfirm: () => {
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
        setGenericConfirm(null);
      },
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
                <th className="py-3.5 px-3 text-right">Custo / Grama</th>
                <th className="py-3.5 px-4 text-center">Produtos Vinculados</th>
                <th className="py-3.5 px-4 text-center w-20">Excluir</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-normal">
              {filteredIngredients.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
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

                      {/* Direct inline input for price per kg / unit (Excel style with confirmation) */}
                      <td className="py-3.5 px-3 text-right">
                        {ing.isSubRecipe ? (
                          <div className="flex flex-col items-end gap-0.5">
                            <span className="text-xs font-mono font-bold text-amber-600 dark:text-amber-400">
                              R$ {Number(displayCostKg).toFixed(2)}
                            </span>
                            <span className="text-[10px] font-semibold text-amber-600/80 dark:text-amber-400/80">
                              Via Cálculo de Receitas
                            </span>
                          </div>
                        ) : (
                          <div className="flex items-center justify-end gap-1">
                            <span className="text-xs text-slate-400 font-mono">R$</span>
                            <input
                              type="number"
                              step="0.01"
                              disabled={!canEdit}
                              value={
                                draftPrices[ing.id] !== undefined
                                  ? draftPrices[ing.id]
                                  : Number(displayCostKg).toFixed(2)
                              }
                              onChange={(e) =>
                                setDraftPrices((prev) => ({
                                  ...prev,
                                  [ing.id]: e.target.value,
                                }))
                              }
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.currentTarget.blur();
                                } else if (e.key === 'Escape') {
                                  setDraftPrices((prev) => {
                                    const next = { ...prev };
                                    delete next[ing.id];
                                    return next;
                                  });
                                }
                              }}
                              onBlur={() => handleCommitPrice(ing)}
                              className={`w-28 px-2 py-1 text-right text-xs font-mono font-bold bg-white dark:bg-slate-800 border rounded-lg focus:outline-none focus:border-red-500 ${
                                draftPrices[ing.id] !== undefined
                                  ? 'border-amber-500 text-amber-600 dark:text-amber-400'
                                  : 'border-slate-300 dark:border-slate-700 text-emerald-600 dark:text-emerald-400'
                              }`}
                            />
                            {canEdit && draftPrices[ing.id] !== undefined && (
                              <button
                                type="button"
                                onMouseDown={(e) => {
                                  e.preventDefault();
                                  handleCommitPrice(ing);
                                }}
                                className="p-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-md cursor-pointer"
                                title="Confirmar novo custo"
                              >
                                <Check className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        )}
                      </td>

                      {/* Cost per Gram */}
                      <td className="py-3.5 px-3 text-right font-mono text-xs text-slate-500 tabular-nums">
                        R$ {ing.cost.toFixed(4)}/{ing.unit === 'kg' ? 'g' : ing.unit === 'l' ? 'ml' : 'un'}
                      </td>

                      {/* Produtos Vinculados & Ação de Vinculação */}
                      <td className="py-3.5 px-4 text-center">
                        <button
                          type="button"
                          onClick={() => {
                            setLinkingIngredient(ing);
                            setLinkingWeight(ing.unit === 'un' ? 1 : 50);
                            setLinkingUnit(ing.unit === 'kg' ? 'g' : ing.unit === 'l' ? 'ml' : 'un');
                            setProductSearch('');
                            setProductClassificationFilter('todos');
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 dark:hover:bg-emerald-950/70 border border-emerald-300 dark:border-emerald-800 transition cursor-pointer"
                          title="Vincular este insumo a múltiplos crepes de uma só vez"
                        >
                          <LinkIcon className="w-3.5 h-3.5" />
                          <span>Vincular a Produtos ({getLinkedProductsCount(ing)})</span>
                        </button>
                      </td>

                      {/* Actions: Delete */}
                      <td className="py-3.5 px-4 text-center">
                        {canEdit && (
                          <button
                            onClick={() => setIngToDelete(ing)}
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

      {/* Modal: Vincular Insumo a Múltiplos Produtos */}
      {linkingIngredient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-3xl w-full max-h-[90vh] flex flex-col p-6 shadow-2xl">
            {/* Header */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <Wheat className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-extrabold text-slate-900 dark:text-slate-100">
                      Vincular Insumo: {linkingIngredient.name}
                    </h3>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-medium">
                      {linkingIngredient.category}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Preço Base: <strong>R$ {(linkingIngredient.costPerKg || linkingIngredient.cost * 1000).toFixed(2)}</strong>/{linkingIngredient.unit} (R$ {linkingIngredient.cost.toFixed(4)}/g)
                  </p>
                </div>
              </div>

              <button
                onClick={() => setLinkingIngredient(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Config & Filters Toolbar */}
            <div className="py-4 space-y-3.5 border-b border-slate-200 dark:border-slate-800">
              {/* Escolha da Ficha Técnica de Destino */}
              <div className="bg-slate-50 dark:bg-slate-800/80 p-3 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                    <span>Escolher Ficha Técnica de Destino:</span>
                  </span>
                  <span className="text-[11px] text-slate-500 font-medium">
                    {targetFicha === 'all' && '● Vincula em todas as 3 fichas técnicas (Geral)'}
                    {targetFicha === 'delivery' && '● Vincula exclusivamente na Ficha Técnica Delivery (iFood)'}
                    {targetFicha === 'loja' && '● Vincula exclusivamente na Ficha Técnica Loja Padrão (Salão/Balcão)'}
                    {targetFicha === 'express' && '● Vincula exclusivamente na Ficha Técnica Express'}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setTargetFicha('all');
                      setOnlyExpressInModal(false);
                    }}
                    className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-2 border transition cursor-pointer ${
                      targetFicha === 'all'
                        ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 border-transparent shadow-xs'
                        : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:border-slate-400'
                    }`}
                  >
                    <Globe className="w-4 h-4 text-emerald-500" />
                    <span>Todas as Fichas</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setTargetFicha('delivery');
                      setOnlyExpressInModal(false);
                    }}
                    className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-2 border transition cursor-pointer ${
                      targetFicha === 'delivery'
                        ? 'bg-red-600 text-white border-transparent shadow-xs'
                        : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:border-red-400'
                    }`}
                  >
                    <Truck className="w-4 h-4 text-red-400" />
                    <span>Ficha Delivery</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setTargetFicha('loja');
                      setOnlyExpressInModal(false);
                    }}
                    className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-2 border transition cursor-pointer ${
                      targetFicha === 'loja'
                        ? 'bg-emerald-600 text-white border-transparent shadow-xs'
                        : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:border-emerald-400'
                    }`}
                  >
                    <Store className="w-4 h-4 text-emerald-400" />
                    <span>Loja Padrão</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setTargetFicha('express');
                      setOnlyExpressInModal(true);
                    }}
                    className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-2 border transition cursor-pointer ${
                      targetFicha === 'express'
                        ? 'bg-amber-500 text-slate-950 border-transparent shadow-xs'
                        : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:border-amber-400'
                    }`}
                  >
                    <Zap className="w-4 h-4 text-amber-500" />
                    <span>Ficha Express</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                {/* 1. Quantidade padrão por crepe */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Quantidade por Crepe:
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      step={linkingUnit === 'un' ? '1' : '5'}
                      min="1"
                      value={linkingWeight}
                      onChange={(e) => setLinkingWeight(parseFloat(e.target.value) || 1)}
                      className="w-full px-3 py-1.5 text-sm font-bold font-mono bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-500"
                    />
                    <select
                      value={linkingUnit}
                      onChange={(e) => setLinkingUnit(e.target.value)}
                      className="px-2.5 py-1.5 text-xs font-bold bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-300 cursor-pointer"
                    >
                      <option value="g">g</option>
                      <option value="ml">ml</option>
                      <option value="un">un</option>
                    </select>
                  </div>
                  <div className="text-[10px] text-emerald-600 dark:text-emerald-400 mt-1 font-mono font-semibold">
                    Custo no produto: R$ {(linkingIngredient.cost * linkingWeight).toFixed(2)}
                  </div>
                </div>

                {/* 2. Busca por nome do crepe */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Buscar Crepes:
                  </label>
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Ex: Frango, Calabresa, Doce..."
                      value={productSearch}
                      onChange={(e) => setProductSearch(e.target.value)}
                      className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>

                {/* 3. Filtro por Categoria */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Filtrar Categoria:
                  </label>
                  <select
                    value={productClassificationFilter}
                    onChange={(e) => setProductClassificationFilter(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-300 cursor-pointer"
                  >
                    <option value="todos">Todas as Categorias ({products.length})</option>
                    {productClassifications.map((cl) => (
                      <option key={cl} value={cl}>
                        {cl}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Botões de Ação em Lote */}
              {canEdit && (
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 bg-slate-50 dark:bg-slate-800/40 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700/60">
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                      Exibindo <strong>{modalFilteredProducts.length}</strong> produtos
                    </span>
                    <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={onlyExpressInModal}
                        onChange={(e) => setOnlyExpressInModal(e.target.checked)}
                        className="rounded text-amber-500 focus:ring-amber-400"
                      />
                      <span>Apenas produtos Express</span>
                    </label>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleBatchLinkAll}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white transition shadow-xs cursor-pointer"
                      title={`Adiciona ${linkingWeight}${linkingUnit} deste insumo a todos os ${modalFilteredProducts.length} crepes listados na ficha selecionada`}
                    >
                      <Zap className="w-3.5 h-3.5" />
                      <span>
                        Vincular Todos Filtrados na{' '}
                        {targetFicha === 'all'
                          ? 'Todas Fichas'
                          : targetFicha === 'delivery'
                          ? 'Ficha Delivery'
                          : targetFicha === 'loja'
                          ? 'Ficha Loja'
                          : 'Ficha Express'}{' '}
                        ({linkingWeight}{linkingUnit})
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={handleBatchUnlinkAll}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-200 hover:bg-rose-100 text-slate-700 hover:text-rose-700 dark:bg-slate-700 dark:text-slate-300 dark:hover:bg-rose-950/40 dark:hover:text-rose-300 transition cursor-pointer"
                      title="Remove este insumo de todos os produtos filtrados na ficha selecionada"
                    >
                      <Unlink className="w-3.5 h-3.5" />
                      <span>Desvincular Filtrados</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Lista Rolável de Produtos */}
            <div className="flex-1 overflow-y-auto py-3 space-y-2 pr-1">
              {modalFilteredProducts.length === 0 ? (
                <div className="py-12 text-center text-slate-400 text-xs">
                  Nenhum crepe encontrado com os filtros selecionados.
                </div>
              ) : (
                modalFilteredProducts.map((prod) => {
                  const ingNorm = linkingIngredient.name.toLowerCase().trim();
                  const linkedItems = prod.items.filter(
                    (it) =>
                      (it.ingredientId && it.ingredientId === linkingIngredient.id) ||
                      it.ingredientName.toLowerCase().trim() === ingNorm
                  );

                  // Check if linked to the active target ficha
                  const targetLinkedItem = linkedItems.find((it) => {
                    const itChan = it.channel || 'all';
                    return targetFicha === 'all' ? true : itChan === targetFicha || itChan === 'all';
                  });
                  const isLinkedToTarget = !!targetLinkedItem;

                  return (
                    <div
                      key={prod.id}
                      className={`p-3 rounded-xl border transition flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                        isLinkedToTarget
                          ? 'bg-emerald-50/60 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/60'
                          : linkedItems.length > 0
                          ? 'bg-amber-50/40 dark:bg-amber-950/20 border-amber-200 dark:border-amber-900/40'
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                          <span>{prod.name}</span>
                          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 uppercase">
                            {prod.classification} • {prod.category}
                          </span>
                        </div>

                        {/* Badges de Fichas onde este insumo já está presente */}
                        {linkedItems.length > 0 ? (
                          <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                            <span className="text-[10px] text-slate-500 font-medium">Fichas com este insumo:</span>
                            {linkedItems.map((item, itIdx) => {
                              const itChan = item.channel || 'all';
                              const badgeColor =
                                itChan === 'delivery'
                                  ? 'bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300'
                                  : itChan === 'loja'
                                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                                  : itChan === 'express'
                                  ? 'bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300'
                                  : 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200';

                              const badgeLabel =
                                itChan === 'delivery'
                                  ? '🛵 Delivery'
                                  : itChan === 'loja'
                                  ? '🏪 Loja Padrão'
                                  : itChan === 'express'
                                  ? '⚡ Express'
                                  : '🌐 Todas as Fichas';

                              return (
                                <span
                                  key={itIdx}
                                  className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full ${badgeColor}`}
                                >
                                  <span>{badgeLabel}:</span>
                                  <span>{item.weight}{item.unit}</span>
                                  <span className="opacity-70">(R$ {item.cost.toFixed(2)})</span>
                                </span>
                              );
                            })}

                            {canEdit && isLinkedToTarget && targetLinkedItem.weight !== linkingWeight && (
                              <button
                                type="button"
                                onClick={() => handleUpdateLinkWeight(prod)}
                                className="text-[10px] font-bold text-amber-600 dark:text-amber-400 underline ml-1 cursor-pointer"
                              >
                                Atualizar p/ {linkingWeight}{linkingUnit}
                              </button>
                            )}
                          </div>
                        ) : (
                          <div className="text-[11px] text-slate-400 mt-0.5">
                            Não possui este insumo em nenhuma ficha técnica
                          </div>
                        )}
                      </div>

                      {canEdit && (
                        <div className="flex items-center gap-2 shrink-0">
                          {isLinkedToTarget ? (
                            <button
                              type="button"
                              onClick={() => handleToggleLink(prod)}
                              className="px-3 py-1.5 text-xs font-bold rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-300 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800 transition cursor-pointer flex items-center gap-1.5"
                            >
                              <Unlink className="w-3.5 h-3.5" />
                              <span>
                                Desvincular{' '}
                                {targetFicha === 'all'
                                  ? '(Todas)'
                                  : targetFicha === 'delivery'
                                  ? '(Delivery)'
                                  : targetFicha === 'loja'
                                  ? '(Loja)'
                                  : '(Express)'}
                              </span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleToggleLink(prod)}
                              className="px-3 py-1.5 text-xs font-bold rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white transition shadow-xs cursor-pointer flex items-center gap-1.5"
                            >
                              <LinkIcon className="w-3.5 h-3.5" />
                              <span>
                                + Vincular à{' '}
                                {targetFicha === 'all'
                                  ? 'Todas Fichas'
                                  : targetFicha === 'delivery'
                                  ? 'Delivery'
                                  : targetFicha === 'loja'
                                  ? 'Loja Padrão'
                                  : 'Express'}{' '}
                                ({linkingWeight}{linkingUnit})
                              </span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            {/* Footer */}
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <span className="text-xs text-slate-500">
                Total de crepes com este insumo:{' '}
                <strong className="text-emerald-600 dark:text-emerald-400">
                  {getLinkedProductsCount(linkingIngredient)}
                </strong>
              </span>
              <button
                type="button"
                onClick={() => setLinkingIngredient(null)}
                className="px-5 py-2 text-xs font-bold bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 rounded-xl cursor-pointer"
              >
                Concluir
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modal for Ingredient Deletion */}
      <ConfirmModal
        isOpen={!!ingToDelete}
        title="Excluir Insumo"
        message={
          ingToDelete
            ? `Deseja realmente remover o insumo "${ingToDelete.name}" da base de custos? Ele deixará de compor o custo das fichas técnicas vinculadas.`
            : ''
        }
        confirmLabel="Sim, Excluir Insumo"
        onConfirm={() => {
          if (ingToDelete) {
            onDeleteIngredient(ingToDelete.id);
            setIngToDelete(null);
          }
        }}
        onCancel={() => setIngToDelete(null)}
      />

      {/* Generic Confirmation Modal */}
      {genericConfirm && (
        <ConfirmModal
          isOpen={genericConfirm.isOpen}
          title={genericConfirm.title}
          message={genericConfirm.message}
          confirmLabel={genericConfirm.confirmLabel || 'Confirmar'}
          cancelLabel={genericConfirm.cancelLabel || 'Cancelar'}
          variant={genericConfirm.variant || 'primary'}
          onConfirm={() => {
            const act = genericConfirm.onConfirm;
            setGenericConfirm(null);
            act();
          }}
          onCancel={() => {
            if (genericConfirm.onCancel) genericConfirm.onCancel();
            setGenericConfirm(null);
          }}
        />
      )}
    </div>
  );
};
