import React, { useState, useEffect, useRef } from 'react';
import {
  AppState,
  loadInitialState,
  saveStateToLocal,
  syncStateToFirebase,
  loadStateFromFirebase,
  recalculateSubRecipeTotals,
  cascadeIngredientUpdateToSubRecipes,
  syncMirrorIngredientsWithSubRecipes,
  recalculateAllStoreData,
  propagateSubRecipeDependencies,
  propagateProductDependencies,
  replicateStoreData,
  MarkupConfig,
  STORAGE_KEYS,
} from './services/storage';
import {
  Product,
  Ingredient,
  SystemUser,
  AuditLog,
  SubRecipe,
} from './data/initialData';
import { exportToExcel, exportToPDF } from './services/exportService';
import { Sidebar } from './components/Sidebar';
import { PricingView } from './components/PricingView';
import { MarkupView } from './components/MarkupView';
import { RecipesView } from './components/RecipesView';
import { SubRecipesView } from './components/SubRecipesView';
import { IngredientsView } from './components/IngredientsView';
import { UsersAndAuditView } from './components/UsersAndAuditView';
import { ImportModal } from './components/ImportModal';
import { TwoFactorModal } from './components/TwoFactorModal';
import { CategoryManagerModal } from './components/CategoryManagerModal';
import { StoreReplicationModal } from './components/StoreReplicationModal';
import { LoginScreen } from './components/LoginScreen';
import { ConfirmModal } from './components/ConfirmModal';
import { CheckCircle, AlertCircle, Copy, Tag } from 'lucide-react';

export default function App() {
  const [appState, setAppState] = useState<AppState>(loadInitialState);
  // Default tab starts directly on 'pricing' as requested
  const [currentTab, setCurrentTab] = useState<string>('pricing');
  const [isDarkMode, setIsDarkMode] = useState<boolean>(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState<boolean>(false);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState<boolean>(false);
  const [isReplicationModalOpen, setIsReplicationModalOpen] = useState<boolean>(false);
  const [isLogoutConfirmOpen, setIsLogoutConfirmOpen] = useState<boolean>(false);
  const [notification, setNotification] = useState<{
    msg: string;
    type: 'success' | 'error' | 'info';
  } | null>(null);

  // 2FA Security Interception
  const [pending2FA, setPending2FA] = useState<{
    actionTitle: string;
    execute: () => void;
  } | null>(null);

  const syncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Theme & Network Listeners
  useEffect(() => {
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      setIsDarkMode(true);
      document.documentElement.classList.add('dark');
    }

    const handleOnline = () => setAppState((s) => ({ ...s, isOnline: true }));
    const handleOffline = () => setAppState((s) => ({ ...s, isOnline: false }));
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Hydrate remote state from Firestore with timestamp comparison across domains
    let isMounted = true;
    loadStateFromFirebase().then((remote) => {
      if (!isMounted) return;
      const localUpdatedStr = localStorage.getItem(STORAGE_KEYS.LAST_UPDATED_AT);
      const localTs = localUpdatedStr ? Date.parse(localUpdatedStr) : 0;
      const remoteTs = remote?.updatedAt ? Date.parse(remote.updatedAt) : 0;

      if (remote && remote.stores) {
        if (!localUpdatedStr || isNaN(localTs) || (remoteTs && remoteTs >= localTs)) {
          updateStateAndPersist(
            (prev) => {
              const activeStore =
                remote.stores![prev.currentStoreId] ||
                remote.stores![Object.keys(remote.stores!)[0]];
              if (!activeStore) return prev;
              return {
                ...prev,
                stores: remote.stores!,
                currentStoreId: activeStore.id,
                ingredients: activeStore.ingredients,
                products: activeStore.products,
                subRecipes: activeStore.subRecipes,
                markupConfig: activeStore.markupConfig,
                categories:
                  activeStore.categories && activeStore.categories.length > 0
                    ? activeStore.categories
                    : prev.categories,
                users:
                  remote.users && remote.users.length > 0
                    ? remote.users
                    : prev.users,
              };
            },
            { skipRemoteSync: true }
          );
          if (remote.updatedAt) {
            try {
              localStorage.setItem(STORAGE_KEYS.LAST_UPDATED_AT, remote.updatedAt);
            } catch {
              // ignore quota errors
            }
          }
        } else if (typeof navigator === 'undefined' || navigator.onLine) {
          // Local edits are fresher than Firestore: push local state up
          setAppState((curr) => {
            syncStateToFirebase(curr);
            return curr;
          });
        }
      }
    });

    return () => {
      isMounted = false;
      if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const handleToggleTheme = (dark: boolean) => {
    setIsDarkMode(dark);
    if (dark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  };

  const showToast = (msg: string, type: 'success' | 'error' | 'info' = 'success') => {
    setNotification({ msg, type });
    setTimeout(() => setNotification(null), 4000);
  };

  const with2FA = (title: string, action: () => void) => {
    if (appState.currentUser?.twoFactorEnabled) {
      setPending2FA({ actionTitle: title, execute: action });
    } else {
      action();
    }
  };

  const updateStateAndPersist = (
    updater: (prev: AppState) => AppState,
    options?: { skipRemoteSync?: boolean }
  ) => {
    setAppState((prev) => {
      const next = updater(prev);
      saveStateToLocal(next);
      if (
        !options?.skipRemoteSync &&
        (typeof navigator === 'undefined' || navigator.onLine)
      ) {
        if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
        syncTimerRef.current = setTimeout(() => {
          syncStateToFirebase(next);
        }, 1200);
      }
      return next;
    });
  };

  const addAuditEntry = (
    action: AuditLog['action'],
    entityType: AuditLog['entityType'],
    entityName: string,
    details: string
  ) => {
    const newLog: AuditLog = {
      id: `log_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      timestamp: new Date().toISOString(),
      userEmail: appState.currentUser?.email || 'admin@admin.com',
      action,
      entityType,
      entityName,
      details,
    };
    updateStateAndPersist((s) => ({
      ...s,
      auditLogs: [newLog, ...s.auditLogs],
    }));
  };

  // Sync to Firebase Cloud
  const handleSync = async () => {
    setAppState((s) => ({ ...s, isSyncing: true }));
    const success = await syncStateToFirebase(appState);
    setAppState((s) => ({ ...s, isSyncing: false }));
    if (success) {
      showToast('Dados sincronizados com o Firebase Firestore com sucesso!');
    } else {
      showToast('Sincronização persistida localmente (modo offline).', 'info');
    }
  };

  // Store Switcher & Replication
  const handleSelectStore = (storeId: string) => {
    updateStateAndPersist((s) => {
      // First save current store's active items
      const updatedStores = {
        ...s.stores,
        [s.currentStoreId]: {
          id: s.currentStoreId,
          name: s.stores[s.currentStoreId]?.name || s.currentStoreId,
          ingredients: s.ingredients,
          products: s.products,
          subRecipes: s.subRecipes,
          markupConfig: s.markupConfig,
          categories: s.categories,
          catalogCleanedV2: true,
          packagingBaseMigratedV1: true,
          kitViagemDeliveryLinkedV1: true,
        },
      };

      const target = updatedStores[storeId] || updatedStores[Object.keys(updatedStores)[0]];
      return {
        ...s,
        currentStoreId: target.id,
        stores: updatedStores,
        ingredients: target.ingredients,
        products: target.products,
        subRecipes: target.subRecipes,
        markupConfig: target.markupConfig,
        categories: target.categories || s.categories,
      };
    });
    showToast(`Loja ativa alterada para "${appState.stores[storeId]?.name || storeId}".`);
  };

  const handleAddStore = (storeName: string) => {
    const newStoreId = `store_${Date.now()}`;
    updateStateAndPersist((s) => {
      // Replicate everything from active store
      const replicatedStore = {
        id: newStoreId,
        name: storeName,
        ingredients: JSON.parse(JSON.stringify(s.ingredients)),
        products: JSON.parse(JSON.stringify(s.products)),
        subRecipes: JSON.parse(JSON.stringify(s.subRecipes)),
        markupConfig: JSON.parse(JSON.stringify(s.markupConfig)),
        categories: JSON.parse(JSON.stringify(s.categories)),
        catalogCleanedV2: true,
        packagingBaseMigratedV1: true,
        kitViagemDeliveryLinkedV1: true,
      };

      const updatedStores = {
        ...s.stores,
        [s.currentStoreId]: {
          id: s.currentStoreId,
          name: s.stores[s.currentStoreId]?.name || s.currentStoreId,
          ingredients: s.ingredients,
          products: s.products,
          subRecipes: s.subRecipes,
          markupConfig: s.markupConfig,
          categories: s.categories,
          catalogCleanedV2: true,
          packagingBaseMigratedV1: true,
          kitViagemDeliveryLinkedV1: true,
        },
        [newStoreId]: replicatedStore,
      };

      return {
        ...s,
        currentStoreId: newStoreId,
        stores: updatedStores,
        ingredients: replicatedStore.ingredients,
        products: replicatedStore.products,
        subRecipes: replicatedStore.subRecipes,
        markupConfig: replicatedStore.markupConfig,
        categories: replicatedStore.categories,
      };
    });
    addAuditEntry('LOJA_CRIADA' as any, 'Loja' as any, storeName, 'Nova loja criada com replicação completa de dados');
    showToast(`Loja "${storeName}" criada e replicada com sucesso!`);
  };

  const handleReplicateStore = (
    targetStoreIds: string[],
    modules: {
      products: boolean;
      ingredients: boolean;
      subRecipes: boolean;
      markupConfig: boolean;
      categories: boolean;
    }
  ) => {
    const validIds = targetStoreIds.filter(
      (id) => id !== appState.currentStoreId && !!appState.stores[id]
    );
    if (validIds.length === 0) return;

    const targetNames = validIds.map((id) => appState.stores[id]?.name || id).join(', ');
    with2FA(`Replicar dados para ${targetNames}`, () => {
      updateStateAndPersist((s) =>
        replicateStoreData(s, s.currentStoreId, validIds, modules)
      );
      showToast(
        validIds.length === 1
          ? `Dados replicados com sucesso para ${targetNames}!`
          : `Dados replicados com sucesso para ${validIds.length} lojas (${targetNames})!`
      );
    });
  };

  // Category Management Handlers
  const handleAddCategory = (categoryName: string) => {
    with2FA(`Cadastrar nova categoria "${categoryName}"`, () => {
      updateStateAndPersist((s) => ({
        ...s,
        categories: [...s.categories, categoryName],
      }));
      addAuditEntry('FICHA_CRIADA' as any, 'Categoria' as any, categoryName, 'Nova categoria cadastrada');
      showToast(`Categoria "${categoryName}" cadastrada com sucesso!`);
    });
  };

  const handleRenameCategory = (oldName: string, newName: string) => {
    with2FA(`Renomear categoria "${oldName}" para "${newName}"`, () => {
      updateStateAndPersist((s) => ({
        ...s,
        categories: s.categories.map((c) => (c === oldName ? newName : c)),
        products: s.products.map((p) => ({
          ...p,
          classification: p.classification === oldName ? newName : p.classification,
          category: p.category === oldName ? newName : p.category,
        })),
      }));
      addAuditEntry(
        'FICHA_EDITADA' as any,
        'Categoria' as any,
        `${oldName} ➔ ${newName}`,
        'Categoria renomeada em produtos e filtros'
      );
      showToast(`Categoria renomeada para "${newName}" com sucesso!`);
    });
  };

  const handleDeleteCategory = (categoryName: string) => {
    with2FA(`Excluir categoria "${categoryName}"`, () => {
      updateStateAndPersist((s) => ({
        ...s,
        categories: s.categories.filter((c) => c !== categoryName),
      }));
      addAuditEntry('FICHA_EDITADA' as any, 'Categoria' as any, categoryName, 'Categoria removida');
      showToast(`Categoria "${categoryName}" removida.`);
    });
  };

  // Authentication handlers (Login / Logout)
  const handleLogin = (user: SystemUser, remember: boolean) => {
    // If the user has assigned store access (Franqueado), automatically switch to that store
    if (user.storeAccess && user.storeAccess !== 'all') {
      const allowedId = user.storeAccess;
      if (appState.stores[allowedId]) {
        handleSelectStore(allowedId);
      }
    }

    // If non-master user was on 'users' tab, reset to 'pricing'
    if (user.role !== 'admin_master' && currentTab === 'users') {
      setCurrentTab('pricing');
    }

    try {
      localStorage.removeItem(STORAGE_KEYS.REMEMBER_LOGIN);
      localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(user));
      }
      if (remember) {
        localStorage.setItem(STORAGE_KEYS.REMEMBERED_EMAIL, user.email);
      } else {
        localStorage.removeItem(STORAGE_KEYS.REMEMBERED_EMAIL);
      }
    } catch (e) {
      console.error(e);
    }

    updateStateAndPersist((s) => ({
      ...s,
      currentUser: user,
    }));

    addAuditEntry(
      'LOGIN' as any,
      'Usuário' as any,
      user.name,
      `Login efetuado com sucesso como ${user.role} (${user.email})`
    );
    showToast(`Bem-vindo de volta, ${user.name}!`);
  };

  const handleLogout = () => {
    try {
      localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
      localStorage.removeItem(STORAGE_KEYS.REMEMBER_LOGIN);
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
      }
    } catch (e) {
      console.error(e);
    }
    updateStateAndPersist((s) => ({
      ...s,
      currentUser: null,
    }));
    setCurrentTab('pricing');
    showToast('Sessão encerrada com sucesso.');
  };

  // Pricing updates
  const handleUpdateProductPrice = (
    productId: string,
    storePrice: number,
    ifoodPrice: number,
    targetMarkup?: number
  ) => {
    const target = appState.products.find((p) => p.id === productId);
    with2FA(`Alterar preço do item "${target?.name || productId}"`, () => {
      updateStateAndPersist((s) => ({
        ...s,
        products: s.products.map((p) =>
          p.id === productId
            ? { ...p, storePrice, ifoodPrice, ...(targetMarkup ? { targetMarkup } : {}) }
            : p
        ),
      }));
      addAuditEntry(
        'PRECO_ALTERADO',
        'Produto',
        target?.name || productId,
        `Loja: R$ ${storePrice.toFixed(2)} | iFood: R$ ${ifoodPrice.toFixed(2)}`
      );
      showToast(`Preço de "${target?.name}" atualizado.`);
    });
  };

  // Markup Config updates (aplica imediatamente em tempo real sem travar digitação)
  const handleUpdateMarkupConfig = (newConfig: MarkupConfig) => {
    updateStateAndPersist((s) => ({
      ...s,
      markupConfig: newConfig,
      products: propagateProductDependencies(
        s.products,
        s.ingredients,
        s.subRecipes,
        newConfig
      ),
    }));
  };

  // Recipe management
  const handleUpdateProduct = (updatedProduct: Product) => {
    with2FA(`Atualizar ficha técnica de "${updatedProduct.name}"`, () => {
      updateStateAndPersist((s) => {
        const replaced = s.products.map((p) =>
          p.id === updatedProduct.id ? updatedProduct : p
        );
        return {
          ...s,
          products: propagateProductDependencies(
            replaced,
            s.ingredients,
            s.subRecipes,
            s.markupConfig
          ),
        };
      });
      addAuditEntry('FICHA_EDITADA', 'Produto', updatedProduct.name, 'Composição e custos recalculados automaticamente');
      showToast('Ficha técnica atualizada e custos recalculados.');
    });
  };

  const handleBatchUpdateProducts = (updatedProducts: Product[]) => {
    if (!updatedProducts || updatedProducts.length === 0) return;
    updateStateAndPersist((s) => {
      const updateMap = new Map(updatedProducts.map((p) => [p.id, p]));
      const replaced = s.products.map((p) => updateMap.get(p.id) || p);
      return {
        ...s,
        products: propagateProductDependencies(
          replaced,
          s.ingredients,
          s.subRecipes,
          s.markupConfig
        ),
      };
    });
    addAuditEntry(
      'FICHA_EDITADA',
      'Produto',
      'Vinculação em lote',
      `${updatedProducts.length} produtos atualizados em lote com fichas técnicas recalculadas`
    );
    showToast(`${updatedProducts.length} produto(s) atualizado(s) com sucesso!`);
  };

  const handleAddProduct = (newProd: Product) => {
    updateStateAndPersist((s) => {
      const withNew = [newProd, ...s.products];
      return {
        ...s,
        products: propagateProductDependencies(
          withNew,
          s.ingredients,
          s.subRecipes,
          s.markupConfig
        ),
      };
    });
    addAuditEntry('FICHA_CRIADA', 'Produto', newProd.name, 'Nova ficha técnica criada');
    showToast(`Produto "${newProd.name}" cadastrado com sucesso.`);
  };

  const handleReorderProducts = (draggedId: string, targetId: string) => {
    if (!canEdit || draggedId === targetId) return;
    updateStateAndPersist((s) => {
      const fromIndex = s.products.findIndex((p) => p.id === draggedId);
      const toIndex = s.products.findIndex((p) => p.id === targetId);
      if (fromIndex === -1 || toIndex === -1 || fromIndex === toIndex) return s;

      const reordered = [...s.products];
      const [moved] = reordered.splice(fromIndex, 1);
      reordered.splice(toIndex, 0, moved);
      return {
        ...s,
        products: reordered,
      };
    });
    showToast('Ordem dos produtos atualizada.');
  };

  const handleDeleteProduct = (productId: string) => {
    const target = appState.products.find((p) => p.id === productId);
    with2FA(`Excluir o produto "${target?.name || productId}"`, () => {
      updateStateAndPersist((s) => ({
        ...s,
        products: propagateProductDependencies(
          s.products.filter((p) => p.id !== productId),
          s.ingredients,
          s.subRecipes,
          s.markupConfig
        ),
      }));
      addAuditEntry('FICHA_EDITADA', 'Produto', target?.name || productId, 'Produto excluído do cardápio');
      showToast('Produto excluído.');
    });
  };

  // Sub-recipes (Cálculo de Receitas) management
  const handleUpdateSubRecipe = (updated: SubRecipe) => {
    const normalizedSub = recalculateSubRecipeTotals(updated);
    with2FA(`Atualizar receita/recheio "${normalizedSub.name}"`, () => {
      updateStateAndPersist((s) => {
        const pass1 = s.subRecipes.map((sr) =>
          sr.id === normalizedSub.id ? normalizedSub : sr
        );
        // Propagate across ALL chained sub-recipe levels (Level 1 -> Level 2 -> Level 3 -> ... N)
        const nextSubRecipes = propagateSubRecipeDependencies(
          pass1,
          new Set([normalizedSub.id])
        );

        // Keep mirror ing_sub_* entries in Base de Custos synchronized
        const nextIngredients = syncMirrorIngredientsWithSubRecipes(
          s.ingredients,
          nextSubRecipes
        );

        // Automatically propagate subrecipe cost change to all products and parent combos!
        const nextProducts = propagateProductDependencies(
          s.products,
          nextIngredients,
          nextSubRecipes,
          s.markupConfig
        );
        return {
          ...s,
          subRecipes: nextSubRecipes,
          ingredients: nextIngredients,
          products: nextProducts,
        };
      });
      addAuditEntry(
        'FICHA_EDITADA',
        'Receita Base',
        normalizedSub.name,
        `Custo ajustado para R$ ${normalizedSub.costPerUnit.toFixed(4)}/${normalizedSub.unit} e propagado para as fichas`
      );
      showToast(`Receita "${normalizedSub.name}" atualizada e fichas técnicas sincronizadas.`);
    });
  };

  const handleAddSubRecipe = (newSub: SubRecipe) => {
    const normalized = recalculateSubRecipeTotals(newSub);
    updateStateAndPersist((s) => {
      const pass1 = [normalized, ...s.subRecipes];
      const nextSubRecipes = propagateSubRecipeDependencies(
        pass1,
        new Set([normalized.id])
      );
      const nextIngredients = syncMirrorIngredientsWithSubRecipes(
        s.ingredients,
        nextSubRecipes
      );
      const nextProducts = propagateProductDependencies(
        s.products,
        nextIngredients,
        nextSubRecipes,
        s.markupConfig
      );
      return {
        ...s,
        subRecipes: nextSubRecipes,
        ingredients: nextIngredients,
        products: nextProducts,
      };
    });
    addAuditEntry('FICHA_CRIADA', 'Receita Base', normalized.name, 'Nova sub-receita cadastrada');
    showToast(`Receita "${normalized.name}" cadastrada.`);
  };

  const handleDeleteSubRecipe = (id: string) => {
    const target = appState.subRecipes.find((s) => s.id === id);
    with2FA(`Excluir a receita/base "${target?.name || id}"`, () => {
      updateStateAndPersist((s) => {
        const nextSubRecipes = s.subRecipes.filter((sr) => sr.id !== id);
        const nextIngredients = s.ingredients.filter(
          (i) => !(i.isSubRecipe && (i.subRecipeId === id || i.id === `ing_${id}`))
        );
        const nextProducts = propagateProductDependencies(
          s.products,
          nextIngredients,
          nextSubRecipes,
          s.markupConfig
        );
        return {
          ...s,
          subRecipes: nextSubRecipes,
          ingredients: nextIngredients,
          products: nextProducts,
        };
      });
      addAuditEntry('FICHA_EDITADA', 'Receita Base', target?.name || id, 'Receita removida');
      showToast('Receita removida.');
    });
  };

  // Ingredients management
  const handleUpdateIngredient = (id: string, updates: Partial<Ingredient>) => {
    const target = appState.ingredients.find((i) => i.id === id);
    updateStateAndPersist((s) => {
      const rawUpdatedIngredients = s.ingredients.map((i) =>
        i.id === id ? { ...i, ...updates } : i
      );

      const updatedIds = new Set<string>([id]);
      const updatedNames = new Set<string>();
      if (target?.name) updatedNames.add(target.name.toLowerCase().trim());
      if (updates.name) updatedNames.add(updates.name.toLowerCase().trim());

      // Cascade 1: Base de Custos -> Cálculo de Receitas (sub-receitas + dependentes)
      const nextSubRecipes = cascadeIngredientUpdateToSubRecipes(
        s.subRecipes,
        rawUpdatedIngredients,
        updatedIds,
        updatedNames
      );

      // Cascade 2: Atualiza espelhos ing_sub_* na Base de Custos
      const syncedIngredients = syncMirrorIngredientsWithSubRecipes(
        rawUpdatedIngredients,
        nextSubRecipes
      );

      // Cascade 3: Recalcula todas as Fichas Técnicas de Produtos e Combos dependentes
      const nextProducts = propagateProductDependencies(
        s.products,
        syncedIngredients,
        nextSubRecipes,
        s.markupConfig
      );

      return {
        ...s,
        ingredients: syncedIngredients,
        subRecipes: nextSubRecipes,
        products: nextProducts,
      };
    });
    addAuditEntry(
      'CUSTO_ALTERADO',
      'Ingrediente',
      target?.name || id,
      `De R$ ${target?.cost.toFixed(4)} para R$ ${(updates.cost ?? target?.cost ?? 0).toFixed(4)} e recalculado em sub-receitas e fichas`
    );
    showToast(`Insumo "${target?.name}" atualizado e todas as receitas/fichas recalculadas!`);
  };

  const handleAddIngredient = (newIng: Omit<Ingredient, 'id'>) => {
    const created: Ingredient = {
      ...newIng,
      id: `ing_user_${Date.now()}`,
    };
    updateStateAndPersist((s) => {
      const nextIngredients = [...s.ingredients, created];
      const nextSubRecipes = cascadeIngredientUpdateToSubRecipes(
        s.subRecipes,
        nextIngredients,
        new Set([created.id]),
        new Set([created.name.toLowerCase().trim()])
      );
      const syncedIngredients = syncMirrorIngredientsWithSubRecipes(
        nextIngredients,
        nextSubRecipes
      );
      const nextProducts = propagateProductDependencies(
        s.products,
        syncedIngredients,
        nextSubRecipes,
        s.markupConfig
      );
      return {
        ...s,
        ingredients: syncedIngredients,
        subRecipes: nextSubRecipes,
        products: nextProducts,
      };
    });
    addAuditEntry('CUSTO_ALTERADO', 'Ingrediente', created.name, 'Novo insumo cadastrado');
    showToast(`Insumo "${created.name}" cadastrado.`);
  };

  const handleDeleteIngredient = (id: string) => {
    const target = appState.ingredients.find((i) => i.id === id);
    updateStateAndPersist((s) => ({
      ...s,
      ingredients: s.ingredients.filter((i) => i.id !== id),
    }));
    addAuditEntry('CUSTO_ALTERADO', 'Ingrediente', target?.name || id, 'Insumo removido');
    showToast('Insumo removido.');
  };

  const handleBatchUpdateCost = (category: string, percentage: number) => {
    with2FA(`Reajuste de custos em lote de ${percentage}%`, () => {
      const multiplier = 1 + percentage / 100;
      updateStateAndPersist((s) => {
        const updatedIds = new Set<string>();
        const updatedNames = new Set<string>();

        const nextIngredients = s.ingredients.map((ing) => {
          if (!ing.isSubRecipe && (category === 'all' || ing.category === category)) {
            updatedIds.add(ing.id);
            updatedNames.add(ing.name.toLowerCase().trim());
            return {
              ...ing,
              cost: Number((ing.cost * multiplier).toFixed(4)),
              costPerKg: ing.costPerKg
                ? Number((ing.costPerKg * multiplier).toFixed(2))
                : Number(
                    (
                      ing.cost *
                      (ing.unit === 'g' || ing.unit === 'ml' ? 1000 : 1) *
                      multiplier
                    ).toFixed(2)
                  ),
              packageCost: ing.packageCost
                ? Number((ing.packageCost * multiplier).toFixed(2))
                : undefined,
            };
          }
          return ing;
        });

        const nextSubRecipes = cascadeIngredientUpdateToSubRecipes(
          s.subRecipes,
          nextIngredients,
          updatedIds,
          updatedNames
        );
        const syncedIngredients = syncMirrorIngredientsWithSubRecipes(
          nextIngredients,
          nextSubRecipes
        );
        const nextProducts = propagateProductDependencies(
          s.products,
          syncedIngredients,
          nextSubRecipes,
          s.markupConfig
        );

        return {
          ...s,
          ingredients: syncedIngredients,
          subRecipes: nextSubRecipes,
          products: nextProducts,
        };
      });
      addAuditEntry(
        'REAJUSTE_LOTE',
        'Ingrediente',
        category === 'all' ? 'Todos os Insumos' : category,
        `Reajuste de ${percentage > 0 ? '+' : ''}${percentage}% aplicado e propagado`
      );
      showToast(`Reajuste de ${percentage}% aplicado e propagado para receitas e fichas.`);
    });
  };

  // User management
  const handleAddUser = (user: Omit<SystemUser, 'id' | 'createdAt'>) => {
    const created: SystemUser = {
      ...user,
      id: `usr_${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    updateStateAndPersist((s) => ({
      ...s,
      users: [...s.users, created],
    }));
    addAuditEntry(
      'USUARIO_CRIADO' as any,
      'Usuário' as any,
      created.name,
      `Novo usuário cadastrado (${created.email} - ${created.role})`
    );
    showToast(`Usuário "${created.name}" cadastrado.`);
  };

  const handleUpdateUser = (id: string, updates: Partial<SystemUser>) => {
    const targetUser = appState.users.find((u) => u.id === id);
    updateStateAndPersist((s) => ({
      ...s,
      users: s.users.map((u) => (u.id === id ? { ...u, ...updates } : u)),
      currentUser: s.currentUser?.id === id ? { ...s.currentUser, ...updates } : s.currentUser,
    }));
    addAuditEntry(
      'USUARIO_ALTERADO' as any,
      'Usuário' as any,
      updates.name || targetUser?.name || id,
      `Dados atualizados (E-mail: ${updates.email || targetUser?.email || '-'}, Papel: ${updates.role || targetUser?.role || '-'})`
    );
    showToast(`Usuário "${updates.name || targetUser?.name || 'Usuário'}" atualizado.`);
  };

  const handleDeleteUser = (id: string) => {
    updateStateAndPersist((s) => ({
      ...s,
      users: s.users.filter((u) => u.id !== id),
    }));
    showToast('Usuário excluído.');
  };

  const handleToggleTwoFactor = (enabled: boolean) => {
    if (!appState.currentUser) return;
    handleUpdateUser(appState.currentUser.id, { twoFactorEnabled: enabled });
    showToast(`Autenticação de dois fatores ${enabled ? 'ativada' : 'desativada'}.`);
  };

  // Spreadsheet import
  const handleImportSpreadsheet = (newProds: Product[], newIngs: Ingredient[]) => {
    updateStateAndPersist((s) => {
      const mergedIngs = [...s.ingredients];
      const updatedIds = new Set<string>();
      const updatedNames = new Set<string>();

      newIngs.forEach((n) => {
        const idx = mergedIngs.findIndex(
          (m) => m.name.toLowerCase() === n.name.toLowerCase() || m.id === n.id
        );
        if (idx >= 0) {
          mergedIngs[idx] = { ...mergedIngs[idx], ...n };
          updatedIds.add(mergedIngs[idx].id);
          updatedNames.add(mergedIngs[idx].name.toLowerCase().trim());
        } else {
          mergedIngs.push(n);
          updatedIds.add(n.id);
          updatedNames.add(n.name.toLowerCase().trim());
        }
      });

      const mergedProds = [...s.products];
      newProds.forEach((n) => {
        const idx = mergedProds.findIndex(
          (m) => m.name.toLowerCase() === n.name.toLowerCase() || m.id === n.id
        );
        if (idx >= 0) mergedProds[idx] = { ...mergedProds[idx], ...n };
        else mergedProds.push(n);
      });

      const nextSubRecipes = cascadeIngredientUpdateToSubRecipes(
        s.subRecipes,
        mergedIngs,
        updatedIds,
        updatedNames
      );
      const syncedStore = recalculateAllStoreData({
        id: s.currentStoreId,
        name: s.stores[s.currentStoreId]?.name || s.currentStoreId,
        ingredients: mergedIngs,
        products: mergedProds,
        subRecipes: nextSubRecipes,
        markupConfig: s.markupConfig,
        categories: s.categories,
      });

      return {
        ...s,
        ingredients: syncedStore.ingredients,
        subRecipes: syncedStore.subRecipes,
        products: syncedStore.products,
      };
    });
    showToast('Planilha importada e sincronizada com sucesso!');
  };

  // Exports
  const handleExportExcel = () => {
    exportToExcel(appState.products, appState.ingredients, appState.markupConfig, appState.subRecipes);
    showToast('Planilha Excel (.xlsx) exportada com sucesso.');
  };

  const handleExportPdf = () => {
    exportToPDF(appState.products, appState.ingredients, appState.markupConfig, appState.subRecipes);
    showToast('Relatório PDF exportado com sucesso.');
  };

  // Role permission rules:
  // 1. Admin Master: edits everything, creates/links stores, replicates across stores, manages accesses
  // 2. Admin: edits everything across all stores, but does NOT create users, cannot link/add stores, cannot replicate
  // 3. Franqueado: edits only their linked store(s)
  const currentUser = appState.currentUser;
  const isMaster = currentUser?.role === 'admin_master';
  const isAdmin = currentUser?.role === 'admin';
  const isFranqueado = currentUser?.role === 'franqueado';

  // Check store authorization for current active store
  const isStoreAuthorized =
    !currentUser?.storeAccess ||
    currentUser.storeAccess === 'all' ||
    currentUser.storeAccess === appState.currentStoreId;

  // Editing permissions for products, recipes, markup, ingredients
  const canEdit = isMaster || isAdmin || (isFranqueado && isStoreAuthorized);
  const canReplicate = isMaster;
  const canAddStore = isMaster;
  const canManageUsers = isMaster;

  // If user is not authenticated, show mandatory Login Screen
  if (!appState.currentUser) {
    return (
      <LoginScreen
        users={appState.users}
        onLogin={handleLogin}
        isDarkMode={isDarkMode}
        onToggleTheme={() => handleToggleTheme(!isDarkMode)}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col font-sans transition-colors duration-200">
      {/* Toast Notification */}
      {notification && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 px-4 py-3 rounded-xl shadow-xl text-xs font-semibold animate-in slide-in-from-bottom-5 duration-200 bg-slate-900 text-slate-100 dark:bg-slate-100 dark:text-slate-900 border border-slate-700 dark:border-slate-300">
          {notification.type === 'success' && <CheckCircle className="w-4 h-4 text-emerald-500" />}
          {notification.type === 'error' && <AlertCircle className="w-4 h-4 text-rose-500" />}
          {notification.type === 'info' && <AlertCircle className="w-4 h-4 text-amber-500" />}
          <span>{notification.msg}</span>
        </div>
      )}

      {/* Sidebar Lateral Navigation Menu */}
      <Sidebar
        currentTab={currentTab}
        setCurrentTab={(tab) => {
          if (tab === 'users' && !isMaster) {
            showToast('Acesso restrito ao Administrador Master.', 'error');
            return;
          }
          setCurrentTab(tab);
        }}
        stores={Object.values(appState.stores).map((s) => ({ id: s.id, name: s.name }))}
        currentStoreId={appState.currentStoreId}
        onSelectStore={handleSelectStore}
        onAddStore={canAddStore ? handleAddStore : undefined}
        onOpenReplication={canReplicate ? () => setIsReplicationModalOpen(true) : undefined}
        isDarkMode={isDarkMode}
        setIsDarkMode={handleToggleTheme}
        isOnline={appState.isOnline}
        isSyncing={appState.isSyncing}
        onSync={handleSync}
        onOpenImport={() => setIsImportModalOpen(true)}
        onExportExcel={handleExportExcel}
        onExportPdf={handleExportPdf}
        currentUser={appState.currentUser}
        onLogout={() => setIsLogoutConfirmOpen(true)}
      />

      {/* Main Container shifted for lateral sidebar on desktop */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0 transition-all duration-200">
        <main className="flex-1 w-full px-4 sm:px-6 lg:px-8 py-5">
          {/* Active Store Indicator Bar */}
          <div className="mb-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Unidade em Edição:
              </span>
              <span className="text-xs font-black px-2.5 py-0.5 rounded-lg bg-amber-500/15 text-amber-800 dark:text-amber-400">
                📍 {appState.stores[appState.currentStoreId]?.name || appState.currentStoreId}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {canEdit && (
                <button
                  type="button"
                  onClick={() => setIsCategoryModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition cursor-pointer"
                  title="Cadastrar, renomear e organizar categorias"
                >
                  <Tag className="w-3.5 h-3.5 text-amber-500" />
                  <span>Categorias</span>
                </button>
              )}

              {canReplicate && (
                <button
                  type="button"
                  onClick={() => setIsReplicationModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 transition shadow-xs cursor-pointer"
                  title="Replicar fichas, insumos ou markup desta loja para outra filial (Exclusivo Master)"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Replicar para Outra Loja</span>
                </button>
              )}

              <div className="text-[11px] pl-2 border-l border-slate-200 dark:border-slate-700 flex items-center gap-1.5">
                {isMaster && (
                  <span className="text-amber-600 dark:text-amber-400 font-bold">
                    ★ Nível: Administrador Master
                  </span>
                )}
                {isAdmin && (
                  <span className="text-blue-600 dark:text-blue-400 font-bold">
                    ● Nível: Administrador
                  </span>
                )}
                {isFranqueado && (
                  <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                    ● Franqueado: {appState.stores[appState.currentStoreId]?.name || 'Loja Vinculada'}
                  </span>
                )}
                {!isMaster && !isAdmin && !isFranqueado && (
                  <span className="text-slate-500 font-medium">
                    ● Perfil: {currentUser?.role}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* 1. Precificação com 2 Abas: Loja Física e Delivery */}
          {currentTab === 'pricing' && (
            <PricingView
              products={appState.products}
              ingredients={appState.ingredients}
              subRecipes={appState.subRecipes}
              markupConfig={appState.markupConfig}
              categories={appState.categories}
              onOpenCategoryManager={() => setIsCategoryModalOpen(true)}
              onUpdateProductPrice={handleUpdateProductPrice}
              onUpdateProduct={handleUpdateProduct}
              onAddProduct={handleAddProduct}
              onDeleteProduct={handleDeleteProduct}
              onReorderProducts={handleReorderProducts}
              canEdit={canEdit}
            />
          )}

          {/* 2. Aba de Markup com 4 Cards: Delivery Padrão, Loja Física Padrão, Promo 1, Promo 2 */}
          {currentTab === 'markup' && (
            <MarkupView
              markupConfig={appState.markupConfig}
              onUpdateMarkupConfig={handleUpdateMarkupConfig}
              onApplyMarkupToPricing={(channel, markup) => {
                updateStateAndPersist((s) => ({
                  ...s,
                  markupConfig: {
                    ...s.markupConfig,
                    [channel]: {
                      ...s.markupConfig[channel],
                      markup,
                    },
                  },
                }));
                showToast(
                  `Markup ${markup.toFixed(2)} aplicado com sucesso ao canal ${
                    channel === 'delivery' ? 'Delivery' : 'Loja Física'
                  }!`
                );
                setCurrentTab('pricing');
              }}
              canEdit={canEdit}
            />
          )}

          {/* 3. Fichas Técnicas com 3 Abas: Loja Padrão, Delivery e Express */}
          {currentTab === 'recipes' && (
            <RecipesView
              products={appState.products}
              ingredients={appState.ingredients}
              subRecipes={appState.subRecipes}
              markupConfig={appState.markupConfig}
              categories={appState.categories}
              onOpenCategoryManager={() => setIsCategoryModalOpen(true)}
              onUpdateProduct={handleUpdateProduct}
              onAddProduct={handleAddProduct}
              onDeleteProduct={handleDeleteProduct}
              onReorderProducts={handleReorderProducts}
              canEdit={canEdit}
            />
          )}

          {/* 4. Cálculo de Receitas (Sub-receitas, massas, recheios próprios com vinculação) */}
          {currentTab === 'subrecipes' && (
            <SubRecipesView
              subRecipes={appState.subRecipes}
              ingredients={appState.ingredients}
              products={appState.products}
              categories={appState.categories}
              onUpdateSubRecipe={handleUpdateSubRecipe}
              onAddSubRecipe={handleAddSubRecipe}
              onDeleteSubRecipe={handleDeleteSubRecipe}
              onUpdateProduct={handleUpdateProduct}
              onBatchUpdateProducts={handleBatchUpdateProducts}
              canEdit={canEdit}
            />
          )}

          {/* 5. Base de Custos dos Insumos (Preço por Kg / Unidade) */}
          {currentTab === 'ingredients' && (
            <IngredientsView
              ingredients={appState.ingredients}
              subRecipes={appState.subRecipes}
              products={appState.products}
              categories={appState.categories}
              onUpdateProduct={handleUpdateProduct}
              onBatchUpdateProducts={handleBatchUpdateProducts}
              onUpdateIngredient={handleUpdateIngredient}
              onAddIngredient={handleAddIngredient}
              onDeleteIngredient={handleDeleteIngredient}
              canEdit={canEdit}
            />
          )}

          {/* 6. Usuários & Auditoria (Exclusivo Administrador Master) */}
          {currentTab === 'users' && isMaster && appState.currentUser && (
            <UsersAndAuditView
              currentUser={appState.currentUser}
              users={appState.users}
              auditLogs={appState.auditLogs}
              stores={Object.values(appState.stores).map((s) => ({ id: s.id, name: s.name }))}
              onAddUser={handleAddUser}
              onUpdateUser={handleUpdateUser}
              onDeleteUser={handleDeleteUser}
              onToggleTwoFactor={handleToggleTwoFactor}
            />
          )}
        </main>
      </div>

      {/* Spreadsheet Import Modal */}
      <ImportModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onImportData={handleImportSpreadsheet}
      />

      {/* 2FA Security Interception Modal */}
      {pending2FA && (
        <TwoFactorModal
          isOpen={true}
          actionTitle={pending2FA.actionTitle}
          onConfirm={() => {
            const exec = pending2FA.execute;
            setPending2FA(null);
            exec();
          }}
          onCancel={() => setPending2FA(null)}
        />
      )}

      {/* Category Manager Dedicated Modal */}
      <CategoryManagerModal
        isOpen={isCategoryModalOpen}
        onClose={() => setIsCategoryModalOpen(false)}
        categories={appState.categories}
        products={appState.products}
        onAddCategory={handleAddCategory}
        onRenameCategory={handleRenameCategory}
        onDeleteCategory={handleDeleteCategory}
      />

      {/* Store 1-to-1 Replication Modal */}
      <StoreReplicationModal
        isOpen={isReplicationModalOpen}
        onClose={() => setIsReplicationModalOpen(false)}
        stores={appState.stores}
        currentStoreId={appState.currentStoreId}
        onReplicate={handleReplicateStore}
      />

      {/* Logout Confirmation Modal */}
      <ConfirmModal
        isOpen={isLogoutConfirmOpen}
        title="Encerrar Sessão"
        message="Deseja realmente sair da sua conta no sistema Crepelocks? Você precisará informar suas credenciais para acessar novamente."
        confirmLabel="Sim, Sair"
        cancelLabel="Cancelar"
        variant="danger"
        onConfirm={() => {
          setIsLogoutConfirmOpen(false);
          handleLogout();
        }}
        onCancel={() => setIsLogoutConfirmOpen(false)}
      />
    </div>
  );
}
