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
import { doc, setDoc } from 'firebase/firestore';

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

export interface StoreData {
  id: string;
  name: string;
  ingredients: Ingredient[];
  products: Product[];
  subRecipes: SubRecipe[];
  markupConfig: MarkupConfig;
}

export const INITIAL_STORES: { id: string; name: string }[] = [
  { id: 'americas', name: 'Américas' },
  { id: 'barra_shopping', name: 'Barra Shopping' },
  { id: 'botafogo', name: 'Botafogo' },
  { id: 'boulevard', name: 'Boulevard' },
  { id: 'urca', name: 'Urca' },
];

const STORAGE_KEYS = {
  STORES_DATA: 'crepelocks_stores_data_v4',
  CURRENT_STORE_ID: 'crepelocks_current_store_id_v4',
  USERS: 'crepelocks_users_v4',
  CURRENT_USER: 'crepelocks_current_user_v4',
  AUDIT_LOGS: 'crepelocks_audit_logs_v4',
};

export interface AppState {
  currentStoreId: string;
  stores: Record<string, StoreData>;
  // Active store projections
  ingredients: Ingredient[];
  products: Product[];
  subRecipes: SubRecipe[];
  markupConfig: MarkupConfig;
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
    };

    stores = {};
    for (const store of INITIAL_STORES) {
      stores[store.id] = {
        id: store.id,
        name: store.name,
        ingredients: JSON.parse(JSON.stringify(defaultData.ingredients)),
        products: JSON.parse(JSON.stringify(defaultData.products)),
        subRecipes: JSON.parse(JSON.stringify(defaultData.subRecipes)),
        markupConfig: JSON.parse(JSON.stringify(defaultData.markupConfig)),
      };
    }
    setLocal(STORAGE_KEYS.STORES_DATA, stores);
  } else {
    // Ensure each store has default properties (e.g. cards, roundingRule)
    for (const sId of Object.keys(stores)) {
      if (!stores[sId].markupConfig.cards) {
        stores[sId].markupConfig.cards = DEFAULT_MARKUP_CONFIG.cards;
      }
      if (!stores[sId].markupConfig.roundingRule) {
        stores[sId].markupConfig.roundingRule = DEFAULT_MARKUP_CONFIG.roundingRule;
      }
    }
  }

  const activeStore = stores[currentStoreId] || stores[Object.keys(stores)[0]];
  const users = getLocal<SystemUser[]>(STORAGE_KEYS.USERS, INITIAL_USERS);
  const currentUser = getLocal<SystemUser | null>(STORAGE_KEYS.CURRENT_USER, INITIAL_USERS[0]);
  const auditLogs = getLocal<AuditLog[]>(STORAGE_KEYS.AUDIT_LOGS, INITIAL_AUDIT_LOGS);

  return {
    currentStoreId: activeStore.id,
    stores,
    ingredients: activeStore.ingredients,
    products: activeStore.products,
    subRecipes: activeStore.subRecipes,
    markupConfig: activeStore.markupConfig,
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
    },
  };

  setLocal(STORAGE_KEYS.STORES_DATA, updatedStores);
  setLocal(STORAGE_KEYS.CURRENT_STORE_ID, state.currentStoreId);
  setLocal(STORAGE_KEYS.USERS, state.users);
  setLocal(STORAGE_KEYS.CURRENT_USER, state.currentUser);
  setLocal(STORAGE_KEYS.AUDIT_LOGS, state.auditLogs);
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
    return true;
  } catch (error) {
    console.warn('Sync to Firebase Firestore deferred (offline or permission):', error);
    return false;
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
