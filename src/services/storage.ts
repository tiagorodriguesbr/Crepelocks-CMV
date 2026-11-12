import {
  Ingredient,
  Product,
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
  'Crepe Mega',
  'Crepe Midi',
  'Crepe Mega Doce',
  'Crepe Midi Doce',
  'Sobremesas',
  'Panquecas',
  'Saladas mega',
  'Saladas midi',
  'Wraps',
  'Tapiocas',
  'Classicos Mega em Dobro',
  'Classicos midi em Dobro',
  'Combos com Sobremesa',
  'Combos com Salada',
  'Bebidas',
];

export interface StoreData {
  id: string;
  name: string;
  ingredients: Ingredient[];
  products: Product[];
  subRecipes: SubRecipe[];
  markupConfig: MarkupConfig;
  categories?: string[];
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
  AUDIT_LOGS: 'crepelocks_audit_logs_v5',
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
 * Automatically recalculates every item's cost in a product based on the unit cost from ingredients or subRecipes.
 * Formula: item.cost = unitCost * weight * (1 + lossFactor)
 */
export function recalculateProductItemsCost(
  product: Product,
  ingredients: Ingredient[],
  subRecipes?: SubRecipe[]
): Product {
  const ingMapById = new Map(ingredients.map((i) => [i.id, i]));
  const ingMapByName = new Map(ingredients.map((i) => [i.name.toLowerCase().trim(), i]));
  const subRecipeMapById = subRecipes
    ? new Map(subRecipes.map((s) => [s.id, s]))
    : null;
  const subRecipeMapByName = subRecipes
    ? new Map(subRecipes.map((s) => [s.name.toLowerCase().trim(), s]))
    : null;

  const nextItems = product.items.map((item) => {
    const rawName = item.ingredientName?.trim() || '';
    const normName = rawName.toLowerCase();

    // 1. Match ingredient by id or name
    let ing = item.ingredientId ? ingMapById.get(item.ingredientId) : undefined;
    if (!ing && normName) {
      ing = ingMapByName.get(normName);
    }
    if (!ing && normName) {
      ing = ingredients.find((i) => {
        const iname = i.name.toLowerCase().trim();
        return iname === normName || iname.includes(normName) || normName.includes(iname);
      });
    }

    // 2. Match sub-recipe by id or name
    let sub: SubRecipe | undefined;
    if (!ing && subRecipes && subRecipes.length > 0) {
      if (item.ingredientId && subRecipeMapById) {
        sub = subRecipeMapById.get(item.ingredientId);
      }
      if (!sub && normName && subRecipeMapByName) {
        sub = subRecipeMapByName.get(normName);
      }
      if (!sub && normName) {
        sub = subRecipes.find((s) => {
          const sname = s.name.toLowerCase().trim();
          return sname === normName || sname.includes(normName) || normName.includes(sname);
        });
      }
    }

    let unitCost = 0;
    let lossMultiplier = 1;
    let matchedId = item.ingredientId;
    let unit = item.unit || 'g';

    if (ing) {
      unitCost = ing.cost;
      lossMultiplier = 1 + (ing.lossFactor || 0);
      matchedId = ing.id;
      unit = ing.unit;
    } else if (sub) {
      unitCost = sub.costPerUnit;
      matchedId = sub.id;
      unit = sub.unit;
    } else if (item.weight && item.weight > 0 && item.cost && item.cost > 0) {
      unitCost = item.cost / item.weight;
    }

    const calculatedCost = Number((unitCost * (item.weight || 0) * lossMultiplier).toFixed(2));

    return {
      ...item,
      ingredientId: matchedId || item.ingredientId,
      unit,
      cost: calculatedCost,
    };
  });

  return {
    ...product,
    items: nextItems,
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
      const storeIngredients = JSON.parse(JSON.stringify(defaultData.ingredients));
      const storeSubRecipes = JSON.parse(JSON.stringify(defaultData.subRecipes));
      const rawProducts = JSON.parse(JSON.stringify(defaultData.products)) as Product[];
      const computedProducts = rawProducts.map((p) =>
        recalculateProductItemsCost(p, storeIngredients, storeSubRecipes)
      );

      stores[store.id] = {
        id: store.id,
        name: store.name,
        ingredients: storeIngredients,
        products: computedProducts,
        subRecipes: storeSubRecipes,
        markupConfig: JSON.parse(JSON.stringify(defaultData.markupConfig)),
        categories: JSON.parse(JSON.stringify(defaultData.categories)),
      };
    }
    setLocal(STORAGE_KEYS.STORES_DATA, stores);
  } else {
    // Ensure each store has default properties (e.g. cards, roundingRule, categories)
    for (const sId of Object.keys(stores)) {
      if (!stores[sId].markupConfig.cards) {
        stores[sId].markupConfig.cards = DEFAULT_MARKUP_CONFIG.cards;
      }
      if (!stores[sId].markupConfig.roundingRule) {
        stores[sId].markupConfig.roundingRule = DEFAULT_MARKUP_CONFIG.roundingRule;
      }
      if (!stores[sId].categories || stores[sId].categories.length === 0) {
        // Collect existing classifications and categories from products
        const catSet = new Set<string>(DEFAULT_CATEGORIES);
        for (const p of stores[sId].products) {
          if (p.classification) catSet.add(p.classification);
          if (p.category) catSet.add(p.category);
        }
        stores[sId].categories = Array.from(catSet);
      }
      // Guarantee each store's products have their item costs automatically computed
      const currentStore = stores[sId];
      currentStore.products = currentStore.products.map((p) =>
        recalculateProductItemsCost(p, currentStore.ingredients, currentStore.subRecipes)
      );
    }
  }

  const validStores = stores as Record<string, StoreData>;
  const activeStore = validStores[currentStoreId] || validStores[Object.keys(validStores)[0]];
  let users = getLocal<SystemUser[]>(STORAGE_KEYS.USERS, INITIAL_USERS);
  // Ensure default master and admin users exist and have correct roles
  if (!users || users.length === 0 || !users.some((u) => u.role === 'admin_master')) {
    users = INITIAL_USERS;
    setLocal(STORAGE_KEYS.USERS, users);
  }

  let currentUser = getLocal<SystemUser | null>(STORAGE_KEYS.CURRENT_USER, null);
  if (currentUser) {
    const verified = users.find((u) => u.id === currentUser?.id || u.email.toLowerCase() === currentUser?.email.toLowerCase());
    if (verified) {
      currentUser = verified;
    } else {
      currentUser = null;
      setLocal(STORAGE_KEYS.CURRENT_USER, null);
    }
  }

  const auditLogs = getLocal<AuditLog[]>(STORAGE_KEYS.AUDIT_LOGS, INITIAL_AUDIT_LOGS);

  // Collect active store categories ensuring default coverage
  const activeCategories = activeStore.categories && activeStore.categories.length > 0
    ? activeStore.categories
    : DEFAULT_CATEGORIES;

  return {
    currentStoreId: activeStore.id,
    stores,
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
    },
  };

  setLocal(STORAGE_KEYS.STORES_DATA, updatedStores);
  setLocal(STORAGE_KEYS.CURRENT_STORE_ID, state.currentStoreId);
  setLocal(STORAGE_KEYS.USERS, state.users);
  setLocal(STORAGE_KEYS.CURRENT_USER, state.currentUser);
  setLocal(STORAGE_KEYS.AUDIT_LOGS, state.auditLogs);
}

export function replicateStoreData(
  state: AppState,
  sourceStoreId: string,
  targetStoreId: string,
  modules: {
    products: boolean;
    ingredients: boolean;
    subRecipes: boolean;
    markupConfig: boolean;
    categories: boolean;
  }
): AppState {
  const sourceStore = state.stores[sourceStoreId];
  const targetStore = state.stores[targetStoreId];
  if (!sourceStore || !targetStore) return state;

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

  const updatedTargetStore: StoreData = {
    ...targetStore,
    products: modules.products ? JSON.parse(JSON.stringify(effectiveSource.products)) : targetStore.products,
    ingredients: modules.ingredients ? JSON.parse(JSON.stringify(effectiveSource.ingredients)) : targetStore.ingredients,
    subRecipes: modules.subRecipes ? JSON.parse(JSON.stringify(effectiveSource.subRecipes)) : targetStore.subRecipes,
    markupConfig: modules.markupConfig ? JSON.parse(JSON.stringify(effectiveSource.markupConfig)) : targetStore.markupConfig,
    categories: modules.categories ? JSON.parse(JSON.stringify(effectiveSource.categories || [])) : targetStore.categories,
  };

  const updatedStores = {
    ...state.stores,
    [targetStoreId]: updatedTargetStore,
  };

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
    entityName: `${effectiveSource.name} ➔ ${targetStore.name}`,
    details: `Dados replicados: ${modulesList.join(', ')}`,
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
    const backupDoc = doc(db, 'system_backups', 'latest_state');
    await setDoc(
      backupDoc,
      {
        updatedAt: new Date().toISOString(),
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
        updatedAt: new Date().toISOString(),
        currentStoreId: state.currentStoreId,
        stores: state.stores,
        users: state.users,
      },
      { merge: true }
    );

    return true;
  } catch (error) {
    console.warn('Sync to Firebase Firestore deferred (offline or permission):', error);
    return false;
  }
}

export async function loadStateFromFirebase(): Promise<Partial<AppState> | null> {
  try {
    const masterDoc = doc(db, 'system_state', 'master_store_data');
    const snap = await getDocFromServer(masterDoc);
    if (snap.exists()) {
      const data = snap.data();
      if (data && data.stores && Object.keys(data.stores).length > 0) {
        return {
          stores: data.stores,
          currentStoreId: data.currentStoreId || 'americas',
          users: data.users || undefined,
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
  tabelaPreco: number; // preco arredondado ou editado
  cmvTabela: number; // ((custoInsumos + custoKitViagem) / tabelaPreco) * 100
}

export function calculateProductPricing(
  product: Product,
  ingredients: Ingredient[],
  channel: 'delivery' | 'store' | 'loja' | 'express',
  markupConfig: MarkupConfig,
  globalMarkupOverride?: number,
  subRecipes?: SubRecipe[]
): PricingRowMetrics {
  // Normalize target channel: 'store' and 'loja' are equivalent (Loja Padrão)
  const normChannel = channel === 'store' ? 'loja' : channel;

  // Build lookup maps by ID and normalized Name
  const ingMapById = new Map(ingredients.map((i) => [i.id, i]));
  const ingMapByName = new Map(ingredients.map((i) => [i.name.toLowerCase().trim(), i]));
  const subRecipeMap = subRecipes
    ? new Map(subRecipes.map((s) => [s.name.toLowerCase().trim(), s]))
    : null;

  let custoInsumos = 0;
  for (const item of product.items) {
    // Channel / Ficha scoping:
    // If item.channel is defined and not 'all', verify if it applies to this channel
    if (item.channel && item.channel !== 'all') {
      if (item.channel !== normChannel) {
        continue; // Skip items specific to other fichas/channels
      }
    }

    let ing = item.ingredientId ? ingMapById.get(item.ingredientId) : undefined;
    if (!ing) {
      ing = ingMapByName.get(item.ingredientName.toLowerCase().trim());
    }

    if (ing) {
      const unitCost = ing.cost;
      const weight = item.weight || 1;
      const lossMultiplier = 1 + (ing.lossFactor || 0);
      custoInsumos += unitCost * weight * lossMultiplier;
    } else if (subRecipeMap && subRecipeMap.has(item.ingredientName.toLowerCase().trim())) {
      const sub = subRecipeMap.get(item.ingredientName.toLowerCase().trim())!;
      const unitCost = sub.costPerUnit;
      const weight = item.weight || 1;
      custoInsumos += unitCost * weight;
    } else {
      custoInsumos += item.cost || 0;
    }
  }

  // Kit viagem ou embalagem salao
  const custoKitViagem =
    channel === 'delivery' ? markupConfig.kitViagemCost : markupConfig.embalagemLojaCost;
  const custoTotalBase = custoInsumos + custoKitViagem;

  // Markup rules:
  // If globalMarkupOverride is passed (> 0), use that single markup for all products!
  // Else if product.targetMarkup > 1, use it. Otherwise use channel calculated markup.
  const channelMarkup =
    channel === 'delivery' ? markupConfig.delivery.markup : markupConfig.store.markup;

  const markupAplicado =
    globalMarkupOverride && globalMarkupOverride > 0
      ? globalMarkupOverride
      : product.targetMarkup && product.targetMarkup > 1
      ? product.targetMarkup
      : channelMarkup;

  // Formula: sugestao de preco = (custo de insumo + custo kit viagem) * Markup
  const sugestaoPreco = custoTotalBase * markupAplicado;

  // Formula: CMV Sugestao = ((custo insumo + custo kit viagem) / Sugestao de preco) * 100
  const cmvSugestao = sugestaoPreco > 0 ? (custoTotalBase / sugestaoPreco) * 100 : 0;

  // Tabela Preco: Calculates automatically by rounding sugestaoPreco upwards as requested by the user
  let tabelaPreco: number;
  if (markupConfig.roundingRule === 'half') {
    // Round to next 0.50 (e.g. 41.82 -> 42.00)
    tabelaPreco = Math.ceil(sugestaoPreco * 2) / 2;
  } else if (markupConfig.roundingRule === 'exact') {
    tabelaPreco = Number(sugestaoPreco.toFixed(2));
  } else {
    // Round to next integer (e.g. 41.82 -> 42.00)
    tabelaPreco = Math.ceil(sugestaoPreco);
  }

  // Formula: CMV Tabela = ((custo insumo + custo kit viagem) / Tabela Preco) * 100
  const cmvTabela = tabelaPreco > 0 ? (custoTotalBase / tabelaPreco) * 100 : 0;

  return {
    custoInsumos: Number(custoInsumos.toFixed(2)),
    custoKitViagem: Number(custoKitViagem.toFixed(2)),
    custoTotalBase: Number(custoTotalBase.toFixed(2)),
    markupAplicado: Number(markupAplicado.toFixed(2)),
    sugestaoPreco: Number(sugestaoPreco.toFixed(2)),
    cmvSugestao: Number(cmvSugestao.toFixed(1)),
    tabelaPreco: Number(tabelaPreco.toFixed(2)),
    cmvTabela: Number(cmvTabela.toFixed(1)),
  };
}
