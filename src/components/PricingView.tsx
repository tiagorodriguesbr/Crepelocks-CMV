import React, { useState, useMemo, useRef } from 'react';
import { Product, Ingredient, SubRecipe } from '../data/initialData';
import { MarkupConfig, calculateProductPricing, DEFAULT_CATEGORIES } from '../services/storage';
import { ConfirmModal } from './ConfirmModal';
import {
  Search,
  Filter,
  Store,
  Truck,
  Check,
  Edit2,
  Trash2,
  Plus,
  Sparkles,
  Percent,
  X,
  Zap,
  Tag,
  GripVertical,
} from 'lucide-react';

interface PricingViewProps {
  products: Product[];
  ingredients: Ingredient[];
  subRecipes?: SubRecipe[];
  markupConfig: MarkupConfig;
  categories?: string[];
  onOpenCategoryManager?: () => void;
  onUpdateProductPrice: (
    productId: string,
    storePrice: number,
    ifoodPrice: number,
    targetMarkup?: number
  ) => void;
  onUpdateProduct: (product: Product) => void;
  onAddProduct: (product: Product) => void;
  onDeleteProduct: (productId: string) => void;
  onReorderProducts?: (draggedId: string, targetId: string) => void;
  canEdit: boolean;
}

export const PricingView: React.FC<PricingViewProps> = ({
  products,
  ingredients,
  subRecipes = [],
  markupConfig,
  categories = DEFAULT_CATEGORIES,
  onOpenCategoryManager,
  onUpdateProductPrice,
  onUpdateProduct,
  onAddProduct,
  onDeleteProduct,
  onReorderProducts,
  canEdit,
}) => {
  // 3 sub-tabs: Delivery (iFood), Loja Física e Express
  const [activeChannel, setActiveChannel] = useState<'store' | 'delivery' | 'express'>('delivery');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedClassification, setSelectedClassification] = useState<string>('all');

  // Deletion modal state replacing window.confirm
  const [productToDelete, setProductToDelete] = useState<Product | null>(null);

  // Generic Confirmation modal state
  const [genericConfirm, setGenericConfirm] = useState<{
    title: string;
    message: string;
    confirmLabel?: string;
    variant?: 'danger' | 'warning' | 'primary';
    action: () => void;
  } | null>(null);

  // Global markup input (user requested: single markup field that applies to all products)
  const [globalMarkupInput, setGlobalMarkupInput] = useState<string>('');

  // Inline editing product name/category state
  const [editingNameId, setEditingNameId] = useState<string | null>(null);
  const [editNameVal, setEditNameVal] = useState<string>('');
  const [editCatVal, setEditCatVal] = useState<string>('');

  // Inline editing combo discount (% or R$) state
  const [editingDiscountId, setEditingDiscountId] = useState<string | null>(null);
  const [editDiscountType, setEditDiscountType] = useState<'percent' | 'fixed'>('percent');
  const [editDiscountValue, setEditDiscountValue] = useState<string>('0');

  // Drag and drop reordering state
  const [draggedProductId, setDraggedProductId] = useState<string | null>(null);
  const [dragOverProductId, setDragOverProductId] = useState<string | null>(null);
  const justDraggedRef = useRef(false);

  // Modal: Add new product
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newProductName, setNewProductName] = useState('');
  const [newProductClassification, setNewProductClassification] = useState(
    categories[0] || DEFAULT_CATEGORIES[0]
  );
  const [newProductStorePrice, setNewProductStorePrice] = useState(38);
  const [newProductIfoodPrice, setNewProductIfoodPrice] = useState(42);

  // Extract unique classifications in store category order (never polluting with legacy sub-tags)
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

  // Active channel calculated markup default (sempre acompanha o valor vigente da aba Markup)
  const activeMarkupDefault =
    activeChannel === 'delivery'
      ? markupConfig.delivery?.markup || markupConfig.cards?.delivery?.markupDivisor || 4.61
      : markupConfig.store?.markup || markupConfig.cards?.store?.markupDivisor || 4.17;

  const currentActiveMarkup =
    parseFloat(globalMarkupInput) > 0 ? parseFloat(globalMarkupInput) : activeMarkupDefault;

  // Filter products by search & category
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
  }, [products, searchTerm, selectedClassification, activeChannel]);

  // Handle direct table price change in input
  const handleTablePriceChange = (productId: string, newPrice: number) => {
    const p = products.find((prod) => prod.id === productId);
    if (!p) return;

    if (activeChannel === 'delivery') {
      onUpdateProductPrice(p.id, p.storePrice, newPrice, 0);
    } else {
      onUpdateProductPrice(p.id, newPrice, p.ifoodPrice, 0);
    }
  };

  // Start editing product name and category
  const startEditingName = (p: Product) => {
    if (!canEdit || justDraggedRef.current) return;
    setEditingNameId(p.id);
    setEditNameVal(p.name);
    setEditCatVal(p.classification || classifications[0] || DEFAULT_CATEGORIES[0]);
  };

  const saveEditingName = (p: Product) => {
    if (!editNameVal.trim()) return;
    const newName = editNameVal.trim();
    const newCat = editCatVal.trim() || p.classification;
    setGenericConfirm({
      title: 'Confirmar Alteração do Produto',
      message: `Deseja salvar as alterações do produto "${p.name}"?\nNovo nome: "${newName}"\nCategoria: "${newCat}"`,
      confirmLabel: 'Sim, Salvar Alterações',
      variant: 'primary',
      action: () => {
        onUpdateProduct({
          ...p,
          name: newName,
          classification: newCat,
          category: newCat,
        });
        setEditingNameId(null);
      },
    });
  };

  // Start editing combo discount (% or R$)
  const startEditingDiscount = (p: Product) => {
    if (!canEdit) return;
    setEditingDiscountId(p.id);
    setEditDiscountType(p.comboDiscountType === 'fixed' ? 'fixed' : 'percent');
    setEditDiscountValue(String(p.comboDiscountValue || 0));
  };

  const saveEditingDiscount = (p: Product, overrideVal?: number) => {
    const rawNum =
      overrideVal !== undefined
        ? overrideVal
        : parseFloat(editDiscountValue.replace(',', '.')) || 0;
    const cleanVal = Math.max(0, Number(rawNum.toFixed(2)));
    const nextType = editDiscountType;
    const descLabel =
      cleanVal <= 0
        ? 'Remover desconto (voltar ao preço cheio)'
        : nextType === 'percent'
        ? `${cleanVal}% sobre o preço de venda`
        : `R$ ${cleanVal.toFixed(2)} sobre o preço de venda`;

    setGenericConfirm({
      title: cleanVal <= 0 ? 'Remover Desconto' : 'Aplicar Desconto Manual',
      message: `Deseja confirmar o desconto para "${p.name}"?\nRegra: ${descLabel}\nO CMV real será recalculado sobre o novo preço de venda.`,
      confirmLabel: cleanVal <= 0 ? 'Sim, Remover Desconto' : 'Confirmar Desconto',
      variant: 'primary',
      action: () => {
        onUpdateProduct({
          ...p,
          comboDiscountType: nextType,
          comboDiscountValue: cleanVal,
        });
        setEditingDiscountId(null);
      },
    });
  };

  const applySuggested = (p: Product, suggestedPrice: number) => {
    let rounded = suggestedPrice;
    if (markupConfig.roundingRule === 'half') {
      rounded = Math.ceil(suggestedPrice * 2) / 2;
    } else if (markupConfig.roundingRule === 'exact') {
      rounded = Number(suggestedPrice.toFixed(2));
    } else {
      rounded = Math.ceil(suggestedPrice);
    }

    const channelName = activeChannel === 'delivery' ? 'Delivery (iFood)' : 'Loja Física';
    setGenericConfirm({
      title: 'Confirmar Preço Sugerido',
      message: `Deseja aplicar o preço sugerido de R$ ${rounded.toFixed(2)} para o produto "${p.name}" no canal ${channelName}?`,
      confirmLabel: 'Sim, Aplicar Preço',
      variant: 'primary',
      action: () => {
        if (activeChannel === 'delivery') {
          onUpdateProductPrice(p.id, p.storePrice, rounded, 0);
        } else {
          onUpdateProductPrice(p.id, rounded, p.ifoodPrice, 0);
        }
      },
    });
  };

  // Quick preset buttons to set global markup from cards
  const cardPresets = [
    { label: 'Delivery Padrão', val: markupConfig.cards?.delivery?.markupDivisor || 4.61 },
    { label: 'Loja Padrão', val: markupConfig.cards?.store?.markupDivisor || 4.17 },
    { label: 'Promo 1 Campanha', val: markupConfig.cards?.promo1?.markupDivisor || 2.16 },
    { label: 'Promo 2 Festival', val: markupConfig.cards?.promo2?.markupDivisor || 1.34 },
  ];

  // Submit new product
  const handleAddProductSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProductName.trim()) return;

    const created: Product = {
      id: `prod_${Date.now()}`,
      name: newProductName.trim(),
      classification: newProductClassification,
      category: newProductClassification,
      items: [],
      packagingItems: [],
      storePrice: newProductStorePrice,
      ifoodPrice: newProductIfoodPrice,
      targetMarkup: 0,
    };

    setIsAddModalOpen(false);

    setGenericConfirm({
      title: 'Confirmar Cadastro de Produto',
      message: `Deseja cadastrar o produto "${created.name}"?\nCategoria: ${created.classification}\nPreço Loja: R$ ${created.storePrice.toFixed(2)} | iFood: R$ ${created.ifoodPrice.toFixed(2)}`,
      confirmLabel: 'Sim, Cadastrar Produto',
      variant: 'primary',
      action: () => {
        onAddProduct(created);
        setNewProductName('');
      },
    });
  };

  const channelTabLabels: Record<'delivery' | 'store' | 'express', string> = {
    delivery: 'Precificação Delivery (iFood)',
    store: 'Precificação Loja Física',
    express: 'Precificação Express',
  };

  const handleSwitchChannel = (nextChannel: 'delivery' | 'store' | 'express') => {
    if (nextChannel === activeChannel) return;
    setGenericConfirm({
      title: 'Alternar Canal de Precificação',
      message: `Deseja alternar a tabela de "${channelTabLabels[activeChannel]}" para "${channelTabLabels[nextChannel]}"?`,
      confirmLabel: 'Confirmar Troca de Canal',
      variant: 'primary',
      action: () => {
        setActiveChannel(nextChannel);
        setGlobalMarkupInput('');
      },
    });
  };

  return (
    <div className="space-y-6">
      {/* Channel Switcher Tabs (2 Abas: Loja Física vs Delivery iFood) & Global Markup */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        {/* Left Sub-tabs */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => handleSwitchChannel('delivery')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl transition cursor-pointer ${
              activeChannel === 'delivery'
                ? 'bg-red-600 text-white shadow-md shadow-red-600/20'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Truck className="w-4 h-4" />
            <span>Precificação Delivery (iFood)</span>
          </button>

          <button
            onClick={() => handleSwitchChannel('store')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl transition cursor-pointer ${
              activeChannel === 'store'
                ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Store className="w-4 h-4" />
            <span>Precificação Loja Física</span>
          </button>

          <button
            onClick={() => handleSwitchChannel('express')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl transition cursor-pointer ${
              activeChannel === 'express'
                ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Zap className="w-4 h-4" />
            <span>Precificação Express</span>
          </button>
        </div>

        {/* Global Markup Input & Preset Shortcuts */}
        <div className="flex flex-wrap items-center gap-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 px-4 py-2 rounded-xl">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300">
            <Percent className="w-3.5 h-3.5 text-red-500" />
            <span>Markup Geral Aplicado:</span>
          </div>

          <div className="flex items-center gap-1.5">
            <input
              type="number"
              step="0.01"
              placeholder={activeMarkupDefault.toFixed(2)}
              value={globalMarkupInput}
              onChange={(e) => setGlobalMarkupInput(e.target.value)}
              className="w-20 px-2 py-1 text-center font-mono font-extrabold text-xs bg-white dark:bg-slate-900 border border-red-500 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none"
              title="Deixe em branco para seguir automaticamente o valor da aba Markup"
            />
            <span className="text-xs font-mono font-bold text-slate-400">x</span>
            {globalMarkupInput ? (
              <button
                onClick={() => setGlobalMarkupInput('')}
                className="text-[10px] text-amber-600 dark:text-amber-400 font-semibold ml-1 underline cursor-pointer"
                title="Voltar a seguir o valor configurado na aba Markup"
              >
                Voltar p/ Markup ({activeMarkupDefault.toFixed(2)}x)
              </button>
            ) : (
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
                Sincronizado c/ aba Markup ({activeMarkupDefault.toFixed(2)}x)
              </span>
            )}
          </div>

          {/* Quick preset chips from 4 cards */}
          <div className="hidden sm:flex items-center gap-1 text-[10px]">
            {cardPresets.map((pr) => {
              const isCurrent = Math.abs(currentActiveMarkup - pr.val) < 0.005;
              return (
                <button
                  key={pr.label}
                  onClick={() => setGlobalMarkupInput(pr.val.toFixed(2))}
                  className={`px-2 py-0.5 rounded transition font-mono cursor-pointer ${
                    isCurrent
                      ? 'bg-red-600 text-white font-bold'
                      : 'bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-red-500 hover:text-white'
                  }`}
                  title={`Testar ${pr.label} (${pr.val.toFixed(2)}x) nesta tela`}
                >
                  {pr.val.toFixed(2)}
                </button>
              );
            })}
          </div>

          <span className="text-[10px] text-slate-400">(Aplica em todos os itens)</span>
        </div>
      </div>

      {/* Filter, Search Bar and Spacious Multi-Line Categories Grid */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Buscar produto ou crepe pelo nome..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-1 focus:ring-red-500 text-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onOpenCategoryManager && (
              <button
                type="button"
                onClick={onOpenCategoryManager}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-bold rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 transition shadow-xs cursor-pointer whitespace-nowrap shrink-0"
                title="Criar, renomear e excluir categorias"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Nova Categoria</span>
              </button>
            )}

            {canEdit && (
              <button
                onClick={() => setIsAddModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold rounded-xl bg-red-600 hover:bg-red-500 text-white transition shadow-xs cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>Novo Produto</span>
              </button>
            )}
          </div>
        </div>

        {/* Spacious Multi-Line Category Grid (No Horizontal Scrollbar) */}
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

      {/* Main Pricing Table with Direct Inline Editing (Excel style autonomy) */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto max-h-[75vh] overflow-y-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead className="sticky top-0 z-10 bg-slate-100 dark:bg-slate-800/90 backdrop-blur-xs border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 text-xs uppercase tracking-wider font-semibold">
              <tr>
                {canEdit && onReorderProducts && (
                  <th
                    className="py-3.5 pl-3 pr-1 w-9 text-center text-slate-400"
                    title="Arraste as linhas para reordenar"
                  >
                    <GripVertical className="w-3.5 h-3.5 mx-auto opacity-60" />
                  </th>
                )}
                <th className="py-3.5 px-4">Produto / Categoria (Clique p/ Editar)</th>
                <th className="py-3.5 px-3 text-right">Custo Insumos</th>
                <th className="py-3.5 px-3 text-right">
                  {activeChannel === 'delivery'
                    ? 'Emb. Delivery (Base)'
                    : activeChannel === 'express'
                    ? 'Emb. Express (Base)'
                    : 'Emb. Salão (Base)'}
                </th>
                <th className="py-3.5 px-3 text-right" title="Soma de Custo Insumos + Embalagens da Ficha Técnica">
                  Custo Total
                </th>
                <th className="py-3.5 px-3 text-right bg-amber-50/50 dark:bg-amber-950/20">
                  Sugestão de Preço
                </th>
                <th className="py-3.5 px-3 text-right bg-amber-50/50 dark:bg-amber-950/20">
                  CMV Sug.
                </th>
                <th className="py-3.5 px-3 text-center bg-indigo-50/50 dark:bg-indigo-950/20">
                  Desconto (% / R$)
                </th>
                <th className="py-3.5 px-3 text-center bg-emerald-50/50 dark:bg-emerald-950/20">
                  Preço de Venda
                </th>
                <th className="py-3.5 px-3 text-right bg-emerald-50/50 dark:bg-emerald-950/20">
                  CMV Tabela
                </th>
                <th className="py-3.5 px-3 text-center w-20">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-normal">
              {filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={canEdit && onReorderProducts ? 11 : 10} className="py-12 text-center text-slate-400">
                    Nenhum produto encontrado com os filtros atuais.
                  </td>
                </tr>
              ) : (
                filteredProducts.map((p, rowIdx) => {
                  const metrics = calculateProductPricing(
                    p,
                    ingredients,
                    activeChannel,
                    markupConfig,
                    parseFloat(globalMarkupInput) || undefined,
                    subRecipes,
                    products
                  );
                  const isEditingName = editingNameId === p.id;
                  const isEditingDiscount = editingDiscountId === p.id;
                  const childProductsCount = p.items.filter(
                    (it) => it.itemType === 'product' || !!it.productId
                  ).length;

                  const canDragRow =
                    canEdit && !!onReorderProducts && !isEditingName && !isEditingDiscount;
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
                      className={`transition-colors ${
                        isBeingDragged
                          ? 'opacity-45 bg-slate-100 dark:bg-slate-800/80'
                          : isDropTarget
                          ? dropShadowClass
                          : 'hover:bg-slate-50/80 dark:hover:bg-slate-800/30'
                      }`}
                    >
                      {canEdit && onReorderProducts && (
                        <td
                          className="py-3 pl-3 pr-1 text-center align-middle"
                          title="Arraste para reordenar este produto"
                        >
                          <span
                            className={`inline-flex items-center justify-center p-1 rounded text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 ${
                              canDragRow ? 'cursor-grab active:cursor-grabbing' : 'opacity-30'
                            }`}
                          >
                            <GripVertical className="w-4 h-4" />
                          </span>
                        </td>
                      )}
                      {/* Product Name & Category with direct click-to-edit autonomy */}
                      <td className="py-3 px-4">
                        {isEditingName ? (
                          <div className="flex items-center gap-1.5">
                            <div className="space-y-1">
                              <input
                                type="text"
                                value={editNameVal}
                                onChange={(e) => setEditNameVal(e.target.value)}
                                className="px-2 py-1 text-xs font-bold bg-white dark:bg-slate-800 border border-red-500 rounded-lg text-slate-900 dark:text-slate-100 w-64"
                                autoFocus
                              />
                              <select
                                value={editCatVal}
                                onChange={(e) => setEditCatVal(e.target.value)}
                                className="px-2 py-1 text-[11px] bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded text-slate-700 dark:text-slate-200 w-64"
                              >
                                {classifications.map((c) => (
                                  <option key={c} value={c}>
                                    {c}
                                  </option>
                                ))}
                              </select>
                            </div>
                            <button
                              onClick={() => saveEditingName(p)}
                              className="p-1.5 bg-emerald-600 text-white rounded-lg hover:bg-emerald-500 transition cursor-pointer"
                              title="Salvar Nome"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => setEditingNameId(null)}
                              className="p-1.5 bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-lg transition cursor-pointer"
                              title="Cancelar"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <div
                            onClick={() => startEditingName(p)}
                            className="group flex items-center justify-between gap-2 cursor-pointer"
                            title="Clique para renomear este produto ou alterar a categoria"
                          >
                            <div>
                              <div className="font-semibold text-slate-900 dark:text-slate-100 group-hover:text-red-600 dark:group-hover:text-red-400 transition-colors flex items-center gap-1.5 flex-wrap">
                                <span>{p.name}</span>
                                {childProductsCount > 0 && (
                                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800/60">
                                    Combo · {childProductsCount} prod.
                                  </span>
                                )}
                                <Edit2 className="w-3 h-3 text-slate-300 dark:text-slate-600 opacity-0 group-hover:opacity-100 transition-opacity" />
                              </div>
                              <div className="text-[11px] text-slate-400">
                                {p.classification}
                              </div>
                            </div>
                          </div>
                        )}
                      </td>

                      {/* Custo Insumos */}
                      <td className="py-3 px-3 text-right font-mono text-slate-700 dark:text-slate-300 tabular-nums">
                        R$ {metrics.custoInsumos.toFixed(2)}
                      </td>

                      {/* Custo Kit Viagem / Embalagem */}
                      <td className="py-3 px-3 text-right font-mono text-slate-500 dark:text-slate-400 tabular-nums text-xs">
                        R$ {metrics.custoKitViagem.toFixed(2)}
                      </td>

                      {/* Custo Total Base (Insumos + Embalagem) */}
                      <td className="py-3 px-3 text-right font-mono font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                        R$ {metrics.custoTotalBase.toFixed(2)}
                      </td>

                      {/* Sugestao de Preco */}
                      <td className="py-3 px-3 text-right font-mono font-bold text-amber-700 dark:text-amber-400 tabular-nums bg-amber-50/30 dark:bg-amber-950/10">
                        R$ {metrics.sugestaoPreco.toFixed(2)}
                      </td>

                      {/* CMV Sugestao */}
                      <td className="py-3 px-3 text-right font-mono text-xs tabular-nums text-slate-600 dark:text-slate-400 bg-amber-50/30 dark:bg-amber-950/10">
                        {metrics.cmvSugestao.toFixed(1)}%
                      </td>

                      {/* Desconto Manual do Combo (% ou R$) */}
                      <td className="py-3 px-3 text-center bg-indigo-50/25 dark:bg-indigo-950/10">
                        {isEditingDiscount ? (
                          <div className="inline-flex items-center gap-1 bg-white dark:bg-slate-800 border border-indigo-500 rounded-lg p-1 shadow-xs">
                            <div className="flex rounded overflow-hidden border border-slate-200 dark:border-slate-700 text-[10px] font-bold">
                              <button
                                type="button"
                                onClick={() => setEditDiscountType('percent')}
                                className={`px-1.5 py-0.5 cursor-pointer ${
                                  editDiscountType === 'percent'
                                    ? 'bg-indigo-600 text-white'
                                    : 'bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-300'
                                }`}
                              >
                                %
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditDiscountType('fixed')}
                                className={`px-1.5 py-0.5 cursor-pointer ${
                                  editDiscountType === 'fixed'
                                    ? 'bg-indigo-600 text-white'
                                    : 'bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-300'
                                }`}
                              >
                                R$
                              </button>
                            </div>
                            <input
                              type="number"
                              step={editDiscountType === 'percent' ? '1' : '0.50'}
                              min="0"
                              value={editDiscountValue}
                              onChange={(e) => setEditDiscountValue(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') saveEditingDiscount(p);
                                if (e.key === 'Escape') setEditingDiscountId(null);
                              }}
                              className="w-14 px-1.5 py-0.5 text-right text-xs font-mono font-bold bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 focus:outline-none"
                              autoFocus
                            />
                            <button
                              type="button"
                              onClick={() => saveEditingDiscount(p)}
                              className="p-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded cursor-pointer"
                              title="Confirmar desconto"
                            >
                              <Check className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingDiscountId(null)}
                              className="p-1 bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 rounded cursor-pointer"
                              title="Cancelar"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        ) : canEdit ? (
                          <button
                            type="button"
                            onClick={() => startEditingDiscount(p)}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-mono font-semibold transition cursor-pointer ${
                              metrics.descontoValor > 0
                                ? 'bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800/70 hover:bg-indigo-200/70'
                                : 'text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                            }`}
                            title="Clique para definir desconto manual (% ou R$) neste item"
                          >
                            {metrics.descontoValor > 0 ? (
                              <>
                                <span>
                                  {metrics.comboDiscountType === 'percent'
                                    ? `-${metrics.comboDiscountValue}%`
                                    : `-R$ ${metrics.comboDiscountValue.toFixed(2)}`}
                                </span>
                                {metrics.comboDiscountType === 'percent' && (
                                  <span className="text-[10px] opacity-80">
                                    (-R$ {metrics.descontoValor.toFixed(2)})
                                  </span>
                                )}
                              </>
                            ) : (
                              <span>+ Desconto</span>
                            )}
                          </button>
                        ) : (
                          <span className="font-mono text-xs text-slate-500">
                            {metrics.descontoValor > 0
                              ? `-R$ ${metrics.descontoValor.toFixed(2)}`
                              : '—'}
                          </span>
                        )}
                      </td>

                      {/* Tabela Preco (Calculada automaticamente com desconto se houver) */}
                      <td className="py-3 px-3 text-center bg-emerald-50/30 dark:bg-emerald-950/10">
                        <div className="flex flex-col items-center justify-center">
                          {metrics.descontoValor > 0 && (
                            <span className="text-[11px] font-mono line-through text-slate-400 tabular-nums">
                              R$ {metrics.precoCheioTabela.toFixed(2)}
                            </span>
                          )}
                          <span className="font-mono font-black text-emerald-700 dark:text-emerald-300 text-sm tabular-nums">
                            R$ {metrics.tabelaPreco.toFixed(2)}
                          </span>
                        </div>
                      </td>

                      {/* CMV Tabela */}
                      <td
                        className={`py-3 px-3 text-right font-mono text-xs font-bold tabular-nums bg-emerald-50/30 dark:bg-emerald-950/10 ${
                          metrics.cmvTabela > 30 ? 'text-red-500' : 'text-emerald-600 dark:text-emerald-400'
                        }`}
                      >
                        {metrics.cmvTabela.toFixed(1)}%
                      </td>

                      {/* Quick Actions: Apply Suggested or Delete */}
                      <td className="py-3 px-3 text-center">
                        {canEdit && (
                          <div className="flex items-center justify-center gap-1">
                            <button
                              onClick={() => applySuggested(p, metrics.sugestaoPreco)}
                              title="Arredondar e aplicar sugestão de preço"
                              className="p-1.5 text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-950/30 rounded-lg transition cursor-pointer"
                            >
                              <Sparkles className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => setProductToDelete(p)}
                              title="Excluir Produto"
                              className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg transition cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        {canEdit && onReorderProducts && filteredProducts.length > 1 && (
          <div className="px-4 py-2.5 border-t border-slate-100 dark:border-slate-800/80 bg-slate-50/60 dark:bg-slate-900/60 text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <GripVertical className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span>Dica: clique e arraste qualquer linha para reordenar os produtos na tabela.</span>
          </div>
        )}
      </div>

      {/* Modal: Adicionar Novo Produto ao Cardápio */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Novo Produto / Crepe no Cardápio
              </h3>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddProductSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Nome do Produto
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Crepe Mega Carne Louca com Muçarela"
                  value={newProductName}
                  onChange={(e) => setNewProductName(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Categoria
                </label>
                <select
                  value={newProductClassification}
                  onChange={(e) => setNewProductClassification(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                >
                  {classifications.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    Preço Loja Física (R$)
                  </label>
                  <input
                    type="number"
                    step="0.50"
                    required
                    value={newProductStorePrice}
                    onChange={(e) =>
                      setNewProductStorePrice(parseFloat(e.target.value) || 0)
                    }
                    className="w-full px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    Preço Delivery iFood (R$)
                  </label>
                  <input
                    type="number"
                    step="0.50"
                    required
                    value={newProductIfoodPrice}
                    onChange={(e) =>
                      setNewProductIfoodPrice(parseFloat(e.target.value) || 0)
                    }
                    className="w-full px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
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
                  Cadastrar Produto
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirmation Modal for Product Deletion */}
      <ConfirmModal
        isOpen={!!productToDelete}
        title="Excluir Produto"
        message={
          productToDelete
            ? `Deseja realmente remover o produto "${productToDelete.name}" da base e do cardápio? Esta ação não pode ser desfeita.`
            : ''
        }
        confirmLabel="Sim, Excluir Produto"
        onConfirm={() => {
          if (productToDelete) {
            onDeleteProduct(productToDelete.id);
            setProductToDelete(null);
          }
        }}
        onCancel={() => setProductToDelete(null)}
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
