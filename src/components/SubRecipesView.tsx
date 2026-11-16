import React, { useState, useMemo, useEffect } from 'react';
import {
  SubRecipe,
  SubRecipeItem,
  Ingredient,
  Product,
  RecipeItem,
} from '../data/initialData';
import {
  ChefHat,
  Search,
  Plus,
  Trash2,
  Edit2,
  Check,
  X,
  Scale,
  Wheat,
  Link as LinkIcon,
  Unlink,
  ChevronRight,
  Filter,
  Globe,
  Truck,
  Store,
  Zap,
  RefreshCw,
} from 'lucide-react';
import { ConfirmModal } from './ConfirmModal';
import {
  resolveRecipeItemUnitCost,
  normalizeRecipeUnit,
  recalculateSubRecipeTotals,
  doesRecipeItemMatchSubRecipe,
  applyItemLinkToProduct,
  applyItemUnlinkFromProduct,
  DEFAULT_CATEGORIES,
} from '../services/storage';

interface SubRecipesViewProps {
  subRecipes: SubRecipe[];
  ingredients: Ingredient[];
  products: Product[];
  categories?: string[];
  onUpdateSubRecipe: (subRecipe: SubRecipe) => void;
  onAddSubRecipe: (subRecipe: SubRecipe) => void;
  onDeleteSubRecipe: (id: string) => void;
  onUpdateProduct?: (product: Product) => void;
  onBatchUpdateProducts?: (products: Product[]) => void;
  canEdit: boolean;
}

export const SubRecipesView: React.FC<SubRecipesViewProps> = ({
  subRecipes,
  ingredients,
  products,
  categories: storeCategories,
  onUpdateSubRecipe,
  onAddSubRecipe,
  onDeleteSubRecipe,
  onUpdateProduct,
  onBatchUpdateProducts,
  canEdit,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('todos');

  // Full-width Landscape view: selectedSubRecipe is modal/overlay when clicked
  const [selectedSubRecipe, setSelectedSubRecipe] = useState<SubRecipe | null>(null);

  // Deletion modal state replacing window.confirm
  const [subToDelete, setSubToDelete] = useState<SubRecipe | null>(null);

  // Rename sub-recipe inline
  const [isEditingName, setIsEditingName] = useState(false);
  const [nameInput, setNameInput] = useState('');

  // Modal / tab for linking management
  const [isLinkingModalOpen, setIsLinkingModalOpen] = useState(false);
  const [openedLinkingFromTable, setOpenedLinkingFromTable] = useState(false);
  const [targetFicha, setTargetFicha] = useState<'all' | 'delivery' | 'loja' | 'express'>('all');
  const [productSearchTerm, setProductSearchTerm] = useState('');
  const [productCategoryFilter, setProductCategoryFilter] = useState<string>('todos');
  const [linkStatusFilter, setLinkStatusFilter] = useState<'all' | 'linked' | 'unlinked'>('all');
  const [selectedProductIds, setSelectedProductIds] = useState<Set<string>>(new Set());
  const [linkingGramsInput, setLinkingGramsInput] = useState<string>('50');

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
  const [newSubPesoBruto, setNewSubPesoBruto] = useState<number>(2000);
  const [newSubPerdaGrama, setNewSubPerdaGrama] = useState<number>(600);
  const [newSubRendimento, setNewSubRendimento] = useState<number>(1400);
  const [newSubUnit, setNewSubUnit] = useState('g');

  // Confirmation modal and dirty tracking states
  const [hasUnsavedSubChanges, setHasUnsavedSubChanges] = useState<boolean>(false);
  const [genericConfirm, setGenericConfirm] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    variant?: 'primary' | 'warning' | 'danger';
    confirmLabel?: string;
    cancelLabel?: string;
    onConfirm: () => void;
  } | null>(null);

  // Mantém a receita aberta sincronizada com atualizações salvas
  useEffect(() => {
    if (!selectedSubRecipe || hasUnsavedSubChanges) return;
    const fresh = subRecipes.find((sr) => sr.id === selectedSubRecipe.id);
    if (fresh && fresh !== selectedSubRecipe) {
      setSelectedSubRecipe(fresh);
    }
  }, [subRecipes, selectedSubRecipe, hasUnsavedSubChanges]);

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

  // Helper to compute raw items weight sum (with kg->g / l->ml normalization)
  const getRawItemsWeightSum = (sr: SubRecipe) => {
    const targetUnit = normalizeRecipeUnit(sr.unit);
    return sr.items.reduce(
      (acc, it) =>
        acc + (normalizeRecipeUnit(it.unit) === targetUnit ? it.quantity : 0),
      0
    );
  };

  // Helper unificado: resolve o custo unitário (incluindo fator de perda) evitando auto-referência circular
  const getSubItemUnitCost = (item: SubRecipeItem): number => {
    const resolved = resolveRecipeItemUnitCost(
      item,
      ingredients,
      subRecipes,
      selectedSubRecipe?.id
    );
    return resolved.unitCost * resolved.lossMultiplier;
  };

  // Atualiza todos os itens da batelada com os custos atuais da Base de Custos / Sub-receitas
  const handleRefreshSubCostsFromBase = () => {
    if (!selectedSubRecipe || !canEdit) return;
    setGenericConfirm({
      isOpen: true,
      title: 'Atualizar Preços da Base de Custos',
      message: `Deseja recalcular todos os ${selectedSubRecipe.items.length} ingredientes de "${selectedSubRecipe.name}" usando os preços atuais da Base de Custos?`,
      variant: 'primary',
      confirmLabel: 'Atualizar Custos',
      onConfirm: () => {
        const nextItems = selectedSubRecipe.items.map((item) => {
          const resolved = resolveRecipeItemUnitCost(
            item,
            ingredients,
            subRecipes,
            selectedSubRecipe.id
          );
          return {
            ...item,
            ingredientId: resolved.matchedId || item.ingredientId,
            unit: item.unit ? normalizeRecipeUnit(item.unit) : resolved.unit,
            cost: resolved.calculatedCost,
          };
        });
        const updated = recalculateSubRecipeTotals({
          ...selectedSubRecipe,
          items: nextItems,
        });
        setSelectedSubRecipe(updated);
        onUpdateSubRecipe(updated);
        setHasUnsavedSubChanges(false);
        setGenericConfirm(null);
      },
    });
  };

  // Recalculate item cost or quantity in draft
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
    setHasUnsavedSubChanges(true);
  };

  // Automatic calculation of item cost, total recipe cost, and weights when quantity is edited
  const handleItemQuantityChange = (itemIdx: number, newQty: number) => {
    if (!selectedSubRecipe || !canEdit) return;
    const currentItem = selectedSubRecipe.items[itemIdx];
    if (!currentItem) return;

    const resolved = resolveRecipeItemUnitCost(
      { ...currentItem, quantity: newQty },
      ingredients,
      subRecipes,
      selectedSubRecipe.id
    );

    const nextItems = [...selectedSubRecipe.items];
    nextItems[itemIdx] = {
      ...currentItem,
      ingredientId: resolved.matchedId || currentItem.ingredientId,
      quantity: newQty,
      cost: resolved.calculatedCost,
    };

    const totalCost = Number(
      nextItems.reduce((acc, it) => acc + it.cost, 0).toFixed(2)
    );

    const targetUnit = normalizeRecipeUnit(selectedSubRecipe.unit);
    const newRawSum = nextItems.reduce(
      (acc, it) =>
        acc + (normalizeRecipeUnit(it.unit) === targetUnit ? it.quantity : 0),
      0
    );

    const prevRawSum = getRawItemsWeightSum(selectedSubRecipe);
    const wasTrackingRawSum =
      !selectedSubRecipe.pesoBruto ||
      selectedSubRecipe.pesoBruto === prevRawSum ||
      selectedSubRecipe.pesoBruto === 0;

    const pb = wasTrackingRawSum ? newRawSum : (selectedSubRecipe.pesoBruto ?? newRawSum);
    const currentPerda = selectedSubRecipe.perdaGrama ?? 0;
    const rend = Math.max(1, pb - currentPerda);
    const perdaPct = pb > 0 ? Number(((currentPerda / pb) * 100).toFixed(1)) : 0;
    const costPerUnit = rend > 0 ? Number((totalCost / rend).toFixed(4)) : 0;

    const updated: SubRecipe = {
      ...selectedSubRecipe,
      items: nextItems,
      totalCost,
      pesoBruto: pb,
      perdaPercentual: perdaPct,
      rendimento: rend,
      costPerUnit,
    };
    setSelectedSubRecipe(updated);
    setHasUnsavedSubChanges(true);
  };

  // Interactive Loss & Yield handlers (updates local state in real-time without interruption)
  const handlePesoBrutoChange = (newPesoBruto: number) => {
    if (!selectedSubRecipe || !canEdit) return;
    const pb = Math.max(0, newPesoBruto);
    const currentPerda = selectedSubRecipe.perdaGrama ?? 0;
    const rend = Math.max(1, pb - currentPerda);
    const perdaPct = pb > 0 ? Number(((currentPerda / pb) * 100).toFixed(1)) : 0;
    const costPerUnit =
      rend > 0 ? Number((selectedSubRecipe.totalCost / rend).toFixed(4)) : 0;

    const updated: SubRecipe = {
      ...selectedSubRecipe,
      pesoBruto: pb,
      perdaGrama: currentPerda,
      perdaPercentual: perdaPct,
      rendimento: rend,
      costPerUnit,
    };
    setSelectedSubRecipe(updated);
    setHasUnsavedSubChanges(true);
  };

  const handlePerdaGramaChange = (newPerdaGrama: number) => {
    if (!selectedSubRecipe || !canEdit) return;
    const rawSum = getRawItemsWeightSum(selectedSubRecipe);
    const pb = selectedSubRecipe.pesoBruto ?? (rawSum || selectedSubRecipe.rendimento);
    const perda = Math.max(0, newPerdaGrama);
    const rend = Math.max(1, pb - perda);
    const perdaPct = pb > 0 ? Number(((perda / pb) * 100).toFixed(1)) : 0;
    const costPerUnit =
      rend > 0 ? Number((selectedSubRecipe.totalCost / rend).toFixed(4)) : 0;

    const updated: SubRecipe = {
      ...selectedSubRecipe,
      pesoBruto: pb,
      perdaGrama: perda,
      perdaPercentual: perdaPct,
      rendimento: rend,
      costPerUnit,
    };
    setSelectedSubRecipe(updated);
    setHasUnsavedSubChanges(true);
  };

  const handlePerdaPercentualChange = (newPct: number) => {
    if (!selectedSubRecipe || !canEdit) return;
    const rawSum = getRawItemsWeightSum(selectedSubRecipe);
    const pb = selectedSubRecipe.pesoBruto ?? (rawSum || selectedSubRecipe.rendimento);
    const pct = Math.max(0, Math.min(99.9, newPct));
    const perda = Number((pb * (pct / 100)).toFixed(0));
    const rend = Math.max(1, pb - perda);
    const costPerUnit =
      rend > 0 ? Number((selectedSubRecipe.totalCost / rend).toFixed(4)) : 0;

    const updated: SubRecipe = {
      ...selectedSubRecipe,
      pesoBruto: pb,
      perdaGrama: perda,
      perdaPercentual: Number(pct.toFixed(1)),
      rendimento: rend,
      costPerUnit,
    };
    setSelectedSubRecipe(updated);
    setHasUnsavedSubChanges(true);
  };

  const handleRendimentoChange = (newRend: number) => {
    if (!selectedSubRecipe || !canEdit) return;
    const rawSum = getRawItemsWeightSum(selectedSubRecipe);
    const pb = selectedSubRecipe.pesoBruto ?? (rawSum || newRend);
    const rend = Math.max(1, newRend);
    const perda = Math.max(0, pb - rend);
    const perdaPct = pb > 0 ? Number(((perda / pb) * 100).toFixed(1)) : 0;
    const costPerUnit =
      rend > 0 ? Number((selectedSubRecipe.totalCost / rend).toFixed(4)) : 0;

    const updated: SubRecipe = {
      ...selectedSubRecipe,
      pesoBruto: pb,
      perdaGrama: perda,
      perdaPercentual: perdaPct,
      rendimento: rend,
      costPerUnit,
    };
    setSelectedSubRecipe(updated);
    setHasUnsavedSubChanges(true);
  };

  const handleSyncWithRawItems = () => {
    if (!selectedSubRecipe || !canEdit) return;
    const rawSum = getRawItemsWeightSum(selectedSubRecipe);
    if (rawSum <= 0) return;
    const perda =
      selectedSubRecipe.perdaGrama ??
      (rawSum > selectedSubRecipe.rendimento ? rawSum - selectedSubRecipe.rendimento : 0);
    const rend = Math.max(1, rawSum - perda);
    const perdaPct = rawSum > 0 ? Number(((perda / rawSum) * 100).toFixed(1)) : 0;
    const costPerUnit =
      rend > 0 ? Number((selectedSubRecipe.totalCost / rend).toFixed(4)) : 0;

    const updated: SubRecipe = {
      ...selectedSubRecipe,
      pesoBruto: rawSum,
      perdaGrama: perda,
      perdaPercentual: perdaPct,
      rendimento: rend,
      costPerUnit,
    };
    setSelectedSubRecipe(updated);
    setHasUnsavedSubChanges(true);
  };

  // Explicit Save button with confirmation for subrecipe modifications
  const handlePromptSaveSubRecipe = () => {
    if (!selectedSubRecipe || !canEdit) return;
    const costKg =
      selectedSubRecipe.unit === 'g' || selectedSubRecipe.unit === 'ml'
        ? selectedSubRecipe.costPerUnit * 1000
        : selectedSubRecipe.costPerUnit;

    setGenericConfirm({
      isOpen: true,
      title: 'Salvar Alterações na Receita',
      message: `Deseja confirmar e salvar as alterações na receita "${selectedSubRecipe.name}"?\n- Rendimento pós-preparo: ${selectedSubRecipe.rendimento} ${selectedSubRecipe.unit}\n- Custo final calculado: R$ ${costKg.toFixed(2)}/${selectedSubRecipe.unit === 'g' ? 'kg' : selectedSubRecipe.unit}`,
      variant: 'primary',
      confirmLabel: 'Confirmar e Salvar',
      onConfirm: () => {
        onUpdateSubRecipe(selectedSubRecipe);
        setHasUnsavedSubChanges(false);
        setGenericConfirm(null);
      },
    });
  };

  const handleRemoveItem = (itemIdx: number) => {
    if (!selectedSubRecipe || !canEdit) return;
    const targetItem = selectedSubRecipe.items[itemIdx];
    setGenericConfirm({
      isOpen: true,
      title: 'Remover Insumo da Receita',
      message: `Deseja realmente remover o insumo "${targetItem?.ingredientName || 'selecionado'}" desta receita?`,
      variant: 'danger',
      confirmLabel: 'Sim, Remover',
      onConfirm: () => {
        const nextItems = selectedSubRecipe.items.filter((_, idx) => idx !== itemIdx);
        const totalCost = Number(nextItems.reduce((acc, it) => acc + it.cost, 0).toFixed(2));

        const targetUnit = normalizeRecipeUnit(selectedSubRecipe.unit);
        const newRawSum = nextItems.reduce(
          (acc, it) =>
            acc + (normalizeRecipeUnit(it.unit) === targetUnit ? it.quantity : 0),
          0
        );

        const currentPerda = selectedSubRecipe.perdaGrama ?? 0;
        const pb = newRawSum;
        const rend = Math.max(1, pb - currentPerda);
        const perdaPct = pb > 0 ? Number(((currentPerda / pb) * 100).toFixed(1)) : 0;
        const costPerUnit = rend > 0 ? Number((totalCost / rend).toFixed(4)) : 0;

        const updated: SubRecipe = {
          ...selectedSubRecipe,
          items: nextItems,
          totalCost,
          pesoBruto: pb,
          perdaPercentual: perdaPct,
          rendimento: rend,
          costPerUnit,
        };
        setSelectedSubRecipe(updated);
        onUpdateSubRecipe(updated);
        setHasUnsavedSubChanges(false);
        setGenericConfirm(null);
      },
    });
  };


  // When an ingredient from the Base de Custos is selected, auto-fill normalized unit & compute item cost
  const handleSelectBaseIngredient = (ingId: string) => {
    setSelectedIngredientId(ingId);
    const found = ingredients.find((i) => i.id === ingId);
    if (found) {
      setNewItemName(found.name);
      setNewItemUnit(normalizeRecipeUnit(found.unit));
      const unitCost =
        found.cost > 0
          ? found.cost
          : found.costPerKg
          ? found.unit === 'un'
            ? found.costPerKg
            : found.costPerKg / 1000
          : 0;
      const lossMult = 1 + (found.lossFactor || 0);
      const computedCost = Number((unitCost * newItemQuantity * lossMult).toFixed(2));
      setNewItemCost(computedCost);
    }
  };

  const handleItemQuantityInput = (qty: number) => {
    setNewItemQuantity(qty);
    const found = ingredients.find((i) => i.id === selectedIngredientId);
    if (found) {
      const unitCost =
        found.cost > 0
          ? found.cost
          : found.costPerKg
          ? found.unit === 'un'
            ? found.costPerKg
            : found.costPerKg / 1000
          : 0;
      const lossMult = 1 + (found.lossFactor || 0);
      const computedCost = Number((unitCost * qty * lossMult).toFixed(2));
      setNewItemCost(computedCost);
    }
  };

  const handleAddItemSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSubRecipe || !newItemName) return;

    const ingId = selectedIngredientId;
    const ingName = newItemName;
    const ingUnit = newItemUnit;
    const ingQty = newItemQuantity;
    const ingCost = newItemCost;

    setGenericConfirm({
      isOpen: true,
      title: 'Incluir Insumo na Batelada',
      message: `Confirmar inclusão de "${ingName}" (${ingQty}${ingUnit} - R$ ${ingCost.toFixed(2)}) na receita "${selectedSubRecipe.name}"?`,
      variant: 'primary',
      confirmLabel: 'Confirmar Inclusão',
      onConfirm: () => {
        const newItem: SubRecipeItem = {
          ingredientId: ingId || undefined,
          ingredientName: ingName,
          unit: ingUnit,
          quantity: ingQty,
          cost: ingCost,
        };

        const nextItems = [...selectedSubRecipe.items, newItem];
        const totalCost = Number(nextItems.reduce((acc, it) => acc + it.cost, 0).toFixed(2));

        const targetUnit = normalizeRecipeUnit(selectedSubRecipe.unit);
        const newRawSum = nextItems.reduce(
          (acc, it) =>
            acc + (normalizeRecipeUnit(it.unit) === targetUnit ? it.quantity : 0),
          0
        );

        const currentPerda = selectedSubRecipe.perdaGrama ?? 0;
        const pb = newRawSum;
        const rend = Math.max(1, pb - currentPerda);
        const perdaPct = pb > 0 ? Number(((currentPerda / pb) * 100).toFixed(1)) : 0;
        const costPerUnit = rend > 0 ? Number((totalCost / rend).toFixed(4)) : 0;

        const updated: SubRecipe = {
          ...selectedSubRecipe,
          items: nextItems,
          totalCost,
          pesoBruto: pb,
          perdaPercentual: perdaPct,
          rendimento: rend,
          costPerUnit,
        };

        setSelectedSubRecipe(updated);
        onUpdateSubRecipe(updated);
        setIsAddingItem(false);
        setSelectedIngredientId('');
        setNewItemName('');
        setNewItemCost(5.0);
        setNewItemQuantity(100);
        setHasUnsavedSubChanges(false);
        setGenericConfirm(null);
      },
    });
  };

  const linkingGrams = useMemo(() => {
    const parsed = parseFloat(linkingGramsInput.replace(',', '.'));
    return !isNaN(parsed) && parsed > 0 ? parsed : 0;
  }, [linkingGramsInput]);

  const effectiveLinkingGrams = linkingGrams > 0 ? linkingGrams : 1;

  const productCategoryOptions = useMemo(() => {
    const base =
      storeCategories && storeCategories.length > 0 ? storeCategories : DEFAULT_CATEGORIES;
    const list: string[] = [];
    const seen = new Set<string>();
    for (const c of base) {
      const trimmed = (c || '').trim();
      const lower = trimmed.toLowerCase();
      if (!trimmed || seen.has(lower)) continue;
      seen.add(lower);
      list.push(trimmed);
    }
    for (const p of products) {
      const trimmed = (p.classification || p.category || '').trim();
      const lower = trimmed.toLowerCase();
      if (!trimmed || seen.has(lower)) continue;
      seen.add(lower);
      list.push(trimmed);
    }
    return list;
  }, [storeCategories, products]);

  // Products linked to this sub-recipe (usa resolução unificada: ID, espelho, nome ou apelido como "massa Mega")
  const linkedProducts = useMemo(() => {
    if (!selectedSubRecipe) return [];
    return products.filter((p) =>
      p.items.some((it) =>
        doesRecipeItemMatchSubRecipe(it, selectedSubRecipe, ingredients, subRecipes)
      )
    );
  }, [selectedSubRecipe, products, ingredients, subRecipes]);

  const modalFilteredProducts = useMemo(() => {
    if (!selectedSubRecipe) return [];
    const searchLower = productSearchTerm.trim().toLowerCase();
    return products.filter((p) => {
      const matchSearch =
        !searchLower ||
        p.name.toLowerCase().includes(searchLower) ||
        (p.classification || p.category || '').toLowerCase().includes(searchLower);

      const pCat = (p.classification || p.category || '').trim().toLowerCase();
      const matchCat =
        productCategoryFilter === 'todos' ||
        pCat === productCategoryFilter.trim().toLowerCase();

      if (!matchSearch || !matchCat) return false;

      if (linkStatusFilter === 'all') return true;
      const isLinkedInTarget = p.items.some((it) => {
        if (!doesRecipeItemMatchSubRecipe(it, selectedSubRecipe, ingredients, subRecipes)) {
          return false;
        }
        const itChan = it.channel || 'all';
        return targetFicha === 'all' ? true : itChan === targetFicha || itChan === 'all';
      });
      return linkStatusFilter === 'linked' ? isLinkedInTarget : !isLinkedInTarget;
    });
  }, [
    products,
    selectedSubRecipe,
    productSearchTerm,
    productCategoryFilter,
    linkStatusFilter,
    targetFicha,
    ingredients,
    subRecipes,
  ]);

  const openLinkingModalFor = (sr: SubRecipe, fromTable: boolean) => {
    // Detecta porção mais usada atualmente nos produtos vinculados para preencher o padrão
    const weightCounts = new Map<number, number>();
    for (const p of products) {
      for (const it of p.items) {
        if (doesRecipeItemMatchSubRecipe(it, sr, ingredients, subRecipes)) {
          const w = Number(it.weight || 0);
          if (w > 0) {
            weightCounts.set(w, (weightCounts.get(w) || 0) + 1);
          }
        }
      }
    }
    let defaultWeight = sr.unit === 'un' ? 1 : 50;
    let bestCount = 0;
    weightCounts.forEach((cnt, w) => {
      if (cnt > bestCount) {
        bestCount = cnt;
        defaultWeight = w;
      }
    });

    setSelectedSubRecipe(sr);
    setOpenedLinkingFromTable(fromTable);
    setLinkingGramsInput(String(defaultWeight));
    setProductSearchTerm('');
    setProductCategoryFilter('todos');
    setLinkStatusFilter('all');
    setSelectedProductIds(new Set());
    setIsLinkingModalOpen(true);
  };

  const commitProductUpdates = (updatedList: Product[]) => {
    if (updatedList.length === 0) return;
    if (onBatchUpdateProducts) {
      onBatchUpdateProducts(updatedList);
    } else if (onUpdateProduct) {
      updatedList.forEach((p) => onUpdateProduct(p));
    }
  };

  const buildSubRecipeLinkItem = (sr: SubRecipe, qty: number, ficha: 'all' | 'delivery' | 'loja' | 'express'): RecipeItem => {
    const cost = Number((sr.costPerUnit * qty).toFixed(2));
    return {
      ingredientId: sr.id,
      ingredientName: sr.name,
      weight: qty,
      unit: normalizeRecipeUnit(sr.unit),
      cost,
      channel: ficha,
      itemType: 'subrecipe',
    };
  };

  // Link or unlink this sub-recipe to a product in 1 click
  const handleToggleProductLink = (
    product: Product,
    specificFicha?: 'all' | 'delivery' | 'loja' | 'express'
  ) => {
    if (!selectedSubRecipe || !canEdit) return;
    const fichaToUse = specificFicha || targetFicha;
    const matcher = (it: RecipeItem) =>
      doesRecipeItemMatchSubRecipe(it, selectedSubRecipe, ingredients, subRecipes);

    const isLinkedToTarget = product.items.some((it) => {
      if (!matcher(it)) return false;
      const itChan = it.channel || 'all';
      return fichaToUse === 'all' ? true : itChan === fichaToUse || itChan === 'all';
    });

    if (isLinkedToTarget) {
      const { product: unlinked, changed } = applyItemUnlinkFromProduct(
        product,
        matcher,
        fichaToUse
      );
      if (changed) commitProductUpdates([unlinked]);
    } else {
      const newItem = buildSubRecipeLinkItem(
        selectedSubRecipe,
        effectiveLinkingGrams,
        fichaToUse
      );
      const linked = applyItemLinkToProduct(product, matcher, newItem, fichaToUse);
      commitProductUpdates([linked]);
    }
  };

  const handleUpdateSubLinkWeight = (product: Product) => {
    if (!selectedSubRecipe || !canEdit) return;
    const matcher = (it: RecipeItem) =>
      doesRecipeItemMatchSubRecipe(it, selectedSubRecipe, ingredients, subRecipes);
    const newItem = buildSubRecipeLinkItem(
      selectedSubRecipe,
      effectiveLinkingGrams,
      targetFicha
    );
    const updated = applyItemLinkToProduct(product, matcher, newItem, targetFicha);
    commitProductUpdates([updated]);
  };

  const handleBatchLink = (scope: 'all' | 'filtered' | 'selected') => {
    if (!selectedSubRecipe || !canEdit) return;
    const targetProducts =
      scope === 'all'
        ? products
        : scope === 'filtered'
        ? modalFilteredProducts
        : products.filter((p) => selectedProductIds.has(p.id));
    if (targetProducts.length === 0) return;

    const matcher = (it: RecipeItem) =>
      doesRecipeItemMatchSubRecipe(it, selectedSubRecipe, ingredients, subRecipes);
    const newItem = buildSubRecipeLinkItem(
      selectedSubRecipe,
      effectiveLinkingGrams,
      targetFicha
    );

    const updatedProducts = targetProducts.map((p) =>
      applyItemLinkToProduct(p, matcher, newItem, targetFicha)
    );
    commitProductUpdates(updatedProducts);
  };

  const handleBatchUnlink = (scope: 'all' | 'filtered' | 'selected') => {
    if (!selectedSubRecipe || !canEdit) return;
    const targetProducts =
      scope === 'all'
        ? products
        : scope === 'filtered'
        ? modalFilteredProducts
        : products.filter((p) => selectedProductIds.has(p.id));
    if (targetProducts.length === 0) return;

    const matcher = (it: RecipeItem) =>
      doesRecipeItemMatchSubRecipe(it, selectedSubRecipe, ingredients, subRecipes);

    const changedProducts: Product[] = [];
    for (const p of targetProducts) {
      const res = applyItemUnlinkFromProduct(p, matcher, targetFicha);
      if (res.changed) changedProducts.push(res.product);
    }
    if (changedProducts.length > 0) {
      commitProductUpdates(changedProducts);
    }
  };

  const toggleProductSelection = (productId: string) => {
    setSelectedProductIds((prev) => {
      const next = new Set(prev);
      if (next.has(productId)) next.delete(productId);
      else next.add(productId);
      return next;
    });
  };

  const allVisibleSelected =
    modalFilteredProducts.length > 0 &&
    modalFilteredProducts.every((p) => selectedProductIds.has(p.id));

  const handleToggleSelectAllVisible = () => {
    setSelectedProductIds((prev) => {
      const next = new Set(prev);
      if (allVisibleSelected) {
        modalFilteredProducts.forEach((p) => next.delete(p.id));
      } else {
        modalFilteredProducts.forEach((p) => next.add(p.id));
      }
      return next;
    });
  };

  const handleCreateNewSubRecipe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubName.trim()) return;

    const createdName = newSubName.trim().toUpperCase();
    const pb = newSubPesoBruto > 0 ? newSubPesoBruto : 2000;
    const perda = newSubPerdaGrama >= 0 ? newSubPerdaGrama : Math.max(0, pb - newSubRendimento);
    const rend = newSubRendimento > 0 ? newSubRendimento : Math.max(1, pb - perda);
    const perdaPct = pb > 0 ? Number(((perda / pb) * 100).toFixed(1)) : 0;

    setIsCreatingNew(false);

    setGenericConfirm({
      isOpen: true,
      title: 'Cadastrar Nova Receita Base',
      message: `Confirmar cadastro da nova receita "${createdName}" (Rendimento: ${rend}${newSubUnit})?`,
      variant: 'primary',
      confirmLabel: 'Confirmar Cadastro',
      onConfirm: () => {
        const created: SubRecipe = {
          id: `sub_${Date.now()}`,
          name: createdName,
          category: newSubCat.trim() || 'Recheios Salgados',
          unit: newSubUnit,
          pesoBruto: pb,
          perdaGrama: perda,
          perdaPercentual: perdaPct,
          rendimento: rend,
          totalCost: 0,
          costPerUnit: 0,
          items: [],
        };

        onAddSubRecipe(created);
        setSelectedSubRecipe(created);
        setNewSubName('');
        setGenericConfirm(null);
      },
    });
  };

  const saveRenamedSubRecipe = () => {
    if (!selectedSubRecipe || !nameInput.trim()) return;
    const newName = nameInput.trim().toUpperCase();
    if (newName === selectedSubRecipe.name) {
      setIsEditingName(false);
      return;
    }
    setGenericConfirm({
      isOpen: true,
      title: 'Renomear Receita Base',
      message: `Confirmar alteração do nome da receita de "${selectedSubRecipe.name}" para "${newName}"?`,
      variant: 'warning',
      confirmLabel: 'Sim, Renomear',
      onConfirm: () => {
        const updated = {
          ...selectedSubRecipe,
          name: newName,
        };
        setSelectedSubRecipe(updated);
        onUpdateSubRecipe(updated);
        setIsEditingName(false);
        setGenericConfirm(null);
      },
    });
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
                <th className="py-4 px-3">Categoria</th>
                <th className="py-4 px-3 text-right">Peso Cru (Insumos)</th>
                <th className="py-4 px-3 text-right text-rose-500 dark:text-rose-400">Perda Preparo</th>
                <th className="py-4 px-3 text-right text-emerald-600 dark:text-emerald-400">Rendimento Pronto</th>
                <th className="py-4 px-3 text-right">Custo Total</th>
                <th className="py-4 px-4 text-right bg-amber-50/50 dark:bg-amber-950/20 text-amber-900 dark:text-amber-300">
                  Custo Efetivo Final
                </th>
                <th className="py-4 px-4 text-center">Produtos Vinculados</th>
                <th className="py-4 px-4 text-center w-24">Composição</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-normal">
              {filteredSubRecipes.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-400">
                    Nenhuma receita encontrada.
                  </td>
                </tr>
              ) : (
                filteredSubRecipes.map((sr) => {
                  const rawSum = getRawItemsWeightSum(sr);
                  const pb = sr.pesoBruto ?? (rawSum || sr.rendimento);
                  const perdaG =
                    sr.perdaGrama ?? (pb > sr.rendimento ? pb - sr.rendimento : 0);
                  const perdaP =
                    sr.perdaPercentual ??
                    (pb > 0 ? Number(((perdaG / pb) * 100).toFixed(1)) : 0);
                  const costPerKg =
                    sr.unit === 'g' || sr.unit === 'ml' ? sr.costPerUnit * 1000 : sr.costPerUnit;
                  const linkedCount = products.filter((p) =>
                    p.items.some((it) =>
                      doesRecipeItemMatchSubRecipe(it, sr, ingredients, subRecipes)
                    )
                  ).length;

                  return (
                    <tr
                      key={sr.id}
                      onClick={() => {
                        setSelectedSubRecipe(sr);
                        setIsEditingName(false);
                        setHasUnsavedSubChanges(false);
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
                      <td className="py-4 px-3">
                        <span className="text-xs px-2.5 py-1 rounded-full font-semibold bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200/60 dark:border-amber-900/40">
                          {sr.category}
                        </span>
                      </td>

                      {/* Peso Cru Inicial */}
                      <td className="py-4 px-3 text-right font-mono text-slate-600 dark:text-slate-400">
                        {pb} {sr.unit}
                      </td>

                      {/* Perda de Preparo / Cocção */}
                      <td className="py-4 px-3 text-right font-mono text-xs">
                        {perdaG > 0 ? (
                          <span className="px-2 py-0.5 rounded font-bold bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400">
                            -{perdaG} {sr.unit} ({perdaP}%)
                          </span>
                        ) : (
                          <span className="text-slate-400">0%</span>
                        )}
                      </td>

                      {/* Rendimento Pronto */}
                      <td className="py-4 px-3 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400">
                        {sr.rendimento} {sr.unit}
                      </td>

                      {/* Custo Total */}
                      <td className="py-4 px-3 text-right font-mono text-slate-600 dark:text-slate-400">
                        R$ {sr.totalCost.toFixed(2)}
                      </td>

                      {/* Custo Efetivo Final */}
                      <td className="py-4 px-4 text-right font-mono font-black text-amber-600 dark:text-amber-400 text-base bg-amber-50/30 dark:bg-amber-950/10">
                        R$ {costPerKg.toFixed(2)}/{sr.unit === 'g' ? 'kg' : sr.unit}
                        <div className="text-[10px] font-normal text-slate-400">
                          (R$ {sr.costPerUnit.toFixed(4)}/{sr.unit})
                        </div>
                      </td>

                      {/* Produtos Vinculados (1 clique para abrir vinculação) */}
                      <td className="py-4 px-4 text-center">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openLinkingModalFor(sr, true);
                          }}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-mono font-bold text-xs border transition cursor-pointer ${
                            linkedCount > 0
                              ? 'bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:hover:bg-emerald-950/70 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-900/50'
                              : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                          }`}
                          title="Clique para vincular ou desvincular esta receita em produtos"
                        >
                          <LinkIcon className="w-3 h-3" />
                          <span>{linkedCount} produtos</span>
                        </button>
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
                  type="button"
                  onClick={() => openLinkingModalFor(selectedSubRecipe, false)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/20 border border-emerald-300 dark:border-emerald-800 transition cursor-pointer"
                  title="Definir em quais produtos e crepes esta receita está vinculada"
                >
                  <LinkIcon className="w-3.5 h-3.5" />
                  <span>Vincular a Produtos ({linkedProducts.length})</span>
                </button>

                {canEdit && (
                  <button
                    onClick={() => setSubToDelete(selectedSubRecipe)}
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

            {/* Balanço de Massa, Perda no Preparo (Fator de Cocção) & Custo Efetivo */}
            {(() => {
              const rawSum = getRawItemsWeightSum(selectedSubRecipe);
              const currentPesoBruto =
                selectedSubRecipe.pesoBruto ?? (rawSum || selectedSubRecipe.rendimento);
              const currentPerdaGrama =
                selectedSubRecipe.perdaGrama ??
                (currentPesoBruto > selectedSubRecipe.rendimento
                  ? currentPesoBruto - selectedSubRecipe.rendimento
                  : 0);
              const currentPerdaPct =
                selectedSubRecipe.perdaPercentual ??
                (currentPesoBruto > 0
                  ? Number(((currentPerdaGrama / currentPesoBruto) * 100).toFixed(1))
                  : 0);
              const costPerKg =
                selectedSubRecipe.unit === 'g' || selectedSubRecipe.unit === 'ml'
                  ? selectedSubRecipe.costPerUnit * 1000
                  : selectedSubRecipe.costPerUnit;
              const costPerKgCruSemPerda =
                currentPesoBruto > 0
                  ? (selectedSubRecipe.totalCost / currentPesoBruto) *
                    (selectedSubRecipe.unit === 'g' || selectedSubRecipe.unit === 'ml' ? 1000 : 1)
                  : 0;

              return (
                <div className="py-4 border-b border-slate-200 dark:border-slate-800 space-y-3 shrink-0">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                      <Scale className="w-4 h-4 text-amber-500" />
                      <span>Balanço de Massa & Perda no Preparo (Fator de Cocção)</span>
                    </span>
                    {canEdit && rawSum > 0 && rawSum !== currentPesoBruto && (
                      <button
                        onClick={handleSyncWithRawItems}
                        className="text-[11px] font-bold text-amber-600 dark:text-amber-400 hover:underline cursor-pointer"
                        title="Ajusta o Peso Cru para a soma exata dos ingredientes cadastrados na tabela"
                      >
                        Sincronizar Peso Cru com Insumos ({rawSum} {selectedSubRecipe.unit})
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    {/* 1. Peso Cru Inicial */}
                    <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-800">
                      <div className="text-[10px] uppercase font-bold text-slate-400 flex items-center justify-between">
                        <span>1. Peso Cru Inicial</span>
                        <span className="text-[9px] text-slate-400 font-mono">Antes do preparo</span>
                      </div>
                      <div className="flex items-center gap-1.5 mt-1.5">
                        {canEdit ? (
                          <input
                            type="number"
                            step="1"
                            value={currentPesoBruto}
                            onChange={(e) => handlePesoBrutoChange(parseFloat(e.target.value) || 0)}
                            className="w-full px-2.5 py-1 text-sm font-extrabold font-mono bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-amber-500"
                          />
                        ) : (
                          <span className="text-base font-extrabold font-mono text-slate-900 dark:text-slate-100">
                            {currentPesoBruto}
                          </span>
                        )}
                        <span className="text-xs font-mono text-slate-400 shrink-0">
                          {selectedSubRecipe.unit}
                        </span>
                      </div>
                    </div>

                    {/* 2. Perda de Peso no Preparo */}
                    <div className="p-3 bg-rose-50/50 dark:bg-rose-950/20 rounded-xl border border-rose-200/80 dark:border-rose-900/40">
                      <div className="text-[10px] uppercase font-bold text-rose-700 dark:text-rose-400 flex items-center justify-between">
                        <span>2. Perda no Preparo</span>
                        <span className="text-[9px] text-rose-500 font-mono">Quebra / Água</span>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5 mt-1.5">
                        <div>
                          <label className="block text-[9px] text-rose-600/90 dark:text-rose-400/90 font-bold mb-0.5">
                            Perda ({selectedSubRecipe.unit})
                          </label>
                          {canEdit ? (
                            <input
                              type="number"
                              step="1"
                              value={currentPerdaGrama}
                              onChange={(e) => handlePerdaGramaChange(parseFloat(e.target.value) || 0)}
                              className="w-full px-2 py-1 text-xs font-extrabold font-mono bg-white dark:bg-slate-900 border border-rose-300 dark:border-rose-800 rounded-lg text-rose-700 dark:text-rose-300 focus:outline-none focus:border-rose-500"
                            />
                          ) : (
                            <span className="text-xs font-extrabold font-mono text-rose-700 dark:text-rose-300">
                              {currentPerdaGrama} {selectedSubRecipe.unit}
                            </span>
                          )}
                        </div>
                        <div>
                          <label className="block text-[9px] text-rose-600/90 dark:text-rose-400/90 font-bold mb-0.5">
                            % Perda
                          </label>
                          {canEdit ? (
                            <input
                              type="number"
                              step="0.1"
                              value={currentPerdaPct}
                              onChange={(e) => handlePerdaPercentualChange(parseFloat(e.target.value) || 0)}
                              className="w-full px-2 py-1 text-xs font-extrabold font-mono bg-white dark:bg-slate-900 border border-rose-300 dark:border-rose-800 rounded-lg text-rose-700 dark:text-rose-300 focus:outline-none focus:border-rose-500"
                            />
                          ) : (
                            <span className="text-xs font-extrabold font-mono text-rose-700 dark:text-rose-300">
                              {currentPerdaPct}%
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="text-[10px] text-rose-600/80 dark:text-rose-400/80 mt-1">
                        Ex: 2kg vira 1,4kg (-600g ou -30%)
                      </div>
                    </div>

                    {/* 3. Rendimento Final Pronto (Líquido) */}
                    <div className="p-3 bg-emerald-50/50 dark:bg-emerald-950/20 rounded-xl border border-emerald-200/80 dark:border-emerald-900/40">
                      <div className="text-[10px] uppercase font-bold text-emerald-700 dark:text-emerald-400 flex items-center justify-between">
                        <span>3. Rendimento Pronto</span>
                        <span className="text-[9px] text-emerald-600 font-mono">Pós-cocção</span>
                      </div>
                      <div className="flex items-center gap-1.5 mt-1.5">
                        {canEdit ? (
                          <input
                            type="number"
                            step="1"
                            value={selectedSubRecipe.rendimento}
                            onChange={(e) => handleRendimentoChange(parseFloat(e.target.value) || 1)}
                            className="w-full px-2.5 py-1 text-sm font-extrabold font-mono bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-800 rounded-lg text-emerald-800 dark:text-emerald-300 focus:outline-none focus:border-emerald-500"
                          />
                        ) : (
                          <span className="text-base font-extrabold font-mono text-emerald-700 dark:text-emerald-300">
                            {selectedSubRecipe.rendimento}
                          </span>
                        )}
                        <span className="text-xs font-mono text-slate-400 shrink-0">
                          {selectedSubRecipe.unit}
                        </span>
                      </div>
                      <div className="text-[10px] text-emerald-600/90 dark:text-emerald-400/80 mt-1 font-medium">
                        Peso limpo utilizável no crepe
                      </div>
                    </div>

                    {/* 4. Custo Total & Custo Efetivo Final */}
                    <div className="p-3 bg-amber-50 dark:bg-amber-950/30 rounded-xl border border-amber-200 dark:border-amber-900/40">
                      <div className="text-[10px] uppercase font-bold text-amber-800 dark:text-amber-300 flex items-center justify-between">
                        <span>4. Custo Efetivo Pronto</span>
                        <span className="text-[9px] text-amber-600 font-mono">
                          Batelada: R$ {selectedSubRecipe.totalCost.toFixed(2)}
                        </span>
                      </div>
                      <div className="text-lg font-extrabold font-mono text-amber-700 dark:text-amber-400 mt-1">
                        R$ {costPerKg.toFixed(2)}
                        <span className="text-xs font-normal text-amber-600 dark:text-amber-300">
                          /{selectedSubRecipe.unit === 'g' ? 'kg' : selectedSubRecipe.unit}
                        </span>
                      </div>
                      <div className="text-[10px] font-mono text-amber-700/80 dark:text-amber-400/80 mt-1">
                        R$ {selectedSubRecipe.costPerUnit.toFixed(4)}/{selectedSubRecipe.unit}
                        {costPerKgCruSemPerda > 0 && currentPerdaPct > 0 && (
                          <span className="block text-[9px] text-slate-500 dark:text-slate-400">
                            (Cru sem perda: R$ {costPerKgCruSemPerda.toFixed(2)}/kg)
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Scrollable Ingredients Breakdown Table */}
            <div className="flex-1 overflow-y-auto py-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Ingredientes da Batelada ({selectedSubRecipe.items.length})
                </h4>
                {canEdit && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleRefreshSubCostsFromBase}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 transition cursor-pointer"
                      title="Recalcula todos os ingredientes desta batelada usando os preços atuais da Base de Custos"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>Atualizar Preços da Base</span>
                    </button>
                    <button
                      onClick={() => setIsAddingItem(true)}
                      className="inline-flex items-center gap-1 px-3 py-1 text-xs font-bold rounded-lg bg-amber-500/15 text-amber-800 dark:text-amber-300 hover:bg-amber-500/25 border border-amber-300 dark:border-amber-800 transition cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Adicionar Insumo da Base
                    </button>
                  </div>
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
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-slate-200 dark:border-slate-800 shrink-0">
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-400">
                  {hasUnsavedSubChanges ? (
                    <span className="text-amber-500 font-semibold flex items-center gap-1">
                      ● Alterações na receita pendentes de confirmação.
                    </span>
                  ) : (
                    <span>O custo calculado alimenta automaticamente todos os crepes vinculados.</span>
                  )}
                </span>
              </div>

              <div className="flex items-center gap-2">
                {canEdit && (
                  <button
                    type="button"
                    onClick={handlePromptSaveSubRecipe}
                    className={`px-4 py-2 text-xs font-bold rounded-xl transition cursor-pointer shadow-xs flex items-center gap-1.5 ${
                      hasUnsavedSubChanges
                        ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 animate-pulse'
                        : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    <Check className="w-4 h-4" />
                    <span>Salvar Alterações na Receita</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    if (hasUnsavedSubChanges) {
                      setGenericConfirm({
                        isOpen: true,
                        title: 'Alterações Não Salvas',
                        message: `Você fez alterações na receita "${selectedSubRecipe.name}" que ainda não foram salvas. Deseja salvá-las agora?`,
                        variant: 'warning',
                        confirmLabel: 'Salvar e Concluir',
                        cancelLabel: 'Descartar e Sair',
                        onConfirm: () => {
                          onUpdateSubRecipe(selectedSubRecipe);
                          setHasUnsavedSubChanges(false);
                          setSelectedSubRecipe(null);
                          setGenericConfirm(null);
                        },
                      });
                    } else {
                      setSelectedSubRecipe(null);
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
      {isLinkingModalOpen && selectedSubRecipe && (() => {
        const linkedInTargetCount = products.filter((p) =>
          p.items.some((it) => {
            if (!doesRecipeItemMatchSubRecipe(it, selectedSubRecipe, ingredients, subRecipes)) {
              return false;
            }
            const itChan = it.channel || 'all';
            return targetFicha === 'all' ? true : itChan === targetFicha || itChan === 'all';
          })
        ).length;

        const hasActiveFilter =
          productCategoryFilter !== 'todos' ||
          productSearchTerm.trim() !== '' ||
          linkStatusFilter !== 'all';

        const closeLinkingModal = () => {
          setIsLinkingModalOpen(false);
          if (openedLinkingFromTable) {
            setSelectedSubRecipe(null);
            setOpenedLinkingFromTable(false);
          }
        };

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-3xl w-full p-6 shadow-2xl flex flex-col max-h-[90vh]">
              {/* Header */}
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3 shrink-0">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <LinkIcon className="w-5 h-5 text-emerald-500 shrink-0" />
                    <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                      Vincular "{selectedSubRecipe.name}" aos Produtos
                    </h3>
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300">
                      {linkedProducts.length} / {products.length} vinculados
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Vincule ou desvincule em 1 clique por todos os produtos, por categoria ou marcando os produtos desejados.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={closeLinkingModal}
                  className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Config & Filters Toolbar */}
              <div className="py-3 space-y-3 border-b border-slate-200 dark:border-slate-800 shrink-0">
                {/* Ficha Técnica Selector */}
                <div className="bg-slate-50 dark:bg-slate-800/80 p-3 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs">
                    <span className="font-bold text-slate-800 dark:text-slate-200">
                      Ficha Técnica de Destino:
                    </span>
                    <span className="text-[11px] text-slate-500">
                      {targetFicha === 'all' && 'Vincula nas 3 fichas técnicas (Geral)'}
                      {targetFicha === 'delivery' && 'Apenas na Ficha Técnica Delivery'}
                      {targetFicha === 'loja' && 'Apenas na Ficha Técnica Loja Padrão'}
                      {targetFicha === 'express' && 'Apenas na Ficha Técnica Express'}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <button
                      type="button"
                      onClick={() => setTargetFicha('all')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 border transition cursor-pointer ${
                        targetFicha === 'all'
                          ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 border-transparent shadow-xs'
                          : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:border-slate-400'
                      }`}
                    >
                      <Globe className="w-3.5 h-3.5 text-emerald-500" />
                      <span>Todas Fichas</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setTargetFicha('delivery')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 border transition cursor-pointer ${
                        targetFicha === 'delivery'
                          ? 'bg-red-600 text-white border-transparent shadow-xs'
                          : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:border-red-400'
                      }`}
                    >
                      <Truck className="w-3.5 h-3.5 text-red-400" />
                      <span>Delivery</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setTargetFicha('loja')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 border transition cursor-pointer ${
                        targetFicha === 'loja'
                          ? 'bg-emerald-600 text-white border-transparent shadow-xs'
                          : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:border-emerald-400'
                      }`}
                    >
                      <Store className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Loja Padrão</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setTargetFicha('express')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 border transition cursor-pointer ${
                        targetFicha === 'express'
                          ? 'bg-amber-500 text-slate-950 border-transparent shadow-xs'
                          : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:border-amber-400'
                      }`}
                    >
                      <Zap className="w-3.5 h-3.5 text-amber-500" />
                      <span>Express</span>
                    </button>
                  </div>
                </div>

                {/* Config grams + Global 1-click actions */}
                <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs border border-slate-200 dark:border-slate-700/70">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-slate-800 dark:text-slate-200">
                      Porção Padrão:
                    </span>
                    <input
                      type="number"
                      step={selectedSubRecipe.unit === 'un' ? '1' : '5'}
                      min="0.1"
                      value={linkingGramsInput}
                      onChange={(e) => setLinkingGramsInput(e.target.value)}
                      className="w-20 px-2 py-1 text-center font-mono font-bold bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                    />
                    <span className="font-mono text-slate-500">{selectedSubRecipe.unit}</span>
                    <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                      = R$ {(selectedSubRecipe.costPerUnit * effectiveLinkingGrams).toFixed(2)}
                    </span>
                  </div>

                  {canEdit && (
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleBatchLink('all')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white transition shadow-xs cursor-pointer"
                        title={`Vincula ${effectiveLinkingGrams}${selectedSubRecipe.unit} em todos os ${products.length} produtos em 1 clique`}
                      >
                        <LinkIcon className="w-3.5 h-3.5" />
                        <span>Vincular em Todos ({products.length})</span>
                      </button>
                      <button
                        type="button"
                        disabled={linkedInTargetCount === 0}
                        onClick={() => handleBatchUnlink('all')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg bg-rose-50 hover:bg-rose-100 disabled:opacity-40 disabled:cursor-not-allowed text-rose-700 border border-rose-300 dark:bg-rose-950/40 dark:hover:bg-rose-950/70 dark:text-rose-300 dark:border-rose-800 transition cursor-pointer"
                        title="Desvincula esta receita de todos os produtos na ficha selecionada em 1 clique"
                      >
                        <Unlink className="w-3.5 h-3.5" />
                        <span>Desvincular de Todos ({linkedInTargetCount})</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Search + Category Filter + Status Filter */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                  <div className="relative sm:col-span-5">
                    <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Buscar por nome do produto..."
                      value={productSearchTerm}
                      onChange={(e) => setProductSearchTerm(e.target.value)}
                      className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-500"
                    />
                  </div>

                  <div className="sm:col-span-4">
                    <select
                      value={productCategoryFilter}
                      onChange={(e) => setProductCategoryFilter(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-300 cursor-pointer focus:outline-none focus:border-emerald-500"
                    >
                      <option value="todos">Todas as Categorias ({products.length})</option>
                      {productCategoryOptions.map((cat) => {
                        const count = products.filter(
                          (p) =>
                            (p.classification || p.category || '').trim().toLowerCase() ===
                            cat.toLowerCase()
                        ).length;
                        return (
                          <option key={cat} value={cat}>
                            {cat} ({count})
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  <div className="sm:col-span-3 flex rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden text-[11px] font-bold">
                    <button
                      type="button"
                      onClick={() => setLinkStatusFilter('all')}
                      className={`flex-1 py-1.5 px-2 transition cursor-pointer ${
                        linkStatusFilter === 'all'
                          ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                          : 'bg-slate-50 dark:bg-slate-800 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                      }`}
                    >
                      Todos
                    </button>
                    <button
                      type="button"
                      onClick={() => setLinkStatusFilter('linked')}
                      className={`flex-1 py-1.5 px-2 border-x border-slate-200 dark:border-slate-700 transition cursor-pointer ${
                        linkStatusFilter === 'linked'
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-50 dark:bg-slate-800 text-slate-500 hover:text-emerald-600'
                      }`}
                    >
                      Vinculados
                    </button>
                    <button
                      type="button"
                      onClick={() => setLinkStatusFilter('unlinked')}
                      className={`flex-1 py-1.5 px-2 transition cursor-pointer ${
                        linkStatusFilter === 'unlinked'
                          ? 'bg-amber-500 text-slate-950'
                          : 'bg-slate-50 dark:bg-slate-800 text-slate-500 hover:text-amber-600'
                      }`}
                    >
                      Sem
                    </button>
                  </div>
                </div>

                {/* Batch Action Bar for Selected Products & Filtered Categories */}
                {canEdit && (
                  <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 dark:bg-slate-800/50 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700/60">
                    <div className="flex flex-wrap items-center gap-3 text-xs">
                      <label className="inline-flex items-center gap-2 font-semibold text-slate-700 dark:text-slate-300 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={allVisibleSelected}
                          onChange={handleToggleSelectAllVisible}
                          className="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                        />
                        <span>Selecionar visíveis ({modalFilteredProducts.length})</span>
                      </label>

                      {selectedProductIds.size > 0 && (
                        <div className="flex items-center gap-1.5">
                          <span className="px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-bold text-[11px]">
                            {selectedProductIds.size} selecionado(s)
                          </span>
                          <button
                            type="button"
                            onClick={() => setSelectedProductIds(new Set())}
                            className="text-[11px] font-semibold text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 underline cursor-pointer"
                          >
                            Limpar
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {selectedProductIds.size > 0 && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleBatchLink('selected')}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white transition cursor-pointer shadow-xs"
                          >
                            <LinkIcon className="w-3 h-3" />
                            <span>Vincular Selecionados ({selectedProductIds.size})</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleBatchUnlink('selected')}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold rounded-lg bg-rose-600 hover:bg-rose-500 text-white transition cursor-pointer shadow-xs"
                          >
                            <Unlink className="w-3 h-3" />
                            <span>Desvincular Selecionados ({selectedProductIds.size})</span>
                          </button>
                        </>
                      )}

                      {hasActiveFilter && modalFilteredProducts.length > 0 && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleBatchLink('filtered')}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white transition cursor-pointer shadow-xs"
                          >
                            <Zap className="w-3 h-3" />
                            <span>Vincular Filtrados ({modalFilteredProducts.length})</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleBatchUnlink('filtered')}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold rounded-lg bg-slate-200 hover:bg-rose-100 text-slate-700 hover:text-rose-700 dark:bg-slate-700 dark:text-slate-200 dark:hover:bg-rose-950/50 dark:hover:text-rose-300 transition cursor-pointer"
                          >
                            <Unlink className="w-3 h-3" />
                            <span>Desvincular Filtrados</span>
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* List of Products */}
              <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl mt-3">
                {modalFilteredProducts.length === 0 ? (
                  <div className="py-12 text-center text-xs text-slate-400">
                    Nenhum produto encontrado com os filtros selecionados.
                  </div>
                ) : (
                  modalFilteredProducts.map((prod) => {
                    const linkedItems = prod.items.filter((it) =>
                      doesRecipeItemMatchSubRecipe(
                        it,
                        selectedSubRecipe,
                        ingredients,
                        subRecipes
                      )
                    );

                    const targetItem = linkedItems.find((it) => {
                      const itChan = it.channel || 'all';
                      return targetFicha === 'all'
                        ? true
                        : itChan === targetFicha || itChan === 'all';
                    });
                    const isLinkedToTarget = !!targetItem;
                    const isSelected = selectedProductIds.has(prod.id);

                    return (
                      <div
                        key={prod.id}
                        className={`p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 transition ${
                          isSelected
                            ? 'bg-indigo-50/70 dark:bg-indigo-950/25'
                            : isLinkedToTarget
                            ? 'bg-emerald-50/50 dark:bg-emerald-950/20'
                            : linkedItems.length > 0
                            ? 'bg-amber-50/30 dark:bg-amber-950/15'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-800/30'
                        }`}
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          {canEdit && (
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => toggleProductSelection(prod.id)}
                              className="mt-0.5 w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer shrink-0"
                            />
                          )}
                          <div
                            onClick={() => canEdit && toggleProductSelection(prod.id)}
                            className={`min-w-0 ${canEdit ? 'cursor-pointer' : ''}`}
                          >
                            <div className="text-xs font-bold text-slate-900 dark:text-slate-100 flex flex-wrap items-center gap-1.5">
                              <span>{prod.name}</span>
                              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 uppercase">
                                {prod.classification || prod.category}
                              </span>
                            </div>

                            {linkedItems.length > 0 ? (
                              <div className="flex flex-wrap items-center gap-1.5 mt-1">
                                {linkedItems.map((it, itIdx) => {
                                  const itChan = it.channel || 'all';
                                  const label =
                                    itChan === 'delivery'
                                      ? '🛵 Delivery'
                                      : itChan === 'loja'
                                      ? '🏪 Loja'
                                      : itChan === 'express'
                                      ? '⚡ Express'
                                      : '🌐 Todas';
                                  return (
                                    <span
                                      key={itIdx}
                                      className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300"
                                    >
                                      {label}: {it.weight}
                                      {it.unit} (R$ {it.cost.toFixed(2)})
                                      {it.ingredientName.toLowerCase().trim() !==
                                        selectedSubRecipe.name.toLowerCase().trim() && (
                                        <span className="opacity-70 ml-1">
                                          [{it.ingredientName}]
                                        </span>
                                      )}
                                    </span>
                                  );
                                })}

                                {canEdit &&
                                  isLinkedToTarget &&
                                  targetItem &&
                                  targetItem.weight !== effectiveLinkingGrams && (
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleUpdateSubLinkWeight(prod);
                                      }}
                                      className="text-[10px] font-bold text-amber-600 dark:text-amber-400 underline ml-1 cursor-pointer"
                                    >
                                      Atualizar p/ {effectiveLinkingGrams}
                                      {selectedSubRecipe.unit}
                                    </button>
                                  )}
                              </div>
                            ) : (
                              <div className="text-[11px] text-slate-400 mt-0.5">
                                Não vinculado
                              </div>
                            )}
                          </div>
                        </div>

                        {canEdit && (
                          <button
                            type="button"
                            onClick={() => handleToggleProductLink(prod)}
                            className={`px-3 py-1.5 text-xs font-bold rounded-lg border transition cursor-pointer flex items-center gap-1.5 shrink-0 ${
                              isLinkedToTarget
                                ? 'bg-rose-50 hover:bg-rose-100 text-rose-700 border-rose-300 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800'
                                : 'bg-emerald-600 hover:bg-emerald-500 text-white border-transparent shadow-xs'
                            }`}
                          >
                            {isLinkedToTarget ? (
                              <>
                                <Unlink className="w-3.5 h-3.5" />
                                <span>
                                  Desvincular (
                                  {targetFicha === 'all'
                                    ? 'Todas'
                                    : targetFicha === 'delivery'
                                    ? 'Delivery'
                                    : targetFicha === 'loja'
                                    ? 'Loja'
                                    : 'Express'}
                                  )
                                </span>
                              </>
                            ) : (
                              <>
                                <LinkIcon className="w-3.5 h-3.5" />
                                <span>
                                  + Vincular ({effectiveLinkingGrams}
                                  {selectedSubRecipe.unit})
                                </span>
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    );
                  })
                )}
              </div>

              <div className="flex items-center justify-between pt-3 mt-3 border-t border-slate-200 dark:border-slate-800 shrink-0">
                <span className="text-xs text-slate-500">
                  Total vinculado nesta receita:{' '}
                  <strong className="text-emerald-600 dark:text-emerald-400">
                    {linkedProducts.length} produtos
                  </strong>
                </span>
                <button
                  type="button"
                  onClick={closeLinkingModal}
                  className="px-5 py-2 text-xs font-bold bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 rounded-xl cursor-pointer"
                >
                  Concluir
                </button>
              </div>
            </div>
          </div>
        );
      })()}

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
                    Unidade de Medida
                  </label>
                  <select
                    value={newSubUnit}
                    onChange={(e) => setNewSubUnit(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer"
                  >
                    <option value="g">Gramas (g)</option>
                    <option value="ml">Mililitros (ml)</option>
                    <option value="un">Unidade (un)</option>
                  </select>
                </div>
              </div>

              {/* Balanço de peso inicial e perdas */}
              <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700/60 space-y-3">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Estimativa de Perda de Peso no Preparo
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-400 mb-0.5">
                      Peso Cru Inicial
                    </label>
                    <input
                      type="number"
                      step="1"
                      required
                      value={newSubPesoBruto}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value) || 0;
                        setNewSubPesoBruto(val);
                        setNewSubRendimento(Math.max(1, val - newSubPerdaGrama));
                      }}
                      className="w-full px-2 py-1 text-xs font-mono font-bold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg"
                    />
                    <span className="text-[9px] text-slate-400">Ex: 2000g</span>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-rose-600 dark:text-rose-400 mb-0.5">
                      Perda Preparo
                    </label>
                    <input
                      type="number"
                      step="1"
                      required
                      value={newSubPerdaGrama}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value) || 0;
                        setNewSubPerdaGrama(val);
                        setNewSubRendimento(Math.max(1, newSubPesoBruto - val));
                      }}
                      className="w-full px-2 py-1 text-xs font-mono font-bold bg-white dark:bg-slate-900 border border-rose-300 dark:border-rose-800 rounded-lg text-rose-600 dark:text-rose-400"
                    />
                    <span className="text-[9px] text-rose-500">Ex: 600g (30%)</span>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-emerald-600 dark:text-emerald-400 mb-0.5">
                      Rendimento Pronto
                    </label>
                    <input
                      type="number"
                      step="1"
                      required
                      value={newSubRendimento}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value) || 1;
                        setNewSubRendimento(val);
                        setNewSubPerdaGrama(Math.max(0, newSubPesoBruto - val));
                      }}
                      className="w-full px-2 py-1 text-xs font-mono font-bold bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-800 rounded-lg text-emerald-600 dark:text-emerald-400"
                    />
                    <span className="text-[9px] text-emerald-600">Ex: 1400g</span>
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

      {/* Confirmation Modal for SubRecipe Deletion */}
      <ConfirmModal
        isOpen={!!subToDelete}
        title="Excluir Receita / Base"
        message={
          subToDelete
            ? `Deseja realmente remover o cálculo da receita "${subToDelete.name}"? As fichas técnicas que utilizam esta base terão seus custos recalculados sem ela.`
            : ''
        }
        confirmLabel="Sim, Excluir Receita"
        onConfirm={() => {
          if (subToDelete) {
            onDeleteSubRecipe(subToDelete.id);
            if (selectedSubRecipe?.id === subToDelete.id) {
              setSelectedSubRecipe(null);
            }
            setSubToDelete(null);
          }
        }}
        onCancel={() => setSubToDelete(null)}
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
