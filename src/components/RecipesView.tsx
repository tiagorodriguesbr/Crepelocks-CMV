import React, { useState, useMemo } from 'react';
import { Product, Ingredient, RecipeItem, SubRecipe } from '../data/initialData';
import {
  MarkupConfig,
  calculateProductPricing,
  DEFAULT_CATEGORIES,
  resolveRecipeItemUnitCost,
  recalculateProductItemsCost,
  normalizeRecipeUnit,
  doesRecipeItemApplyToChannel,
  getProductItemsForChannel,
  materializeExpressRecipeItems,
} from '../services/storage';
import { ConfirmModal } from './ConfirmModal';
import {
  BookOpen,
  Search,
  Plus,
  Trash2,
  Edit2,
  Check,
  X,
  Store,
  Truck,
  Zap,
  PenTool,
  ChevronRight,
  Filter,
  DollarSign,
  Layers,
  ArrowLeft,
  Sparkles,
  Tag,
} from 'lucide-react';

interface RecipesViewProps {
  products: Product[];
  ingredients: Ingredient[];
  subRecipes?: SubRecipe[];
  markupConfig: MarkupConfig;
  categories?: string[];
  onOpenCategoryManager?: () => void;
  onUpdateProduct: (product: Product) => void;
  onAddProduct: (product: Product) => void;
  onDeleteProduct: (productId: string) => void;
  canEdit: boolean;
}

export const RecipesView: React.FC<RecipesViewProps> = ({
  products,
  ingredients,
  subRecipes = [],
  markupConfig,
  categories = DEFAULT_CATEGORIES,
  onOpenCategoryManager,
  onUpdateProduct,
  onAddProduct,
  onDeleteProduct,
  canEdit,
}) => {
  // 3 sub-tabs requested by user:
  // 1. Ficha técnica loja padrão
  // 2. Ficha técnica delivery
  // 3. Ficha técnica Express
  const [activeFichaTab, setActiveFichaTab] = useState<'loja' | 'delivery' | 'express'>('delivery');

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedClassification, setSelectedClassification] = useState('all');

  // Deletion state using ConfirmModal (no window.confirm)
  const [recipeToDelete, setRecipeToDelete] = useState<Product | null>(null);

  // Landscape UX: Selected product modal / full breakdown view
  // When null, user sees the clean full-width landscape table like the uploaded screenshot
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  // Rename product inline
  const [isEditingRecipeName, setIsEditingRecipeName] = useState(false);
  const [recipeNameInput, setRecipeNameInput] = useState('');

  // Fast inline add ingredient form (Gemini project style)
  const [isFastAddOpen, setIsFastAddOpen] = useState(false);
  const [fastIngName, setFastIngName] = useState('');
  const [fastIngQty, setFastIngQty] = useState('');
  const [fastIngPriceKg, setFastIngPriceKg] = useState('');
  const [fastIngUnit, setFastIngUnit] = useState<'g' | 'un' | 'ml'>('g');

  // Modal for new recipe
  const [isCreatingNew, setIsCreatingNew] = useState(false);
  const [newProdName, setNewProdName] = useState('');
  const [newProdClass, setNewProdClass] = useState(categories[0] || 'Crepe Mega');
  const [newProdCat, setNewProdCat] = useState('');

  // Unsaved changes & generic confirm modal state
  const [hasUnsavedRecipeChanges, setHasUnsavedRecipeChanges] = useState<boolean>(false);
  const [genericConfirm, setGenericConfirm] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    variant?: 'primary' | 'warning' | 'danger';
    confirmLabel?: string;
    cancelLabel?: string;
    onConfirm: () => void;
  } | null>(null);

  // Unique classifications and categories available
  const classifications = useMemo(() => {
    const set = new Set<string>(categories && categories.length > 0 ? categories : DEFAULT_CATEGORIES);
    products.forEach((p) => {
      if (p.classification) set.add(p.classification);
      if (p.category) set.add(p.category);
    });
    return Array.from(set).sort();
  }, [products, categories]);

  // Filter products by classification & search (Express mirrors Loja Padrão catalog)
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {

      const matchSearch =
        p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (p.category && p.category.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (p.classification && p.classification.toLowerCase().includes(searchTerm.toLowerCase()));

      const matchClass =
        selectedClassification === 'all' ||
        p.classification === selectedClassification ||
        p.category === selectedClassification;

      return matchSearch && matchClass;
    });
  }, [products, activeFichaTab, searchTerm, selectedClassification]);

  // Helper unificado: usa sempre o núcleo único de cálculo (Sub-receitas > Base de Custos)
  const resolveItemData = (item: RecipeItem) => {
    const resolved = resolveRecipeItemUnitCost(item, ingredients, subRecipes);
    return {
      ing: resolved.ing,
      sub: resolved.sub,
      unitCost: resolved.unitCost,
      lossMultiplier: resolved.lossMultiplier,
      matchedId: resolved.matchedId,
      unit: resolved.unit,
      calculatedTotalCost: resolved.calculatedCost,
    };
  };

  // Current selected product metrics for all channels (Loja, Delivery, Express)
  const currentMetrics = useMemo(() => {
    if (!selectedProduct) return null;
    return {
      loja: calculateProductPricing(
        selectedProduct,
        ingredients,
        'store',
        markupConfig,
        undefined,
        subRecipes
      ),
      delivery: calculateProductPricing(
        selectedProduct,
        ingredients,
        'delivery',
        markupConfig,
        undefined,
        subRecipes
      ),
      express: calculateProductPricing(
        selectedProduct,
        ingredients,
        'express',
        markupConfig,
        undefined,
        subRecipes
      ),
    };
  }, [selectedProduct, ingredients, markupConfig, subRecipes]);

  const activeMetrics = useMemo(() => {
    if (!currentMetrics) return null;
    if (activeFichaTab === 'delivery') return currentMetrics.delivery;
    if (activeFichaTab === 'express') return currentMetrics.express;
    return currentMetrics.loja;
  }, [currentMetrics, activeFichaTab]);

  // Save renamed product with confirmation
  const saveRecipeName = () => {
    if (!selectedProduct || !recipeNameInput.trim()) return;
    const newName = recipeNameInput.trim();
    if (newName === selectedProduct.name) {
      setIsEditingRecipeName(false);
      return;
    }
    setGenericConfirm({
      isOpen: true,
      title: 'Alterar Nome da Ficha',
      message: `Deseja realmente renomear o crepe de "${selectedProduct.name}" para "${newName}"?`,
      variant: 'warning',
      confirmLabel: 'Sim, Renomear',
      onConfirm: () => {
        const updated = {
          ...selectedProduct,
          name: newName,
        };
        setSelectedProduct(updated);
        onUpdateProduct(updated);
        setIsEditingRecipeName(false);
        setGenericConfirm(null);
      },
    });
  };

  // Handle recipe weight changes (multiplies quantity by unit cost instantly)
  const handleWeightChange = (itemIdx: number, newWeight: number) => {
    if (!selectedProduct || !canEdit) return;

    let baseItems = [...selectedProduct.items];
    let targetIdx = itemIdx;

    if (activeFichaTab === 'express' && !baseItems.some((it) => it.channel === 'express')) {
      const forked = materializeExpressRecipeItems(baseItems, itemIdx);
      baseItems = forked.items;
      targetIdx = forked.mappedIdx;
    }

    const currentItem = baseItems[targetIdx];
    if (!currentItem) return;

    const { unitCost, lossMultiplier, matchedId } = resolveItemData({
      ...currentItem,
      weight: newWeight,
    });

    const calculatedCost = Number((unitCost * newWeight * lossMultiplier).toFixed(2));

    baseItems[targetIdx] = {
      ...currentItem,
      ingredientId: matchedId || currentItem.ingredientId,
      weight: newWeight,
      cost: calculatedCost,
    };

    const updated: Product = {
      ...selectedProduct,
      items: baseItems,
    };
    setSelectedProduct(updated);
    setHasUnsavedRecipeChanges(true);
  };

  // Handle direct cost edit in recipe row
  const handleItemCostChange = (itemIdx: number, newCost: number) => {
    if (!selectedProduct || !canEdit) return;

    let baseItems = [...selectedProduct.items];
    let targetIdx = itemIdx;

    if (activeFichaTab === 'express' && !baseItems.some((it) => it.channel === 'express')) {
      const forked = materializeExpressRecipeItems(baseItems, itemIdx);
      baseItems = forked.items;
      targetIdx = forked.mappedIdx;
    }

    if (!baseItems[targetIdx]) return;
    baseItems[targetIdx] = {
      ...baseItems[targetIdx],
      cost: newCost,
    };
    const updated: Product = {
      ...selectedProduct,
      items: baseItems,
    };
    setSelectedProduct(updated);
    setHasUnsavedRecipeChanges(true);
  };

  // Explicit save action for recipe composition changes with confirmation
  const handlePromptSaveRecipe = () => {
    if (!selectedProduct || !canEdit) return;

    // Automatically recalculate every item's cost to guarantee 100% mathematical accuracy on save
    const refreshedItems = selectedProduct.items.map((item) => {
      const { unitCost, lossMultiplier, matchedId, unit } = resolveItemData(item);
      const cost = Number((unitCost * (item.weight || 0) * lossMultiplier).toFixed(2));
      return {
        ...item,
        ingredientId: matchedId || item.ingredientId,
        unit: unit || item.unit,
        cost,
      };
    });

    const refreshedProduct: Product = {
      ...selectedProduct,
      items: refreshedItems,
    };

    const hasExplicitExpress = refreshedItems.some((it) => it.channel === 'express');
    const totalInsumos = refreshedItems
      .filter((it) => doesRecipeItemApplyToChannel(it, activeFichaTab, hasExplicitExpress))
      .reduce((acc, it) => acc + (it.cost || 0), 0);

    setGenericConfirm({
      isOpen: true,
      title: 'Salvar Alterações da Ficha Técnica',
      message: `Deseja confirmar e salvar todas as alterações da ficha técnica de "${selectedProduct.name}"?\n- Insumos cadastrados: ${refreshedItems.length}\n- Custo total dos insumos calculado: R$ ${totalInsumos.toFixed(2)}`,
      variant: 'primary',
      confirmLabel: 'Confirmar e Salvar',
      onConfirm: () => {
        setSelectedProduct(refreshedProduct);
        onUpdateProduct(refreshedProduct);
        setHasUnsavedRecipeChanges(false);
        setGenericConfirm(null);
      },
    });
  };

  // Remove item from recipe with confirmation
  const handleRemoveItem = (itemIdx: number) => {
    if (!selectedProduct || !canEdit) return;
    const targetItem = selectedProduct.items[itemIdx];
    setGenericConfirm({
      isOpen: true,
      title: 'Remover Insumo da Ficha',
      message: `Deseja realmente remover o insumo "${targetItem?.ingredientName || 'selecionado'}" desta ficha técnica?`,
      variant: 'danger',
      confirmLabel: 'Sim, Remover',
      onConfirm: () => {
        let baseItems = [...selectedProduct.items];
        let targetIdx = itemIdx;

        if (activeFichaTab === 'express' && !baseItems.some((it) => it.channel === 'express')) {
          const forked = materializeExpressRecipeItems(baseItems, itemIdx);
          baseItems = forked.items;
          targetIdx = forked.mappedIdx;
        }

        const nextItems = baseItems.filter((_, idx) => idx !== targetIdx);
        const updated: Product = {
          ...selectedProduct,
          items: nextItems,
        };
        setSelectedProduct(updated);
        onUpdateProduct(updated);
        setHasUnsavedRecipeChanges(false);
        setGenericConfirm(null);
      },
    });
  };

  // Add ingredient modal state (select from existing Base de Custos or Cálculo de Receitas)
  const [isSelectAddOpen, setIsSelectAddOpen] = useState(false);
  const [selectedSourceType, setSelectedSourceType] = useState<'ingredient' | 'subrecipe'>('ingredient');
  const [selectedItemId, setSelectedItemId] = useState('');
  const [selectedWeight, setSelectedWeight] = useState<number>(50);
  const [selectedItemChannel, setSelectedItemChannel] = useState<'all' | 'loja' | 'delivery' | 'express'>('all');
  const [filterRecipeByActiveFicha, setFilterRecipeByActiveFicha] = useState<boolean>(true);

  // Handle direct channel edit in recipe row with confirmation
  const handleItemChannelChange = (itemIdx: number, newChannel: 'all' | 'loja' | 'delivery' | 'express') => {
    if (!selectedProduct || !canEdit) return;
    const channelNames = {
      all: 'Todas as Fichas',
      delivery: 'Ficha Delivery',
      loja: 'Ficha Loja Padrão',
      express: 'Ficha Express',
    };
    const targetItem = selectedProduct.items[itemIdx];
    setGenericConfirm({
      isOpen: true,
      title: 'Alterar Ficha Técnica do Insumo',
      message: `Deseja alterar a destinação do insumo "${targetItem.ingredientName}" para ${channelNames[newChannel]}?`,
      variant: 'warning',
      confirmLabel: 'Confirmar Alteração',
      onConfirm: () => {
        const nextItems = [...selectedProduct.items];
        nextItems[itemIdx] = {
          ...nextItems[itemIdx],
          channel: newChannel,
        };
        const updated: Product = {
          ...selectedProduct,
          items: nextItems,
        };
        setSelectedProduct(updated);
        onUpdateProduct(updated);
        setGenericConfirm(null);
      },
    });
  };

  // Submit selected existing item into recipe with live unit resolution
  const handleAddExistingItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct || !selectedItemId) return;

    let itemName = '';
    let itemUnit = 'g';
    let resolvedId = selectedItemId;

    if (selectedSourceType === 'ingredient') {
      const ing = ingredients.find((i) => i.id === selectedItemId);
      if (!ing) return;
      itemName = ing.name;
      itemUnit = normalizeRecipeUnit(ing.unit);
      if (ing.isSubRecipe && ing.subRecipeId) {
        resolvedId = ing.subRecipeId;
      }
    } else {
      const sub = subRecipes.find((s) => s.id === selectedItemId);
      if (!sub) return;
      itemName = sub.name;
      itemUnit = normalizeRecipeUnit(sub.unit);
      resolvedId = sub.id;
    }

    const resolved = resolveRecipeItemUnitCost(
      {
        ingredientId: resolvedId,
        ingredientName: itemName,
        weight: selectedWeight,
        unit: itemUnit,
      },
      ingredients,
      subRecipes
    );

    const newItem: RecipeItem = {
      ingredientId: resolved.matchedId || resolvedId,
      ingredientName: itemName,
      weight: selectedWeight,
      unit: resolved.unit || itemUnit,
      cost: resolved.calculatedCost,
      channel: selectedItemChannel,
    };

    let baseItems = [...selectedProduct.items];
    if (
      (activeFichaTab === 'express' || selectedItemChannel === 'express') &&
      !baseItems.some((it) => it.channel === 'express')
    ) {
      baseItems = materializeExpressRecipeItems(baseItems).items;
    }

    const updated: Product = {
      ...selectedProduct,
      items: [...baseItems, newItem],
    };

    setSelectedProduct(updated);
    onUpdateProduct(updated);
    setIsSelectAddOpen(false);
    setSelectedItemId('');
    setSelectedWeight(50);
    setSelectedItemChannel('all');
    setHasUnsavedRecipeChanges(false);
  };

  // Create new product with confirmation
  const handleCreateProductSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProdName.trim()) return;

    const prodName = newProdName.trim();
    const prodClass = newProdClass;
    const prodCat = newProdCat.trim() || prodClass;

    setIsCreatingNew(false);

    setGenericConfirm({
      isOpen: true,
      title: 'Cadastrar Nova Ficha Técnica',
      message: `Confirmar cadastro da nova ficha técnica do produto "${prodName}" na categoria "${prodClass}"?`,
      variant: 'primary',
      confirmLabel: 'Confirmar Cadastro',
      onConfirm: () => {
        const newProd: Product = {
          id: `prod_${Date.now()}`,
          name: prodName,
          classification: prodClass,
          category: prodCat,
          items: [],
          packagingItems: [],
          storePrice: 38,
          ifoodPrice: 42,
          targetMarkup:
            activeFichaTab === 'delivery'
              ? markupConfig.delivery.markup
              : markupConfig.store.markup,
        };

        onAddProduct(newProd);
        setSelectedProduct(newProd);
        setNewProdName('');
        setGenericConfirm(null);
      },
    });
  };


  const fichaTabLabels: Record<'loja' | 'delivery' | 'express', string> = {
    delivery: 'Ficha Técnica Delivery',
    loja: 'Ficha Técnica Loja Padrão',
    express: 'Ficha Técnica Express',
  };

  const handleSwitchFichaTab = (nextTab: 'loja' | 'delivery' | 'express') => {
    if (nextTab === activeFichaTab) return;
    setGenericConfirm({
      isOpen: true,
      title: 'Alternar Ficha Técnica',
      message: hasUnsavedRecipeChanges
        ? `Você possui alterações não salvas na ficha atual. Deseja mesmo alternar de "${fichaTabLabels[activeFichaTab]}" para "${fichaTabLabels[nextTab]}"?`
        : `Deseja alternar a visualização de "${fichaTabLabels[activeFichaTab]}" para "${fichaTabLabels[nextTab]}"?`,
      variant: hasUnsavedRecipeChanges ? 'warning' : 'primary',
      confirmLabel: 'Confirmar Troca de Ficha',
      onConfirm: () => {
        setActiveFichaTab(nextTab);
        setHasUnsavedRecipeChanges(false);
        setGenericConfirm(null);
      },
    });
  };

  return (
    <div className="space-y-6">
      {/* 3 Sub-Tabs Header (Loja Padrão vs Delivery vs Express) */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-2.5 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={() => handleSwitchFichaTab('delivery')}
            className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-xl transition cursor-pointer ${
              activeFichaTab === 'delivery'
                ? 'bg-red-600 text-white shadow-md shadow-red-600/20'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Truck className="w-4 h-4" />
            <span>Ficha Técnica Delivery</span>
          </button>

          <button
            onClick={() => handleSwitchFichaTab('loja')}
            className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-xl transition cursor-pointer ${
              activeFichaTab === 'loja'
                ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Store className="w-4 h-4" />
            <span>Ficha Técnica Loja Padrão</span>
          </button>

          <button
            onClick={() => handleSwitchFichaTab('express')}
            className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-xl transition cursor-pointer ${
              activeFichaTab === 'express'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Zap className="w-4 h-4" />
            <span>Ficha Técnica Express</span>
          </button>
        </div>

        {canEdit && (
          <button
            onClick={() => setIsCreatingNew(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 hover:opacity-90 transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Nova Ficha Técnica</span>
          </button>
        )}
      </div>

      {/* Filter and Search Bar across full width */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative flex-1 w-full sm:w-auto">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar produto ou crepe..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:border-red-500"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Filter className="w-4 h-4 text-slate-400 shrink-0" />
          <select
            value={selectedClassification}
            onChange={(e) => setSelectedClassification(e.target.value)}
            className="w-full sm:w-64 px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-700 dark:text-slate-300 focus:outline-none focus:border-red-500 cursor-pointer"
          >
            <option value="all">Todas as Categorias ({filteredProducts.length})</option>
            {classifications.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          {onOpenCategoryManager && (
            <button
              type="button"
              onClick={onOpenCategoryManager}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/60 transition shadow-xs cursor-pointer shrink-0"
              title="Gerenciar Categorias"
            >
              <Tag className="w-3.5 h-3.5 text-amber-500" />
              <span>Categorias</span>
            </button>
          )}
        </div>
      </div>

      {/* Landscape Full-Width Table (Matching the user's uploaded style image) */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 text-xs font-semibold">
                <th className="py-4 px-6">Produto</th>
                <th className="py-4 px-4">Categoria</th>
                <th className="py-4 px-4 text-right">Custo insumos</th>
                <th className="py-4 px-4 text-right">
                  {activeFichaTab === 'delivery' ? 'Embalagem delivery' : 'Embalagem salão'}
                </th>
                <th className="py-4 px-4 text-right">Preço atual*</th>
                <th className="py-4 px-6 text-center">CMV estimado</th>
                <th className="py-4 px-4 text-center w-24">Composição</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-normal">
              {filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    Nenhum produto encontrado com os filtros selecionados.
                  </td>
                </tr>
              ) : (
                filteredProducts.map((p) => {
                  const pMetrics = calculateProductPricing(
                    p,
                    ingredients,
                    activeFichaTab === 'delivery'
                      ? 'delivery'
                      : activeFichaTab === 'express'
                      ? 'express'
                      : 'store',
                    markupConfig,
                    undefined,
                    subRecipes
                  );

                  const cmvColor =
                    pMetrics.cmvTabela <= 25
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-900/50'
                      : pMetrics.cmvTabela <= 32
                      ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-900/50'
                      : 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-900/50';

                  return (
                    <tr
                      key={p.id}
                      onClick={() => {
                        setSelectedProduct(
                          recalculateProductItemsCost(p, ingredients, subRecipes)
                        );
                        setIsEditingRecipeName(false);
                        setHasUnsavedRecipeChanges(false);
                      }}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition cursor-pointer group"
                    >
                      {/* Produto */}
                      <td className="py-4 px-6 font-bold text-slate-900 dark:text-slate-100 group-hover:text-red-600 dark:group-hover:text-red-400 transition-colors">
                        <div className="flex items-center gap-2">
                          <span>{p.name}</span>
                          <span className="text-[10px] text-slate-400 font-normal">
                            ({getProductItemsForChannel(p, activeFichaTab).length} insumos)
                          </span>
                        </div>
                      </td>

                      {/* Categoria Badge */}
                      <td className="py-4 px-4">
                        <span className="text-xs px-2.5 py-1 rounded-full font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200/60 dark:border-slate-700/60">
                          {p.classification} &bull; {p.category}
                        </span>
                      </td>

                      {/* Custo insumos */}
                      <td className="py-4 px-4 text-right font-mono text-slate-600 dark:text-slate-300">
                        R$ {pMetrics.custoInsumos.toFixed(2)}
                      </td>

                      {/* Embalagem delivery */}
                      <td className="py-4 px-4 text-right font-mono text-slate-600 dark:text-slate-300">
                        R$ {pMetrics.custoKitViagem.toFixed(2)}
                      </td>

                      {/* Preço atual* */}
                      <td className="py-4 px-4 text-right font-mono font-black text-slate-900 dark:text-slate-100 text-base">
                        R$ {pMetrics.tabelaPreco.toFixed(2)}
                      </td>

                      {/* CMV estimado */}
                      <td className="py-4 px-6 text-center">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-md font-mono font-bold text-xs border ${cmvColor}`}
                        >
                          {pMetrics.cmvTabela.toFixed(1)}%
                        </span>
                      </td>

                      {/* Ação Composição */}
                      <td className="py-4 px-4 text-center">
                        <span className="text-xs font-bold text-red-600 dark:text-red-400 group-hover:underline flex items-center justify-center gap-1">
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

        {/* Footnote matching user screenshot */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-900/50 text-[11px] text-slate-400">
          *Clique em qualquer crepe na tabela para abrir e editar a composição completa de insumos, gramaturas e recheios.
        </div>
      </div>

      {/* Modal / Overlay: Composição Detalhada do Produto Selecionado */}
      {selectedProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-4xl w-full p-6 shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4 shrink-0">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-xs px-2.5 py-0.5 rounded-full font-bold uppercase bg-red-100 dark:bg-red-950/60 text-red-800 dark:text-red-300">
                    {selectedProduct.classification}
                  </span>
                  <span className="text-xs text-slate-400">&bull; {selectedProduct.category}</span>
                </div>

                {isEditingRecipeName ? (
                  <div className="flex items-center gap-1.5 mt-2">
                    <input
                      type="text"
                      value={recipeNameInput}
                      onChange={(e) => setRecipeNameInput(e.target.value)}
                      className="px-2.5 py-1 text-base font-bold bg-white dark:bg-slate-800 border border-red-500 rounded-lg text-slate-900 dark:text-slate-100"
                      autoFocus
                    />
                    <button
                      onClick={saveRecipeName}
                      className="p-1.5 bg-emerald-600 text-white rounded-lg hover:bg-emerald-500 cursor-pointer"
                      title="Salvar Nome"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setIsEditingRecipeName(false)}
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
                        setIsEditingRecipeName(true);
                        setRecipeNameInput(selectedProduct.name);
                      }
                    }}
                    className="cursor-pointer flex items-center gap-2 group mt-1"
                    title="Clique para renomear este crepe"
                  >
                    <h3 className="text-xl font-extrabold text-slate-900 dark:text-slate-100 group-hover:text-red-500 transition-colors truncate">
                      {selectedProduct.name}
                    </h3>
                    {canEdit && (
                      <Edit2 className="w-3.5 h-3.5 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                    )}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {canEdit && (
                  <button
                    onClick={() => setRecipeToDelete(selectedProduct)}
                    className="p-2 text-slate-400 hover:text-rose-500 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/30 transition cursor-pointer"
                    title="Excluir Ficha"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
                <button
                  onClick={() => setSelectedProduct(null)}
                  className="p-2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg cursor-pointer"
                  title="Fechar"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Technical Cost Summary KPIs */}
            {activeMetrics && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 py-4 border-b border-slate-200 dark:border-slate-800 shrink-0">
                <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-800">
                  <div className="text-[10px] uppercase font-bold text-slate-400">
                    Custo Insumos ({activeFichaTab === 'delivery' ? 'Delivery' : activeFichaTab === 'express' ? 'Express' : 'Loja Padrão'})
                  </div>
                  <div className="text-base font-extrabold font-mono text-slate-900 dark:text-slate-100 mt-0.5">
                    R$ {activeMetrics.custoInsumos.toFixed(2)}
                  </div>
                </div>

                <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-800">
                  <div className="text-[10px] uppercase font-bold text-slate-400">
                    {activeFichaTab === 'delivery' ? 'Embalagem Delivery' : 'Embalagem Salão / Padrão'}
                  </div>
                  <div className="text-base font-extrabold font-mono text-slate-900 dark:text-slate-100 mt-0.5">
                    R$ {activeMetrics.custoKitViagem.toFixed(2)}
                  </div>
                </div>

                <div className="p-3 bg-amber-50 dark:bg-amber-950/20 rounded-xl border border-amber-200 dark:border-amber-900/40">
                  <div className="text-[10px] uppercase font-bold text-amber-800 dark:text-amber-300">
                    Preço Tabela ({activeFichaTab === 'delivery' ? 'Delivery' : 'Loja / Express'})
                  </div>
                  <div className="text-base font-extrabold font-mono text-amber-700 dark:text-amber-400 mt-0.5">
                    R$ {activeMetrics.tabelaPreco.toFixed(2)}
                  </div>
                </div>

                <div className="p-3 bg-emerald-50 dark:bg-emerald-950/20 rounded-xl border border-emerald-200 dark:border-emerald-900/40">
                  <div className="text-[10px] uppercase font-bold text-emerald-800 dark:text-emerald-300">
                    CMV Estimado
                  </div>
                  <div className="text-base font-extrabold font-mono text-emerald-700 dark:text-emerald-300 mt-0.5">
                    {activeMetrics.cmvTabela.toFixed(1)}%
                  </div>
                </div>
              </div>
            )}

            {/* Scrollable Composition Area */}
            <div className="flex-1 overflow-y-auto py-4 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Composição da Receita ({getProductItemsForChannel(selectedProduct, activeFichaTab).length} insumos)
                  </h4>
                  <label className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={filterRecipeByActiveFicha}
                      onChange={(e) => setFilterRecipeByActiveFicha(e.target.checked)}
                      className="rounded text-emerald-600 focus:ring-emerald-500"
                    />
                    <span>
                      Apenas itens da Ficha {activeFichaTab === 'delivery' ? 'Delivery' : activeFichaTab === 'express' ? 'Express' : 'Loja Padrão'}
                    </span>
                  </label>
                </div>

                {canEdit && (
                  <button
                    onClick={() => {
                      setIsSelectAddOpen(!isSelectAddOpen);
                      setSelectedItemChannel(activeFichaTab);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white transition shadow-xs cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Adicionar Insumo Existente</span>
                  </button>
                )}
              </div>

              {/* Add Existing Item Form (Puxando de Base de Custos ou Cálculo de Receitas) */}
              {isSelectAddOpen && (
                <form
                  onSubmit={handleAddExistingItem}
                  className="bg-slate-50 dark:bg-slate-950 border border-emerald-500/50 p-4 rounded-xl space-y-3.5 animate-in fade-in"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-emerald-500" />
                      <span>Selecionar da Base para {selectedProduct.name}</span>
                    </span>

                    {/* Source Toggle: Base de Custos vs Cálculo de Receitas */}
                    <div className="flex items-center gap-1 bg-white dark:bg-slate-900 p-1 rounded-lg border border-slate-200 dark:border-slate-800 text-xs">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedSourceType('ingredient');
                          setSelectedItemId('');
                        }}
                        className={`px-2.5 py-1 rounded font-bold transition cursor-pointer ${
                          selectedSourceType === 'ingredient'
                            ? 'bg-emerald-600 text-white'
                            : 'text-slate-500 hover:text-slate-900 dark:hover:text-slate-100'
                        }`}
                      >
                        Base de Custos ({ingredients.filter((i) => !i.isSubRecipe).length})
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedSourceType('subrecipe');
                          setSelectedItemId('');
                        }}
                        className={`px-2.5 py-1 rounded font-bold transition cursor-pointer ${
                          selectedSourceType === 'subrecipe'
                            ? 'bg-amber-500 text-slate-950'
                            : 'text-slate-500 hover:text-slate-900 dark:hover:text-slate-100'
                        }`}
                      >
                        Cálculo de Receitas ({subRecipes.length})
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                    <div className="sm:col-span-5">
                      <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                        {selectedSourceType === 'ingredient'
                          ? 'Escolha o Insumo da Base de Custos'
                          : 'Escolha a Receita Base / Recheio Próprio'}
                      </label>
                      <select
                        required
                        value={selectedItemId}
                        onChange={(e) => setSelectedItemId(e.target.value)}
                        className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-500 cursor-pointer"
                      >
                        <option value="">-- Clique para selecionar --</option>
                        {selectedSourceType === 'ingredient'
                          ? ingredients
                              .filter((i) => !i.isSubRecipe)
                              .map((ing) => (
                                <option key={ing.id} value={ing.id}>
                                  {ing.name} (R$ {ing.costPerKg.toFixed(2)}/{ing.unit === 'g' ? 'kg' : ing.unit})
                                </option>
                              ))
                          : subRecipes.map((sub) => (
                              <option key={sub.id} value={sub.id}>
                                {sub.name} (R$ {sub.costPerUnit.toFixed(4)}/{sub.unit})
                              </option>
                            ))}
                      </select>
                    </div>

                    <div className="sm:col-span-3">
                      <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                        Peso / Quantidade (g ou un)
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        required
                        value={selectedWeight}
                        onChange={(e) => setSelectedWeight(parseFloat(e.target.value) || 0)}
                        className="w-full px-3 py-2 text-xs font-mono font-bold bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-500"
                      />
                    </div>

                    <div className="sm:col-span-4">
                      <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                        Ficha Técnica de Destino
                      </label>
                      <select
                        value={selectedItemChannel}
                        onChange={(e) => setSelectedItemChannel(e.target.value as any)}
                        className="w-full px-3 py-2 text-xs font-semibold bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-500 cursor-pointer"
                      >
                        <option value="all">🌐 Todas as Fichas</option>
                        <option value="delivery">🛵 Ficha Delivery</option>
                        <option value="loja">🏪 Ficha Loja Padrão</option>
                        <option value="express">⚡ Ficha Express</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => setIsSelectAddOpen(false)}
                      className="bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={!selectedItemId}
                      className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white px-4 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition shadow-xs"
                    >
                      Incluir na Ficha Técnica
                    </button>
                  </div>
                </form>
              )}

              {/* Composition Table */}
              <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-slate-500 font-semibold">
                      <th className="py-2.5 px-3">Ingrediente</th>
                      <th className="py-2.5 px-3">Ficha Técnica</th>
                      <th className="py-2.5 px-3 text-right">Peso / Qtd</th>
                      <th className="py-2.5 px-3 text-right">Custo / Unidade</th>
                      <th className="py-2.5 px-3 text-right">Custo Total</th>
                      <th className="py-2.5 px-3 text-center w-12">Remover</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-normal">
                    {selectedProduct.items.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-slate-400">
                          Nenhum ingrediente adicionado nesta ficha técnica.
                        </td>
                      </tr>
                    ) : (
                      selectedProduct.items
                        .map((item, originalIdx) => ({ item, originalIdx }))
                        .filter(({ item }) => {
                          if (!filterRecipeByActiveFicha) return true;
                          const hasExplicitExpress = selectedProduct.items.some(
                            (it) => it.channel === 'express'
                          );
                          return doesRecipeItemApplyToChannel(
                            item,
                            activeFichaTab,
                            hasExplicitExpress
                          );
                        })
                        .map(({ item, originalIdx }) => {
                          const resolved = resolveItemData(item);
                          const unitCost = resolved.unitCost;

                          return (
                            <tr
                              key={`${item.ingredientName}-${originalIdx}`}
                              className="hover:bg-slate-50/60 dark:hover:bg-slate-800/20"
                            >
                              <td className="py-2.5 px-3 font-medium text-slate-900 dark:text-slate-100">
                                {item.ingredientName}
                              </td>

                              <td className="py-2.5 px-3">
                                {canEdit ? (
                                  <select
                                    value={item.channel || 'all'}
                                    onChange={(e) =>
                                      handleItemChannelChange(originalIdx, e.target.value as any)
                                    }
                                    className="px-2 py-1 text-[11px] font-bold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 cursor-pointer"
                                  >
                                    <option value="all">🌐 Todas</option>
                                    <option value="delivery">🛵 Delivery</option>
                                    <option value="loja">🏪 Loja Padrão</option>
                                    <option value="express">⚡ Express</option>
                                  </select>
                                ) : (
                                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                                    {item.channel === 'delivery'
                                      ? '🛵 Delivery'
                                      : item.channel === 'loja'
                                      ? '🏪 Loja'
                                      : item.channel === 'express'
                                      ? '⚡ Express'
                                      : '🌐 Todas'}
                                  </span>
                                )}
                              </td>

                              <td className="py-2.5 px-3 text-right">
                                {canEdit ? (
                                  <div className="flex items-center justify-end gap-1">
                                    <input
                                      type="number"
                                      step="1"
                                      value={item.weight}
                                      onChange={(e) =>
                                        handleWeightChange(originalIdx, parseFloat(e.target.value) || 0)
                                      }
                                      className="w-16 px-1.5 py-0.5 text-right text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded"
                                    />
                                    <span className="text-[11px] text-slate-400 font-mono">
                                      {item.unit}
                                    </span>
                                  </div>
                                ) : (
                                  <span className="font-mono">
                                    {item.weight} {item.unit}
                                  </span>
                                )}
                              </td>

                              <td className="py-2.5 px-3 text-right font-mono text-slate-500">
                                R$ {unitCost.toFixed(4)}/{resolved.unit}
                              </td>

                              <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900 dark:text-slate-100">
                                {canEdit ? (
                                  <input
                                    type="number"
                                    step="0.01"
                                    value={item.cost}
                                    onChange={(e) =>
                                      handleItemCostChange(originalIdx, parseFloat(e.target.value) || 0)
                                    }
                                    className="w-20 px-1.5 py-0.5 text-right text-xs font-mono font-bold bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded"
                                  />
                                ) : (
                                  <span>R$ {item.cost.toFixed(2)}</span>
                                )}
                              </td>

                              <td className="py-2.5 px-3 text-center">
                                {canEdit && (
                                  <button
                                    onClick={() => handleRemoveItem(originalIdx)}
                                    className="p-1 text-slate-400 hover:text-rose-500 transition cursor-pointer"
                                    title="Remover Insumo"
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
                  {selectedProduct.items.length > 0 && (() => {
                    const hasExplicitExpress = selectedProduct.items.some(
                      (it) => it.channel === 'express'
                    );
                    const displayedRows = selectedProduct.items
                      .map((item, originalIdx) => ({ item, originalIdx }))
                      .filter(({ item }) => {
                        if (!filterRecipeByActiveFicha) return true;
                        return doesRecipeItemApplyToChannel(
                          item,
                          activeFichaTab,
                          hasExplicitExpress
                        );
                      });
                    const totalWeight = displayedRows.reduce((acc, { item }) => acc + (item.weight || 0), 0);
                    const totalCost = displayedRows.reduce((acc, { item }) => acc + (item.cost || 0), 0);

                    return (
                      <tfoot>
                        <tr className="bg-slate-100/90 dark:bg-slate-800/90 font-bold border-t-2 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100">
                          <td className="py-3 px-3">
                            Custo Total dos Insumos
                          </td>
                          <td className="py-3 px-3 text-slate-500 text-[11px]">
                            {filterRecipeByActiveFicha ? `Ficha ${activeFichaTab}` : 'Todos os canais'}
                          </td>
                          <td className="py-3 px-3 text-right font-mono text-xs">
                            {totalWeight} g
                          </td>
                          <td className="py-3 px-3 text-right font-mono text-slate-400 text-xs">
                            —
                          </td>
                          <td className="py-3 px-3 text-right font-mono text-emerald-600 dark:text-emerald-400 text-sm">
                            R$ {totalCost.toFixed(2)}
                          </td>
                          <td></td>
                        </tr>
                      </tfoot>
                    );
                  })()}
                </table>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-slate-200 dark:border-slate-800 shrink-0">
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-400">
                  {hasUnsavedRecipeChanges ? (
                    <span className="text-amber-500 font-semibold flex items-center gap-1">
                      ● Alterações pendentes de confirmação na ficha.
                    </span>
                  ) : (
                    <span>Ficha técnica sincronizada.</span>
                  )}
                </span>
              </div>

              <div className="flex items-center gap-2">
                {canEdit && (
                  <button
                    type="button"
                    onClick={handlePromptSaveRecipe}
                    className={`px-4 py-2 text-xs font-bold rounded-xl transition cursor-pointer shadow-xs flex items-center gap-1.5 ${
                      hasUnsavedRecipeChanges
                        ? 'bg-emerald-600 hover:bg-emerald-500 text-white animate-pulse'
                        : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    <Check className="w-4 h-4" />
                    <span>Salvar Alterações da Ficha</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    if (hasUnsavedRecipeChanges) {
                      setGenericConfirm({
                        isOpen: true,
                        title: 'Alterações Não Salvas',
                        message: `Você fez alterações na ficha de "${selectedProduct.name}" que ainda não foram salvas. Deseja salvá-las agora?`,
                        variant: 'warning',
                        confirmLabel: 'Salvar e Concluir',
                        cancelLabel: 'Descartar e Sair',
                        onConfirm: () => {
                          const refreshed = recalculateProductItemsCost(
                            selectedProduct,
                            ingredients,
                            subRecipes
                          );
                          onUpdateProduct(refreshed);
                          setHasUnsavedRecipeChanges(false);
                          setSelectedProduct(null);
                          setGenericConfirm(null);
                        },
                      });
                    } else {
                      setSelectedProduct(null);
                    }
                  }}
                  className="px-5 py-2 text-xs font-bold rounded-xl bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 hover:opacity-90 cursor-pointer"
                >
                  Concluir Visualização
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Criar Nova Ficha Técnica */}
      {isCreatingNew && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 mb-4">
              Nova Ficha Técnica
            </h3>

            <form onSubmit={handleCreateProductSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Nome do Produto / Crepe
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Crepe Carne Louca com Queijo"
                  value={newProdName}
                  onChange={(e) => setNewProdName(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                  autoFocus
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    Categoria
                  </label>
                  <select
                    value={newProdClass}
                    onChange={(e) => {
                      setNewProdClass(e.target.value);
                      if (!newProdCat || newProdCat === newProdClass) {
                        setNewProdCat(e.target.value);
                      }
                    }}
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                  >
                    {classifications.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    Sub-categoria / Detalhe
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Clássicos"
                    value={newProdCat}
                    onChange={(e) => setNewProdCat(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsCreatingNew(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold text-white bg-red-600 hover:bg-red-500 rounded-lg cursor-pointer transition shadow-xs"
                >
                  Criar Ficha
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirmation Modal for Recipe Deletion */}
      <ConfirmModal
        isOpen={!!recipeToDelete}
        title="Excluir Ficha Técnica"
        message={
          recipeToDelete
            ? `Deseja realmente remover a ficha técnica do produto "${recipeToDelete.name}"? Todos os vínculos e custos calculados serão excluídos.`
            : ''
        }
        confirmLabel="Sim, Excluir Ficha"
        onConfirm={() => {
          if (recipeToDelete) {
            onDeleteProduct(recipeToDelete.id);
            if (selectedProduct?.id === recipeToDelete.id) {
              setSelectedProduct(null);
            }
            setRecipeToDelete(null);
          }
        }}
        onCancel={() => setRecipeToDelete(null)}
      />

      {/* Generic Confirmation Modal for Alterations and Inclusions */}
      {genericConfirm && (
        <ConfirmModal
          isOpen={genericConfirm.isOpen}
          title={genericConfirm.title}
          message={genericConfirm.message}
          variant={genericConfirm.variant}
          confirmLabel={genericConfirm.confirmLabel}
          cancelLabel={genericConfirm.cancelLabel}
          onConfirm={genericConfirm.onConfirm}
          onCancel={() => setGenericConfirm(null)}
        />
      )}
    </div>
  );
};
