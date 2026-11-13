import React, { useState, useMemo } from 'react';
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

  // Modal: Add new product
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newProductName, setNewProductName] = useState('');
  const [newProductCategory, setNewProductCategory] = useState(categories[0] || 'Crepe Mega');
  const [newProductClassification, setNewProductClassification] = useState(categories[0] || 'Crepe Mega');
  const [newProductStorePrice, setNewProductStorePrice] = useState(38);
  const [newProductIfoodPrice, setNewProductIfoodPrice] = useState(42);

  // Extract unique classifications and categories for filters
  const classifications = useMemo(() => {
    const set = new Set<string>(categories && categories.length > 0 ? categories : DEFAULT_CATEGORIES);
    products.forEach((p) => {
      if (p.classification) set.add(p.classification);
      if (p.category) set.add(p.category);
    });
    return Array.from(set).sort();
  }, [products, categories]);

  // Active channel calculated markup default
  const activeMarkupDefault =
    activeChannel === 'delivery'
      ? markupConfig.cards?.delivery?.markupDivisor || markupConfig.delivery.markup
      : markupConfig.cards?.store?.markupDivisor || markupConfig.store.markup;

  const currentActiveMarkup =
    parseFloat(globalMarkupInput) > 0 ? parseFloat(globalMarkupInput) : activeMarkupDefault;

  // Filter products by search & category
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
  }, [products, searchTerm, selectedClassification, activeChannel]);

  // Handle direct table price change in input
  const handleTablePriceChange = (productId: string, newPrice: number) => {
    const p = products.find((prod) => prod.id === productId);
    if (!p) return;

    if (activeChannel === 'delivery') {
      onUpdateProductPrice(p.id, p.storePrice, newPrice, currentActiveMarkup);
    } else {
      onUpdateProductPrice(p.id, newPrice, p.ifoodPrice, currentActiveMarkup);
    }
  };

  // Start editing product name and category
  const startEditingName = (p: Product) => {
    if (!canEdit) return;
    setEditingNameId(p.id);
    setEditNameVal(p.name);
    setEditCatVal(p.category);
  };

  const saveEditingName = (p: Product) => {
    if (!editNameVal.trim()) return;
    const newName = editNameVal.trim();
    const newCat = editCatVal.trim() || p.category;
    setGenericConfirm({
      title: 'Confirmar Alteração do Produto',
      message: `Deseja salvar as alterações do produto "${p.name}"?\nNovo nome: "${newName}"\nCategoria: "${newCat}"`,
      confirmLabel: 'Sim, Salvar Alterações',
      variant: 'primary',
      action: () => {
        onUpdateProduct({
          ...p,
          name: newName,
          category: newCat,
        });
        setEditingNameId(null);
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
          onUpdateProductPrice(p.id, p.storePrice, rounded, p.targetMarkup);
        } else {
          onUpdateProductPrice(p.id, rounded, p.ifoodPrice, p.targetMarkup);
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
      category: newProductCategory.trim() || newProductClassification,
      items: [],
      packagingItems: [],
      storePrice: newProductStorePrice,
      ifoodPrice: newProductIfoodPrice,
      targetMarkup: currentActiveMarkup,
    };

    setIsAddModalOpen(false);

    setGenericConfirm({
      title: 'Confirmar Cadastro de Produto',
      message: `Deseja cadastrar o produto "${created.name}"?\nCategoria: ${created.category}\nPreço Loja: R$ ${created.storePrice.toFixed(2)} | iFood: R$ ${created.ifoodPrice.toFixed(2)}`,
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
      action: () => setActiveChannel(nextChannel),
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

          <div className="flex items-center gap-1">
            <input
              type="number"
              step="0.05"
              placeholder={activeMarkupDefault.toFixed(2)}
              value={globalMarkupInput}
              onChange={(e) => setGlobalMarkupInput(e.target.value)}
              className="w-20 px-2 py-1 text-center font-mono font-extrabold text-xs bg-white dark:bg-slate-900 border border-red-500 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none"
            />
            <span className="text-xs font-mono font-bold text-slate-400">x</span>
            {globalMarkupInput && (
              <button
                onClick={() => setGlobalMarkupInput('')}
                className="text-[10px] text-slate-400 hover:text-slate-600 ml-1 underline cursor-pointer"
                title="Restaurar padrão do canal"
              >
                Reset
              </button>
            )}
          </div>

          {/* Quick preset chips from 4 cards */}
          <div className="hidden sm:flex items-center gap-1 text-[10px]">
            {cardPresets.map((pr) => (
              <button
                key={pr.label}
                onClick={() => setGlobalMarkupInput(pr.val.toFixed(2))}
                className="px-2 py-0.5 rounded bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-red-500 hover:text-white transition font-mono cursor-pointer"
                title={`Usar ${pr.label} (${pr.val.toFixed(2)})`}
              >
                {pr.val.toFixed(2)}
              </button>
            ))}
          </div>

          <span className="text-[10px] text-slate-400">(Aplica em todos os itens)</span>
        </div>
      </div>

      {/* Filter and Search Bar with Category Scroller & Add Product button */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs space-y-3">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Buscar ou filtrar crepe pelo nome..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-1 focus:ring-red-500 text-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Filter className="w-4 h-4 text-slate-400" />
            <select
              value={selectedClassification}
              onChange={(e) => setSelectedClassification(e.target.value)}
              className="px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-700 dark:text-slate-300 focus:outline-none"
            >
              <option value="all">Todas as Categorias ({products.length} itens)</option>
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
                title="Gerenciar Categorias (adicionar, renomear e excluir)"
              >
                <Tag className="w-3.5 h-3.5 text-amber-500" />
                <span>Categorias</span>
              </button>
            )}

            {canEdit && (
              <button
                onClick={() => setIsAddModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl bg-red-600 hover:bg-red-500 text-white transition shadow-xs cursor-pointer shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>Novo Produto</span>
              </button>
            )}
          </div>
        </div>

        {/* Horizontal Category Scroll Bar */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 pt-1 no-scrollbar border-t border-slate-100 dark:border-slate-800 text-xs">
          <button
            onClick={() => setSelectedClassification('all')}
            className={`px-3 py-1 rounded-lg shrink-0 font-medium transition cursor-pointer ${
              selectedClassification === 'all'
                ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 font-bold'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            Todos ({products.length})
          </button>
          {classifications.map((cl) => {
            const count = products.filter(
              (p) => p.classification === cl || p.category === cl
            ).length;
            return (
              <button
                key={cl}
                onClick={() => setSelectedClassification(cl)}
                className={`px-3 py-1 rounded-lg shrink-0 font-medium transition cursor-pointer ${
                  selectedClassification === cl
                    ? 'bg-red-600 text-white font-bold'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {cl} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Pricing Table with Direct Inline Editing (Excel style autonomy) */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto max-h-[75vh] overflow-y-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead className="sticky top-0 z-10 bg-slate-100 dark:bg-slate-800/90 backdrop-blur-xs border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 text-xs uppercase tracking-wider font-semibold">
              <tr>
                <th className="py-3.5 px-4">Produto / Categoria (Clique p/ Editar)</th>
                <th className="py-3.5 px-3 text-right">Custo Insumos</th>
                <th className="py-3.5 px-3 text-right">
                  {activeChannel === 'delivery' ? 'Kit Viagem' : 'Embalagem Salão'}
                </th>
                <th className="py-3.5 px-3 text-right bg-amber-50/50 dark:bg-amber-950/20">
                  Sugestão de Preço
                </th>
                <th className="py-3.5 px-3 text-right bg-amber-50/50 dark:bg-amber-950/20">
                  CMV Sug.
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
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    Nenhum produto encontrado com os filtros atuais.
                  </td>
                </tr>
              ) : (
                filteredProducts.map((p) => {
                  const metrics = calculateProductPricing(
                    p,
                    ingredients,
                    activeChannel,
                    markupConfig,
                    parseFloat(globalMarkupInput) || undefined,
                    subRecipes
                  );
                  const isEditingName = editingNameId === p.id;
                  const currentPrice =
                    activeChannel === 'delivery' ? p.ifoodPrice : p.storePrice;

                  return (
                    <tr
                      key={p.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/30 transition-colors"
                    >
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
                              <input
                                type="text"
                                value={editCatVal}
                                onChange={(e) => setEditCatVal(e.target.value)}
                                className="px-2 py-0.5 text-[11px] bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded text-slate-500 w-64"
                                placeholder="Categoria..."
                              />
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
                              <div className="font-semibold text-slate-900 dark:text-slate-100 group-hover:text-red-600 dark:group-hover:text-red-400 transition-colors flex items-center gap-1.5">
                                <span>{p.name}</span>
                                <Edit2 className="w-3 h-3 text-slate-300 dark:text-slate-600 opacity-0 group-hover:opacity-100 transition-opacity" />
                              </div>
                              <div className="text-[11px] text-slate-400">
                                {p.classification} &bull; {p.category}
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

                      {/* Sugestao de Preco */}
                      <td className="py-3 px-3 text-right font-mono font-bold text-amber-700 dark:text-amber-400 tabular-nums bg-amber-50/30 dark:bg-amber-950/10">
                        R$ {metrics.sugestaoPreco.toFixed(2)}
                      </td>

                      {/* CMV Sugestao */}
                      <td className="py-3 px-3 text-right font-mono text-xs tabular-nums text-slate-600 dark:text-slate-400 bg-amber-50/30 dark:bg-amber-950/10">
                        {metrics.cmvSugestao.toFixed(1)}%
                      </td>

                      {/* Tabela Preco (Calculada automaticamente arredondando a Sugestão de Preço para cima) */}
                      <td className="py-3 px-3 text-center bg-emerald-50/30 dark:bg-emerald-950/10">
                        <div className="flex items-center justify-center gap-1">
                          <span className="text-xs font-mono font-black text-emerald-700 dark:text-emerald-300 text-sm">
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

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    Categoria
                  </label>
                  <select
                    value={newProductClassification}
                    onChange={(e) => {
                      setNewProductClassification(e.target.value);
                      if (!newProductCategory || newProductCategory === newProductClassification) {
                        setNewProductCategory(e.target.value);
                      }
                    }}
                    className="w-full px-2.5 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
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
                    placeholder="Ex: Os Tradicionais"
                    value={newProductCategory}
                    onChange={(e) => setNewProductCategory(e.target.value)}
                    className="w-full px-2.5 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                  />
                </div>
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
