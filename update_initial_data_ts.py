import json

with open('src/data/generated_products.json') as f:
    products = json.load(f)

with open('src/data/generated_ingredients.json') as f:
    ingredients = json.load(f)

with open('src/data/generated_subrecipes.json') as f:
    subrecipes = json.load(f)

content = f"""// Base de dados mestra da Crepelocks
export interface Ingredient {{
  id: string;
  name: string;
  category: string;
  unit: string;
  costPerKg: number; // Preco por kg ou por unidade que o usuario digita
  cost: number; // Custo por grama / ml / un
  packageWeight?: number;
  packageCost?: number;
  lossFactor?: number;
  currentStock?: number;
  minStock?: number;
  supplier?: string;
  isSubRecipe?: boolean;
  subRecipeId?: string;
}}

export interface RecipeItem {{
  ingredientId?: string;
  ingredientName: string;
  weight: number;
  unit: string;
  cost: number;
}}

export interface PackagingItem {{
  ingredientId?: string;
  name: string;
  cost: number;
}}

export interface Product {{
  id: string;
  name: string;
  classification: string;
  category: string;
  items: RecipeItem[];
  packagingItems: PackagingItem[];
  storePrice: number;
  ifoodPrice: number;
  targetMarkup: number;
  notes?: string;
}}

export interface SubRecipeItem {{
  ingredientName: string;
  unit: string;
  quantity: number;
  cost: number;
}}

export interface SubRecipe {{
  id: string;
  name: string;
  category: string;
  unit: string;
  rendimento: number;
  totalCost: number;
  costPerUnit: number;
  items: SubRecipeItem[];
}}

export interface ChannelSettings {{
  id: string;
  name: string;
  commissionPercent: number;
  paymentFeePercent: number;
  anticipationFeePercent: number;
  extraIncentivesPercent: number;
  fixedPackagingCost: number;
  targetMarkup: number;
}}

export interface SystemUser {{
  id: string;
  email: string;
  name: string;
  role: 'admin' | 'gerente' | 'operador';
  twoFactorEnabled: boolean;
  createdAt: string;
  lastLogin?: string;
}}

export interface AuditLog {{
  id: string;
  timestamp: string;
  userEmail: string;
  action: 'CUSTO_ALTERADO' | 'PRECO_ALTERADO' | 'FICHA_CRIADA' | 'FICHA_EDITADA' | 'REAJUSTE_LOTE' | 'TAXA_ALTERADA' | 'LOGIN';
  entityType: 'Ingrediente' | 'Produto' | 'Taxa' | 'Usuário';
  entityName: string;
  details: string;
}}

export const INITIAL_CHANNELS: ChannelSettings[] = [
  {{
    id: 'store',
    name: 'Loja Balcão / Salão',
    commissionPercent: 0,
    paymentFeePercent: 2.5,
    anticipationFeePercent: 0,
    extraIncentivesPercent: 0,
    fixedPackagingCost: 0.27,
    targetMarkup: 4.17
  }},
  {{
    id: 'ifood',
    name: 'iFood Delivery',
    commissionPercent: 21.0,
    paymentFeePercent: 2.8,
    anticipationFeePercent: 0,
    extraIncentivesPercent: 17.0,
    fixedPackagingCost: 0.81,
    targetMarkup: 4.61
  }}
];

export const INITIAL_USERS: SystemUser[] = [
  {{
    id: 'user_admin',
    email: 'admin@admin.com',
    name: 'Administrador Master',
    role: 'admin',
    twoFactorEnabled: false,
    createdAt: '2026-11-04T00:00:00Z',
    lastLogin: '2026-11-04T16:30:00Z'
  }},
  {{
    id: 'user_gerente',
    email: 'gerente@crepelocks.com.br',
    name: 'Gerente Operacional',
    role: 'gerente',
    twoFactorEnabled: false,
    createdAt: '2026-11-04T10:00:00Z',
    lastLogin: '2026-11-04T15:20:00Z'
  }}
];

export const INITIAL_AUDIT_LOGS: AuditLog[] = [
  {{
    id: 'log_1',
    timestamp: new Date().toISOString(),
    userEmail: 'admin@admin.com',
    action: 'LOGIN',
    entityType: 'Usuário',
    entityName: 'admin@admin.com',
    details: 'Acesso administrativo autorizado'
  }}
];

export const INITIAL_SUB_RECIPES: SubRecipe[] = {json.dumps(subrecipes, indent=2, ensure_ascii=False)};

export const INITIAL_INGREDIENTS: Ingredient[] = {json.dumps(ingredients, indent=2, ensure_ascii=False)};

export const INITIAL_PRODUCTS: Product[] = {json.dumps(products, indent=2, ensure_ascii=False)};
"""

with open('src/data/initialData.ts', 'w') as out:
    out.write(content)

print(f"Successfully updated src/data/initialData.ts with {len(products)} products, {len(ingredients)} ingredients and {len(subrecipes)} sub-recipes!")
