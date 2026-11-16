import React, { useState, useMemo, useRef } from 'react';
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
  wouldCreateProductCycle,
  isPackagingIngredient,
} from '../services/storage';
import { ConfirmModal } from './ConfirmModal';
import {
  Search,
  Plus,
  Trash2,
  Edit2,
  Check,
  X,
  Store,
  Truck,
  Zap,
  ChevronRight,
  Filter,
  Layers,
  Tag,
  Package,
  Percent,
  GripVertical,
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
  onReorderProducts?: (draggedId: string, targetId: string) => void;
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
  onReorderProducts,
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
  const [newProdClass, setNewProdClass] = useState(categories[0] || DEFAULT_CATEGORIES[0]);

  // Drag and drop reordering state
  const [draggedProductId, setDraggedProductId] = useState<string | null>(null);
  const [dragOverProductId, setDragOverProductId] = useState<string | null>(null);
  const justDraggedRef = useRef(false);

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

  // Unique classifications in store category order (no legacy sub-tags)
  const classifications = useMemo(() => {
    const base = categories && categories.length > 0 ? categories : DEFAULT_CATEGORIES;
    const list: string[] = [];
    const seen = new Set<string>();
    for (const c of base) {
      const trimmed = (c || '').trim();
      const lower = trimmed.toLowerCase();
      if (!trimmed || seen.has(lower)) continue;
      seen.add(lower);
      list.push(trimmed);
    }
    products.forEach((p) => {
      const cls = (p.classification || '').trim();
      const lower = cls.toLowerCase();
      if (cls && !seen.has(lower)) {
        seen.add(lower);
        list.push(cls);
      }
    });
    return list;
  }, [products, categories]);

  // Filter products by classification & search (Express mirrors Loja Padrão catalog)
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchSearch =
        p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (p.classification && p.classification.toLowerCase().includes(searchTerm.toLowerCase()));

      const matchClass =
        selectedClassification === 'all' ||
        (p.classification || '').trim().toLowerCase() === selectedClassification.toLowerCase();

      return matchSearch && matchClass;
    });
  }, [products, activeFichaTab, searchTerm, selectedClassification]);

  // Helper unificado: usa sempre o núcleo único de cálculo (Produtos > Sub-receitas > Base de Custos)
  const resolveItemData = (item: RecipeItem) => {
    const channelParam: 'delivery' | 'store' | 'express' =
      activeFichaTab === 'loja' ? 'store' : activeFichaTab;
    const resolved = resolveRecipeItemUnitCost(item, ingredients, subRecipes, undefined, {
      products,
      markupConfig,
      channel: channelParam,
      visitedProductIds: selectedProduct ? new Set([selectedProduct.id]) : undefined,
    });
    return {
      ing: resolved.ing,
      sub: resolved.sub,
      prod: resolved.prod,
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
        subRecipes,
        products
      ),
      delivery: calculateProductPricing(
        selectedProduct,
        ingredients,
        'delivery',
        markupConfig,
        undefined,
        subRecipes,
        products
      ),
      express: calculateProductPricing(
        selectedProduct,
        ingredients,
        'express',
        markupConfig,
        undefined,
        subRecipes,
        products
      ),
    };
  }, [selectedProduct, ingredients, markupConfig, subRecipes, products]);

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

  // Add item modal state (Base de Custos, Cálculo de Receitas ou Produtos/Combos)
  const [isSelectAddOpen, setIsSelectAddOpen] = useState(false);
  const [selectedSourceType, setSelectedSourceType] = useState<'ingredient' | 'subrecipe' | 'product'>('ingredient');
  const [selectedItemId, setSelectedItemId] = useState('');
  const [itemPickerSearch, setItemPickerSearch] = useState('');
  const [selectedWeight, setSelectedWeight] = useState<number>(50);
  const [selectedItemChannel, setSelectedItemChannel] = useState<'all' | 'loja' | 'delivery' | 'express'>('all');
  const [filterRecipeByActiveFicha, setFilterRecipeByActiveFicha] = useState<boolean>(true);

  const selectableProducts = useMemo(() => {
    if (!selectedProduct) return [];
    return products.filter(
      (p) => !wouldCreateProductCycle(selectedProduct.id, p.id, products)
    );
  }, [products, selectedProduct]);

  const handleComboDiscountChange = (
    discountType: 'percent' | 'fixed',
    discountValue: number
  ) => {
    if (!selectedProduct || !canEdit) return;
    const cleanVal = Math.max(0, Number(discountValue) || 0);
    setSelectedProduct({
      ...selectedProduct,
      comboDiscountType: discountType,
      comboDiscountValue: cleanVal,
    });
    setHasUnsavedRecipeChanges(true);
  };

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
    } else if (selectedSourceType === 'subrecipe') {
      const sub = subRecipes.find((s) => s.id === selectedItemId);
      if (!sub) return;
      itemName = sub.name;
      itemUnit = normalizeRecipeUnit(sub.unit);
      resolvedId = sub.id;
    } else {
      const prod = products.find((p) => p.id === selectedItemId);
      if (!prod) return;
      itemName = prod.name;
      itemUnit = 'un';
      resolvedId = prod.id;
    }

    const activeChanParam: 'delivery' | 'store' | 'express' =
      selectedItemChannel === 'all'
        ? activeFichaTab === 'loja'
          ? 'store'
          : activeFichaTab
        : selectedItemChannel === 'loja'
        ? 'store'
        : selectedItemChannel;

    const resolved = resolveRecipeItemUnitCost(
      {
        ingredientId: resolvedId,
        productId: selectedSourceType === 'product' ? resolvedId : undefined,
        itemType: selectedSourceType,
        ingredientName: itemName,
        weight: selectedWeight,
        unit: itemUnit,
      },
      ingredients,
      subRecipes,
      undefined,
      selectedSourceType === 'product'
        ? {
            products,
            markupConfig,
            channel: activeChanParam,
            visitedProductIds: new Set([selectedProduct.id]),
          }
        : undefined
    );

    const newItem: RecipeItem = {
      ingredientId: resolved.matchedId || resolvedId,
      ingredientName: itemName,
      weight: selectedWeight,
      unit: resolved.unit || itemUnit,
      cost: resolved.calculatedCost,
      channel: selectedItemChannel,
      ...(selectedSourceType === 'product'
        ? { itemType: 'product' as const, productId: resolvedId }
        : selectedSourceType === 'subrecipe'
        ? { itemType: 'subrecipe' as const }
        : { itemType: 'ingredient' as const }),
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
    setItemPickerSearch('');
    setSelectedWeight(selectedSourceType === 'product' ? 1 : 50);
    setSelectedItemChannel('all');
    setHasUnsavedRecipeChanges(false);
  };

  // Create new product with confirmation
  const handleCreateProductSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProdName.trim()) return;

    const prodName = newProdName.trim();
    const prodClass = newProdClass;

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
          category: prodClass,
          items: [],
          packagingItems: [],
          storePrice: 38,
          ifoodPrice: 42,
          targetMarkup: 0,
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

      {/* Filter, Search Bar and Spacious Multi-Line Categories Grid */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Buscar produto, crepe ou combo..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:border-red-500"
            />
          </div>

          {onOpenCategoryManager && (
            <button
              type="button"
              onClick={onOpenCategoryManager}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-xs font-bold rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 transition shadow-xs cursor-pointer whitespace-nowrap shrink-0"
              title="Criar, renomear e excluir categorias"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Nova Categoria</span>
            </button>
          )}
        </div>

        {/* Spacious Multi-Line Category Grid */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <Filter className="w-3.5 h-3.5 text-red-500" />
              <span>Categorias ({classifications.length})</span>
            </div>
            {onOpenCategoryManager && (
              <button
                type="button"
                onClick={onOpenCategoryManager}
                className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 dark:text-amber-400 hover:underline cursor-pointer"
              >
                <Tag className="w-3.5 h-3.5" />
                <span>Gerenciar / Renomear Categorias</span>
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSelectedClassification('all')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-[13px] font-semibold transition border cursor-pointer whitespace-nowrap ${
                selectedClassification === 'all'
                  ? 'bg-slate-900 text-white border-slate-900 dark:bg-slate-100 dark:text-slate-900 dark:border-slate-100 shadow-xs'
                  : 'bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <span>Todas as Categorias</span>
              <span
                className={`px-1.5 py-0.5 rounded-md font-mono text-[11px] tabular-nums ${
                  selectedClassification === 'all'
                    ? 'bg-white/20 dark:bg-slate-900/15'
                    : 'bg-slate-200/80 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                {products.length}
              </span>
            </button>

            {classifications.map((cl) => {
              const count = products.filter(
                (p) => (p.classification || '').trim().toLowerCase() === cl.toLowerCase()
              ).length;
              const isSelected = selectedClassification === cl;
              return (
                <button
                  type="button"
                  key={cl}
                  onClick={() => setSelectedClassification(cl)}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-[13px] font-semibold transition border cursor-pointer whitespace-nowrap ${
                    isSelected
                      ? 'bg-red-600 text-white border-red-600 shadow-xs'
                      : 'bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <span>{cl}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-md font-mono text-[11px] tabular-nums ${
                      isSelected
                        ? 'bg-white/20 text-white'
                        : 'bg-slate-200/80 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Landscape Full-Width Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 text-xs font-semibold">
                {canEdit && onReorderProducts && (
                  <th
                    className="py-4 pl-3 pr-1 w-9 text-center"
                    title="Arraste as linhas para reordenar"
                  >
                    <GripVertical className="w-3.5 h-3.5 mx-auto opacity-60" />
                  </th>
                )}
                <th className="py-4 px-6">Produto</th>
                <th className="py-4 px-4">Categoria</th>
                <th className="py-4 px-4 text-right">Custo insumos</th>
                <th className="py-4 px-4 text-right">
                  {activeFichaTab === 'delivery'
                    ? 'Emb. delivery (Base)'
                    : activeFichaTab === 'express'
                    ? 'Emb. express (Base)'
                    : 'Emb. salão (Base)'}
                </th>
                <th className="py-4 px-4 text-right">Custo total</th>
                <th className="py-4 px-4 text-right">Preço venda*</th>
                <th className="py-4 px-6 text-center">CMV real</th>
                <th className="py-4 px-4 text-center w-24">Composição</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-normal">
              {filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={canEdit && onReorderProducts ? 9 : 8} className="py-12 text-center text-slate-400">
                    Nenhum produto encontrado com os filtros selecionados.
                  </td>
                </tr>
              ) : (
                filteredProducts.map((p, rowIdx) => {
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
                    subRecipes,
                    products
                  );

                  const cmvColor =
                    pMetrics.cmvTabela <= 25
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-900/50'
                      : pMetrics.cmvTabela <= 32
                      ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-900/50'
                      : 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-900/50';

                  const childProductsCount = p.items.filter(
                    (it) => it.itemType === 'product' || !!it.productId
                  ).length;

                  const canDragRow = canEdit && !!onReorderProducts;
                  const isBeingDragged = draggedProductId === p.id;
                  const isDropTarget = dragOverProductId === p.id && draggedProductId !== p.id;
                  const draggedVisibleIdx = draggedProductId
                    ? filteredProducts.findIndex((fp) => fp.id === draggedProductId)
                    : -1;
                  const dropShadowClass = isDropTarget
                    ? draggedVisibleIdx > rowIdx
                      ? 'bg-red-50/70 dark:bg-red-950/30 shadow-[inset_0_3px_0_0_#dc2626]'
                      : 'bg-red-50/70 dark:bg-red-950/30 shadow-[inset_0_-3px_0_0_#dc2626]'
                    : '';

                  return (
                    <tr
                      key={p.id}
                      draggable={canDragRow}
                      onDragStart={(e) => {
                        if (!canDragRow) {
                          e.preventDefault();
                          return;
                        }
                        justDraggedRef.current = true;
                        setDraggedProductId(p.id);
                        e.dataTransfer.effectAllowed = 'move';
                        e.dataTransfer.setData('text/plain', p.id);
                      }}
                      onDragOver={(e) => {
                        if (!canDragRow || !draggedProductId || draggedProductId === p.id) return;
                        e.preventDefault();
                        e.dataTransfer.dropEffect = 'move';
                        if (dragOverProductId !== p.id) {
                          setDragOverProductId(p.id);
                        }
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        const sourceId = draggedProductId || e.dataTransfer.getData('text/plain');
                        if (sourceId && sourceId !== p.id && onReorderProducts) {
                          onReorderProducts(sourceId, p.id);
                        }
                        setDraggedProductId(null);
                        setDragOverProductId(null);
                        setTimeout(() => {
                          justDraggedRef.current = false;
                        }, 120);
                      }}
                      onDragEnd={() => {
                        setDraggedProductId(null);
                        setDragOverProductId(null);
                        setTimeout(() => {
                          justDraggedRef.current = false;
                        }, 120);
                      }}
                      onClick={() => {
                        if (justDraggedRef.current) return;
                        setSelectedProduct(
                          recalculateProductItemsCost(
                            p,
                            ingredients,
                            subRecipes,
                            products,
                            markupConfig,
                            activeFichaTab === 'loja' ? 'store' : activeFichaTab
                          )
                        );
                        setIsEditingRecipeName(false);
                        setHasUnsavedRecipeChanges(false);
                      }}
                      className={`transition cursor-pointer group ${
                        isBeingDragged
                          ? 'opacity-45 bg-slate-100 dark:bg-slate-800/80'
                          : isDropTarget
                          ? dropShadowClass
                          : 'hover:bg-slate-50/80 dark:hover:bg-slate-800/40'
                      }`}
                    >
                      {canEdit && onReorderProducts && (
                        <td
                          onClick={(e) => e.stopPropagation()}
                          className="py-4 pl-3 pr-1 text-center align-middle"
                          title="Arraste para reordenar este produto"
                        >
                          <span className="inline-flex items-center justify-center p-1 rounded text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-grab active:cursor-grabbing">
                            <GripVertical className="w-4 h-4" />
                          </span>
                        </td>
                      )}
                      {/* Produto */}
                      <td className="py-4 px-6 font-bold text-slate-900 dark:text-slate-100 group-hover:text-red-600 dark:group-hover:text-red-400 transition-colors">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span>{p.name}</span>
                          <span className="text-[10px] text-slate-400 font-normal">
                            ({getProductItemsForChannel(p, activeFichaTab).length} itens)
                          </span>
                          {childProductsCount > 0 && (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800/60">
                              Combo · {childProductsCount} prod.
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Categoria Badge */}
                      <td className="py-4 px-4">
                        <span className="text-xs px-2.5 py-1 rounded-full font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200/60 dark:border-slate-700/60">
                          {p.classification}
                        </span>
                      </td>

                      {/* Custo insumos */}
                      <td className="py-4 px-4 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                        R$ {pMetrics.custoInsumos.toFixed(2)}
                      </td>

                      {/* Embalagem delivery */}
                      <td className="py-4 px-4 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                        R$ {pMetrics.custoKitViagem.toFixed(2)}
                      </td>

                      {/* Custo Total Base */}
                      <td className="py-4 px-4 text-right font-mono tabular-nums font-bold text-slate-900 dark:text-slate-100">
                        R$ {pMetrics.custoTotalBase.toFixed(2)}
                      </td>

                      {/* Preço atual* */}
                      <td className="py-4 px-4 text-right font-mono tabular-nums">
                        {pMetrics.descontoValor > 0 ? (
                          <div className="flex flex-col items-end">
                            <span className="text-[11px] line-through text-slate-400">
                              R$ {pMetrics.precoCheioTabela.toFixed(2)}
                            </span>
                            <span className="font-black text-emerald-600 dark:text-emerald-400 text-base">
                              R$ {pMetrics.tabelaPreco.toFixed(2)}
                            </span>
                          </div>
                        ) : (
                          <span className="font-black text-slate-900 dark:text-slate-100 text-base">
                            R$ {pMetrics.tabelaPreco.toFixed(2)}
                          </span>
                        )}
                      </td>

                      {/* CMV estimado */}
                      <td className="py-4 px-6 text-center">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-md font-mono font-bold text-xs border tabular-nums ${cmvColor}`}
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
          *Clique em qualquer item na tabela para abrir e editar a composição completa. {canEdit && onReorderProducts ? 'Clique e arraste uma linha pelo ícone ⋮⋮ para reordenar os produtos.' : ''}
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

            {/* Technical Cost Summary KPIs & Combo Discount Bar */}
            {activeMetrics && (
              <div className="py-4 border-b border-slate-200 dark:border-slate-800 shrink-0 space-y-3">
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-800">
                    <div className="text-[10px] uppercase font-bold text-slate-400">
                      Custo Insumos ({activeFichaTab === 'delivery' ? 'Delivery' : activeFichaTab === 'express' ? 'Express' : 'Loja Padrão'})
                    </div>
                    <div className="text-base font-extrabold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-0.5">
                      R$ {activeMetrics.custoInsumos.toFixed(2)}
                    </div>
                  </div>

                  <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-800">
                    <div className="text-[10px] uppercase font-bold text-slate-400">
                      {activeFichaTab === 'delivery'
                        ? 'Embalagem Delivery (Base)'
                        : activeFichaTab === 'express'
                        ? 'Embalagem Express (Base)'
                        : 'Embalagem Salão (Base)'}
                    </div>
                    <div className="text-base font-extrabold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-0.5">
                      R$ {activeMetrics.custoKitViagem.toFixed(2)}
                    </div>
                    <div className="text-[10px] text-slate-400 mt-0.5">
                      {activeMetrics.custoKitViagem > 0
                        ? 'Via Base de Custos na ficha'
                        : 'Nenhuma embalagem incluída'}
                    </div>
                  </div>

                  <div className="p-3 bg-slate-100/80 dark:bg-slate-800 rounded-xl border border-slate-300 dark:border-slate-700">
                    <div className="text-[10px] uppercase font-bold text-slate-600 dark:text-slate-300">
                      Custo Total (Insumos + Emb.)
                    </div>
                    <div className="text-base font-extrabold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">
                      R$ {activeMetrics.custoTotalBase.toFixed(2)}
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                      Base p/ Markup {activeMetrics.markupAplicado.toFixed(2)}x
                    </div>
                  </div>

                  <div className="p-3 bg-amber-50 dark:bg-amber-950/20 rounded-xl border border-amber-200 dark:border-amber-900/40">
                    <div className="text-[10px] uppercase font-bold text-amber-800 dark:text-amber-300">
                      Preço Venda ({activeFichaTab === 'delivery' ? 'Delivery' : activeFichaTab === 'express' ? 'Express' : 'Loja'})
                    </div>
                    <div className="flex items-baseline gap-2 mt-0.5">
                      <span className="text-base font-extrabold font-mono tabular-nums text-amber-700 dark:text-amber-400">
                        R$ {activeMetrics.tabelaPreco.toFixed(2)}
                      </span>
                      {activeMetrics.descontoValor > 0 && (
                        <span className="text-[11px] font-mono line-through text-slate-400">
                          R$ {activeMetrics.precoCheioTabela.toFixed(2)}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="p-3 bg-emerald-50 dark:bg-emerald-950/20 rounded-xl border border-emerald-200 dark:border-emerald-900/40">
                    <div className="text-[10px] uppercase font-bold text-emerald-800 dark:text-emerald-300">
                      CMV Real Recalculado
                    </div>
                    <div
                      className={`text-base font-extrabold font-mono tabular-nums mt-0.5 ${
                        activeMetrics.cmvTabela > 30
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-emerald-700 dark:text-emerald-300'
                      }`}
                    >
                      {activeMetrics.cmvTabela.toFixed(1)}%
                    </div>
                  </div>
                </div>

                {/* Desconto Manual do Combo (% ou R$) */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/20 border border-indigo-200/80 dark:border-indigo-900/40">
                  <div className="flex items-center gap-2 text-xs font-bold text-indigo-900 dark:text-indigo-200">
                    <Percent className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                    <span>Desconto Manual (Combo / Promoção):</span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="inline-flex rounded-lg overflow-hidden border border-indigo-300 dark:border-indigo-700 text-xs font-bold">
                      <button
                        type="button"
                        disabled={!canEdit}
                        onClick={() =>
                          handleComboDiscountChange(
                            'percent',
                            selectedProduct.comboDiscountValue || 0
                          )
                        }
                        className={`px-2.5 py-1 cursor-pointer transition ${
                          (selectedProduct.comboDiscountType || 'percent') === 'percent'
                            ? 'bg-indigo-600 text-white'
                            : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        % Porcentagem
                      </button>
                      <button
                        type="button"
                        disabled={!canEdit}
                        onClick={() =>
                          handleComboDiscountChange(
                            'fixed',
                            selectedProduct.comboDiscountValue || 0
                          )
                        }
                        className={`px-2.5 py-1 cursor-pointer transition ${
                          selectedProduct.comboDiscountType === 'fixed'
                            ? 'bg-indigo-600 text-white'
                            : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        R$ Valor Fixo
                      </button>
                    </div>

                    <input
                      type="number"
                      min="0"
                      step={selectedProduct.comboDiscountType === 'fixed' ? '0.50' : '1'}
                      disabled={!canEdit}
                      value={selectedProduct.comboDiscountValue ?? 0}
                      onChange={(e) =>
                        handleComboDiscountChange(
                          selectedProduct.comboDiscountType || 'percent',
                          parseFloat(e.target.value) || 0
                        )
                      }
                      className="w-24 px-2.5 py-1 text-right text-xs font-mono font-bold bg-white dark:bg-slate-900 border border-indigo-300 dark:border-indigo-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />

                    {activeMetrics.descontoValor > 0 && (
                      <div className="flex items-center gap-2 text-xs font-mono">
                        <span className="text-indigo-700 dark:text-indigo-300 font-bold">
                          -R$ {activeMetrics.descontoValor.toFixed(2)}
                        </span>
                        {canEdit && (
                          <button
                            type="button"
                            onClick={() => handleComboDiscountChange('percent', 0)}
                            className="text-[11px] font-sans font-semibold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                          >
                            Remover
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Scrollable Composition Area */}
            <div className="flex-1 overflow-y-auto py-4 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Composição da Receita ({getProductItemsForChannel(selectedProduct, activeFichaTab).length} itens)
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
                      setItemPickerSearch('');
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white transition shadow-xs cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Adicionar Insumo / Produto</span>
                  </button>
                )}
              </div>

              {/* Add Existing Item Form (Base de Custos, Cálculo de Receitas ou Produtos para Combos) */}
              {isSelectAddOpen && (
                <form
                  onSubmit={handleAddExistingItem}
                  className="bg-slate-50 dark:bg-slate-950 border border-emerald-500/50 p-4 rounded-xl space-y-3.5 animate-in fade-in"
                >
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-emerald-500" />
                      <span>Selecionar da Base para {selectedProduct.name}</span>
                    </span>

                    {/* Source Toggle: Base de Custos vs Cálculo de Receitas vs Produtos */}
                    <div className="flex flex-wrap items-center gap-1 bg-white dark:bg-slate-900 p-1 rounded-lg border border-slate-200 dark:border-slate-800 text-xs">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedSourceType('ingredient');
                          setSelectedItemId('');
                          setSelectedWeight(50);
                          setItemPickerSearch('');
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
                          setSelectedWeight(50);
                          setItemPickerSearch('');
                        }}
                        className={`px-2.5 py-1 rounded font-bold transition cursor-pointer ${
                          selectedSourceType === 'subrecipe'
                            ? 'bg-amber-500 text-slate-950'
                            : 'text-slate-500 hover:text-slate-900 dark:hover:text-slate-100'
                        }`}
                      >
                        Cálculo de Receitas ({subRecipes.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedSourceType('product');
                          setSelectedItemId('');
                          setSelectedWeight(1);
                          setItemPickerSearch('');
                        }}
                        className={`px-2.5 py-1 rounded font-bold transition cursor-pointer flex items-center gap-1 ${
                          selectedSourceType === 'product'
                            ? 'bg-indigo-600 text-white'
                            : 'text-slate-500 hover:text-slate-900 dark:hover:text-slate-100'
                        }`}
                      >
                        <Package className="w-3 h-3" />
                        <span>Produtos ({selectableProducts.length})</span>
                      </button>
                    </div>
                  </div>

                  {/* Quick filter for the picker dropdown */}
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={itemPickerSearch}
                      onChange={(e) => setItemPickerSearch(e.target.value)}
                      placeholder={
                        selectedSourceType === 'product'
                          ? 'Filtrar produto pelo nome (ex: Frango com Catupiry, Chocolate)...'
                          : selectedSourceType === 'subrecipe'
                          ? 'Filtrar receita base / recheio...'
                          : 'Filtrar insumo da base de custos...'
                      }
                      className="w-full pl-8 pr-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-500"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                    <div className="sm:col-span-5">
                      <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                        {selectedSourceType === 'ingredient'
                          ? 'Escolha o Insumo da Base de Custos'
                          : selectedSourceType === 'subrecipe'
                          ? 'Escolha a Receita Base / Recheio Próprio'
                          : 'Escolha o Produto (puxa Insumos + Embalagem)'}
                      </label>
                      <select
                        required
                        value={selectedItemId}
                        onChange={(e) => {
                          const nextId = e.target.value;
                          setSelectedItemId(nextId);
                          if (selectedSourceType === 'ingredient' && nextId) {
                            const chosen = ingredients.find((i) => i.id === nextId);
                            if (chosen) {
                              setSelectedWeight(chosen.unit === 'un' ? 1 : 50);
                            }
                          }
                        }}
                        className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-500 cursor-pointer"
                      >
                        <option value="">-- Clique para selecionar --</option>
                        {selectedSourceType === 'ingredient'
                          ? ingredients
                              .filter(
                                (i) =>
                                  !i.isSubRecipe &&
                                  i.name.toLowerCase().includes(itemPickerSearch.toLowerCase())
                              )
                              .map((ing) => (
                                <option key={ing.id} value={ing.id}>
                                  {ing.name} (R$ {ing.costPerKg.toFixed(2)}/{ing.unit === 'g' ? 'kg' : ing.unit}) — {ing.category}
                                </option>
                              ))
                          : selectedSourceType === 'subrecipe'
                          ? subRecipes
                              .filter((sub) =>
                                sub.name.toLowerCase().includes(itemPickerSearch.toLowerCase())
                              )
                              .map((sub) => (
                                <option key={sub.id} value={sub.id}>
                                  {sub.name} (R$ {sub.costPerUnit.toFixed(4)}/{sub.unit})
                                </option>
                              ))
                          : selectableProducts
                              .filter((prod) =>
                                prod.name.toLowerCase().includes(itemPickerSearch.toLowerCase())
                              )
                              .map((prod) => {
                                const chParam =
                                  selectedItemChannel === 'all'
                                    ? activeFichaTab === 'loja'
                                      ? 'store'
                                      : activeFichaTab
                                    : selectedItemChannel === 'loja'
                                    ? 'store'
                                    : selectedItemChannel;
                                const m = calculateProductPricing(
                                  prod,
                                  ingredients,
                                  chParam,
                                  markupConfig,
                                  undefined,
                                  subRecipes,
                                  products
                                );
                                return (
                                  <option key={prod.id} value={prod.id}>
                                    {prod.name} (R$ {m.custoTotalBase.toFixed(2)}/un — Insumos + Emb.)
                                  </option>
                                );
                              })}
                      </select>
                    </div>

                    <div className="sm:col-span-3">
                      <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                        {selectedSourceType === 'product'
                          ? 'Quantidade (unidades)'
                          : 'Peso / Quantidade (g, ml ou un)'}
                      </label>
                      <input
                        type="number"
                        step={selectedSourceType === 'product' ? '1' : '0.1'}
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
                          const isProductRow =
                            item.itemType === 'product' || !!item.productId || !!resolved.prod;
                          const unitCost = resolved.unitCost;
                          const displayCost = isProductRow
                            ? Number((unitCost * (item.weight || 0)).toFixed(2))
                            : item.cost;

                          return (
                            <tr
                              key={`${item.ingredientName}-${originalIdx}`}
                              className="hover:bg-slate-50/60 dark:hover:bg-slate-800/20"
                            >
                              <td className="py-2.5 px-3 font-medium text-slate-900 dark:text-slate-100">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span>{item.ingredientName}</span>
                                  {isProductRow && (
                                    <span
                                      className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800/60"
                                      title="Produto incluído no combo (insumos + embalagem individual)"
                                    >
                                      Produto
                                    </span>
                                  )}
                                  {!isProductRow && resolved.sub && (
                                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300">
                                      Receita
                                    </span>
                                  )}
                                  {!isProductRow &&
                                    !resolved.sub &&
                                    isPackagingIngredient(resolved.ing, item.ingredientName) && (
                                      <span
                                        className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-sky-100 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800/60"
                                        title="Embalagem incluída via Base de Custos nesta ficha técnica"
                                      >
                                        Embalagem
                                      </span>
                                    )}
                                </div>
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
                                      step={isProductRow ? '1' : '0.1'}
                                      value={item.weight}
                                      onChange={(e) =>
                                        handleWeightChange(originalIdx, parseFloat(e.target.value) || 0)
                                      }
                                      className="w-16 px-1.5 py-0.5 text-right text-xs font-mono tabular-nums bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded"
                                    />
                                    <span className="text-[11px] text-slate-400 font-mono">
                                      {isProductRow ? 'un' : item.unit}
                                    </span>
                                  </div>
                                ) : (
                                  <span className="font-mono tabular-nums">
                                    {item.weight} {isProductRow ? 'un' : item.unit}
                                  </span>
                                )}
                              </td>

                              <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-500">
                                {isProductRow
                                  ? `R$ ${unitCost.toFixed(2)}/un`
                                  : `R$ ${unitCost.toFixed(4)}/${resolved.unit}`}
                              </td>

                              <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold text-slate-900 dark:text-slate-100">
                                {canEdit && !isProductRow ? (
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
                                  <span>R$ {displayCost.toFixed(2)}</span>
                                )}
                              </td>

                              <td className="py-2.5 px-3 text-center">
                                {canEdit && (
                                  <button
                                    onClick={() => handleRemoveItem(originalIdx)}
                                    className="p-1 text-slate-400 hover:text-rose-500 transition cursor-pointer"
                                    title="Remover Item"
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
                    const totalGrams = displayedRows.reduce(
                      (acc, { item }) =>
                        item.itemType === 'product' || item.productId || item.unit === 'un'
                          ? acc
                          : acc + (item.weight || 0),
                      0
                    );
                    const totalUnits = displayedRows.reduce(
                      (acc, { item }) =>
                        item.itemType === 'product' || item.productId || item.unit === 'un'
                          ? acc + (item.weight || 0)
                          : acc,
                      0
                    );
                    const totalCost = displayedRows.reduce((acc, { item }) => {
                      const resolved = resolveItemData(item);
                      return acc + resolved.calculatedTotalCost;
                    }, 0);

                    return (
                      <tfoot>
                        <tr className="bg-slate-100/90 dark:bg-slate-800/90 font-bold border-t-2 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100">
                          <td className="py-3 px-3">
                            Custo Total dos Itens
                          </td>
                          <td className="py-3 px-3 text-slate-500 text-[11px]">
                            {filterRecipeByActiveFicha ? `Ficha ${activeFichaTab}` : 'Todos os canais'}
                          </td>
                          <td className="py-3 px-3 text-right font-mono tabular-nums text-xs">
                            {totalGrams > 0 && totalUnits > 0
                              ? `${totalGrams} g · ${totalUnits} un`
                              : totalUnits > 0
                              ? `${totalUnits} un`
                              : `${totalGrams} g`}
                          </td>
                          <td className="py-3 px-3 text-right font-mono text-slate-400 text-xs">
                            —
                          </td>
                          <td className="py-3 px-3 text-right font-mono tabular-nums text-emerald-600 dark:text-emerald-400 text-sm">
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
                        ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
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
                            subRecipes,
                            products,
                            markupConfig,
                            activeFichaTab === 'loja' ? 'store' : activeFichaTab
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

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Categoria
                </label>
                <select
                  value={newProdClass}
                  onChange={(e) => setNewProdClass(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                >
                  {classifications.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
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
