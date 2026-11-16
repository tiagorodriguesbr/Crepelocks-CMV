import {
  Ingredient,
  Product,
  RecipeItem,
  SystemUser,
  AuditLog,
  SubRecipe,
  INITIAL_INGREDIENTS,
  INITIAL_PRODUCTS,
  INITIAL_USERS,
  INITIAL_AUDIT_LOGS,
  INITIAL_SUB_RECIPES,
} from '../data/initialData';
import { db } from './firebase';
import { doc, setDoc, getDocFromServer } from 'firebase/firestore';

export interface MarkupSettingsDelivery {
  comissaoIfood: number; // 21
  taxaTransacao: number; // 2.8
  imposto: number; // 4
  incentivosBrindes: number; // 0
  lucroDesejado: number; // 33.5
  incentivosLoja: number; // 17
  despesasSemLucro: number; // 44.8
  despesasTotais: number; // 78.3
  markup: number; // 4.61 (= 100 / (100 - 78.3))
}

export interface MarkupSettingsStore {
  despesasFixas: number; // 41
  taxaTransacao: number; // 2.5
  imposto: number; // 11
  lucroDesejado: number; // 21.5
  outrosIncentivos: number; // 0
  despesasSemLucro: number; // 54.5
  despesasTotais: number; // 76.0
  markup: number; // 4.17 (= 100 / (100 - 76.0))
}

export interface MarkupCardItem {
  id: string;
  key: 'delivery' | 'store' | 'promo1' | 'promo2';
  title: string;
  icon: string;
  color: string;
  ifoodCom: number; // Comissão ifood ou Despesas fixas (%)
  trans: number; // Taxa de transação (%)
  tax: number; // Imposto (%)
  gift: number; // Incentivos / Brindes (%)
  profit: number; // Lucro desejado (%)
  storeInc: number; // Incentivos custeados pela loja (%)
  despesasTotais: number;
  markupDivisor: number;
}

export function calculateCardMarkup(
  card: Omit<MarkupCardItem, 'despesasTotais' | 'markupDivisor'>
): { totalExpenses: number; markupDivisor: number } {
  const totalExpenses =
    (card.ifoodCom || 0) +
    (card.trans || 0) +
    (card.tax || 0) +
    (card.gift || 0) +
    (card.profit || 0) +
    (card.storeInc || 0);
  const divisor = 100 - totalExpenses;
  const markupDivisor = divisor > 0 ? Number((100 / divisor).toFixed(2)) : 1;
  return {
    totalExpenses: Number(totalExpenses.toFixed(1)),
    markupDivisor,
  };
}

export interface MarkupConfig {
  delivery: MarkupSettingsDelivery;
  store: MarkupSettingsStore;
  cards: {
    delivery: MarkupCardItem;
    store: MarkupCardItem;
    promo1: MarkupCardItem;
    promo2: MarkupCardItem;
  };
  roundingRule: 'half' | 'ceil' | 'exact';
  kitViagemCost: number; // custo sacola + lacre (default 0.81 ou 1.69)
  embalagemLojaCost: number; // guardanapo, saco talher, lamina (default 0.27)
}

export const DEFAULT_MARKUP_CONFIG: MarkupConfig = {
  delivery: {
    comissaoIfood: 21,
    taxaTransacao: 2.8,
    imposto: 4,
    incentivosBrindes: 0,
    lucroDesejado: 33.5,
    incentivosLoja: 17,
    despesasSemLucro: 44.8,
    despesasTotais: 78.3,
    markup: 4.61,
  },
  store: {
    despesasFixas: 41,
    taxaTransacao: 2.5,
    imposto: 11,
    lucroDesejado: 21.5,
    outrosIncentivos: 0,
    despesasSemLucro: 54.5,
    despesasTotais: 76.0,
    markup: 4.17,
  },
  cards: {
    delivery: {
      id: 'card_del',
      key: 'delivery',
      title: 'Markup Delivery Padrão (iFood)',
      icon: 'motorcycle',
      color: 'text-red-500',
      ifoodCom: 21,
      trans: 2.8,
      tax: 4,
      gift: 0,
      profit: 33.5,
      storeInc: 17,
      despesasTotais: 78.3,
      markupDivisor: 4.61,
    },
    store: {
      id: 'card_store',
      key: 'store',
      title: 'Markup Loja Física Padrão',
      icon: 'store',
      color: 'text-emerald-500',
      ifoodCom: 41, // Despesas fixas da loja
      trans: 2.5,
      tax: 11,
      gift: 0,
      profit: 21.5,
      storeInc: 0,
      despesasTotais: 76.0,
      markupDivisor: 4.17,
    },
    promo1: {
      id: 'card_promo1',
      key: 'promo1',
      title: 'Markup Promo 1 (Campanha)',
      icon: 'percent',
      color: 'text-amber-500',
      ifoodCom: 12,
      trans: 2.8,
      tax: 4,
      gift: 5,
      profit: 20,
      storeInc: 10,
      despesasTotais: 53.8,
      markupDivisor: 2.16,
    },
    promo2: {
      id: 'card_promo2',
      key: 'promo2',
      title: 'Markup Promo 2 (Festival)',
      icon: 'bolt',
      color: 'text-indigo-500',
      ifoodCom: 0,
      trans: 2.5,
      tax: 8,
      gift: 0,
      profit: 15,
      storeInc: 0,
      despesasTotais: 25.5,
      markupDivisor: 1.34,
    },
  },
  roundingRule: 'half',
  kitViagemCost: 1.69,
  embalagemLojaCost: 0.27,
};

export function calculateDeliveryMarkup(
  d: Omit<MarkupSettingsDelivery, 'despesasSemLucro' | 'despesasTotais' | 'markup'>
): MarkupSettingsDelivery {
  const despesasSemLucro =
    d.comissaoIfood + d.taxaTransacao + d.imposto + d.incentivosBrindes + d.incentivosLoja;
  const despesasTotais = despesasSemLucro + d.lucroDesejado;
  const divisor = 100 - despesasTotais;
  const markup = divisor > 0 ? Number((100 / divisor).toFixed(2)) : 1;
  return {
    ...d,
    despesasSemLucro: Number(despesasSemLucro.toFixed(1)),
    despesasTotais: Number(despesasTotais.toFixed(1)),
    markup,
  };
}

export function calculateStoreMarkup(
  s: Omit<MarkupSettingsStore, 'despesasSemLucro' | 'despesasTotais' | 'markup'>
): MarkupSettingsStore {
  const despesasSemLucro = s.despesasFixas + s.taxaTransacao + s.imposto + s.outrosIncentivos;
  const despesasTotais = despesasSemLucro + s.lucroDesejado;
  const divisor = 100 - despesasTotais;
  const markup = divisor > 0 ? Number((100 / divisor).toFixed(2)) : 1;
  return {
    ...s,
    despesasSemLucro: Number(despesasSemLucro.toFixed(1)),
    despesasTotais: Number(despesasTotais.toFixed(1)),
    markup,
  };
}

export const DEFAULT_CATEGORIES: string[] = [
  'Bebidas',
  'Crepes Salgados Mega',
  'Crepes Doces Mega',
  'Crepes Salgados Midi',
  'Crepes Doces Midi',
  'Combos com Salada',
  'Combos com Sobremesa',
  'Combo Mega em Dobro',
  'Combo Midi em Dobro',
  'Panquecas Salgadas',
  'Panquecas Doces',
  'Saladas Mega',
  'Saladas Midi',
  'Tapiocas',
  'Wraps',
];

export const LEGACY_CLASSIFICATION_MAP: Record<string, string> = {
  bebidas: 'Bebidas',
  'crepe mega': 'Crepes Salgados Mega',
  'crepes salgados mega': 'Crepes Salgados Mega',
  'crepe mega doce': 'Crepes Doces Mega',
  'crepes doces mega': 'Crepes Doces Mega',
  'crepe midi': 'Crepes Salgados Midi',
  'crepes salgados midi': 'Crepes Salgados Midi',
  'crepe midi doce': 'Crepes Doces Midi',
  'crepes doces midi': 'Crepes Doces Midi',
  'combos com salada': 'Combos com Salada',
  'combos com sobremesa': 'Combos com Sobremesa',
  'classicos mega em dobro': 'Combo Mega em Dobro',
  'combo mega em dobro': 'Combo Mega em Dobro',
  'classicos midi em dobro': 'Combo Midi em Dobro',
  'combo midi em dobro': 'Combo Midi em Dobro',
  panquecas: 'Panquecas Salgadas',
  'panquecas salgadas': 'Panquecas Salgadas',
  sobremesas: 'Panquecas Doces',
  'panquecas doces': 'Panquecas Doces',
  'saladas mega': 'Saladas Mega',
  'saladas midi': 'Saladas Midi',
  tapiocas: 'Tapiocas',
  wraps: 'Wraps',
};

const LEGACY_REMOVED_CATEGORIES = new Set<string>([
  'classicos',
  'clássicos',
  'na vibe do presunto',
  'na vibe do queijo',
  'os gratinados',
  'na vibe do ovo',
  'na vibe do frango',
  'os picantes',
  'na vibe da calabresa',
  'os do mar',
  'os intensos',
  'na vibe do peru',
  'os showcolates',
  'os dulce de leche',
  'os raízes',
  'os raizes',
  'os nutellas',
  'geral',
  'saladas tradicionais',
  'crepe mega',
  'crepe midi',
  'crepe mega doce',
  'crepe midi doce',
  'sobremesas',
  'panquecas',
  'classicos mega em dobro',
  'classicos midi em dobro',
]);

export interface StoreData {
  id: string;
  name: string;
  ingredients: Ingredient[];
  products: Product[];
  subRecipes: SubRecipe[];
  markupConfig: MarkupConfig;
  categories?: string[];
  catalogCleanedV2?: boolean;
  packagingBaseMigratedV1?: boolean;
  kitViagemDeliveryLinkedV1?: boolean;
}

export const INITIAL_STORES: { id: string; name: string }[] = [
  { id: 'americas', name: 'Américas' },
  { id: 'barra_shopping', name: 'Barra Shopping' },
  { id: 'botafogo', name: 'Botafogo' },
  { id: 'boulevard', name: 'Boulevard' },
  { id: 'urca', name: 'Urca' },
];

export const STORAGE_KEYS = {
  STORES_DATA: 'crepelocks_stores_data_v5',
  CURRENT_STORE_ID: 'crepelocks_current_store_id_v5',
  USERS: 'crepelocks_users_v5',
  CURRENT_USER: 'crepelocks_current_user_v5',
  REMEMBER_LOGIN: 'crepelocks_remember_login_v5',
  REMEMBERED_EMAIL: 'crepelocks_remembered_email_v6',
  AUDIT_LOGS: 'crepelocks_audit_logs_v5',
  LAST_UPDATED_AT: 'crepelocks_last_updated_at_v5',
};

export interface AppState {
  currentStoreId: string;
  stores: Record<string, StoreData>;
  // Active store projections
  ingredients: Ingredient[];
  products: Product[];
  subRecipes: SubRecipe[];
  markupConfig: MarkupConfig;
  categories: string[];
  // Global auth & audit
  users: SystemUser[];
  currentUser: SystemUser | null;
  auditLogs: AuditLog[];
  isOnline: boolean;
  isSyncing: boolean;
}

function getLocal<T>(key: string, fallback: T): T {
  try {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : fallback;
  } catch {
    return fallback;
  }
}

function setLocal<T>(key: string, val: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch (e) {
    console.error('Error saving to localStorage', e);
  }
}

/**
 * Normaliza a unidade de compra (kg, l, un) para unidade de uso em ficha técnica (g, ml, un).
 */
export function normalizeRecipeUnit(unit?: string): string {
  const u = (unit || 'g').toLowerCase().trim();
  if (u === 'kg') return 'g';
  if (u === 'l') return 'ml';
  return u;
}

/**
 * Busca uma Sub-receita correspondente pelo ID ou pelo nome normalizado.
 */
export function findMatchingSubRecipe(
  item: {
    ingredientId?: string;
    ingredientName: string;
    itemType?: 'ingredient' | 'subrecipe' | 'product';
    productId?: string;
  },
  subRecipes?: SubRecipe[],
  excludeSubRecipeId?: string
): SubRecipe | undefined {
  if (!subRecipes || subRecipes.length === 0) return undefined;
  if (item.itemType === 'product' || !!item.productId) return undefined;

  const rawName = item.ingredientName?.trim() || '';
  const normName = rawName.toLowerCase();

  // 1. Direct ID match (supports both sub_X and mirror ing_sub_X / ing_X)
  if (item.ingredientId) {
    const rawId = item.ingredientId;
    const strippedMirrorId = rawId.startsWith('ing_') ? rawId.slice(4) : rawId;
    const byId = subRecipes.find(
      (s) =>
        (s.id === rawId || s.id === strippedMirrorId) &&
        s.id !== excludeSubRecipeId
    );
    if (byId) return byId;
  }

  // 2. Exact normalized name match
  if (normName) {
    const exact = subRecipes.find(
      (s) =>
        s.id !== excludeSubRecipeId &&
        s.name.toLowerCase().trim() === normName
    );
    if (exact) return exact;
  }

  return undefined;
}

/**
 * Busca um Insumo na Base de Custos dando prioridade para insumos brutos (!isSubRecipe)
 * em buscas parciais/tokens e evitando auto-referência circular.
 */
export function findMatchingIngredient(
  item: { ingredientId?: string; ingredientName: string },
  ingredients: Ingredient[],
  options?: { excludeSubRecipeId?: string; preferRaw?: boolean }
): Ingredient | undefined {
  const excludeSubId = options?.excludeSubRecipeId;
  const preferRaw = options?.preferRaw ?? true;

  const isAllowed = (i: Ingredient) =>
    !excludeSubId || i.subRecipeId !== excludeSubId;

  // 1. Direct ID match
  if (item.ingredientId) {
    const byId = ingredients.find(
      (i) => i.id === item.ingredientId && isAllowed(i)
    );
    if (byId) return byId;
  }

  const normName = (item.ingredientName || '').trim().toLowerCase();
  if (!normName) return undefined;

  const rawPool = preferRaw
    ? ingredients.filter((i) => !i.isSubRecipe && isAllowed(i))
    : ingredients.filter(isAllowed);
  const allPool = ingredients.filter(isAllowed);

  // 2. Exact name match (raw first if preferRaw, then all)
  const exactRaw = rawPool.find((i) => i.name.trim().toLowerCase() === normName);
  if (exactRaw) return exactRaw;
  const exactAll = allPool.find((i) => i.name.trim().toLowerCase() === normName);
  if (exactAll) return exactAll;

  // 3. Partial / substring match (raw first to prevent "Chocolate" matching "CHOCOLATE AO LEITE")
  const partialRaw = rawPool.find((i) => {
    const n = i.name.trim().toLowerCase();
    return n.includes(normName) || normName.includes(n);
  });
  if (partialRaw) return partialRaw;

  const partialAll = allPool.find((i) => {
    const n = i.name.trim().toLowerCase();
    return n.includes(normName) || normName.includes(n);
  });
  if (partialAll) return partialAll;

  // 4. Token match (all words > 2 chars)
  const tokens = normName.split(/\s+/).filter((t) => t.length > 2);
  if (tokens.length > 0) {
    const tokenRaw = rawPool.find((i) => {
      const n = i.name.trim().toLowerCase();
      return tokens.every((t) => n.includes(t));
    });
    if (tokenRaw) return tokenRaw;

    const tokenAll = allPool.find((i) => {
      const n = i.name.trim().toLowerCase();
      return tokens.every((t) => n.includes(t));
    });
    if (tokenAll) return tokenAll;
  }

  return undefined;
}

export function isPackagingIngredient(ing?: Ingredient, itemName?: string): boolean {
  const cat = (ing?.category || '').trim().toLowerCase();
  if (cat.includes('embalag') || cat.includes('descart') || cat.includes('kit viagem')) {
    return true;
  }
  const name = (ing?.name || itemName || '').trim().toLowerCase();
  if (
    name.includes('kit viagem') ||
    name.includes('embalagem') ||
    name.includes('sacola') ||
    name.includes('saco viagem') ||
    name.includes('saco de talher') ||
    name.includes('caixinha viagem') ||
    name.includes('lacre viagem') ||
    name.includes('lâmina de bandeja') ||
    name.includes('lamina de bandeja')
  ) {
    return true;
  }
  return false;
}

export interface ResolveItemContext {
  products?: Product[];
  markupConfig?: MarkupConfig;
  channel?: 'delivery' | 'store' | 'loja' | 'express';
  visitedProductIds?: Set<string>;
}

export interface ResolvedItemCost {
  ing?: Ingredient;
  sub?: SubRecipe;
  prod?: Product;
  unitCost: number;
  lossMultiplier: number;
  matchedId?: string;
  unit: string;
  calculatedCost: number;
}

/**
 * Busca um Produto cadastrado para composição em combo (evitando referência circular).
 */
export function findMatchingProduct(
  item: {
    ingredientId?: string;
    productId?: string;
    ingredientName: string;
    itemType?: 'ingredient' | 'subrecipe' | 'product';
  },
  products?: Product[],
  visitedProductIds?: Set<string>
): Product | undefined {
  if (!products || products.length === 0) return undefined;
  const isProductItem = item.itemType === 'product' || !!item.productId;
  if (!isProductItem) return undefined;

  const targetId = item.productId || item.ingredientId;
  if (targetId) {
    const byId = products.find(
      (p) => p.id === targetId && !visitedProductIds?.has(p.id)
    );
    if (byId) return byId;
  }

  const normName = (item.ingredientName || '').trim().toLowerCase();
  if (normName) {
    const byName = products.find(
      (p) => p.name.trim().toLowerCase() === normName && !visitedProductIds?.has(p.id)
    );
    if (byName) return byName;
  }

  return undefined;
}

/**
 * Verifica se incluir `candidateChildId` dentro da ficha técnica de `parentId` criaria um ciclo.
 */
export function wouldCreateProductCycle(
  parentId: string,
  candidateChildId: string,
  products: Product[]
): boolean {
  if (!parentId || !candidateChildId) return false;
  if (parentId === candidateChildId) return true;

  const productMap = new Map(products.map((p) => [p.id, p]));
  const visited = new Set<string>();
  const stack: string[] = [candidateChildId];

  while (stack.length > 0) {
    const currId = stack.pop()!;
    if (currId === parentId) return true;
    if (visited.has(currId)) continue;
    visited.add(currId);

    const currProd = productMap.get(currId);
    if (!currProd) continue;
    for (const it of currProd.items) {
      if (it.itemType === 'product' || it.productId) {
        const childId = it.productId || it.ingredientId;
        if (childId) stack.push(childId);
      }
    }
  }

  return false;
}

/**
 * NÚCLEO DE CÁLCULO ÚNICO (Single Source of Truth):
 * Resolve o custo por grama/ml/un de qualquer item (seja na Ficha Técnica de Produto, Combo ou em Cálculo de Receitas).
 * REGRA IMPORTANTE:
 * - Se for Produto em Combo (`itemType === 'product'`), puxa `(custoInsumos + embalagem individual do canal)` do produto filho.
 * - Se for Sub-Receita (ex: "CHOCOLATE AO LEITE"), o custo/unidade vem SEMPRE de `subRecipes.costPerUnit` (Cálculo de Receitas).
 */
export function resolveRecipeItemUnitCost(
  item: {
    ingredientId?: string;
    productId?: string;
    itemType?: 'ingredient' | 'subrecipe' | 'product';
    ingredientName: string;
    weight?: number;
    quantity?: number;
    unit?: string;
    cost?: number;
  },
  ingredients: Ingredient[],
  subRecipes?: SubRecipe[],
  excludeSubRecipeId?: string,
  productContext?: ResolveItemContext
): ResolvedItemCost {
  const qty = item.weight ?? item.quantity ?? 0;
  const isProductItem = item.itemType === 'product' || !!item.productId;

  // 0. Check if item is a Product inside a Combo
  if (isProductItem) {
    const prod =
      productContext?.products && productContext.markupConfig
        ? findMatchingProduct(item, productContext.products, productContext.visitedProductIds)
        : undefined;

    if (prod && productContext?.products && productContext.markupConfig) {
      const childMetrics = calculateProductPricing(
        prod,
        ingredients,
        productContext.channel || 'delivery',
        productContext.markupConfig,
        undefined,
        subRecipes,
        productContext.products,
        productContext.visitedProductIds
      );
      const unitCost = childMetrics.custoTotalBase; // Insumos + embalagem individual do canal
      const calculatedCost = Number((unitCost * qty).toFixed(2));
      return {
        prod,
        unitCost,
        lossMultiplier: 1,
        matchedId: prod.id,
        unit: 'un',
        calculatedCost,
      };
    }

    const fallbackUnitCost = qty > 0 && item.cost && item.cost > 0 ? item.cost / qty : 0;
    return {
      unitCost: fallbackUnitCost,
      lossMultiplier: 1,
      matchedId: item.productId || item.ingredientId,
      unit: item.unit || 'un',
      calculatedCost: Number((fallbackUnitCost * qty).toFixed(2)),
    };
  }

  // 1. Check if this item directly references a Sub-Recipe (prioridade máxima para insumos/sub-receitas)
  let sub = findMatchingSubRecipe(item, subRecipes, excludeSubRecipeId);

  // 2. Look up in Base de Custos (ingredients)
  let ing = findMatchingIngredient(item, ingredients, {
    excludeSubRecipeId,
    preferRaw: true,
  });

  // If matched ingredient is a mirror of a sub-recipe (`isSubRecipe: true`), switch to live SubRecipe
  if (!sub && ing?.isSubRecipe && subRecipes && subRecipes.length > 0) {
    sub =
      subRecipes.find(
        (s) =>
          s.id !== excludeSubRecipeId &&
          (s.id === ing?.subRecipeId ||
            s.name.toLowerCase().trim() === ing?.name.toLowerCase().trim())
      ) || undefined;
  }

  // Fallback token match against subRecipes ONLY if neither direct sub-recipe nor any ingredient matched
  // (e.g., "massa Midi" matching a newly created sub-recipe "MASSA LIQUIDA MIDI" without mirror ingredient)
  if (!sub && !ing && subRecipes && subRecipes.length > 0) {
    const normName = (item.ingredientName || '').trim().toLowerCase();
    const tokens = normName.split(/\s+/).filter((t) => t.length > 2);
    if (tokens.length > 0) {
      sub = subRecipes.find((s) => {
        if (s.id === excludeSubRecipeId) return false;
        const sNorm = s.name.trim().toLowerCase();
        return tokens.every((t) => sNorm.includes(t));
      });
    }
  }

  let unitCost = 0;
  let lossMultiplier = 1;
  let matchedId = item.ingredientId;
  let unit = item.unit || 'g';

  if (sub) {
    unitCost = sub.costPerUnit || 0;
    lossMultiplier = 1;
    matchedId = sub.id;
    unit = normalizeRecipeUnit(sub.unit);
  } else if (ing) {
    unitCost =
      ing.cost > 0
        ? ing.cost
        : ing.costPerKg
        ? ing.unit === 'un'
          ? ing.costPerKg
          : ing.costPerKg / 1000
        : 0;
    lossMultiplier = 1 + (ing.lossFactor || 0);
    matchedId = ing.id;
    unit = normalizeRecipeUnit(ing.unit);
  } else if (qty > 0 && item.cost && item.cost > 0) {
    unitCost = item.cost / qty;
  }

  const calculatedCost = Number((unitCost * qty * lossMultiplier).toFixed(2));

  return {
    ing,
    sub,
    unitCost,
    lossMultiplier,
    matchedId,
    unit,
    calculatedCost,
  };
}

/**
 * Verifica com precisão se um item da ficha técnica de produto corresponde à Sub-Receita informada
 * (cobrindo ID direto, espelho `ing_sub_*`, nome exato ou apelido resolvido como "massa Mega" -> "MASSA LIQUIDA MEGA").
 */
export function doesRecipeItemMatchSubRecipe(
  item: RecipeItem,
  subRecipe: SubRecipe,
  ingredients: Ingredient[],
  subRecipes: SubRecipe[]
): boolean {
  if (item.itemType === 'product' || !!item.productId) return false;
  if (item.ingredientId) {
    if (item.ingredientId === subRecipe.id) return true;
    if (item.ingredientId === `ing_${subRecipe.id}`) return true;
    const mirror = ingredients.find(
      (i) => i.id === item.ingredientId && i.isSubRecipe && i.subRecipeId === subRecipe.id
    );
    if (mirror) return true;
  }
  const itemNameNorm = (item.ingredientName || '').toLowerCase().trim();
  const subNameNorm = (subRecipe.name || '').toLowerCase().trim();
  if (itemNameNorm && subNameNorm && itemNameNorm === subNameNorm) return true;

  const resolved = resolveRecipeItemUnitCost(item, ingredients, subRecipes);
  return resolved.sub?.id === subRecipe.id;
}

/**
 * Verifica com precisão se um item da ficha técnica de produto corresponde ao Insumo informado.
 */
export function doesRecipeItemMatchIngredient(
  item: RecipeItem,
  ingredient: Ingredient,
  ingredients: Ingredient[],
  subRecipes: SubRecipe[]
): boolean {
  if (item.itemType === 'product' || !!item.productId) return false;
  if (item.ingredientId && item.ingredientId === ingredient.id) return true;
  const itemNameNorm = (item.ingredientName || '').toLowerCase().trim();
  const ingNameNorm = (ingredient.name || '').toLowerCase().trim();
  if (itemNameNorm && ingNameNorm && itemNameNorm === ingNameNorm) return true;

  const resolved = resolveRecipeItemUnitCost(item, ingredients, subRecipes);
  return !resolved.sub && !resolved.prod && resolved.ing?.id === ingredient.id;
}

function splitAllChannelItemExcluding(
  item: RecipeItem,
  excludedChannel: 'delivery' | 'loja' | 'express'
): RecipeItem[] {
  const itemChan = item.channel || 'all';
  if (itemChan !== 'all') {
    return itemChan === excludedChannel ? [] : [item];
  }
  const remaining: Array<'delivery' | 'loja' | 'express'> = (
    ['delivery', 'loja', 'express'] as const
  ).filter((c) => c !== excludedChannel);
  return remaining.map((ch) => ({ ...item, channel: ch }));
}

export function applyItemLinkToProduct(
  product: Product,
  matcher: (item: RecipeItem) => boolean,
  newItem: RecipeItem,
  targetFicha: 'all' | 'delivery' | 'loja' | 'express'
): Product {
  if (targetFicha === 'all') {
    const keptItems = product.items.filter((it) => !matcher(it));
    return {
      ...product,
      items: [...keptItems, { ...newItem, channel: 'all' }],
    };
  }

  const nextItems: RecipeItem[] = [];
  for (const it of product.items) {
    if (!matcher(it)) {
      nextItems.push(it);
      continue;
    }
    const itChan = it.channel || 'all';
    if (itChan === targetFicha) {
      // Será substituído pelo item atualizado
      continue;
    }
    if (itChan === 'all') {
      nextItems.push(...splitAllChannelItemExcluding(it, targetFicha));
    } else {
      nextItems.push(it);
    }
  }
  nextItems.push({ ...newItem, channel: targetFicha });

  return {
    ...product,
    items: nextItems,
  };
}

export function applyItemUnlinkFromProduct(
  product: Product,
  matcher: (item: RecipeItem) => boolean,
  targetFicha: 'all' | 'delivery' | 'loja' | 'express'
): { product: Product; changed: boolean } {
  let changed = false;
  if (targetFicha === 'all') {
    const nextItems = product.items.filter((it) => {
      if (matcher(it)) {
        changed = true;
        return false;
      }
      return true;
    });
    return { product: changed ? { ...product, items: nextItems } : product, changed };
  }

  const nextItems: RecipeItem[] = [];
  for (const it of product.items) {
    if (!matcher(it)) {
      nextItems.push(it);
      continue;
    }
    const itChan = it.channel || 'all';
    if (itChan === targetFicha) {
      changed = true;
      continue;
    }
    if (itChan === 'all') {
      changed = true;
      nextItems.push(...splitAllChannelItemExcluding(it, targetFicha));
    } else {
      nextItems.push(it);
    }
  }

  return { product: changed ? { ...product, items: nextItems } : product, changed };
}

/**
 * Mantém os itens espelho (`isSubRecipe: true`, ex: `ing_sub_2`) na Base de Custos
 * sempre 100% sincronizados com os custos reais de `Cálculo de Receitas` (`subRecipes`).
 */
export function syncMirrorIngredientsWithSubRecipes(
  ingredients: Ingredient[],
  subRecipes: SubRecipe[]
): Ingredient[] {
  if (!subRecipes || subRecipes.length === 0) return ingredients;
  const subById = new Map(subRecipes.map((s) => [s.id, s]));
  const subByName = new Map(subRecipes.map((s) => [s.name.toLowerCase().trim(), s]));
  const mirroredSubIds = new Set<string>();

  const updated = ingredients.map((ing) => {
    if (!ing.isSubRecipe) return ing;
    const matchedSub =
      (ing.subRecipeId ? subById.get(ing.subRecipeId) : undefined) ||
      subByName.get(ing.name.toLowerCase().trim());

    if (!matchedSub) return ing;
    mirroredSubIds.add(matchedSub.id);

    const unitCost = Number((matchedSub.costPerUnit || 0).toFixed(4));
    const costPerKg = Number(
      ((matchedSub.costPerUnit || 0) * (matchedSub.unit === 'un' ? 1 : 1000)).toFixed(2)
    );
    const mirrorUnit =
      matchedSub.unit === 'g'
        ? 'kg'
        : matchedSub.unit === 'ml'
        ? 'l'
        : matchedSub.unit || 'un';
    return {
      ...ing,
      name: matchedSub.name,
      category: matchedSub.category,
      unit: mirrorUnit,
      subRecipeId: matchedSub.id,
      cost: unitCost,
      costPerKg,
    };
  });

  // Garante que novas sub-receitas também tenham espelho sincronizado para consistência interna
  for (const sub of subRecipes) {
    if (mirroredSubIds.has(sub.id)) continue;
    const unitCost = Number((sub.costPerUnit || 0).toFixed(4));
    const costPerKg = Number(
      ((sub.costPerUnit || 0) * (sub.unit === 'un' ? 1 : 1000)).toFixed(2)
    );
    const mirrorUnit =
      sub.unit === 'g' ? 'kg' : sub.unit === 'ml' ? 'l' : sub.unit || 'un';
    updated.push({
      id: `ing_${sub.id}`,
      name: sub.name,
      category: sub.category || 'Receitas Próprias',
      unit: mirrorUnit,
      costPerKg,
      cost: unitCost,
      isSubRecipe: true,
      subRecipeId: sub.id,
    });
  }

  return updated;
}

/**
 * Recalcula os totais de uma Sub-Receita (Custo Total da Batelada e Custo/Unidade pós-cocção).
 */
export function recalculateSubRecipeTotals(sub: SubRecipe): SubRecipe {
  const totalCost = Number(
    sub.items.reduce((acc, it) => acc + (it.cost || 0), 0).toFixed(2)
  );
  const rawSum = sub.items.reduce(
    (acc, it) =>
      acc +
      (normalizeRecipeUnit(it.unit) === normalizeRecipeUnit(sub.unit)
        ? it.quantity || 0
        : 0),
    0
  );
  const pesoBruto =
    sub.pesoBruto !== undefined && sub.pesoBruto > 0 ? sub.pesoBruto : rawSum;
  const perdaGrama =
    sub.perdaGrama !== undefined
      ? sub.perdaGrama
      : pesoBruto > sub.rendimento
      ? pesoBruto - sub.rendimento
      : 0;
  const rendimento =
    sub.rendimento > 0 ? sub.rendimento : Math.max(1, pesoBruto - perdaGrama);
  const perdaPercentual =
    pesoBruto > 0 ? Number(((perdaGrama / pesoBruto) * 100).toFixed(1)) : 0;
  const costPerUnit =
    rendimento > 0 ? Number((totalCost / rendimento).toFixed(4)) : 0;

  return {
    ...sub,
    pesoBruto,
    perdaGrama,
    perdaPercentual,
    rendimento,
    totalCost,
    costPerUnit,
  };
}

/**
 * Propaga alterações de sub-receitas por TODOS os níveis encadeados de dependência
 * (Nível 1 -> Nível 2 -> Nível 3 -> ...) com proteção anti-ciclo (máx. N passadas).
 */
export function propagateSubRecipeDependencies(
  subRecipes: SubRecipe[],
  initialChangedIds?: Set<string>
): SubRecipe[] {
  if (!subRecipes || subRecipes.length === 0) return [];
  let current = subRecipes.map(recalculateSubRecipeTotals);
  const maxPasses = Math.max(1, current.length);
  let activeChangedIds = initialChangedIds ? new Set(initialChangedIds) : null;

  for (let pass = 0; pass < maxPasses; pass++) {
    if (activeChangedIds && activeChangedIds.size === 0) break;

    const nextChangedIds = new Set<string>();
    const nextSubs = current.map((sub) => {
      let itemsChanged = false;
      const nextItems = sub.items.map((item) => {
        const depSub = findMatchingSubRecipe(item, current, sub.id);
        if (!depSub) return item;
        if (activeChangedIds && !activeChangedIds.has(depSub.id)) return item;

        const nextCost = Number((depSub.costPerUnit * (item.quantity || 0)).toFixed(2));
        const nextUnit = normalizeRecipeUnit(depSub.unit);
        if (
          nextCost !== item.cost ||
          item.ingredientId !== depSub.id ||
          normalizeRecipeUnit(item.unit) !== nextUnit
        ) {
          itemsChanged = true;
          return {
            ...item,
            ingredientId: depSub.id,
            unit: nextUnit,
            cost: nextCost,
          };
        }
        return item;
      });

      if (!itemsChanged) return sub;
      const recalculated = recalculateSubRecipeTotals({ ...sub, items: nextItems });
      if (
        recalculated.costPerUnit !== sub.costPerUnit ||
        recalculated.totalCost !== sub.totalCost
      ) {
        nextChangedIds.add(recalculated.id);
      }
      return recalculated;
    });

    current = nextSubs;
    if (nextChangedIds.size === 0) break;
    activeChangedIds = nextChangedIds;
  }

  return current;
}

/**
 * Recalcula TODAS as sub-receitas diretamente a partir dos preços vigentes na Base de Custos
 * e converge todos os níveis encadeados de sub-receitas dependentes.
 */
export function recalculateAllSubRecipesFromBase(
  subRecipes: SubRecipe[],
  ingredients: Ingredient[]
): SubRecipe[] {
  if (!subRecipes || subRecipes.length === 0) return [];

  const refreshedFromBase = subRecipes.map((sub) => {
    const nextItems = sub.items.map((item) => {
      const resolved = resolveRecipeItemUnitCost(item, ingredients, subRecipes, sub.id);
      return {
        ...item,
        ingredientId: resolved.matchedId || item.ingredientId,
        unit: item.unit ? normalizeRecipeUnit(item.unit) : resolved.unit,
        cost: resolved.calculatedCost,
      };
    });
    return recalculateSubRecipeTotals({ ...sub, items: nextItems });
  });

  return propagateSubRecipeDependencies(refreshedFromBase);
}

/**
 * Quando um ou mais insumos são alterados na Base de Custos (ex: Creme de Leite),
 * propaga o novo custo unitário para TODAS as sub-receitas que utilizam aquele insumo
 * e converge todos os níveis subsequentes de sub-receitas dependentes (2º, 3º... N níveis).
 */
export function cascadeIngredientUpdateToSubRecipes(
  subRecipes: SubRecipe[],
  ingredients: Ingredient[],
  updatedIngredientIds: Set<string>,
  updatedIngredientNames: Set<string>
): SubRecipe[] {
  const changedSubIds = new Set<string>();

  // Pass 1: update sub-recipe items referencing any updated raw ingredient
  const pass1 = subRecipes.map((sub) => {
    let changed = false;
    const nextItems = sub.items.map((item) => {
      const matchedIng = findMatchingIngredient(item, ingredients, {
        excludeSubRecipeId: sub.id,
        preferRaw: true,
      });

      const matchesById =
        (item.ingredientId && updatedIngredientIds.has(item.ingredientId)) ||
        (matchedIng && updatedIngredientIds.has(matchedIng.id));
      const matchesByName =
        updatedIngredientNames.has((item.ingredientName || '').toLowerCase().trim()) ||
        (matchedIng &&
          updatedIngredientNames.has(matchedIng.name.toLowerCase().trim()));

      if (matchesById || matchesByName) {
        const resolved = resolveRecipeItemUnitCost(
          item,
          ingredients,
          subRecipes,
          sub.id
        );
        changed = true;
        return {
          ...item,
          ingredientId: resolved.matchedId || item.ingredientId,
          unit: item.unit ? normalizeRecipeUnit(item.unit) : resolved.unit,
          cost: resolved.calculatedCost,
        };
      }
      return item;
    });

    const result = changed
      ? recalculateSubRecipeTotals({ ...sub, items: nextItems })
      : recalculateSubRecipeTotals(sub);

    if (
      changed ||
      result.costPerUnit !== sub.costPerUnit ||
      result.totalCost !== sub.totalCost
    ) {
      changedSubIds.add(result.id);
    }
    return result;
  });

  if (changedSubIds.size === 0) return pass1;
  return propagateSubRecipeDependencies(pass1, changedSubIds);
}

/**
 * Automatically recalculates every item's cost in a product based on the unit cost from subRecipes, ingredients, or child products.
 * Formula: item.cost = unitCost * weight * (1 + lossFactor)
 */
export function recalculateProductItemsCost(
  product: Product,
  ingredients: Ingredient[],
  subRecipes?: SubRecipe[],
  allProducts?: Product[],
  markupConfig?: MarkupConfig,
  preferredChannel: 'delivery' | 'store' | 'loja' | 'express' = 'delivery'
): Product {
  const nextItems = product.items.map((item) => {
    const itemChannel: 'delivery' | 'store' | 'loja' | 'express' =
      item.channel && item.channel !== 'all' ? item.channel : preferredChannel;
    const resolved = resolveRecipeItemUnitCost(
      item,
      ingredients,
      subRecipes,
      undefined,
      allProducts && markupConfig
        ? {
            products: allProducts,
            markupConfig,
            channel: itemChannel,
            visitedProductIds: new Set([product.id]),
          }
        : undefined
    );
    const updatedItem: RecipeItem = {
      ...item,
      ingredientId: resolved.matchedId || item.ingredientId,
      unit: resolved.unit,
      cost: resolved.calculatedCost,
    };
    if (resolved.prod) {
      updatedItem.itemType = 'product';
      updatedItem.productId = resolved.prod.id;
    }
    return updatedItem;
  });

  return {
    ...product,
    items: nextItems,
  };
}

/**
 * Propaga alterações de insumos, sub-receitas e produtos-base para todos os combos e fichas que os incluem (N níveis, anti-ciclo).
 */
export function propagateProductDependencies(
  products: Product[],
  ingredients: Ingredient[],
  subRecipes: SubRecipe[],
  markupConfig: MarkupConfig
): Product[] {
  if (!products || products.length === 0) return [];
  let current = products;
  const maxPasses = Math.max(1, current.length);

  for (let pass = 0; pass < maxPasses; pass++) {
    let anyChanged = false;
    const nextProducts = current.map((p) => {
      const recalculated = recalculateProductItemsCost(
        p,
        ingredients,
        subRecipes,
        current,
        markupConfig,
        'delivery'
      );
      const changed =
        recalculated.items.length !== p.items.length ||
        recalculated.items.some(
          (it, idx) =>
            it.cost !== p.items[idx]?.cost ||
            it.unit !== p.items[idx]?.unit ||
            it.ingredientId !== p.items[idx]?.ingredientId
        );
      if (changed) anyChanged = true;
      return changed ? recalculated : p;
    });
    current = nextProducts;
    if (!anyChanged) break;
  }

  return current;
}

/**
 * Limpa e padroniza o catálogo legado para as 15 categorias oficiais (uma única vez por loja),
 * removendo subcategorias legadas ("Os Raízes", "Na vibe do...", "Geral", etc.),
 * corrigindo duplicados e garantindo as 7 Saladas Midi espelhadas nas Saladas Mega.
 */
export function normalizeStoreCatalog(rawStore: StoreData): StoreData {
  let store = rawStore;

  if (store.catalogCleanedV2 !== true) {
    const rawProducts = store.products || [];
    const hasSpecificMate = rawProducts.some(
      (p) => p.id === 'prod_202' || p.id === 'prod_203' || p.name.toLowerCase().includes('mates da casa')
    );

    const normalizedProducts: Product[] = [];
    for (const p of rawProducts) {
      if (p.id === 'prod_193' && hasSpecificMate) {
        continue;
      }

      const rawClass = (p.classification || '').trim();
      const mappedClass =
        LEGACY_CLASSIFICATION_MAP[rawClass.toLowerCase()] || rawClass || 'Bebidas';

      let nextName = p.name;
      if (p.id === 'prod_5' && p.name.toLowerCase() === 'crepe classico') {
        nextName = 'Crepe Mega Clássico';
      } else if (p.id === 'prod_39' && p.name.toLowerCase() === 'crepe classico') {
        nextName = 'Crepe Midi Clássico';
      } else if (p.id === 'prod_133' && p.name.toLowerCase() === 'meia salada verde') {
        nextName = 'Meia Salada Verde com Mostarda';
      }

      normalizedProducts.push({
        ...p,
        name: nextName,
        classification: mappedClass,
        category: mappedClass,
      });
    }

    // Garante as 7 Saladas Midi espelhando as 7 Saladas Mega
    const missingMidiIds = ['prod_207', 'prod_208', 'prod_209'];
    for (const mId of missingMidiIds) {
      const template = INITIAL_PRODUCTS.find((ip) => ip.id === mId);
      if (!template) continue;
      const normTemplateName = template.name
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim();
      const exists = normalizedProducts.some((p) => {
        const pNorm = p.name
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .toLowerCase()
          .trim();
        return p.id === mId || pNorm === normTemplateName;
      });
      if (!exists) {
        normalizedProducts.push(JSON.parse(JSON.stringify(template)));
      }
    }

    const nextCategories: string[] = [...DEFAULT_CATEGORIES];
    const seenLower = new Set(nextCategories.map((c) => c.toLowerCase()));

    for (const c of store.categories || []) {
      const trimmed = (c || '').trim();
      const lower = trimmed.toLowerCase();
      if (!trimmed || LEGACY_REMOVED_CATEGORIES.has(lower) || seenLower.has(lower)) continue;
      seenLower.add(lower);
      nextCategories.push(trimmed);
    }

    for (const p of normalizedProducts) {
      const trimmed = (p.classification || '').trim();
      const lower = trimmed.toLowerCase();
      if (!trimmed || LEGACY_REMOVED_CATEGORIES.has(lower) || seenLower.has(lower)) continue;
      seenLower.add(lower);
      nextCategories.push(trimmed);
    }

    store = {
      ...store,
      products: normalizedProducts,
      categories: nextCategories,
      catalogCleanedV2: true,
    };
  }

  // Garante que "Kit Viagem" exista na Base de Custos (Embalagens Delivery)
  if (store.packagingBaseMigratedV1 !== true) {
    const existingIngs = store.ingredients || [];
    const hasKitViagem = existingIngs.some(
      (i) => i.id === 'ing_raw_51' || i.name.trim().toLowerCase() === 'kit viagem'
    );
    const customKitPrice =
      store.markupConfig?.kitViagemCost &&
      store.markupConfig.kitViagemCost > 0 &&
      store.markupConfig.kitViagemCost !== 1.69
        ? Number(store.markupConfig.kitViagemCost.toFixed(2))
        : 0.81;

    const nextIngredients = hasKitViagem
      ? existingIngs
      : [
          ...existingIngs,
          {
            id: 'ing_raw_51',
            name: 'Kit Viagem',
            category: 'Embalagens Delivery',
            unit: 'un',
            costPerKg: customKitPrice,
            cost: Number(customKitPrice.toFixed(4)),
            isSubRecipe: false,
          },
        ];

    store = {
      ...store,
      ingredients: nextIngredients,
      packagingBaseMigratedV1: true,
    };
  }

  // Garante que "Kit Viagem" (channel: 'delivery') esteja vinculado aos produtos padrão para preservar o +R$ 0,81 no Delivery
  if (store.kitViagemDeliveryLinkedV1 !== true) {
    const kitIng = (store.ingredients || []).find(
      (i) => i.id === 'ing_raw_51' || i.name.trim().toLowerCase() === 'kit viagem'
    );
    const nextProducts = kitIng
      ? (store.products || []).map((p) => {
          const items = p.items || [];
          const hasKitViagem = items.some(
            (it) =>
              it.ingredientId === kitIng.id ||
              (it.ingredientName || '').trim().toLowerCase().includes('kit viagem')
          );
          const hasChildProducts = items.some(
            (it) => it.itemType === 'product' || !!it.productId
          );
          if (hasKitViagem || hasChildProducts) return p;

          const unitCost =
            kitIng.cost && kitIng.cost > 0
              ? kitIng.cost
              : kitIng.costPerKg && kitIng.costPerKg > 0
              ? kitIng.costPerKg
              : 0.81;

          return {
            ...p,
            items: [
              ...items,
              {
                ingredientId: kitIng.id,
                ingredientName: kitIng.name,
                weight: 1,
                unit: 'un',
                cost: Number(unitCost.toFixed(2)),
                channel: 'delivery' as const,
                itemType: 'ingredient' as const,
              },
            ],
          };
        })
      : store.products || [];

    store = {
      ...store,
      products: nextProducts,
      kitViagemDeliveryLinkedV1: true,
    };
  }

  return store;
}

/**
 * Garante consistência total em uma loja (inclusive migração automática de receitas antigas e combos):
 * 1) Padroniza o catálogo legado caso ainda não tenha sido limpo;
 * 2) Recalcula itens e totais de todas as sub-receitas a partir da Base de Custos e em N níveis;
 * 3) Sincroniza os espelhos `ing_sub_*` na Base de Custos;
 * 4) Recalcula e propaga todos os custos de fichas técnicas e combos (produto-em-produto).
 */
export function recalculateAllStoreData(rawStore: StoreData): StoreData {
  const store = normalizeStoreCatalog(rawStore);
  const syncedSubRecipes = recalculateAllSubRecipesFromBase(
    store.subRecipes || [],
    store.ingredients || []
  );
  const syncedIngredients = syncMirrorIngredientsWithSubRecipes(
    store.ingredients || [],
    syncedSubRecipes
  );
  const syncedProducts = propagateProductDependencies(
    store.products || [],
    syncedIngredients,
    syncedSubRecipes,
    store.markupConfig || DEFAULT_MARKUP_CONFIG
  );
  return {
    ...store,
    subRecipes: syncedSubRecipes,
    ingredients: syncedIngredients,
    products: syncedProducts,
  };
}

export function loadInitialState(): AppState {
  const currentStoreId = getLocal<string>(STORAGE_KEYS.CURRENT_STORE_ID, 'americas');
  let stores = getLocal<Record<string, StoreData> | null>(STORAGE_KEYS.STORES_DATA, null);

  // Fallback / Initial Seed: create independent replica for each store
  if (!stores || Object.keys(stores).length === 0) {
    const defaultData = {
      ingredients: INITIAL_INGREDIENTS,
      products: INITIAL_PRODUCTS,
      subRecipes: INITIAL_SUB_RECIPES,
      markupConfig: DEFAULT_MARKUP_CONFIG,
      categories: DEFAULT_CATEGORIES,
    };

    stores = {};
    for (const store of INITIAL_STORES) {
      const rawStore: StoreData = {
        id: store.id,
        name: store.name,
        ingredients: JSON.parse(JSON.stringify(defaultData.ingredients)),
        products: JSON.parse(JSON.stringify(defaultData.products)),
        subRecipes: JSON.parse(JSON.stringify(defaultData.subRecipes)),
        markupConfig: JSON.parse(JSON.stringify(defaultData.markupConfig)),
        categories: JSON.parse(JSON.stringify(defaultData.categories)),
        catalogCleanedV2: true,
        packagingBaseMigratedV1: true,
        kitViagemDeliveryLinkedV1: false,
      };
      stores[store.id] = recalculateAllStoreData(rawStore);
    }
    setLocal(STORAGE_KEYS.STORES_DATA, stores);
  } else {
    // Ensure each store has default properties and automatically migrate/recalculate saved recipes
    for (const sId of Object.keys(stores)) {
      if (!stores[sId].markupConfig.cards) {
        stores[sId].markupConfig.cards = DEFAULT_MARKUP_CONFIG.cards;
      }
      if (!stores[sId].markupConfig.roundingRule) {
        stores[sId].markupConfig.roundingRule = DEFAULT_MARKUP_CONFIG.roundingRule;
      }
      if (!stores[sId].categories || stores[sId].categories.length === 0) {
        const catSet = new Set<string>(DEFAULT_CATEGORIES);
        for (const p of stores[sId].products) {
          if (p.classification) catSet.add(p.classification);
        }
        stores[sId].categories = Array.from(catSet);
      }
      stores[sId] = recalculateAllStoreData(stores[sId]);
    }
    setLocal(STORAGE_KEYS.STORES_DATA, stores);
  }

  const validStores = stores as Record<string, StoreData>;
  const activeStore = validStores[currentStoreId] || validStores[Object.keys(validStores)[0]];
  let users = getLocal<SystemUser[]>(STORAGE_KEYS.USERS, INITIAL_USERS);
  // Ensure default master and admin users exist and have correct roles
  if (!users || users.length === 0 || !users.some((u) => u.role === 'admin_master')) {
    users = INITIAL_USERS;
    setLocal(STORAGE_KEYS.USERS, users);
  }

  let currentUser: SystemUser | null = null;
  try {
    // Never auto-login from localStorage so opening the site always lands on the Login screen
    localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
    localStorage.removeItem(STORAGE_KEYS.REMEMBER_LOGIN);

    const sessionRaw = typeof sessionStorage !== 'undefined'
      ? sessionStorage.getItem(STORAGE_KEYS.CURRENT_USER)
      : null;
    if (sessionRaw) {
      currentUser = JSON.parse(sessionRaw);
    }
  } catch {
    currentUser = null;
  }

  if (currentUser) {
    const verified = users.find((u) => u.id === currentUser?.id || u.email.toLowerCase() === currentUser?.email.toLowerCase());
    if (verified) {
      currentUser = verified;
    } else {
      currentUser = null;
      try {
        localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
        localStorage.removeItem(STORAGE_KEYS.REMEMBER_LOGIN);
        if (typeof sessionStorage !== 'undefined') {
          sessionStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
        }
      } catch {
        // ignore storage errors
      }
    }
  }

  const auditLogs = getLocal<AuditLog[]>(STORAGE_KEYS.AUDIT_LOGS, INITIAL_AUDIT_LOGS);

  // Collect active store categories ensuring default coverage
  const activeCategories = activeStore.categories && activeStore.categories.length > 0
    ? activeStore.categories
    : DEFAULT_CATEGORIES;

  return {
    currentStoreId: activeStore.id,
    stores: validStores,
    ingredients: activeStore.ingredients,
    products: activeStore.products,
    subRecipes: activeStore.subRecipes,
    markupConfig: activeStore.markupConfig,
    categories: activeCategories,
    users,
    currentUser,
    auditLogs,
    isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
    isSyncing: false,
  };
}

export function saveStateToLocal(state: AppState) {
  // Sync active store projection back into stores dict
  const updatedStores = {
    ...state.stores,
    [state.currentStoreId]: {
      id: state.currentStoreId,
      name: state.stores[state.currentStoreId]?.name || state.currentStoreId,
      ingredients: state.ingredients,
      products: state.products,
      subRecipes: state.subRecipes,
      markupConfig: state.markupConfig,
      categories: state.categories,
      catalogCleanedV2: true,
      packagingBaseMigratedV1: true,
      kitViagemDeliveryLinkedV1: true,
    },
  };

  setLocal(STORAGE_KEYS.STORES_DATA, updatedStores);
  setLocal(STORAGE_KEYS.CURRENT_STORE_ID, state.currentStoreId);
  setLocal(STORAGE_KEYS.USERS, state.users);
  try {
    localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
    localStorage.removeItem(STORAGE_KEYS.REMEMBER_LOGIN);
    if (typeof sessionStorage !== 'undefined') {
      if (!state.currentUser) {
        sessionStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
      } else {
        sessionStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(state.currentUser));
      }
    }
  } catch {
    // ignore storage errors
  }
  setLocal(STORAGE_KEYS.AUDIT_LOGS, state.auditLogs);
  try {
    localStorage.setItem(STORAGE_KEYS.LAST_UPDATED_AT, new Date().toISOString());
  } catch {
    // ignore storage quota errors
  }
}

export function replicateStoreData(
  state: AppState,
  sourceStoreId: string,
  targetStoreIds: string | string[],
  modules: {
    products: boolean;
    ingredients: boolean;
    subRecipes: boolean;
    markupConfig: boolean;
    categories: boolean;
  }
): AppState {
  const sourceStore = state.stores[sourceStoreId];
  const targets = (Array.isArray(targetStoreIds) ? targetStoreIds : [targetStoreIds]).filter(
    (id) => id && id !== sourceStoreId && !!state.stores[id]
  );
  if (!sourceStore || targets.length === 0) return state;

  // Make sure source store data includes active state if source is currentStoreId
  const effectiveSource = sourceStoreId === state.currentStoreId
    ? {
        ...sourceStore,
        products: state.products,
        ingredients: state.ingredients,
        subRecipes: state.subRecipes,
        markupConfig: state.markupConfig,
        categories: state.categories,
      }
    : sourceStore;

  const updatedStores: Record<string, StoreData> = {
    ...state.stores,
    [sourceStoreId]: effectiveSource,
  };

  const targetNames: string[] = [];

  for (const tId of targets) {
    const targetStore = state.stores[tId];
    if (!targetStore) continue;
    targetNames.push(targetStore.name);

    const rawTarget: StoreData = {
      ...targetStore,
      products: modules.products ? JSON.parse(JSON.stringify(effectiveSource.products)) : targetStore.products,
      ingredients: modules.ingredients ? JSON.parse(JSON.stringify(effectiveSource.ingredients)) : targetStore.ingredients,
      subRecipes: modules.subRecipes ? JSON.parse(JSON.stringify(effectiveSource.subRecipes)) : targetStore.subRecipes,
      markupConfig: modules.markupConfig ? JSON.parse(JSON.stringify(effectiveSource.markupConfig)) : targetStore.markupConfig,
      categories: modules.categories ? JSON.parse(JSON.stringify(effectiveSource.categories || [])) : targetStore.categories,
    };

    updatedStores[tId] = recalculateAllStoreData(rawTarget);
  }

  const modulesList: string[] = [];
  if (modules.products) modulesList.push('Fichas Técnicas & Produtos');
  if (modules.ingredients) modulesList.push('Base de Insumos');
  if (modules.subRecipes) modulesList.push('Sub-receitas');
  if (modules.markupConfig) modulesList.push('Parâmetros de Markup');
  if (modules.categories) modulesList.push('Categorias');

  const auditEntry: AuditLog = {
    id: 'log_' + Date.now(),
    timestamp: new Date().toISOString(),
    userEmail: state.currentUser?.email || 'admin@crepelocks.com.br',
    action: 'REPLICAÇÃO_LOJA',
    entityType: 'Loja',
    entityName: `${effectiveSource.name} ➔ ${targetNames.join(', ')}`,
    details: `Dados replicados para ${targetNames.length} loja(s): ${modulesList.join(', ')}`,
  };

  const nextState: AppState = {
    ...state,
    stores: updatedStores,
    auditLogs: [auditEntry, ...state.auditLogs],
  };

  saveStateToLocal(nextState);
  return nextState;
}

export async function syncStateToFirebase(state: AppState): Promise<boolean> {
  try {
    const nowIso = new Date().toISOString();
    const updatedStores: Record<string, StoreData> = {
      ...state.stores,
      [state.currentStoreId]: {
        id: state.currentStoreId,
        name: state.stores[state.currentStoreId]?.name || state.currentStoreId,
        ingredients: state.ingredients,
        products: state.products,
        subRecipes: state.subRecipes,
        markupConfig: state.markupConfig,
        categories: state.categories,
        catalogCleanedV2: true,
        packagingBaseMigratedV1: true,
        kitViagemDeliveryLinkedV1: true,
      },
    };

    const backupDoc = doc(db, 'system_backups', 'latest_state');
    await setDoc(
      backupDoc,
      {
        updatedAt: nowIso,
        ingredientsCount: state.ingredients.length,
        productsCount: state.products.length,
        subRecipesCount: state.subRecipes.length,
        markupConfig: state.markupConfig,
        lastAuditId: state.auditLogs[0]?.id || '',
      },
      { merge: true }
    );

    // Save complete master store state for multi-device sync
    const masterDoc = doc(db, 'system_state', 'master_store_data');
    await setDoc(
      masterDoc,
      {
        updatedAt: nowIso,
        currentStoreId: state.currentStoreId,
        stores: updatedStores,
        users: state.users,
      },
      { merge: true }
    );

    try {
      localStorage.setItem(STORAGE_KEYS.LAST_UPDATED_AT, nowIso);
    } catch {
      // ignore storage quota errors
    }

    return true;
  } catch (error) {
    console.warn('Sync to Firebase Firestore deferred (offline or permission):', error);
    return false;
  }
}

export async function loadStateFromFirebase(): Promise<
  (Partial<AppState> & { updatedAt?: string }) | null
> {
  try {
    const masterDoc = doc(db, 'system_state', 'master_store_data');
    const snap = await getDocFromServer(masterDoc);
    if (snap.exists()) {
      const data = snap.data();
      if (data && data.stores && Object.keys(data.stores).length > 0) {
        // Recalculate every hydrated store so mirror ingredients & product costs stay aligned
        const hydratedStores: Record<string, StoreData> = {};
        for (const sId of Object.keys(data.stores)) {
          hydratedStores[sId] = recalculateAllStoreData(data.stores[sId]);
        }
        return {
          stores: hydratedStores,
          currentStoreId: data.currentStoreId || 'americas',
          users: data.users || undefined,
          updatedAt: data.updatedAt || undefined,
        };
      }
    }
    return null;
  } catch (error) {
    console.warn('Sync from Firebase Firestore deferred (offline or first run):', error);
    return null;
  }
}

export interface PricingRowMetrics {
  custoInsumos: number;
  custoKitViagem: number;
  custoTotalBase: number;
  markupAplicado: number;
  sugestaoPreco: number; // (custoInsumos + custoKitViagem) * markup
  cmvSugestao: number; // ((custoInsumos + custoKitViagem) / sugestaoPreco) * 100
  precoCheioTabela: number; // Preço arredondado antes do desconto manual
  descontoValor: number; // Valor em R$ do desconto do combo
  comboDiscountType: 'percent' | 'fixed';
  comboDiscountValue: number;
  tabelaPreco: number; // Preço final já com o desconto aplicado
  cmvTabela: number; // (custoTotalBase / tabelaPreco) * 100 (CMV real recalculado)
}

/**
 * Determina se um item da ficha técnica pertence ao canal informado.
 * Regra Express: se o produto ainda não possui itens exclusivos de 'express',
 * a Ficha Técnica Express espelha exatamente a Ficha Técnica Loja Padrão ('all' e 'loja').
 */
export function doesRecipeItemApplyToChannel(
  item: RecipeItem,
  channel: 'delivery' | 'store' | 'loja' | 'express',
  hasExplicitExpressItems: boolean
): boolean {
  const normChannel = channel === 'store' ? 'loja' : channel;
  const itemChan = item.channel || 'all';

  if (normChannel === 'express') {
    if (hasExplicitExpressItems) {
      return itemChan === 'express' || itemChan === 'all';
    }
    return itemChan === 'all' || itemChan === 'loja';
  }

  return itemChan === 'all' || itemChan === normChannel;
}

/**
 * Retorna os itens da ficha técnica aplicáveis a determinado canal.
 */
export function getProductItemsForChannel(
  product: Product,
  channel: 'delivery' | 'store' | 'loja' | 'express'
): RecipeItem[] {
  const hasExplicitExpress = product.items.some((it) => it.channel === 'express');
  return product.items.filter((it) =>
    doesRecipeItemApplyToChannel(it, channel, hasExplicitExpress)
  );
}

/**
 * Ao editar manualmente a Ficha Técnica Express pela primeira vez em um produto,
 * materializa cópias independentes ('express') a partir da Loja Padrão ('all' / 'loja'),
 * preservando intactas a Loja Padrão e o Delivery.
 */
export function materializeExpressRecipeItems(
  items: RecipeItem[],
  targetOriginalIdx?: number
): { items: RecipeItem[]; mappedIdx: number } {
  const hasExplicitExpress = items.some((it) => it.channel === 'express');
  if (hasExplicitExpress) {
    return { items, mappedIdx: targetOriginalIdx ?? -1 };
  }

  const nextItems: RecipeItem[] = [];
  let mappedIdx = -1;

  items.forEach((it, idx) => {
    const ch = it.channel || 'all';
    if (ch === 'all') {
      nextItems.push({ ...it, channel: 'loja' });
      nextItems.push({ ...it, channel: 'delivery' });
      const expressIdx = nextItems.length;
      nextItems.push({ ...it, channel: 'express' });
      if (idx === targetOriginalIdx) mappedIdx = expressIdx;
    } else if (ch === 'loja') {
      nextItems.push({ ...it, channel: 'loja' });
      const expressIdx = nextItems.length;
      nextItems.push({ ...it, channel: 'express' });
      if (idx === targetOriginalIdx) mappedIdx = expressIdx;
    } else {
      const keptIdx = nextItems.length;
      nextItems.push(it);
      if (idx === targetOriginalIdx) mappedIdx = keptIdx;
    }
  });

  return { items: nextItems, mappedIdx };
}

export function calculateProductPricing(
  product: Product,
  ingredients: Ingredient[],
  channel: 'delivery' | 'store' | 'loja' | 'express',
  markupConfig: MarkupConfig,
  globalMarkupOverride?: number,
  subRecipes?: SubRecipe[],
  allProducts?: Product[],
  visitedProductIds?: Set<string>
): PricingRowMetrics {
  const channelItems = getProductItemsForChannel(product, channel);
  const nextVisited = new Set(visitedProductIds || []);
  nextVisited.add(product.id);

  let custoInsumos = 0;
  let custoEmbalagem = 0;
  for (const item of channelItems) {
    const isProductItem = item.itemType === 'product' || !!item.productId;
    if (isProductItem && allProducts) {
      const childProd = findMatchingProduct(item, allProducts, nextVisited);
      if (childProd) {
        const qty = item.weight ?? 0;
        const childMetrics = calculateProductPricing(
          childProd,
          ingredients,
          channel,
          markupConfig,
          undefined,
          subRecipes,
          allProducts,
          nextVisited
        );
        custoInsumos += childMetrics.custoInsumos * qty;
        custoEmbalagem += childMetrics.custoKitViagem * qty;
        continue;
      }
    }

    const resolved = resolveRecipeItemUnitCost(
      item,
      ingredients,
      subRecipes,
      undefined,
      allProducts
        ? {
            products: allProducts,
            markupConfig,
            channel,
            visitedProductIds: nextVisited,
          }
        : undefined
    );

    if (!resolved.sub && !resolved.prod && isPackagingIngredient(resolved.ing, item.ingredientName)) {
      custoEmbalagem += resolved.calculatedCost;
    } else {
      custoInsumos += resolved.calculatedCost;
    }
  }

  // Embalagens / Kit Viagem agora são puxados exclusivamente dos itens da Base de Custos na ficha técnica
  const custoKitViagem = custoEmbalagem;
  const custoTotalBase = custoInsumos + custoKitViagem;

  // Markup rules:
  // If globalMarkupOverride is passed (> 0), use that single override;
  // Otherwise ALWAYS follow the active channel markup configured in the Markup tab!
  const channelMarkup =
    channel === 'delivery' ? markupConfig.delivery.markup : markupConfig.store.markup;

  const markupAplicado =
    globalMarkupOverride && globalMarkupOverride > 0
      ? globalMarkupOverride
      : channelMarkup;

  // Formula: sugestao de preco = (custo de insumo + custo kit viagem) * Markup
  const sugestaoPreco = custoTotalBase * markupAplicado;

  // Formula: CMV Sugestao = ((custo insumo + custo kit viagem) / Sugestao de preco) * 100
  const cmvSugestao = sugestaoPreco > 0 ? (custoTotalBase / sugestaoPreco) * 100 : 0;

  // Preço Cheio Tabela: Calculates automatically by rounding sugestaoPreco according to rule
  let precoCheioTabela: number;
  if (markupConfig.roundingRule === 'half') {
    // Round to next 0.50 (e.g. 41.82 -> 42.00)
    precoCheioTabela = Math.ceil(sugestaoPreco * 2) / 2;
  } else if (markupConfig.roundingRule === 'exact') {
    precoCheioTabela = Number(sugestaoPreco.toFixed(2));
  } else {
    // Round to next integer (e.g. 41.82 -> 42.00)
    precoCheioTabela = Math.ceil(sugestaoPreco);
  }

  // Desconto manual de combo sobre o preço de venda (% ou R$) com recálculo real do CMV
  const comboDiscountType: 'percent' | 'fixed' =
    product.comboDiscountType === 'fixed' ? 'fixed' : 'percent';
  const comboDiscountValue = Math.max(0, Number(product.comboDiscountValue || 0));

  let descontoValor = 0;
  if (comboDiscountValue > 0 && precoCheioTabela > 0) {
    if (comboDiscountType === 'percent') {
      const clampedPct = Math.min(100, comboDiscountValue);
      descontoValor = Number((precoCheioTabela * (clampedPct / 100)).toFixed(2));
    } else {
      descontoValor = Number(Math.min(precoCheioTabela, comboDiscountValue).toFixed(2));
    }
  }

  const tabelaPreco = Number(Math.max(0, precoCheioTabela - descontoValor).toFixed(2));

  // Formula: CMV Tabela = (custoTotalBase / Tabela Preco final pós-desconto) * 100
  const cmvTabela = tabelaPreco > 0 ? (custoTotalBase / tabelaPreco) * 100 : 0;

  return {
    custoInsumos: Number(custoInsumos.toFixed(2)),
    custoKitViagem: Number(custoKitViagem.toFixed(2)),
    custoTotalBase: Number(custoTotalBase.toFixed(2)),
    markupAplicado: Number(markupAplicado.toFixed(2)),
    sugestaoPreco: Number(sugestaoPreco.toFixed(2)),
    cmvSugestao: Number(cmvSugestao.toFixed(1)),
    precoCheioTabela: Number(precoCheioTabela.toFixed(2)),
    descontoValor: Number(descontoValor.toFixed(2)),
    comboDiscountType,
    comboDiscountValue: Number(comboDiscountValue.toFixed(2)),
    tabelaPreco,
    cmvTabela: Number(cmvTabela.toFixed(1)),
  };
}
