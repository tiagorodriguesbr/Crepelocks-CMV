// Base de dados mestra da Crepelocks
export interface Ingredient {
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
}

export interface RecipeItem {
  ingredientId?: string;
  ingredientName: string;
  weight: number;
  unit: string;
  cost: number;
  channel?: 'all' | 'loja' | 'delivery' | 'express';
  itemType?: 'ingredient' | 'subrecipe' | 'product';
  productId?: string;
}

export interface PackagingItem {
  ingredientId?: string;
  name: string;
  cost: number;
}

export interface Product {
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
  comboDiscountType?: 'percent' | 'fixed';
  comboDiscountValue?: number;
}

export interface SubRecipeItem {
  ingredientId?: string;
  ingredientName: string;
  unit: string;
  quantity: number;
  cost: number;
}

export interface SubRecipe {
  id: string;
  name: string;
  category: string;
  unit: string;
  pesoBruto?: number; // Peso bruto dos insumos antes do preparo (g ou ml)
  perdaGrama?: number; // Perda de peso durante o preparo/cocção (g ou ml)
  perdaPercentual?: number; // % de perda durante o preparo (ex: 30%)
  rendimento: number; // Rendimento final líquido/pronto (g ou ml)
  totalCost: number;
  costPerUnit: number;
  items: SubRecipeItem[];
}

export interface ChannelSettings {
  id: string;
  name: string;
  commissionPercent: number;
  paymentFeePercent: number;
  anticipationFeePercent: number;
  extraIncentivesPercent: number;
  fixedPackagingCost: number;
  targetMarkup: number;
}

export interface SystemUser {
  id: string;
  email: string;
  password?: string;
  name: string;
  role: 'admin_master' | 'admin' | 'franqueado' | 'gerente' | 'operador';
  storeAccess?: 'all' | string; // 'all' or specific store ID (ex: 'botafogo')
  twoFactorEnabled: boolean;
  createdAt: string;
  lastLogin?: string;
}

export interface AuditLog {
  id: string;
  timestamp: string;
  userEmail: string;
  action:
    | 'CUSTO_ALTERADO'
    | 'PRECO_ALTERADO'
    | 'FICHA_CRIADA'
    | 'FICHA_EDITADA'
    | 'REAJUSTE_LOTE'
    | 'TAXA_ALTERADA'
    | 'LOGIN'
    | 'USUARIO_ALTERADO'
    | 'USUARIO_CRIADO'
    | 'LOJA_CRIADA'
    | 'REPLICAÇÃO_LOJA';
  entityType: 'Ingrediente' | 'Produto' | 'Taxa' | 'Usuário' | 'Receita Base' | 'Loja' | 'Categoria';
  entityName: string;
  details: string;
}

export const INITIAL_CHANNELS: ChannelSettings[] = [
  {
    id: 'store',
    name: 'Loja Balcão / Salão',
    commissionPercent: 0,
    paymentFeePercent: 2.5,
    anticipationFeePercent: 0,
    extraIncentivesPercent: 0,
    fixedPackagingCost: 0.27,
    targetMarkup: 4.17
  },
  {
    id: 'ifood',
    name: 'iFood Delivery',
    commissionPercent: 21.0,
    paymentFeePercent: 2.8,
    anticipationFeePercent: 0,
    extraIncentivesPercent: 17.0,
    fixedPackagingCost: 0.81,
    targetMarkup: 4.61
  }
];

export const INITIAL_USERS: SystemUser[] = [
  {
    id: 'user_master',
    email: 'admin@admin.com',
    password: 'admin',
    name: 'Administrador Master',
    role: 'admin_master',
    storeAccess: 'all',
    twoFactorEnabled: false,
    createdAt: '2026-11-04T00:00:00Z',
    lastLogin: '2026-11-04T16:30:00Z'
  },
  {
    id: 'user_admin',
    email: 'admin@crepelocks.com.br',
    password: 'admin',
    name: 'Administrador da Rede',
    role: 'admin',
    storeAccess: 'all',
    twoFactorEnabled: false,
    createdAt: '2026-11-04T10:00:00Z',
    lastLogin: '2026-11-04T15:20:00Z'
  },
  {
    id: 'user_franqueado',
    email: 'botafogo@crepelocks.com.br',
    password: '123',
    name: 'Franqueado Botafogo',
    role: 'franqueado',
    storeAccess: 'botafogo',
    twoFactorEnabled: false,
    createdAt: '2026-11-05T10:00:00Z',
    lastLogin: '2026-11-05T12:00:00Z'
  }
];

export const INITIAL_AUDIT_LOGS: AuditLog[] = [
  {
    id: 'log_1',
    timestamp: new Date().toISOString(),
    userEmail: 'admin@admin.com',
    action: 'LOGIN',
    entityType: 'Usuário',
    entityName: 'admin@admin.com',
    details: 'Acesso administrativo autorizado'
  }
];

export const INITIAL_SUB_RECIPES: SubRecipe[] = [
  {
    "id": "sub_1",
    "name": "RECHEIO DE FRANGO",
    "category": "Recheios Salgados",
    "unit": "g",
    "rendimento": 1490,
    "items": [
      {
        "ingredientName": "Frango",
        "unit": "g",
        "quantity": 2000,
        "cost": 55.98
      },
      {
        "ingredientName": "Molho Tomate",
        "unit": "g",
        "quantity": 180,
        "cost": 3.94
      }
    ],
    "totalCost": 59.92,
    "costPerUnit": 0.0402
  },
  {
    "id": "sub_2",
    "name": "CHOCOLATE AO LEITE",
    "category": "Doces & Coberturas",
    "unit": "g",
    "rendimento": 3100,
    "items": [
      {
        "ingredientName": "Chocolate",
        "unit": "g",
        "quantity": 2050,
        "cost": 25.0
      },
      {
        "ingredientName": "Creme de Leite",
        "unit": "g",
        "quantity": 1200,
        "cost": 9.4
      },
      {
        "ingredientName": "Leite Condensado",
        "unit": "g",
        "quantity": 0,
        "cost": 0.0
      }
    ],
    "totalCost": 34.4,
    "costPerUnit": 0.0111
  },
  {
    "id": "sub_3",
    "name": "PALHA ITALIANA",
    "category": "Sobremesas",
    "unit": "g",
    "rendimento": 310,
    "items": [
      {
        "ingredientName": "Chocolate ao Leite",
        "unit": "g",
        "quantity": 250,
        "cost": 2.77
      },
      {
        "ingredientName": "Biscoito",
        "unit": "g",
        "quantity": 60,
        "cost": 1.37
      }
    ],
    "totalCost": 4.14,
    "costPerUnit": 0.0134
  },
  {
    "id": "sub_4",
    "name": "BRIGADEIRO LIMÃO",
    "category": "Doces & Coberturas",
    "unit": "g",
    "rendimento": 330,
    "items": [
      {
        "ingredientName": "Brigadeiro Branco",
        "unit": "g",
        "quantity": 300,
        "cost": 7.77
      },
      {
        "ingredientName": "Limão",
        "unit": "g",
        "quantity": 30,
        "cost": 0.14
      }
    ],
    "totalCost": 7.91,
    "costPerUnit": 0.024
  },
  {
    "id": "sub_5",
    "name": "MOLHO MOSTARDA",
    "category": "Molhos",
    "unit": "g",
    "rendimento": 500,
    "items": [
      {
        "ingredientName": "Mostarda",
        "unit": "g",
        "quantity": 350,
        "cost": 0.93
      },
      {
        "ingredientName": "Mel",
        "unit": "g",
        "quantity": 150,
        "cost": 6.23
      }
    ],
    "totalCost": 7.16,
    "costPerUnit": 0.0143
  },
  {
    "id": "sub_6",
    "name": "CROUTONS",
    "category": "Acompanhamentos",
    "unit": "g",
    "rendimento": 294,
    "items": [
      {
        "ingredientName": "Pão de Forma",
        "unit": "g",
        "quantity": 400,
        "cost": 5.19
      },
      {
        "ingredientName": "Azeite",
        "unit": "ml",
        "quantity": 10,
        "cost": 0.91
      },
      {
        "ingredientName": "Orégano",
        "unit": "g",
        "quantity": 2,
        "cost": 0.07
      }
    ],
    "totalCost": 6.17,
    "costPerUnit": 0.021
  },
  {
    "id": "sub_7",
    "name": "FRANGO AO CURRY",
    "category": "Recheios Salgados",
    "unit": "g",
    "rendimento": 2370,
    "items": [
      {
        "ingredientName": "Frango Desfiado",
        "unit": "g",
        "quantity": 1250,
        "cost": 50.27
      },
      {
        "ingredientName": "Cebola",
        "unit": "g",
        "quantity": 40,
        "cost": 0.19
      },
      {
        "ingredientName": "Azeite",
        "unit": "ml",
        "quantity": 10,
        "cost": 0.91
      },
      {
        "ingredientName": "Caldo Knorr",
        "unit": "g",
        "quantity": 20,
        "cost": 0.2
      },
      {
        "ingredientName": "Curry",
        "unit": "g",
        "quantity": 20,
        "cost": 0.94
      },
      {
        "ingredientName": "Creme de Leite",
        "unit": "g",
        "quantity": 1030,
        "cost": 8.07
      }
    ],
    "totalCost": 60.58,
    "costPerUnit": 0.0256
  },
  {
    "id": "sub_8",
    "name": "CREME DE QUEIJOS",
    "category": "Queijos & Cremes",
    "unit": "g",
    "rendimento": 550,
    "items": [
      {
        "ingredientName": "Muçarela",
        "unit": "g",
        "quantity": 100,
        "cost": 3.59
      },
      {
        "ingredientName": "Provolone",
        "unit": "g",
        "quantity": 100,
        "cost": 4.58
      },
      {
        "ingredientName": "Catupiry",
        "unit": "g",
        "quantity": 250,
        "cost": 7.86
      },
      {
        "ingredientName": "Minas",
        "unit": "g",
        "quantity": 100,
        "cost": 3.21
      }
    ],
    "totalCost": 19.24,
    "costPerUnit": 0.035
  },
  {
    "id": "sub_9",
    "name": "MARGARINA COM SALSA",
    "category": "Temperos & Gorduras",
    "unit": "g",
    "rendimento": 520,
    "items": [
      {
        "ingredientName": "Margarina",
        "unit": "g",
        "quantity": 500,
        "cost": 4.85
      },
      {
        "ingredientName": "Salsa",
        "unit": "g",
        "quantity": 20,
        "cost": 0.12
      }
    ],
    "totalCost": 4.97,
    "costPerUnit": 0.0096
  },
  {
    "id": "sub_10",
    "name": "MASSA LIQUIDA MEGA",
    "category": "Massas & Bases",
    "unit": "g",
    "rendimento": 4300,
    "items": [
      {
        "ingredientName": "Mistura ovo e leite em pó",
        "unit": "g",
        "quantity": 300,
        "cost": 16.5
      },
      {
        "ingredientName": "Farinha de Trigo",
        "unit": "g",
        "quantity": 1500,
        "cost": 5.24
      },
      {
        "ingredientName": "Açucar",
        "unit": "g",
        "quantity": 30,
        "cost": 0.11
      },
      {
        "ingredientName": "Sal",
        "unit": "g",
        "quantity": 30,
        "cost": 0.05
      },
      {
        "ingredientName": "Agua",
        "unit": "ml",
        "quantity": 2250,
        "cost": 0.08
      }
    ],
    "totalCost": 21.98,
    "costPerUnit": 0.0051
  },
  {
    "id": "sub_11",
    "name": "GOMA TAPIOCA",
    "category": "Massas & Bases",
    "unit": "g",
    "rendimento": 500,
    "items": [
      {
        "ingredientName": "Tapioca",
        "unit": "g",
        "quantity": 500,
        "cost": 4.99
      }
    ],
    "totalCost": 4.99,
    "costPerUnit": 0.01
  },
  {
    "id": "sub_12",
    "name": "MATE DA CASA",
    "category": "Bebidas",
    "unit": "ml",
    "rendimento": 1000,
    "items": [
      {
        "ingredientName": "Mate em Pó",
        "unit": "g",
        "quantity": 10,
        "cost": 2.07
      },
      {
        "ingredientName": "Açúcar",
        "unit": "g",
        "quantity": 70,
        "cost": 0.25
      },
      {
        "ingredientName": "Água",
        "unit": "ml",
        "quantity": 1000,
        "cost": 0.04
      }
    ],
    "totalCost": 2.36,
    "costPerUnit": 0.0024
  },
  {
    "id": "sub_13",
    "name": "OVO MEXIDO",
    "category": "Recheios Salgados",
    "unit": "g",
    "rendimento": 560,
    "items": [
      {
        "ingredientName": "Ovos",
        "unit": "g",
        "quantity": 700,
        "cost": 5.0
      },
      {
        "ingredientName": "Margarina",
        "unit": "g",
        "quantity": 40,
        "cost": 0.39
      },
      {
        "ingredientName": "Sal",
        "unit": "g",
        "quantity": 2,
        "cost": 0.0
      }
    ],
    "totalCost": 5.39,
    "costPerUnit": 0.0096
  },
  {
    "id": "sub_14",
    "name": "CHILLI MEXICANO",
    "category": "Recheios Salgados",
    "unit": "g",
    "rendimento": 560,
    "items": [
      {
        "ingredientName": "Carne Moída",
        "unit": "g",
        "quantity": 700,
        "cost": 37.73
      },
      {
        "ingredientName": "Pimenta e Cominho",
        "unit": "g",
        "quantity": 42,
        "cost": 0.06
      }
    ],
    "totalCost": 37.79,
    "costPerUnit": 0.0675
  },
  {
    "id": "sub_15",
    "name": "CEBOLA CARAMELIZADA",
    "category": "Acompanhamentos",
    "unit": "g",
    "rendimento": 93,
    "items": [
      {
        "ingredientName": "Margarina",
        "unit": "g",
        "quantity": 20,
        "cost": 0.19
      },
      {
        "ingredientName": "Açúcar",
        "unit": "g",
        "quantity": 20,
        "cost": 0.07
      },
      {
        "ingredientName": "Cebola",
        "unit": "g",
        "quantity": 140,
        "cost": 0.63
      }
    ],
    "totalCost": 0.89,
    "costPerUnit": 0.0096
  },
  {
    "id": "sub_16",
    "name": "MIX DE CASTANHAS",
    "category": "Complementos",
    "unit": "g",
    "rendimento": 300,
    "items": [
      {
        "ingredientName": "Crocante",
        "unit": "g",
        "quantity": 100,
        "cost": 3.998
      },
      {
        "ingredientName": "Passas",
        "unit": "g",
        "quantity": 100,
        "cost": 2.75
      },
      {
        "ingredientName": "Castanha",
        "unit": "g",
        "quantity": 100,
        "cost": 3.59
      }
    ],
    "totalCost": 10.34,
    "costPerUnit": 0.0345
  },
  {
    "id": "sub_17",
    "name": "PURE DE BATATA",
    "category": "Acompanhamentos",
    "unit": "g",
    "rendimento": 1800,
    "items": [
      {
        "ingredientName": "Fécula de Batata",
        "unit": "g",
        "quantity": 400,
        "cost": 18.38
      },
      {
        "ingredientName": "Leite",
        "unit": "ml",
        "quantity": 300,
        "cost": 1.35
      },
      {
        "ingredientName": "Sal",
        "unit": "g",
        "quantity": 1,
        "cost": 0.003
      },
      {
        "ingredientName": "Margarina",
        "unit": "g",
        "quantity": 50,
        "cost": 0.48
      },
      {
        "ingredientName": "Água",
        "unit": "ml",
        "quantity": 1300,
        "cost": 0.0
      }
    ],
    "totalCost": 20.21,
    "costPerUnit": 0.0112
  },
  {
    "id": "sub_18",
    "name": "MOLHO TOMATE ARTESANAL",
    "category": "Molhos",
    "unit": "g",
    "rendimento": 1822,
    "items": [
      {
        "ingredientName": "Tomate",
        "unit": "g",
        "quantity": 1300,
        "cost": 9.1
      },
      {
        "ingredientName": "Alho",
        "unit": "g",
        "quantity": 10,
        "cost": 0.26
      },
      {
        "ingredientName": "Sal",
        "unit": "g",
        "quantity": 18,
        "cost": 0.03
      },
      {
        "ingredientName": "Cebola",
        "unit": "g",
        "quantity": 400,
        "cost": 1.8
      },
      {
        "ingredientName": "Açúcar",
        "unit": "g",
        "quantity": 25,
        "cost": 0.09
      },
      {
        "ingredientName": "Azeite",
        "unit": "ml",
        "quantity": 20,
        "cost": 1.82
      },
      {
        "ingredientName": "Caldo Knorr",
        "unit": "g",
        "quantity": 20,
        "cost": 2.28
      },
      {
        "ingredientName": "Extrato Tomate",
        "unit": "g",
        "quantity": 110,
        "cost": 3.06
      }
    ],
    "totalCost": 18.44,
    "costPerUnit": 0.0101
  },
  {
    "id": "sub_19",
    "name": "RECHEIO DE CAMARÃO",
    "category": "Recheios Salgados",
    "unit": "g",
    "rendimento": 160,
    "items": [
      {
        "ingredientName": "Camarão Limpo",
        "unit": "g",
        "quantity": 110,
        "cost": 9.44
      },
      {
        "ingredientName": "Catupiry",
        "unit": "g",
        "quantity": 50,
        "cost": 1.57
      }
    ],
    "totalCost": 11.01,
    "costPerUnit": 0.0688
  },
  {
    "id": "sub_20",
    "name": "MOLHO CAESAR",
    "category": "Molhos",
    "unit": "g",
    "rendimento": 445,
    "items": [
      {
        "ingredientName": "Parmesão Ralado",
        "unit": "g",
        "quantity": 50,
        "cost": 2.35
      },
      {
        "ingredientName": "Maionese",
        "unit": "g",
        "quantity": 300,
        "cost": 3.43
      },
      {
        "ingredientName": "Alho",
        "unit": "g",
        "quantity": 5,
        "cost": 0.13
      },
      {
        "ingredientName": "Limão",
        "unit": "g",
        "quantity": 90,
        "cost": 0.9
      },
      {
        "ingredientName": "Pimenta do Reino",
        "unit": "g",
        "quantity": 1,
        "cost": 0.02
      }
    ],
    "totalCost": 6.83,
    "costPerUnit": 0.0153
  },
  {
    "id": "sub_21",
    "name": "ARROZ BRANCO",
    "category": "Acompanhamentos",
    "unit": "g",
    "rendimento": 1240,
    "items": [
      {
        "ingredientName": "Arroz",
        "unit": "g",
        "quantity": 500,
        "cost": 2.6
      },
      {
        "ingredientName": "Alho",
        "unit": "g",
        "quantity": 100,
        "cost": 0.45
      },
      {
        "ingredientName": "Azeite",
        "unit": "ml",
        "quantity": 30,
        "cost": 1.59
      },
      {
        "ingredientName": "Sal",
        "unit": "g",
        "quantity": 6,
        "cost": 0.02
      }
    ],
    "totalCost": 4.66,
    "costPerUnit": 0.0038
  },
  {
    "id": "sub_22",
    "name": "ARROZ DOIDÃO",
    "category": "Acompanhamentos",
    "unit": "g",
    "rendimento": 900,
    "items": [
      {
        "ingredientName": "Arroz Branco Cozido",
        "unit": "g",
        "quantity": 720,
        "cost": 2.7
      },
      {
        "ingredientName": "Bacon Picado",
        "unit": "g",
        "quantity": 60,
        "cost": 1.44
      },
      {
        "ingredientName": "Cenoura Ralada",
        "unit": "g",
        "quantity": 60,
        "cost": 0.39
      },
      {
        "ingredientName": "Milho Verde",
        "unit": "g",
        "quantity": 60,
        "cost": 1.19
      }
    ],
    "totalCost": 5.72,
    "costPerUnit": 0.0064
  },
  {
    "id": "sub_23",
    "name": "FAROFA PANKO CROCANTE",
    "category": "Acompanhamentos",
    "unit": "g",
    "rendimento": 330,
    "items": [
      {
        "ingredientName": "Farinha Panko",
        "unit": "g",
        "quantity": 250,
        "cost": 3.75
      },
      {
        "ingredientName": "Sal",
        "unit": "g",
        "quantity": 10,
        "cost": 0.02
      },
      {
        "ingredientName": "Azeite",
        "unit": "ml",
        "quantity": 25,
        "cost": 2.28
      },
      {
        "ingredientName": "Alho",
        "unit": "g",
        "quantity": 30,
        "cost": 0.78
      },
      {
        "ingredientName": "Cebola",
        "unit": "g",
        "quantity": 140,
        "cost": 0.63
      }
    ],
    "totalCost": 7.46,
    "costPerUnit": 0.0226
  }
];

export const INITIAL_INGREDIENTS: Ingredient[] = [
  {
    "id": "ing_sub_1",
    "name": "RECHEIO DE FRANGO",
    "category": "Recheios Salgados",
    "unit": "kg",
    "costPerKg": 40.2,
    "cost": 0.0402,
    "isSubRecipe": true,
    "subRecipeId": "sub_1"
  },
  {
    "id": "ing_sub_2",
    "name": "CHOCOLATE AO LEITE",
    "category": "Doces & Coberturas",
    "unit": "kg",
    "costPerKg": 11.1,
    "cost": 0.0111,
    "isSubRecipe": true,
    "subRecipeId": "sub_2"
  },
  {
    "id": "ing_sub_3",
    "name": "PALHA ITALIANA",
    "category": "Sobremesas",
    "unit": "kg",
    "costPerKg": 13.4,
    "cost": 0.0134,
    "isSubRecipe": true,
    "subRecipeId": "sub_3"
  },
  {
    "id": "ing_sub_4",
    "name": "BRIGADEIRO LIMÃO",
    "category": "Doces & Coberturas",
    "unit": "kg",
    "costPerKg": 24.0,
    "cost": 0.024,
    "isSubRecipe": true,
    "subRecipeId": "sub_4"
  },
  {
    "id": "ing_sub_5",
    "name": "MOLHO MOSTARDA",
    "category": "Molhos",
    "unit": "kg",
    "costPerKg": 14.3,
    "cost": 0.0143,
    "isSubRecipe": true,
    "subRecipeId": "sub_5"
  },
  {
    "id": "ing_sub_6",
    "name": "CROUTONS",
    "category": "Acompanhamentos",
    "unit": "kg",
    "costPerKg": 21.0,
    "cost": 0.021,
    "isSubRecipe": true,
    "subRecipeId": "sub_6"
  },
  {
    "id": "ing_sub_7",
    "name": "FRANGO AO CURRY",
    "category": "Recheios Salgados",
    "unit": "kg",
    "costPerKg": 25.6,
    "cost": 0.0256,
    "isSubRecipe": true,
    "subRecipeId": "sub_7"
  },
  {
    "id": "ing_sub_8",
    "name": "CREME DE QUEIJOS",
    "category": "Queijos & Cremes",
    "unit": "kg",
    "costPerKg": 35.0,
    "cost": 0.035,
    "isSubRecipe": true,
    "subRecipeId": "sub_8"
  },
  {
    "id": "ing_sub_9",
    "name": "MARGARINA COM SALSA",
    "category": "Temperos & Gorduras",
    "unit": "kg",
    "costPerKg": 9.6,
    "cost": 0.0096,
    "isSubRecipe": true,
    "subRecipeId": "sub_9"
  },
  {
    "id": "ing_sub_10",
    "name": "MASSA LIQUIDA MEGA",
    "category": "Massas & Bases",
    "unit": "kg",
    "costPerKg": 5.1,
    "cost": 0.0051,
    "isSubRecipe": true,
    "subRecipeId": "sub_10"
  },
  {
    "id": "ing_sub_11",
    "name": "GOMA TAPIOCA",
    "category": "Massas & Bases",
    "unit": "kg",
    "costPerKg": 10.0,
    "cost": 0.01,
    "isSubRecipe": true,
    "subRecipeId": "sub_11"
  },
  {
    "id": "ing_sub_12",
    "name": "MATE DA CASA",
    "category": "Bebidas",
    "unit": "l",
    "costPerKg": 2.4,
    "cost": 0.0024,
    "isSubRecipe": true,
    "subRecipeId": "sub_12"
  },
  {
    "id": "ing_sub_13",
    "name": "OVO MEXIDO",
    "category": "Recheios Salgados",
    "unit": "kg",
    "costPerKg": 9.6,
    "cost": 0.0096,
    "isSubRecipe": true,
    "subRecipeId": "sub_13"
  },
  {
    "id": "ing_sub_14",
    "name": "CHILLI MEXICANO",
    "category": "Recheios Salgados",
    "unit": "kg",
    "costPerKg": 67.5,
    "cost": 0.0675,
    "isSubRecipe": true,
    "subRecipeId": "sub_14"
  },
  {
    "id": "ing_sub_15",
    "name": "CEBOLA CARAMELIZADA",
    "category": "Acompanhamentos",
    "unit": "kg",
    "costPerKg": 9.6,
    "cost": 0.0096,
    "isSubRecipe": true,
    "subRecipeId": "sub_15"
  },
  {
    "id": "ing_sub_16",
    "name": "MIX DE CASTANHAS",
    "category": "Complementos",
    "unit": "kg",
    "costPerKg": 34.5,
    "cost": 0.0345,
    "isSubRecipe": true,
    "subRecipeId": "sub_16"
  },
  {
    "id": "ing_sub_17",
    "name": "PURE DE BATATA",
    "category": "Acompanhamentos",
    "unit": "kg",
    "costPerKg": 11.2,
    "cost": 0.0112,
    "isSubRecipe": true,
    "subRecipeId": "sub_17"
  },
  {
    "id": "ing_sub_18",
    "name": "MOLHO TOMATE ARTESANAL",
    "category": "Molhos",
    "unit": "kg",
    "costPerKg": 10.1,
    "cost": 0.0101,
    "isSubRecipe": true,
    "subRecipeId": "sub_18"
  },
  {
    "id": "ing_sub_19",
    "name": "RECHEIO DE CAMARÃO",
    "category": "Recheios Salgados",
    "unit": "kg",
    "costPerKg": 68.8,
    "cost": 0.0688,
    "isSubRecipe": true,
    "subRecipeId": "sub_19"
  },
  {
    "id": "ing_sub_20",
    "name": "MOLHO CAESAR",
    "category": "Molhos",
    "unit": "kg",
    "costPerKg": 15.3,
    "cost": 0.0153,
    "isSubRecipe": true,
    "subRecipeId": "sub_20"
  },
  {
    "id": "ing_sub_21",
    "name": "ARROZ BRANCO",
    "category": "Acompanhamentos",
    "unit": "kg",
    "costPerKg": 3.8,
    "cost": 0.0038,
    "isSubRecipe": true,
    "subRecipeId": "sub_21"
  },
  {
    "id": "ing_sub_22",
    "name": "ARROZ DOIDÃO",
    "category": "Acompanhamentos",
    "unit": "kg",
    "costPerKg": 6.4,
    "cost": 0.0064,
    "isSubRecipe": true,
    "subRecipeId": "sub_22"
  },
  {
    "id": "ing_sub_23",
    "name": "FAROFA PANKO CROCANTE",
    "category": "Acompanhamentos",
    "unit": "kg",
    "costPerKg": 22.6,
    "cost": 0.0226,
    "isSubRecipe": true,
    "subRecipeId": "sub_23"
  },
  {
    "id": "ing_raw_1",
    "name": "Frango Inteiro / Peito",
    "category": "Carnes & Proteínas",
    "unit": "kg",
    "costPerKg": 27.99,
    "cost": 0.028,
    "isSubRecipe": false
  },
  {
    "id": "ing_raw_2",
    "name": "Carne Moída de Primeira",
    "category": "Carnes & Proteínas",
    "unit": "kg",
    "costPerKg": 53.9,
    "cost": 0.0539,
    "isSubRecipe": false
  },
  {
    "id": "ing_raw_3",
    "name": "Carne Seca Desfiada",
    "category": "Carnes & Proteínas",
    "unit": "kg",
    "costPerKg": 78.0,
    "cost": 0.078,
    "isSubRecipe": false
  },
  {
    "id": "ing_raw_4",
    "name": "Camarão Limpo",
    "category": "Carnes & Proteínas",
    "unit": "kg",
    "costPerKg": 85.8,
    "cost": 0.0858,
    "isSubRecipe": false
  },
  {
    "id": "ing_raw_5",
    "name": "Presunto Cozido",
    "category": "Frios & Queijos",
    "unit": "kg",
    "costPerKg": 19.9,
    "cost": 0.0199,
    "isSubRecipe": false
  },
  {
    "id": "ing_raw_6",
    "name": "Peito de Peru Defumado",
    "category": "Frios & Queijos",
    "unit": "kg",
    "costPerKg": 41.5,
    "cost": 0.0415,
    "isSubRecipe": false
  },
  {
    "id": "ing_raw_7",
    "name": "Muçarela Especial",
    "category": "Frios & Queijos",
    "unit": "kg",
    "costPerKg": 35.9,
    "cost": 0.0359,
    "isSubRecipe": false
  },
  {
    "id": "ing_raw_8",
    "name": "Queijo Minas Frescal",
    "category": "Frios & Queijos",
    "unit": "kg",
    "costPerKg": 28.9,
    "cost": 0.0289,
    "isSubRecipe": false
  },
  {
    "id": "ing_raw_9",
    "name": "Queijo Provolone Defumado",
    "category": "Frios & Queijos",
    "unit": "kg",
    "costPerKg": 45.8,
    "cost": 0.0458,
    "isSubRecipe": false
  },
  {
    "id": "ing_raw_10",
    "name": "Queijo Gorgonzola Nobre",
    "category": "Frios & Queijos",
    "unit": "kg",
    "costPerKg": 73.3,
    "cost": 0.0733,
    "isSubRecipe": false
  },
  {
    "id": "ing_raw_11",
    "name": "Queijo Parmesão Ralado",
    "category": "Frios & Queijos",
    "unit": "kg",
    "costPerKg": 46.9,
    "cost": 0.0469,
    "isSubRecipe": false
  },
  {
    "id": "ing_raw_12",
    "name": "Catupiry Original",
    "category": "Frios & Queijos",
    "unit": "kg",
    "costPerKg": 31.5,
    "cost": 0.0315,
    "isSubRecipe": false
  },
  {
    "id": "ing_raw_13",
    "name": "Cheddar Cremoso",
    "category": "Frios & Queijos",
    "unit": "kg",
    "costPerKg": 35.0,
    "cost": 0.035,
    "isSubRecipe": false
  },
  {
    "id": "ing_raw_14",
    "name": "Bacon Especial",
    "category": "Carnes & Proteínas",
    "unit": "kg",
    "costPerKg": 60.42,
    "cost": 0.0604,
    "isSubRecipe": false
  },
  {
    "id": "ing_raw_15",
    "name": "Calabresa Especial",
    "category": "Carnes & Proteínas",
    "unit": "kg",
    "costPerKg": 29.97,
    "cost": 0.03,
    "isSubRecipe": false
  },
  {
    "id": "ing_raw_16",
    "name": "Ovos Médios",
    "category": "Hortifruti & Ovos",
    "unit": "un",
    "costPerKg": 0.6,
    "cost": 0.6,
    "isSubRecipe": false
  },
  {
    "id": "ing_raw_17",
    "name": "Tomate Fresco",
    "category": "Hortifruti & Ovos",
    "unit": "kg",
    "costPerKg": 7.0,
    "cost": 0.007,
    "isSubRecipe": false
  },
  {
    "id": "ing_raw_18",
    "name": "Cebola",
    "category": "Hortifruti & Ovos",
    "unit": "kg",
    "costPerKg": 4.5,
    "cost": 0.0045,
    "isSubRecipe": false
  },
  {
    "id": "ing_raw_19",
    "name": "Alho Descascado",
    "category": "Hortifruti & Ovos",
    "unit": "kg",
    "costPerKg": 26.0,
    "cost": 0.026,
    "isSubRecipe": false
  },
  {
    "id": "ing_raw_20",
    "name": "Alho Poró",
    "category": "Hortifruti & Ovos",
    "unit": "kg",
    "costPerKg": 17.5,
    "cost": 0.0175,
    "isSubRecipe": false
  },
  {
    "id": "ing_raw_21",
    "name": "Palmito em Conserva",
    "category": "Conservas",
    "unit": "kg",
    "costPerKg": 36.0,
    "cost": 0.036,
    "isSubRecipe": false
  },
  {
    "id": "ing_raw_22",
    "name": "Milho Verde Conserva",
    "category": "Conservas",
    "unit": "kg",
    "costPerKg": 19.8,
    "cost": 0.0198,
    "isSubRecipe": false
  },
  {
    "id": "ing_raw_23",
    "name": "Azeitona Fatiada",
    "category": "Conservas",
    "unit": "kg",
    "costPerKg": 25.0,
    "cost": 0.025,
    "isSubRecipe": false
  },
  {
    "id": "ing_raw_24",
    "name": "Chocolate em Barra",
    "category": "Doces & Coberturas",
    "unit": "kg",
    "costPerKg": 12.2,
    "cost": 0.0122,
    "isSubRecipe": false
  },
  {
    "id": "ing_raw_25",
    "name": "Nutella Original",
    "category": "Doces & Coberturas",
    "unit": "kg",
    "costPerKg": 49.9,
    "cost": 0.0499,
    "isSubRecipe": false
  },
  {
    "id": "ing_raw_26",
    "name": "Doce de Leite Viçosa",
    "category": "Doces & Coberturas",
    "unit": "kg",
    "costPerKg": 24.5,
    "cost": 0.0245,
    "isSubRecipe": false
  },
  {
    "id": "ing_raw_27",
    "name": "Creme de Leite",
    "category": "Laticínios",
    "unit": "kg",
    "costPerKg": 7.83,
    "cost": 0.0078,
    "isSubRecipe": false
  },
  {
    "id": "ing_raw_28",
    "name": "Leite Condensado",
    "category": "Laticínios",
    "unit": "kg",
    "costPerKg": 12.5,
    "cost": 0.0125,
    "isSubRecipe": false
  },
  {
    "id": "ing_raw_29",
    "name": "Farinha de Trigo Especial",
    "category": "Secos & Farinhas",
    "unit": "kg",
    "costPerKg": 3.49,
    "cost": 0.0035,
    "isSubRecipe": false
  },
  {
    "id": "ing_raw_30",
    "name": "Mistura Ovo e Leite em Pó",
    "category": "Secos & Farinhas",
    "unit": "kg",
    "costPerKg": 55.0,
    "cost": 0.055,
    "isSubRecipe": false
  },
  {
    "id": "ing_raw_31",
    "name": "Goma de Tapioca Pura",
    "category": "Secos & Farinhas",
    "unit": "kg",
    "costPerKg": 9.98,
    "cost": 0.01,
    "isSubRecipe": false
  },
  {
    "id": "ing_raw_32",
    "name": "Margarina Culinária 80% lipídios",
    "category": "Gorduras & Óleos",
    "unit": "kg",
    "costPerKg": 9.7,
    "cost": 0.0097,
    "isSubRecipe": false
  },
  {
    "id": "ing_raw_33",
    "name": "Azeite Extra Virgem",
    "category": "Gorduras & Óleos",
    "unit": "l",
    "costPerKg": 35.0,
    "cost": 0.035,
    "isSubRecipe": false
  },
  {
    "id": "ing_raw_34",
    "name": "Açúcar Refinado",
    "category": "Secos & Farinhas",
    "unit": "kg",
    "costPerKg": 3.6,
    "cost": 0.0036,
    "isSubRecipe": false
  },
  {
    "id": "ing_raw_35",
    "name": "Sal Refinado",
    "category": "Secos & Farinhas",
    "unit": "kg",
    "costPerKg": 1.8,
    "cost": 0.0018,
    "isSubRecipe": false
  },
  {
    "id": "ing_raw_36",
    "name": "Banana Prata",
    "category": "Hortifruti & Ovos",
    "unit": "kg",
    "costPerKg": 6.0,
    "cost": 0.006,
    "isSubRecipe": false
  },
  {
    "id": "ing_raw_37",
    "name": "Morango Fresco",
    "category": "Hortifruti & Ovos",
    "unit": "kg",
    "costPerKg": 22.0,
    "cost": 0.022,
    "isSubRecipe": false
  },
  {
    "id": "ing_raw_38",
    "name": "Saco Viagem Kraft",
    "category": "Embalagens Delivery",
    "unit": "un",
    "costPerKg": 0.47,
    "cost": 0.47,
    "isSubRecipe": false
  },
  {
    "id": "ing_raw_39",
    "name": "Guardanapo Papel",
    "category": "Embalagens Delivery",
    "unit": "un",
    "costPerKg": 0.07,
    "cost": 0.07,
    "isSubRecipe": false
  },
  {
    "id": "ing_raw_40",
    "name": "Caixinha Viagem Crepe",
    "category": "Embalagens Delivery",
    "unit": "un",
    "costPerKg": 1.1,
    "cost": 1.1,
    "isSubRecipe": false
  },
  {
    "id": "ing_raw_41",
    "name": "Embalagem Meia Salada",
    "category": "Embalagens Delivery",
    "unit": "un",
    "costPerKg": 1.12,
    "cost": 1.12,
    "isSubRecipe": false
  },
  {
    "id": "ing_raw_42",
    "name": "Embalagem Salada Inteira",
    "category": "Embalagens Delivery",
    "unit": "un",
    "costPerKg": 1.85,
    "cost": 1.85,
    "isSubRecipe": false
  },
  {
    "id": "ing_raw_43",
    "name": "Lacre Viagem Segurança",
    "category": "Embalagens Delivery",
    "unit": "un",
    "costPerKg": 0.05,
    "cost": 0.05,
    "isSubRecipe": false
  },
  {
    "id": "ing_raw_44",
    "name": "Pote Manteiga / Molho",
    "category": "Embalagens Delivery",
    "unit": "un",
    "costPerKg": 0.41,
    "cost": 0.41,
    "isSubRecipe": false
  },
  {
    "id": "ing_raw_45",
    "name": "Garrafinha Suco 500 ml",
    "category": "Embalagens Delivery",
    "unit": "un",
    "costPerKg": 0.87,
    "cost": 0.87,
    "isSubRecipe": false
  },
  {
    "id": "ing_raw_46",
    "name": "Garrafinha Suco 300 ml",
    "category": "Embalagens Delivery",
    "unit": "un",
    "costPerKg": 1.26,
    "cost": 1.26,
    "isSubRecipe": false
  },
  {
    "id": "ing_raw_47",
    "name": "Copinho 50ml",
    "category": "Embalagens Delivery",
    "unit": "un",
    "costPerKg": 0.22,
    "cost": 0.22,
    "isSubRecipe": false
  },
  {
    "id": "ing_raw_48",
    "name": "Garfo/Faca Descartável",
    "category": "Embalagens Delivery",
    "unit": "un",
    "costPerKg": 0.64,
    "cost": 0.64,
    "isSubRecipe": false
  },
  {
    "id": "ing_raw_49",
    "name": "Lâmina de Bandeja Salão",
    "category": "Embalagens Salão",
    "unit": "un",
    "costPerKg": 0.07,
    "cost": 0.07,
    "isSubRecipe": false
  },
  {
    "id": "ing_raw_50",
    "name": "Saco de Talher Salão",
    "category": "Embalagens Salão",
    "unit": "un",
    "costPerKg": 0.08,
    "cost": 0.08,
    "isSubRecipe": false
  },
  {
    "id": "ing_raw_51",
    "name": "Kit Viagem",
    "category": "Embalagens Delivery",
    "unit": "un",
    "costPerKg": 0.81,
    "cost": 0.81,
    "isSubRecipe": false
  }
];

export const INITIAL_PRODUCTS: Product[] = [
  {
    "id": "prod_1",
    "name": "Crepe Frango com Catupiry",
    "classification": "Crepes Salgados Mega",
    "category": "Crepes Salgados Mega",
    "items": [
      {
        "ingredientName": "massa Mega",
        "unit": "g",
        "weight": 90,
        "cost": 0.49
      },
      {
        "ingredientName": "RECHEIO DE FRANGO",
        "unit": "g",
        "weight": 100,
        "cost": 4.02
      },
      {
        "ingredientName": "Catupiry Original",
        "unit": "g",
        "weight": 100,
        "cost": 3.15
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 10,
        "cost": 0.1
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_2",
    "name": "Crepe Peito de Peru com Minas",
    "classification": "Crepes Salgados Mega",
    "category": "Crepes Salgados Mega",
    "items": [
      {
        "ingredientName": "massa Mega",
        "unit": "g",
        "weight": 90,
        "cost": 0.49
      },
      {
        "ingredientName": "Peito de Peru",
        "unit": "g",
        "weight": 100,
        "cost": 4.15
      },
      {
        "ingredientName": "Queijo Minas",
        "unit": "g",
        "weight": 100,
        "cost": 2.89
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 10,
        "cost": 0.1
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_3",
    "name": "Crepe Mega Queijo com Presunto, Tomate e Orégano",
    "classification": "Crepes Salgados Mega",
    "category": "Crepes Salgados Mega",
    "items": [
      {
        "ingredientName": "massa Mega",
        "unit": "g",
        "weight": 90,
        "cost": 0.49
      },
      {
        "ingredientName": "Presunto",
        "unit": "g",
        "weight": 100,
        "cost": 1.99
      },
      {
        "ingredientName": "Muçarela",
        "unit": "g",
        "weight": 100,
        "cost": 3.59
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 10,
        "cost": 0.1
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_4",
    "name": "Crepe Mega Calabresa, Muçarela e Cebola",
    "classification": "Crepes Salgados Mega",
    "category": "Crepes Salgados Mega",
    "items": [
      {
        "ingredientName": "massa Mega",
        "unit": "g",
        "weight": 90,
        "cost": 0.49
      },
      {
        "ingredientName": "Calabresa Especial",
        "unit": "g",
        "weight": 100,
        "cost": 3
      },
      {
        "ingredientName": "Muçarela",
        "unit": "g",
        "weight": 100,
        "cost": 3.59
      },
      {
        "ingredientName": "Cebola",
        "unit": "g",
        "weight": 30,
        "cost": 0.14
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 10,
        "cost": 0.1
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_5",
    "name": "Crepe Mega Clássico",
    "classification": "Crepes Salgados Mega",
    "category": "Crepes Salgados Mega",
    "items": [
      {
        "ingredientName": "massa Mega",
        "unit": "g",
        "weight": 90,
        "cost": 0.49
      },
      {
        "ingredientName": "Presunto",
        "unit": "g",
        "weight": 100,
        "cost": 1.99
      },
      {
        "ingredientName": "Muçarela",
        "unit": "g",
        "weight": 100,
        "cost": 3.59
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 10,
        "cost": 0.1
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_6",
    "name": "Crepe Mega Sagaz",
    "classification": "Crepes Salgados Mega",
    "category": "Crepes Salgados Mega",
    "items": [
      {
        "ingredientName": "massa Mega",
        "unit": "g",
        "weight": 90,
        "cost": 0.49
      },
      {
        "ingredientName": "Presunto",
        "unit": "g",
        "weight": 100,
        "cost": 1.99
      },
      {
        "ingredientName": "Muçarela",
        "unit": "g",
        "weight": 100,
        "cost": 3.59
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 10,
        "cost": 0.1
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_7",
    "name": "Crepe Mega Provoleta",
    "classification": "Crepes Salgados Mega",
    "category": "Crepes Salgados Mega",
    "items": [
      {
        "ingredientName": "massa Mega",
        "unit": "g",
        "weight": 90,
        "cost": 0.49
      },
      {
        "ingredientName": "Presunto",
        "unit": "g",
        "weight": 100,
        "cost": 1.99
      },
      {
        "ingredientName": "Muçarela",
        "unit": "g",
        "weight": 100,
        "cost": 3.59
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 10,
        "cost": 0.1
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_8",
    "name": "Crepe Atrevido",
    "classification": "Crepes Salgados Mega",
    "category": "Crepes Salgados Mega",
    "items": [
      {
        "ingredientName": "massa Mega",
        "unit": "g",
        "weight": 90,
        "cost": 0.49
      },
      {
        "ingredientName": "Presunto",
        "unit": "g",
        "weight": 100,
        "cost": 1.99
      },
      {
        "ingredientName": "Muçarela",
        "unit": "g",
        "weight": 100,
        "cost": 3.59
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 10,
        "cost": 0.1
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_9",
    "name": "Crepe Jamaica",
    "classification": "Crepes Salgados Mega",
    "category": "Crepes Salgados Mega",
    "items": [
      {
        "ingredientName": "massa Mega",
        "unit": "g",
        "weight": 90,
        "cost": 0.49
      },
      {
        "ingredientName": "Presunto",
        "unit": "g",
        "weight": 100,
        "cost": 1.99
      },
      {
        "ingredientName": "Muçarela",
        "unit": "g",
        "weight": 100,
        "cost": 3.59
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 10,
        "cost": 0.1
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_10",
    "name": "Crepe Tranquilo",
    "classification": "Crepes Salgados Mega",
    "category": "Crepes Salgados Mega",
    "items": [
      {
        "ingredientName": "massa Mega",
        "unit": "g",
        "weight": 90,
        "cost": 0.49
      },
      {
        "ingredientName": "Presunto",
        "unit": "g",
        "weight": 100,
        "cost": 1.99
      },
      {
        "ingredientName": "Muçarela",
        "unit": "g",
        "weight": 100,
        "cost": 3.59
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 10,
        "cost": 0.1
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_11",
    "name": "Crepe Murruga",
    "classification": "Crepes Salgados Mega",
    "category": "Crepes Salgados Mega",
    "items": [
      {
        "ingredientName": "massa Mega",
        "unit": "g",
        "weight": 90,
        "cost": 0.49
      },
      {
        "ingredientName": "Presunto",
        "unit": "g",
        "weight": 100,
        "cost": 1.99
      },
      {
        "ingredientName": "Muçarela",
        "unit": "g",
        "weight": 100,
        "cost": 3.59
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 10,
        "cost": 0.1
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_12",
    "name": "Crepe Lasagna de Carne",
    "classification": "Crepes Salgados Mega",
    "category": "Crepes Salgados Mega",
    "items": [
      {
        "ingredientName": "massa Mega",
        "unit": "g",
        "weight": 90,
        "cost": 0.49
      },
      {
        "ingredientName": "Presunto",
        "unit": "g",
        "weight": 100,
        "cost": 1.99
      },
      {
        "ingredientName": "Muçarela",
        "unit": "g",
        "weight": 100,
        "cost": 3.59
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 10,
        "cost": 0.1
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_13",
    "name": "Crepe Parmegiana Frango",
    "classification": "Crepes Salgados Mega",
    "category": "Crepes Salgados Mega",
    "items": [
      {
        "ingredientName": "massa Mega",
        "unit": "g",
        "weight": 90,
        "cost": 0.49
      },
      {
        "ingredientName": "Presunto",
        "unit": "g",
        "weight": 100,
        "cost": 1.99
      },
      {
        "ingredientName": "Muçarela",
        "unit": "g",
        "weight": 100,
        "cost": 3.59
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 10,
        "cost": 0.1
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_14",
    "name": "Crepe Ovo Mexido Fininho",
    "classification": "Crepes Salgados Mega",
    "category": "Crepes Salgados Mega",
    "items": [
      {
        "ingredientName": "massa Mega",
        "unit": "g",
        "weight": 90,
        "cost": 0.49
      },
      {
        "ingredientName": "Presunto",
        "unit": "g",
        "weight": 100,
        "cost": 1.99
      },
      {
        "ingredientName": "Muçarela",
        "unit": "g",
        "weight": 100,
        "cost": 3.59
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 10,
        "cost": 0.1
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_15",
    "name": "Crepe Ovo Mexido Bacon Sarado",
    "classification": "Crepes Salgados Mega",
    "category": "Crepes Salgados Mega",
    "items": [
      {
        "ingredientName": "massa Mega",
        "unit": "g",
        "weight": 90,
        "cost": 0.49
      },
      {
        "ingredientName": "Presunto",
        "unit": "g",
        "weight": 100,
        "cost": 1.99
      },
      {
        "ingredientName": "Muçarela",
        "unit": "g",
        "weight": 100,
        "cost": 3.59
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 10,
        "cost": 0.1
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_16",
    "name": "Crepe Borogodó",
    "classification": "Crepes Salgados Mega",
    "category": "Crepes Salgados Mega",
    "items": [
      {
        "ingredientName": "massa Mega",
        "unit": "g",
        "weight": 90,
        "cost": 0.49
      },
      {
        "ingredientName": "Presunto",
        "unit": "g",
        "weight": 100,
        "cost": 1.99
      },
      {
        "ingredientName": "Muçarela",
        "unit": "g",
        "weight": 100,
        "cost": 3.59
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 10,
        "cost": 0.1
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_17",
    "name": "Crepe Chapado",
    "classification": "Crepes Salgados Mega",
    "category": "Crepes Salgados Mega",
    "items": [
      {
        "ingredientName": "massa Mega",
        "unit": "g",
        "weight": 90,
        "cost": 0.49
      },
      {
        "ingredientName": "Presunto",
        "unit": "g",
        "weight": 100,
        "cost": 1.99
      },
      {
        "ingredientName": "Muçarela",
        "unit": "g",
        "weight": 100,
        "cost": 3.59
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 10,
        "cost": 0.1
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_18",
    "name": "Crepe Frangozola",
    "classification": "Crepes Salgados Mega",
    "category": "Crepes Salgados Mega",
    "items": [
      {
        "ingredientName": "massa Mega",
        "unit": "g",
        "weight": 90,
        "cost": 0.49
      },
      {
        "ingredientName": "Presunto",
        "unit": "g",
        "weight": 100,
        "cost": 1.99
      },
      {
        "ingredientName": "Muçarela",
        "unit": "g",
        "weight": 100,
        "cost": 3.59
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 10,
        "cost": 0.1
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_19",
    "name": "Crepe Mega Jammin",
    "classification": "Crepes Salgados Mega",
    "category": "Crepes Salgados Mega",
    "items": [
      {
        "ingredientName": "massa Mega",
        "unit": "g",
        "weight": 90,
        "cost": 0.49
      },
      {
        "ingredientName": "Presunto",
        "unit": "g",
        "weight": 100,
        "cost": 1.99
      },
      {
        "ingredientName": "Muçarela",
        "unit": "g",
        "weight": 100,
        "cost": 3.59
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 10,
        "cost": 0.1
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_20",
    "name": "Crepe Mega Fala Serio",
    "classification": "Crepes Salgados Mega",
    "category": "Crepes Salgados Mega",
    "items": [
      {
        "ingredientName": "massa Mega",
        "unit": "g",
        "weight": 90,
        "cost": 0.49
      },
      {
        "ingredientName": "Presunto",
        "unit": "g",
        "weight": 100,
        "cost": 1.99
      },
      {
        "ingredientName": "Muçarela",
        "unit": "g",
        "weight": 100,
        "cost": 3.59
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 10,
        "cost": 0.1
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_21",
    "name": "Crepe Mega Surreal",
    "classification": "Crepes Salgados Mega",
    "category": "Crepes Salgados Mega",
    "items": [
      {
        "ingredientName": "massa Mega",
        "unit": "g",
        "weight": 90,
        "cost": 0.49
      },
      {
        "ingredientName": "Presunto",
        "unit": "g",
        "weight": 100,
        "cost": 1.99
      },
      {
        "ingredientName": "Muçarela",
        "unit": "g",
        "weight": 100,
        "cost": 3.59
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 10,
        "cost": 0.1
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_22",
    "name": "Crepe Chilli Mexicano",
    "classification": "Crepes Salgados Mega",
    "category": "Crepes Salgados Mega",
    "items": [
      {
        "ingredientName": "massa Mega",
        "unit": "g",
        "weight": 90,
        "cost": 0.49
      },
      {
        "ingredientName": "Presunto",
        "unit": "g",
        "weight": 100,
        "cost": 1.99
      },
      {
        "ingredientName": "Muçarela",
        "unit": "g",
        "weight": 100,
        "cost": 3.59
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 10,
        "cost": 0.1
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_23",
    "name": "Crepe Marrento",
    "classification": "Crepes Salgados Mega",
    "category": "Crepes Salgados Mega",
    "items": [
      {
        "ingredientName": "massa Mega",
        "unit": "g",
        "weight": 90,
        "cost": 0.49
      },
      {
        "ingredientName": "Presunto",
        "unit": "g",
        "weight": 100,
        "cost": 1.99
      },
      {
        "ingredientName": "Muçarela",
        "unit": "g",
        "weight": 100,
        "cost": 3.59
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 10,
        "cost": 0.1
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_24",
    "name": "Crepe Tipo Assim",
    "classification": "Crepes Salgados Mega",
    "category": "Crepes Salgados Mega",
    "items": [
      {
        "ingredientName": "massa Mega",
        "unit": "g",
        "weight": 90,
        "cost": 0.49
      },
      {
        "ingredientName": "Presunto",
        "unit": "g",
        "weight": 100,
        "cost": 1.99
      },
      {
        "ingredientName": "Muçarela",
        "unit": "g",
        "weight": 100,
        "cost": 3.59
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 10,
        "cost": 0.1
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_25",
    "name": "Crepe Mega Show de Bola",
    "classification": "Crepes Salgados Mega",
    "category": "Crepes Salgados Mega",
    "items": [
      {
        "ingredientName": "massa Mega",
        "unit": "g",
        "weight": 90,
        "cost": 0.49
      },
      {
        "ingredientName": "Presunto",
        "unit": "g",
        "weight": 100,
        "cost": 1.99
      },
      {
        "ingredientName": "Muçarela",
        "unit": "g",
        "weight": 100,
        "cost": 3.59
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 10,
        "cost": 0.1
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_26",
    "name": "Crepe Mega Jahé",
    "classification": "Crepes Salgados Mega",
    "category": "Crepes Salgados Mega",
    "items": [
      {
        "ingredientName": "massa Mega",
        "unit": "g",
        "weight": 90,
        "cost": 0.49
      },
      {
        "ingredientName": "Presunto",
        "unit": "g",
        "weight": 100,
        "cost": 1.99
      },
      {
        "ingredientName": "Muçarela",
        "unit": "g",
        "weight": 100,
        "cost": 3.59
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 10,
        "cost": 0.1
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_27",
    "name": "Crepe Camarão Catupiry",
    "classification": "Crepes Salgados Mega",
    "category": "Crepes Salgados Mega",
    "items": [
      {
        "ingredientName": "massa Mega",
        "unit": "g",
        "weight": 90,
        "cost": 0.49
      },
      {
        "ingredientName": "Presunto",
        "unit": "g",
        "weight": 100,
        "cost": 1.99
      },
      {
        "ingredientName": "Muçarela",
        "unit": "g",
        "weight": 100,
        "cost": 3.59
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 10,
        "cost": 0.1
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_28",
    "name": "Crepe Marola",
    "classification": "Crepes Salgados Mega",
    "category": "Crepes Salgados Mega",
    "items": [
      {
        "ingredientName": "massa Mega",
        "unit": "g",
        "weight": 90,
        "cost": 0.49
      },
      {
        "ingredientName": "Presunto",
        "unit": "g",
        "weight": 100,
        "cost": 1.99
      },
      {
        "ingredientName": "Muçarela",
        "unit": "g",
        "weight": 100,
        "cost": 3.59
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 10,
        "cost": 0.1
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_29",
    "name": "Crepe Nordestino",
    "classification": "Crepes Salgados Mega",
    "category": "Crepes Salgados Mega",
    "items": [
      {
        "ingredientName": "massa Mega",
        "unit": "g",
        "weight": 90,
        "cost": 0.49
      },
      {
        "ingredientName": "Presunto",
        "unit": "g",
        "weight": 100,
        "cost": 1.99
      },
      {
        "ingredientName": "Muçarela",
        "unit": "g",
        "weight": 100,
        "cost": 3.59
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 10,
        "cost": 0.1
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_30",
    "name": "Crepe Sinistro",
    "classification": "Crepes Salgados Mega",
    "category": "Crepes Salgados Mega",
    "items": [
      {
        "ingredientName": "massa Mega",
        "unit": "g",
        "weight": 90,
        "cost": 0.49
      },
      {
        "ingredientName": "Presunto",
        "unit": "g",
        "weight": 100,
        "cost": 1.99
      },
      {
        "ingredientName": "Muçarela",
        "unit": "g",
        "weight": 100,
        "cost": 3.59
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 10,
        "cost": 0.1
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_31",
    "name": "Crepe Mega Boi Chic",
    "classification": "Crepes Salgados Mega",
    "category": "Crepes Salgados Mega",
    "items": [
      {
        "ingredientName": "massa Mega",
        "unit": "g",
        "weight": 90,
        "cost": 0.49
      },
      {
        "ingredientName": "Presunto",
        "unit": "g",
        "weight": 100,
        "cost": 1.99
      },
      {
        "ingredientName": "Muçarela",
        "unit": "g",
        "weight": 100,
        "cost": 3.59
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 10,
        "cost": 0.1
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_32",
    "name": "Crepe Mega Marombeiro",
    "classification": "Crepes Salgados Mega",
    "category": "Crepes Salgados Mega",
    "items": [
      {
        "ingredientName": "massa Mega",
        "unit": "g",
        "weight": 90,
        "cost": 0.49
      },
      {
        "ingredientName": "Presunto",
        "unit": "g",
        "weight": 100,
        "cost": 1.99
      },
      {
        "ingredientName": "Muçarela",
        "unit": "g",
        "weight": 100,
        "cost": 3.59
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 10,
        "cost": 0.1
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_33",
    "name": "Crepe Mega Surfista",
    "classification": "Crepes Salgados Mega",
    "category": "Crepes Salgados Mega",
    "items": [
      {
        "ingredientName": "massa Mega",
        "unit": "g",
        "weight": 90,
        "cost": 0.49
      },
      {
        "ingredientName": "Presunto",
        "unit": "g",
        "weight": 100,
        "cost": 1.99
      },
      {
        "ingredientName": "Muçarela",
        "unit": "g",
        "weight": 100,
        "cost": 3.59
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 10,
        "cost": 0.1
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_34",
    "name": "Crepe Mega Bacana",
    "classification": "Crepes Salgados Mega",
    "category": "Crepes Salgados Mega",
    "items": [
      {
        "ingredientName": "massa Mega",
        "unit": "g",
        "weight": 90,
        "cost": 0.49
      },
      {
        "ingredientName": "Presunto",
        "unit": "g",
        "weight": 100,
        "cost": 1.99
      },
      {
        "ingredientName": "Muçarela",
        "unit": "g",
        "weight": 100,
        "cost": 3.59
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 10,
        "cost": 0.1
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_35",
    "name": "Crepe Midi Frango com Catupiry",
    "classification": "Crepes Salgados Midi",
    "category": "Crepes Salgados Midi",
    "items": [
      {
        "ingredientName": "massa Midi",
        "unit": "g",
        "weight": 50,
        "cost": 0.27
      },
      {
        "ingredientName": "RECHEIO DE FRANGO",
        "unit": "g",
        "weight": 75,
        "cost": 3.01
      },
      {
        "ingredientName": "Catupiry Original",
        "unit": "g",
        "weight": 75,
        "cost": 2.36
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 8,
        "cost": 0.08
      }
    ],
    "packagingItems": [],
    "storePrice": 27,
    "ifoodPrice": 33,
    "targetMarkup": 0
  },
  {
    "id": "prod_36",
    "name": "Crepe Midi Peito de Peru com Minas",
    "classification": "Crepes Salgados Midi",
    "category": "Crepes Salgados Midi",
    "items": [
      {
        "ingredientName": "massa Midi",
        "unit": "g",
        "weight": 50,
        "cost": 0.27
      },
      {
        "ingredientName": "Muçarela",
        "unit": "g",
        "weight": 75,
        "cost": 2.69
      },
      {
        "ingredientName": "Presunto",
        "unit": "g",
        "weight": 75,
        "cost": 1.49
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 8,
        "cost": 0.08
      }
    ],
    "packagingItems": [],
    "storePrice": 27,
    "ifoodPrice": 33,
    "targetMarkup": 0
  },
  {
    "id": "prod_37",
    "name": "Crepe Midi Queijo com Presunto, Tomate e Orégano",
    "classification": "Crepes Salgados Midi",
    "category": "Crepes Salgados Midi",
    "items": [
      {
        "ingredientName": "massa Midi",
        "unit": "g",
        "weight": 50,
        "cost": 0.27
      },
      {
        "ingredientName": "Muçarela",
        "unit": "g",
        "weight": 75,
        "cost": 2.69
      },
      {
        "ingredientName": "Presunto",
        "unit": "g",
        "weight": 75,
        "cost": 1.49
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 8,
        "cost": 0.08
      }
    ],
    "packagingItems": [],
    "storePrice": 27,
    "ifoodPrice": 33,
    "targetMarkup": 0
  },
  {
    "id": "prod_38",
    "name": "Crepe Midi Calabresa, Muçarela e Cebola",
    "classification": "Crepes Salgados Midi",
    "category": "Crepes Salgados Midi",
    "items": [
      {
        "ingredientName": "massa Midi",
        "unit": "g",
        "weight": 50,
        "cost": 0.27
      },
      {
        "ingredientName": "Muçarela",
        "unit": "g",
        "weight": 75,
        "cost": 2.69
      },
      {
        "ingredientName": "Presunto",
        "unit": "g",
        "weight": 75,
        "cost": 1.49
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 8,
        "cost": 0.08
      }
    ],
    "packagingItems": [],
    "storePrice": 27,
    "ifoodPrice": 33,
    "targetMarkup": 0
  },
  {
    "id": "prod_39",
    "name": "Crepe Midi Clássico",
    "classification": "Crepes Salgados Midi",
    "category": "Crepes Salgados Midi",
    "items": [
      {
        "ingredientName": "massa Midi",
        "unit": "g",
        "weight": 50,
        "cost": 0.27
      },
      {
        "ingredientName": "Muçarela",
        "unit": "g",
        "weight": 75,
        "cost": 2.69
      },
      {
        "ingredientName": "Presunto",
        "unit": "g",
        "weight": 75,
        "cost": 1.49
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 8,
        "cost": 0.08
      }
    ],
    "packagingItems": [],
    "storePrice": 27,
    "ifoodPrice": 33,
    "targetMarkup": 0
  },
  {
    "id": "prod_40",
    "name": "Crepe Midi Sagaz",
    "classification": "Crepes Salgados Midi",
    "category": "Crepes Salgados Midi",
    "items": [
      {
        "ingredientName": "massa Midi",
        "unit": "g",
        "weight": 50,
        "cost": 0.27
      },
      {
        "ingredientName": "Muçarela",
        "unit": "g",
        "weight": 75,
        "cost": 2.69
      },
      {
        "ingredientName": "Presunto",
        "unit": "g",
        "weight": 75,
        "cost": 1.49
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 8,
        "cost": 0.08
      }
    ],
    "packagingItems": [],
    "storePrice": 27,
    "ifoodPrice": 33,
    "targetMarkup": 0
  },
  {
    "id": "prod_41",
    "name": "Crepe Midi Provoleta",
    "classification": "Crepes Salgados Midi",
    "category": "Crepes Salgados Midi",
    "items": [
      {
        "ingredientName": "massa Midi",
        "unit": "g",
        "weight": 50,
        "cost": 0.27
      },
      {
        "ingredientName": "Muçarela",
        "unit": "g",
        "weight": 75,
        "cost": 2.69
      },
      {
        "ingredientName": "Presunto",
        "unit": "g",
        "weight": 75,
        "cost": 1.49
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 8,
        "cost": 0.08
      }
    ],
    "packagingItems": [],
    "storePrice": 27,
    "ifoodPrice": 33,
    "targetMarkup": 0
  },
  {
    "id": "prod_42",
    "name": "Crepe Midi Tranquilo",
    "classification": "Crepes Salgados Midi",
    "category": "Crepes Salgados Midi",
    "items": [
      {
        "ingredientName": "massa Midi",
        "unit": "g",
        "weight": 50,
        "cost": 0.27
      },
      {
        "ingredientName": "Muçarela",
        "unit": "g",
        "weight": 75,
        "cost": 2.69
      },
      {
        "ingredientName": "Presunto",
        "unit": "g",
        "weight": 75,
        "cost": 1.49
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 8,
        "cost": 0.08
      }
    ],
    "packagingItems": [],
    "storePrice": 27,
    "ifoodPrice": 33,
    "targetMarkup": 0
  },
  {
    "id": "prod_43",
    "name": "Crepe Midi Atrevido",
    "classification": "Crepes Salgados Midi",
    "category": "Crepes Salgados Midi",
    "items": [
      {
        "ingredientName": "massa Midi",
        "unit": "g",
        "weight": 50,
        "cost": 0.27
      },
      {
        "ingredientName": "Muçarela",
        "unit": "g",
        "weight": 75,
        "cost": 2.69
      },
      {
        "ingredientName": "Presunto",
        "unit": "g",
        "weight": 75,
        "cost": 1.49
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 8,
        "cost": 0.08
      }
    ],
    "packagingItems": [],
    "storePrice": 27,
    "ifoodPrice": 33,
    "targetMarkup": 0
  },
  {
    "id": "prod_44",
    "name": "Crepe Midi Jamaica",
    "classification": "Crepes Salgados Midi",
    "category": "Crepes Salgados Midi",
    "items": [
      {
        "ingredientName": "massa Midi",
        "unit": "g",
        "weight": 50,
        "cost": 0.27
      },
      {
        "ingredientName": "Muçarela",
        "unit": "g",
        "weight": 75,
        "cost": 2.69
      },
      {
        "ingredientName": "Presunto",
        "unit": "g",
        "weight": 75,
        "cost": 1.49
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 8,
        "cost": 0.08
      }
    ],
    "packagingItems": [],
    "storePrice": 27,
    "ifoodPrice": 33,
    "targetMarkup": 0
  },
  {
    "id": "prod_45",
    "name": "Crepe Midi Murruga",
    "classification": "Crepes Salgados Midi",
    "category": "Crepes Salgados Midi",
    "items": [
      {
        "ingredientName": "massa Midi",
        "unit": "g",
        "weight": 50,
        "cost": 0.27
      },
      {
        "ingredientName": "Muçarela",
        "unit": "g",
        "weight": 75,
        "cost": 2.69
      },
      {
        "ingredientName": "Presunto",
        "unit": "g",
        "weight": 75,
        "cost": 1.49
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 8,
        "cost": 0.08
      }
    ],
    "packagingItems": [],
    "storePrice": 27,
    "ifoodPrice": 33,
    "targetMarkup": 0
  },
  {
    "id": "prod_46",
    "name": "Crepe Midi Lasagna de Carne",
    "classification": "Crepes Salgados Midi",
    "category": "Crepes Salgados Midi",
    "items": [
      {
        "ingredientName": "massa Midi",
        "unit": "g",
        "weight": 50,
        "cost": 0.27
      },
      {
        "ingredientName": "Muçarela",
        "unit": "g",
        "weight": 75,
        "cost": 2.69
      },
      {
        "ingredientName": "Presunto",
        "unit": "g",
        "weight": 75,
        "cost": 1.49
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 8,
        "cost": 0.08
      }
    ],
    "packagingItems": [],
    "storePrice": 27,
    "ifoodPrice": 33,
    "targetMarkup": 0
  },
  {
    "id": "prod_47",
    "name": "Crepe Midi Parmegiana Frango",
    "classification": "Crepes Salgados Midi",
    "category": "Crepes Salgados Midi",
    "items": [
      {
        "ingredientName": "massa Midi",
        "unit": "g",
        "weight": 50,
        "cost": 0.27
      },
      {
        "ingredientName": "Muçarela",
        "unit": "g",
        "weight": 75,
        "cost": 2.69
      },
      {
        "ingredientName": "Presunto",
        "unit": "g",
        "weight": 75,
        "cost": 1.49
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 8,
        "cost": 0.08
      }
    ],
    "packagingItems": [],
    "storePrice": 27,
    "ifoodPrice": 33,
    "targetMarkup": 0
  },
  {
    "id": "prod_48",
    "name": "Crepe Midi Ovo Sarado",
    "classification": "Crepes Salgados Midi",
    "category": "Crepes Salgados Midi",
    "items": [
      {
        "ingredientName": "massa Midi",
        "unit": "g",
        "weight": 50,
        "cost": 0.27
      },
      {
        "ingredientName": "Muçarela",
        "unit": "g",
        "weight": 75,
        "cost": 2.69
      },
      {
        "ingredientName": "Presunto",
        "unit": "g",
        "weight": 75,
        "cost": 1.49
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 8,
        "cost": 0.08
      }
    ],
    "packagingItems": [],
    "storePrice": 27,
    "ifoodPrice": 33,
    "targetMarkup": 0
  },
  {
    "id": "prod_49",
    "name": "Crepe Midi Fininho",
    "classification": "Crepes Salgados Midi",
    "category": "Crepes Salgados Midi",
    "items": [
      {
        "ingredientName": "massa Midi",
        "unit": "g",
        "weight": 50,
        "cost": 0.27
      },
      {
        "ingredientName": "Muçarela",
        "unit": "g",
        "weight": 75,
        "cost": 2.69
      },
      {
        "ingredientName": "Presunto",
        "unit": "g",
        "weight": 75,
        "cost": 1.49
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 8,
        "cost": 0.08
      }
    ],
    "packagingItems": [],
    "storePrice": 27,
    "ifoodPrice": 33,
    "targetMarkup": 0
  },
  {
    "id": "prod_50",
    "name": "Crepe Midi Chapado",
    "classification": "Crepes Salgados Midi",
    "category": "Crepes Salgados Midi",
    "items": [
      {
        "ingredientName": "massa Midi",
        "unit": "g",
        "weight": 50,
        "cost": 0.27
      },
      {
        "ingredientName": "Muçarela",
        "unit": "g",
        "weight": 75,
        "cost": 2.69
      },
      {
        "ingredientName": "Presunto",
        "unit": "g",
        "weight": 75,
        "cost": 1.49
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 8,
        "cost": 0.08
      }
    ],
    "packagingItems": [],
    "storePrice": 27,
    "ifoodPrice": 33,
    "targetMarkup": 0
  },
  {
    "id": "prod_51",
    "name": "Crepe Midi Frangozola",
    "classification": "Crepes Salgados Midi",
    "category": "Crepes Salgados Midi",
    "items": [
      {
        "ingredientName": "massa Midi",
        "unit": "g",
        "weight": 50,
        "cost": 0.27
      },
      {
        "ingredientName": "Muçarela",
        "unit": "g",
        "weight": 75,
        "cost": 2.69
      },
      {
        "ingredientName": "Presunto",
        "unit": "g",
        "weight": 75,
        "cost": 1.49
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 8,
        "cost": 0.08
      }
    ],
    "packagingItems": [],
    "storePrice": 27,
    "ifoodPrice": 33,
    "targetMarkup": 0
  },
  {
    "id": "prod_52",
    "name": "Crepe Midi Borogodó",
    "classification": "Crepes Salgados Midi",
    "category": "Crepes Salgados Midi",
    "items": [
      {
        "ingredientName": "massa Midi",
        "unit": "g",
        "weight": 50,
        "cost": 0.27
      },
      {
        "ingredientName": "Muçarela",
        "unit": "g",
        "weight": 75,
        "cost": 2.69
      },
      {
        "ingredientName": "Presunto",
        "unit": "g",
        "weight": 75,
        "cost": 1.49
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 8,
        "cost": 0.08
      }
    ],
    "packagingItems": [],
    "storePrice": 27,
    "ifoodPrice": 33,
    "targetMarkup": 0
  },
  {
    "id": "prod_53",
    "name": "Crepe Midi Jammin",
    "classification": "Crepes Salgados Midi",
    "category": "Crepes Salgados Midi",
    "items": [
      {
        "ingredientName": "massa Midi",
        "unit": "g",
        "weight": 50,
        "cost": 0.27
      },
      {
        "ingredientName": "Muçarela",
        "unit": "g",
        "weight": 75,
        "cost": 2.69
      },
      {
        "ingredientName": "Presunto",
        "unit": "g",
        "weight": 75,
        "cost": 1.49
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 8,
        "cost": 0.08
      }
    ],
    "packagingItems": [],
    "storePrice": 27,
    "ifoodPrice": 33,
    "targetMarkup": 0
  },
  {
    "id": "prod_54",
    "name": "Crepe Midi Fala Serio",
    "classification": "Crepes Salgados Midi",
    "category": "Crepes Salgados Midi",
    "items": [
      {
        "ingredientName": "massa Midi",
        "unit": "g",
        "weight": 50,
        "cost": 0.27
      },
      {
        "ingredientName": "Muçarela",
        "unit": "g",
        "weight": 75,
        "cost": 2.69
      },
      {
        "ingredientName": "Presunto",
        "unit": "g",
        "weight": 75,
        "cost": 1.49
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 8,
        "cost": 0.08
      }
    ],
    "packagingItems": [],
    "storePrice": 27,
    "ifoodPrice": 33,
    "targetMarkup": 0
  },
  {
    "id": "prod_55",
    "name": "Crepe Midi Surreal",
    "classification": "Crepes Salgados Midi",
    "category": "Crepes Salgados Midi",
    "items": [
      {
        "ingredientName": "massa Midi",
        "unit": "g",
        "weight": 50,
        "cost": 0.27
      },
      {
        "ingredientName": "Muçarela",
        "unit": "g",
        "weight": 75,
        "cost": 2.69
      },
      {
        "ingredientName": "Presunto",
        "unit": "g",
        "weight": 75,
        "cost": 1.49
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 8,
        "cost": 0.08
      }
    ],
    "packagingItems": [],
    "storePrice": 27,
    "ifoodPrice": 33,
    "targetMarkup": 0
  },
  {
    "id": "prod_56",
    "name": "Crepe Midi Chilli Mexicano",
    "classification": "Crepes Salgados Midi",
    "category": "Crepes Salgados Midi",
    "items": [
      {
        "ingredientName": "massa Midi",
        "unit": "g",
        "weight": 50,
        "cost": 0.27
      },
      {
        "ingredientName": "Muçarela",
        "unit": "g",
        "weight": 75,
        "cost": 2.69
      },
      {
        "ingredientName": "Presunto",
        "unit": "g",
        "weight": 75,
        "cost": 1.49
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 8,
        "cost": 0.08
      }
    ],
    "packagingItems": [],
    "storePrice": 27,
    "ifoodPrice": 33,
    "targetMarkup": 0
  },
  {
    "id": "prod_57",
    "name": "Crepe Midi Marrento",
    "classification": "Crepes Salgados Midi",
    "category": "Crepes Salgados Midi",
    "items": [
      {
        "ingredientName": "massa Midi",
        "unit": "g",
        "weight": 50,
        "cost": 0.27
      },
      {
        "ingredientName": "Muçarela",
        "unit": "g",
        "weight": 75,
        "cost": 2.69
      },
      {
        "ingredientName": "Presunto",
        "unit": "g",
        "weight": 75,
        "cost": 1.49
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 8,
        "cost": 0.08
      }
    ],
    "packagingItems": [],
    "storePrice": 27,
    "ifoodPrice": 33,
    "targetMarkup": 0
  },
  {
    "id": "prod_58",
    "name": "Crepe Midi Tipo Assim",
    "classification": "Crepes Salgados Midi",
    "category": "Crepes Salgados Midi",
    "items": [
      {
        "ingredientName": "massa Midi",
        "unit": "g",
        "weight": 50,
        "cost": 0.27
      },
      {
        "ingredientName": "Muçarela",
        "unit": "g",
        "weight": 75,
        "cost": 2.69
      },
      {
        "ingredientName": "Presunto",
        "unit": "g",
        "weight": 75,
        "cost": 1.49
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 8,
        "cost": 0.08
      }
    ],
    "packagingItems": [],
    "storePrice": 27,
    "ifoodPrice": 33,
    "targetMarkup": 0
  },
  {
    "id": "prod_59",
    "name": "Crepe Midi Show de Bola",
    "classification": "Crepes Salgados Midi",
    "category": "Crepes Salgados Midi",
    "items": [
      {
        "ingredientName": "massa Midi",
        "unit": "g",
        "weight": 50,
        "cost": 0.27
      },
      {
        "ingredientName": "Muçarela",
        "unit": "g",
        "weight": 75,
        "cost": 2.69
      },
      {
        "ingredientName": "Presunto",
        "unit": "g",
        "weight": 75,
        "cost": 1.49
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 8,
        "cost": 0.08
      }
    ],
    "packagingItems": [],
    "storePrice": 27,
    "ifoodPrice": 33,
    "targetMarkup": 0
  },
  {
    "id": "prod_60",
    "name": "Crepe Midi Jaé",
    "classification": "Crepes Salgados Midi",
    "category": "Crepes Salgados Midi",
    "items": [
      {
        "ingredientName": "massa Midi",
        "unit": "g",
        "weight": 50,
        "cost": 0.27
      },
      {
        "ingredientName": "Muçarela",
        "unit": "g",
        "weight": 75,
        "cost": 2.69
      },
      {
        "ingredientName": "Presunto",
        "unit": "g",
        "weight": 75,
        "cost": 1.49
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 8,
        "cost": 0.08
      }
    ],
    "packagingItems": [],
    "storePrice": 27,
    "ifoodPrice": 33,
    "targetMarkup": 0
  },
  {
    "id": "prod_61",
    "name": "Crepe Midi Marola",
    "classification": "Crepes Salgados Midi",
    "category": "Crepes Salgados Midi",
    "items": [
      {
        "ingredientName": "massa Midi",
        "unit": "g",
        "weight": 50,
        "cost": 0.27
      },
      {
        "ingredientName": "Muçarela",
        "unit": "g",
        "weight": 75,
        "cost": 2.69
      },
      {
        "ingredientName": "Presunto",
        "unit": "g",
        "weight": 75,
        "cost": 1.49
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 8,
        "cost": 0.08
      }
    ],
    "packagingItems": [],
    "storePrice": 27,
    "ifoodPrice": 33,
    "targetMarkup": 0
  },
  {
    "id": "prod_62",
    "name": "Crepe Midi Camarão Catupiry",
    "classification": "Crepes Salgados Midi",
    "category": "Crepes Salgados Midi",
    "items": [
      {
        "ingredientName": "massa Midi",
        "unit": "g",
        "weight": 50,
        "cost": 0.27
      },
      {
        "ingredientName": "Muçarela",
        "unit": "g",
        "weight": 75,
        "cost": 2.69
      },
      {
        "ingredientName": "Presunto",
        "unit": "g",
        "weight": 75,
        "cost": 1.49
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 8,
        "cost": 0.08
      }
    ],
    "packagingItems": [],
    "storePrice": 27,
    "ifoodPrice": 33,
    "targetMarkup": 0
  },
  {
    "id": "prod_63",
    "name": "Crepe Midi Sinistro",
    "classification": "Crepes Salgados Midi",
    "category": "Crepes Salgados Midi",
    "items": [
      {
        "ingredientName": "massa Midi",
        "unit": "g",
        "weight": 50,
        "cost": 0.27
      },
      {
        "ingredientName": "Muçarela",
        "unit": "g",
        "weight": 75,
        "cost": 2.69
      },
      {
        "ingredientName": "Presunto",
        "unit": "g",
        "weight": 75,
        "cost": 1.49
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 8,
        "cost": 0.08
      }
    ],
    "packagingItems": [],
    "storePrice": 27,
    "ifoodPrice": 33,
    "targetMarkup": 0
  },
  {
    "id": "prod_64",
    "name": "Crepe Midi Nordestino",
    "classification": "Crepes Salgados Midi",
    "category": "Crepes Salgados Midi",
    "items": [
      {
        "ingredientName": "massa Midi",
        "unit": "g",
        "weight": 50,
        "cost": 0.27
      },
      {
        "ingredientName": "Muçarela",
        "unit": "g",
        "weight": 75,
        "cost": 2.69
      },
      {
        "ingredientName": "Presunto",
        "unit": "g",
        "weight": 75,
        "cost": 1.49
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 8,
        "cost": 0.08
      }
    ],
    "packagingItems": [],
    "storePrice": 27,
    "ifoodPrice": 33,
    "targetMarkup": 0
  },
  {
    "id": "prod_65",
    "name": "Crepe Midi Boi Chic",
    "classification": "Crepes Salgados Midi",
    "category": "Crepes Salgados Midi",
    "items": [
      {
        "ingredientName": "massa Midi",
        "unit": "g",
        "weight": 50,
        "cost": 0.27
      },
      {
        "ingredientName": "Muçarela",
        "unit": "g",
        "weight": 75,
        "cost": 2.69
      },
      {
        "ingredientName": "Presunto",
        "unit": "g",
        "weight": 75,
        "cost": 1.49
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 8,
        "cost": 0.08
      }
    ],
    "packagingItems": [],
    "storePrice": 27,
    "ifoodPrice": 33,
    "targetMarkup": 0
  },
  {
    "id": "prod_66",
    "name": "Crepe Midi Marombeiro",
    "classification": "Crepes Salgados Midi",
    "category": "Crepes Salgados Midi",
    "items": [
      {
        "ingredientName": "massa Midi",
        "unit": "g",
        "weight": 50,
        "cost": 0.27
      },
      {
        "ingredientName": "Muçarela",
        "unit": "g",
        "weight": 75,
        "cost": 2.69
      },
      {
        "ingredientName": "Presunto",
        "unit": "g",
        "weight": 75,
        "cost": 1.49
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 8,
        "cost": 0.08
      }
    ],
    "packagingItems": [],
    "storePrice": 27,
    "ifoodPrice": 33,
    "targetMarkup": 0
  },
  {
    "id": "prod_67",
    "name": "Crepe Midi Surfista",
    "classification": "Crepes Salgados Midi",
    "category": "Crepes Salgados Midi",
    "items": [
      {
        "ingredientName": "massa Midi",
        "unit": "g",
        "weight": 50,
        "cost": 0.27
      },
      {
        "ingredientName": "Muçarela",
        "unit": "g",
        "weight": 75,
        "cost": 2.69
      },
      {
        "ingredientName": "Presunto",
        "unit": "g",
        "weight": 75,
        "cost": 1.49
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 8,
        "cost": 0.08
      }
    ],
    "packagingItems": [],
    "storePrice": 27,
    "ifoodPrice": 33,
    "targetMarkup": 0
  },
  {
    "id": "prod_68",
    "name": "Crepe Midi Bacana",
    "classification": "Crepes Salgados Midi",
    "category": "Crepes Salgados Midi",
    "items": [
      {
        "ingredientName": "massa Midi",
        "unit": "g",
        "weight": 50,
        "cost": 0.27
      },
      {
        "ingredientName": "Muçarela",
        "unit": "g",
        "weight": 75,
        "cost": 2.69
      },
      {
        "ingredientName": "Presunto",
        "unit": "g",
        "weight": 75,
        "cost": 1.49
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 8,
        "cost": 0.08
      }
    ],
    "packagingItems": [],
    "storePrice": 27,
    "ifoodPrice": 33,
    "targetMarkup": 0
  },
  {
    "id": "prod_69",
    "name": "Crepe Mega Chocolate",
    "classification": "Crepes Doces Mega",
    "category": "Crepes Doces Mega",
    "items": [
      {
        "ingredientName": "massa Mega",
        "unit": "g",
        "weight": 90,
        "cost": 0.49
      },
      {
        "ingredientName": "CHOCOLATE AO LEITE",
        "unit": "g",
        "weight": 110,
        "cost": 3.94
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 10,
        "cost": 0.1
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_70",
    "name": "Crepe Mega Brigadeiro Branco",
    "classification": "Crepes Doces Mega",
    "category": "Crepes Doces Mega",
    "items": [
      {
        "ingredientName": "massa Mega",
        "unit": "g",
        "weight": 90,
        "cost": 0.49
      },
      {
        "ingredientName": "CHOCOLATE AO LEITE",
        "unit": "g",
        "weight": 110,
        "cost": 3.94
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 10,
        "cost": 0.1
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_71",
    "name": "Crepe Mega Casadinho",
    "classification": "Crepes Doces Mega",
    "category": "Crepes Doces Mega",
    "items": [
      {
        "ingredientName": "massa Mega",
        "unit": "g",
        "weight": 90,
        "cost": 0.49
      },
      {
        "ingredientName": "CHOCOLATE AO LEITE",
        "unit": "g",
        "weight": 110,
        "cost": 3.94
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 10,
        "cost": 0.1
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_72",
    "name": "Crepe Mega Morangolate",
    "classification": "Crepes Doces Mega",
    "category": "Crepes Doces Mega",
    "items": [
      {
        "ingredientName": "massa Mega",
        "unit": "g",
        "weight": 90,
        "cost": 0.49
      },
      {
        "ingredientName": "CHOCOLATE AO LEITE",
        "unit": "g",
        "weight": 110,
        "cost": 3.94
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 10,
        "cost": 0.1
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_73",
    "name": "Crepe Mega Ninguém Merece",
    "classification": "Crepes Doces Mega",
    "category": "Crepes Doces Mega",
    "items": [
      {
        "ingredientName": "massa Mega",
        "unit": "g",
        "weight": 90,
        "cost": 0.49
      },
      {
        "ingredientName": "CHOCOLATE AO LEITE",
        "unit": "g",
        "weight": 110,
        "cost": 3.94
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 10,
        "cost": 0.1
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_74",
    "name": "Crepe Mega Hawai",
    "classification": "Crepes Doces Mega",
    "category": "Crepes Doces Mega",
    "items": [
      {
        "ingredientName": "massa Mega",
        "unit": "g",
        "weight": 90,
        "cost": 0.49
      },
      {
        "ingredientName": "CHOCOLATE AO LEITE",
        "unit": "g",
        "weight": 110,
        "cost": 3.94
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 10,
        "cost": 0.1
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_75",
    "name": "Crepe Mega Martinica",
    "classification": "Crepes Doces Mega",
    "category": "Crepes Doces Mega",
    "items": [
      {
        "ingredientName": "massa Mega",
        "unit": "g",
        "weight": 90,
        "cost": 0.49
      },
      {
        "ingredientName": "CHOCOLATE AO LEITE",
        "unit": "g",
        "weight": 110,
        "cost": 3.94
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 10,
        "cost": 0.1
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_76",
    "name": "Crepe Mega Que Beleza",
    "classification": "Crepes Doces Mega",
    "category": "Crepes Doces Mega",
    "items": [
      {
        "ingredientName": "massa Mega",
        "unit": "g",
        "weight": 90,
        "cost": 0.49
      },
      {
        "ingredientName": "CHOCOLATE AO LEITE",
        "unit": "g",
        "weight": 110,
        "cost": 3.94
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 10,
        "cost": 0.1
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_77",
    "name": "Crepe Mega Banoffe",
    "classification": "Crepes Doces Mega",
    "category": "Crepes Doces Mega",
    "items": [
      {
        "ingredientName": "massa Mega",
        "unit": "g",
        "weight": 90,
        "cost": 0.49
      },
      {
        "ingredientName": "CHOCOLATE AO LEITE",
        "unit": "g",
        "weight": 110,
        "cost": 3.94
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 10,
        "cost": 0.1
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_78",
    "name": "Crepe Mega Churros",
    "classification": "Crepes Doces Mega",
    "category": "Crepes Doces Mega",
    "items": [
      {
        "ingredientName": "massa Mega",
        "unit": "g",
        "weight": 90,
        "cost": 0.49
      },
      {
        "ingredientName": "CHOCOLATE AO LEITE",
        "unit": "g",
        "weight": 110,
        "cost": 3.94
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 10,
        "cost": 0.1
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_79",
    "name": "Crepe Mega Trembão",
    "classification": "Crepes Doces Mega",
    "category": "Crepes Doces Mega",
    "items": [
      {
        "ingredientName": "massa Mega",
        "unit": "g",
        "weight": 90,
        "cost": 0.49
      },
      {
        "ingredientName": "CHOCOLATE AO LEITE",
        "unit": "g",
        "weight": 110,
        "cost": 3.94
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 10,
        "cost": 0.1
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_80",
    "name": "Crepe Mega Tortura",
    "classification": "Crepes Doces Mega",
    "category": "Crepes Doces Mega",
    "items": [
      {
        "ingredientName": "massa Mega",
        "unit": "g",
        "weight": 90,
        "cost": 0.49
      },
      {
        "ingredientName": "CHOCOLATE AO LEITE",
        "unit": "g",
        "weight": 110,
        "cost": 3.94
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 10,
        "cost": 0.1
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_81",
    "name": "Crepe Mega Fissura",
    "classification": "Crepes Doces Mega",
    "category": "Crepes Doces Mega",
    "items": [
      {
        "ingredientName": "massa Mega",
        "unit": "g",
        "weight": 90,
        "cost": 0.49
      },
      {
        "ingredientName": "CHOCOLATE AO LEITE",
        "unit": "g",
        "weight": 110,
        "cost": 3.94
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 10,
        "cost": 0.1
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_82",
    "name": "Crepe Mega Palha Italiana",
    "classification": "Crepes Doces Mega",
    "category": "Crepes Doces Mega",
    "items": [
      {
        "ingredientName": "massa Mega",
        "unit": "g",
        "weight": 90,
        "cost": 0.49
      },
      {
        "ingredientName": "CHOCOLATE AO LEITE",
        "unit": "g",
        "weight": 110,
        "cost": 3.94
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 10,
        "cost": 0.1
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_83",
    "name": "Crepe Mega Torta Limão",
    "classification": "Crepes Doces Mega",
    "category": "Crepes Doces Mega",
    "items": [
      {
        "ingredientName": "massa Mega",
        "unit": "g",
        "weight": 90,
        "cost": 0.49
      },
      {
        "ingredientName": "CHOCOLATE AO LEITE",
        "unit": "g",
        "weight": 110,
        "cost": 3.94
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 10,
        "cost": 0.1
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_84",
    "name": "Crepe Mega Julieta",
    "classification": "Crepes Doces Mega",
    "category": "Crepes Doces Mega",
    "items": [
      {
        "ingredientName": "massa Mega",
        "unit": "g",
        "weight": 90,
        "cost": 0.49
      },
      {
        "ingredientName": "CHOCOLATE AO LEITE",
        "unit": "g",
        "weight": 110,
        "cost": 3.94
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 10,
        "cost": 0.1
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_85",
    "name": "Crepe Mega Nativo",
    "classification": "Crepes Doces Mega",
    "category": "Crepes Doces Mega",
    "items": [
      {
        "ingredientName": "massa Mega",
        "unit": "g",
        "weight": 90,
        "cost": 0.49
      },
      {
        "ingredientName": "CHOCOLATE AO LEITE",
        "unit": "g",
        "weight": 110,
        "cost": 3.94
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 10,
        "cost": 0.1
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_86",
    "name": "Crepe Mega Torta Abacaxi com Coco",
    "classification": "Crepes Doces Mega",
    "category": "Crepes Doces Mega",
    "items": [
      {
        "ingredientName": "massa Mega",
        "unit": "g",
        "weight": 90,
        "cost": 0.49
      },
      {
        "ingredientName": "CHOCOLATE AO LEITE",
        "unit": "g",
        "weight": 110,
        "cost": 3.94
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 10,
        "cost": 0.1
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_87",
    "name": "Crepe Mega Nutella",
    "classification": "Crepes Doces Mega",
    "category": "Crepes Doces Mega",
    "items": [
      {
        "ingredientName": "massa Mega",
        "unit": "g",
        "weight": 90,
        "cost": 0.49
      },
      {
        "ingredientName": "CHOCOLATE AO LEITE",
        "unit": "g",
        "weight": 110,
        "cost": 3.94
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 10,
        "cost": 0.1
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_88",
    "name": "Crepe Mega Delirio",
    "classification": "Crepes Doces Mega",
    "category": "Crepes Doces Mega",
    "items": [
      {
        "ingredientName": "massa Mega",
        "unit": "g",
        "weight": 90,
        "cost": 0.49
      },
      {
        "ingredientName": "CHOCOLATE AO LEITE",
        "unit": "g",
        "weight": 110,
        "cost": 3.94
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 10,
        "cost": 0.1
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_89",
    "name": "Crepe Mega Tentação",
    "classification": "Crepes Doces Mega",
    "category": "Crepes Doces Mega",
    "items": [
      {
        "ingredientName": "massa Mega",
        "unit": "g",
        "weight": 90,
        "cost": 0.49
      },
      {
        "ingredientName": "CHOCOLATE AO LEITE",
        "unit": "g",
        "weight": 110,
        "cost": 3.94
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 10,
        "cost": 0.1
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_90",
    "name": "Crepe Mega É Quente",
    "classification": "Crepes Doces Mega",
    "category": "Crepes Doces Mega",
    "items": [
      {
        "ingredientName": "massa Mega",
        "unit": "g",
        "weight": 90,
        "cost": 0.49
      },
      {
        "ingredientName": "CHOCOLATE AO LEITE",
        "unit": "g",
        "weight": 110,
        "cost": 3.94
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 10,
        "cost": 0.1
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_91",
    "name": "Crepe Mega Mix de Nuts",
    "classification": "Crepes Doces Mega",
    "category": "Crepes Doces Mega",
    "items": [
      {
        "ingredientName": "massa Mega",
        "unit": "g",
        "weight": 90,
        "cost": 0.49
      },
      {
        "ingredientName": "CHOCOLATE AO LEITE",
        "unit": "g",
        "weight": 110,
        "cost": 3.94
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 10,
        "cost": 0.1
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_92",
    "name": "Crepe Midi Chocolate",
    "classification": "Crepes Doces Midi",
    "category": "Crepes Doces Midi",
    "items": [
      {
        "ingredientName": "massa Midi",
        "unit": "g",
        "weight": 50,
        "cost": 0.27
      },
      {
        "ingredientName": "CHOCOLATE AO LEITE",
        "unit": "g",
        "weight": 80,
        "cost": 2.86
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 8,
        "cost": 0.08
      }
    ],
    "packagingItems": [],
    "storePrice": 27,
    "ifoodPrice": 33,
    "targetMarkup": 0
  },
  {
    "id": "prod_93",
    "name": "Crepe Midi Brigadeiro Branco",
    "classification": "Crepes Doces Midi",
    "category": "Crepes Doces Midi",
    "items": [
      {
        "ingredientName": "massa Midi",
        "unit": "g",
        "weight": 50,
        "cost": 0.27
      },
      {
        "ingredientName": "CHOCOLATE AO LEITE",
        "unit": "g",
        "weight": 80,
        "cost": 2.86
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 8,
        "cost": 0.08
      }
    ],
    "packagingItems": [],
    "storePrice": 27,
    "ifoodPrice": 33,
    "targetMarkup": 0
  },
  {
    "id": "prod_94",
    "name": "Crepe Midi Casadinho",
    "classification": "Crepes Doces Midi",
    "category": "Crepes Doces Midi",
    "items": [
      {
        "ingredientName": "massa Midi",
        "unit": "g",
        "weight": 50,
        "cost": 0.27
      },
      {
        "ingredientName": "CHOCOLATE AO LEITE",
        "unit": "g",
        "weight": 80,
        "cost": 2.86
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 8,
        "cost": 0.08
      }
    ],
    "packagingItems": [],
    "storePrice": 27,
    "ifoodPrice": 33,
    "targetMarkup": 0
  },
  {
    "id": "prod_95",
    "name": "Crepe Midi Morangolate",
    "classification": "Crepes Doces Midi",
    "category": "Crepes Doces Midi",
    "items": [
      {
        "ingredientName": "massa Midi",
        "unit": "g",
        "weight": 50,
        "cost": 0.27
      },
      {
        "ingredientName": "CHOCOLATE AO LEITE",
        "unit": "g",
        "weight": 80,
        "cost": 2.86
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 8,
        "cost": 0.08
      }
    ],
    "packagingItems": [],
    "storePrice": 27,
    "ifoodPrice": 33,
    "targetMarkup": 0
  },
  {
    "id": "prod_96",
    "name": "Crepe Midi Ninguém Merece",
    "classification": "Crepes Doces Midi",
    "category": "Crepes Doces Midi",
    "items": [
      {
        "ingredientName": "massa Midi",
        "unit": "g",
        "weight": 50,
        "cost": 0.27
      },
      {
        "ingredientName": "CHOCOLATE AO LEITE",
        "unit": "g",
        "weight": 80,
        "cost": 2.86
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 8,
        "cost": 0.08
      }
    ],
    "packagingItems": [],
    "storePrice": 27,
    "ifoodPrice": 33,
    "targetMarkup": 0
  },
  {
    "id": "prod_97",
    "name": "Crepe Midi Hawai",
    "classification": "Crepes Doces Midi",
    "category": "Crepes Doces Midi",
    "items": [
      {
        "ingredientName": "massa Midi",
        "unit": "g",
        "weight": 50,
        "cost": 0.27
      },
      {
        "ingredientName": "CHOCOLATE AO LEITE",
        "unit": "g",
        "weight": 80,
        "cost": 2.86
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 8,
        "cost": 0.08
      }
    ],
    "packagingItems": [],
    "storePrice": 27,
    "ifoodPrice": 33,
    "targetMarkup": 0
  },
  {
    "id": "prod_98",
    "name": "Crepe Midi Martinica",
    "classification": "Crepes Doces Midi",
    "category": "Crepes Doces Midi",
    "items": [
      {
        "ingredientName": "massa Midi",
        "unit": "g",
        "weight": 50,
        "cost": 0.27
      },
      {
        "ingredientName": "CHOCOLATE AO LEITE",
        "unit": "g",
        "weight": 80,
        "cost": 2.86
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 8,
        "cost": 0.08
      }
    ],
    "packagingItems": [],
    "storePrice": 27,
    "ifoodPrice": 33,
    "targetMarkup": 0
  },
  {
    "id": "prod_99",
    "name": "Crepe Midi Que Beleza",
    "classification": "Crepes Doces Midi",
    "category": "Crepes Doces Midi",
    "items": [
      {
        "ingredientName": "massa Midi",
        "unit": "g",
        "weight": 50,
        "cost": 0.27
      },
      {
        "ingredientName": "CHOCOLATE AO LEITE",
        "unit": "g",
        "weight": 80,
        "cost": 2.86
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 8,
        "cost": 0.08
      }
    ],
    "packagingItems": [],
    "storePrice": 27,
    "ifoodPrice": 33,
    "targetMarkup": 0
  },
  {
    "id": "prod_100",
    "name": "Crepe Midi Banoffe",
    "classification": "Crepes Doces Midi",
    "category": "Crepes Doces Midi",
    "items": [
      {
        "ingredientName": "massa Midi",
        "unit": "g",
        "weight": 50,
        "cost": 0.27
      },
      {
        "ingredientName": "CHOCOLATE AO LEITE",
        "unit": "g",
        "weight": 80,
        "cost": 2.86
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 8,
        "cost": 0.08
      }
    ],
    "packagingItems": [],
    "storePrice": 27,
    "ifoodPrice": 33,
    "targetMarkup": 0
  },
  {
    "id": "prod_101",
    "name": "Crepe Midi Churros",
    "classification": "Crepes Doces Midi",
    "category": "Crepes Doces Midi",
    "items": [
      {
        "ingredientName": "massa Midi",
        "unit": "g",
        "weight": 50,
        "cost": 0.27
      },
      {
        "ingredientName": "CHOCOLATE AO LEITE",
        "unit": "g",
        "weight": 80,
        "cost": 2.86
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 8,
        "cost": 0.08
      }
    ],
    "packagingItems": [],
    "storePrice": 27,
    "ifoodPrice": 33,
    "targetMarkup": 0
  },
  {
    "id": "prod_102",
    "name": "Crepe Midi Trembão",
    "classification": "Crepes Doces Midi",
    "category": "Crepes Doces Midi",
    "items": [
      {
        "ingredientName": "massa Midi",
        "unit": "g",
        "weight": 50,
        "cost": 0.27
      },
      {
        "ingredientName": "CHOCOLATE AO LEITE",
        "unit": "g",
        "weight": 80,
        "cost": 2.86
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 8,
        "cost": 0.08
      }
    ],
    "packagingItems": [],
    "storePrice": 27,
    "ifoodPrice": 33,
    "targetMarkup": 0
  },
  {
    "id": "prod_103",
    "name": "Crepe Midi Tortura",
    "classification": "Crepes Doces Midi",
    "category": "Crepes Doces Midi",
    "items": [
      {
        "ingredientName": "massa Midi",
        "unit": "g",
        "weight": 50,
        "cost": 0.27
      },
      {
        "ingredientName": "CHOCOLATE AO LEITE",
        "unit": "g",
        "weight": 80,
        "cost": 2.86
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 8,
        "cost": 0.08
      }
    ],
    "packagingItems": [],
    "storePrice": 27,
    "ifoodPrice": 33,
    "targetMarkup": 0
  },
  {
    "id": "prod_104",
    "name": "Crepe Midi Fissura",
    "classification": "Crepes Doces Midi",
    "category": "Crepes Doces Midi",
    "items": [
      {
        "ingredientName": "massa Midi",
        "unit": "g",
        "weight": 50,
        "cost": 0.27
      },
      {
        "ingredientName": "CHOCOLATE AO LEITE",
        "unit": "g",
        "weight": 80,
        "cost": 2.86
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 8,
        "cost": 0.08
      }
    ],
    "packagingItems": [],
    "storePrice": 27,
    "ifoodPrice": 33,
    "targetMarkup": 0
  },
  {
    "id": "prod_105",
    "name": "Crepe Midi Palha Italiana",
    "classification": "Crepes Doces Midi",
    "category": "Crepes Doces Midi",
    "items": [
      {
        "ingredientName": "massa Midi",
        "unit": "g",
        "weight": 50,
        "cost": 0.27
      },
      {
        "ingredientName": "CHOCOLATE AO LEITE",
        "unit": "g",
        "weight": 80,
        "cost": 2.86
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 8,
        "cost": 0.08
      }
    ],
    "packagingItems": [],
    "storePrice": 27,
    "ifoodPrice": 33,
    "targetMarkup": 0
  },
  {
    "id": "prod_106",
    "name": "Crepe Midi Torta Limão",
    "classification": "Crepes Doces Midi",
    "category": "Crepes Doces Midi",
    "items": [
      {
        "ingredientName": "massa Midi",
        "unit": "g",
        "weight": 50,
        "cost": 0.27
      },
      {
        "ingredientName": "CHOCOLATE AO LEITE",
        "unit": "g",
        "weight": 80,
        "cost": 2.86
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 8,
        "cost": 0.08
      }
    ],
    "packagingItems": [],
    "storePrice": 27,
    "ifoodPrice": 33,
    "targetMarkup": 0
  },
  {
    "id": "prod_107",
    "name": "Crepe Midi Julieta",
    "classification": "Crepes Doces Midi",
    "category": "Crepes Doces Midi",
    "items": [
      {
        "ingredientName": "massa Midi",
        "unit": "g",
        "weight": 50,
        "cost": 0.27
      },
      {
        "ingredientName": "CHOCOLATE AO LEITE",
        "unit": "g",
        "weight": 80,
        "cost": 2.86
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 8,
        "cost": 0.08
      }
    ],
    "packagingItems": [],
    "storePrice": 27,
    "ifoodPrice": 33,
    "targetMarkup": 0
  },
  {
    "id": "prod_108",
    "name": "Crepe Midi Nativo",
    "classification": "Crepes Doces Midi",
    "category": "Crepes Doces Midi",
    "items": [
      {
        "ingredientName": "massa Midi",
        "unit": "g",
        "weight": 50,
        "cost": 0.27
      },
      {
        "ingredientName": "CHOCOLATE AO LEITE",
        "unit": "g",
        "weight": 80,
        "cost": 2.86
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 8,
        "cost": 0.08
      }
    ],
    "packagingItems": [],
    "storePrice": 27,
    "ifoodPrice": 33,
    "targetMarkup": 0
  },
  {
    "id": "prod_109",
    "name": "Crepe Midi Torta Abacaxi com Coco",
    "classification": "Crepes Doces Midi",
    "category": "Crepes Doces Midi",
    "items": [
      {
        "ingredientName": "massa Midi",
        "unit": "g",
        "weight": 50,
        "cost": 0.27
      },
      {
        "ingredientName": "CHOCOLATE AO LEITE",
        "unit": "g",
        "weight": 80,
        "cost": 2.86
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 8,
        "cost": 0.08
      }
    ],
    "packagingItems": [],
    "storePrice": 27,
    "ifoodPrice": 33,
    "targetMarkup": 0
  },
  {
    "id": "prod_110",
    "name": "Crepe Midi Delirio",
    "classification": "Crepes Doces Midi",
    "category": "Crepes Doces Midi",
    "items": [
      {
        "ingredientName": "massa Midi",
        "unit": "g",
        "weight": 50,
        "cost": 0.27
      },
      {
        "ingredientName": "CHOCOLATE AO LEITE",
        "unit": "g",
        "weight": 80,
        "cost": 2.86
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 8,
        "cost": 0.08
      }
    ],
    "packagingItems": [],
    "storePrice": 27,
    "ifoodPrice": 33,
    "targetMarkup": 0
  },
  {
    "id": "prod_111",
    "name": "Crepe Midi Tentação",
    "classification": "Crepes Doces Midi",
    "category": "Crepes Doces Midi",
    "items": [
      {
        "ingredientName": "massa Midi",
        "unit": "g",
        "weight": 50,
        "cost": 0.27
      },
      {
        "ingredientName": "CHOCOLATE AO LEITE",
        "unit": "g",
        "weight": 80,
        "cost": 2.86
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 8,
        "cost": 0.08
      }
    ],
    "packagingItems": [],
    "storePrice": 27,
    "ifoodPrice": 33,
    "targetMarkup": 0
  },
  {
    "id": "prod_112",
    "name": "Crepe Midi To Nem Aí",
    "classification": "Crepes Doces Midi",
    "category": "Crepes Doces Midi",
    "items": [
      {
        "ingredientName": "massa Midi",
        "unit": "g",
        "weight": 50,
        "cost": 0.27
      },
      {
        "ingredientName": "CHOCOLATE AO LEITE",
        "unit": "g",
        "weight": 80,
        "cost": 2.86
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 8,
        "cost": 0.08
      }
    ],
    "packagingItems": [],
    "storePrice": 27,
    "ifoodPrice": 33,
    "targetMarkup": 0
  },
  {
    "id": "prod_113",
    "name": "Crepe Midi É Quente",
    "classification": "Crepes Doces Midi",
    "category": "Crepes Doces Midi",
    "items": [
      {
        "ingredientName": "massa Midi",
        "unit": "g",
        "weight": 50,
        "cost": 0.27
      },
      {
        "ingredientName": "CHOCOLATE AO LEITE",
        "unit": "g",
        "weight": 80,
        "cost": 2.86
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 8,
        "cost": 0.08
      }
    ],
    "packagingItems": [],
    "storePrice": 27,
    "ifoodPrice": 33,
    "targetMarkup": 0
  },
  {
    "id": "prod_114",
    "name": "Crepe Midi Mix de Nuts",
    "classification": "Crepes Doces Midi",
    "category": "Crepes Doces Midi",
    "items": [
      {
        "ingredientName": "massa Midi",
        "unit": "g",
        "weight": 50,
        "cost": 0.27
      },
      {
        "ingredientName": "CHOCOLATE AO LEITE",
        "unit": "g",
        "weight": 80,
        "cost": 2.86
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 8,
        "cost": 0.08
      }
    ],
    "packagingItems": [],
    "storePrice": 27,
    "ifoodPrice": 33,
    "targetMarkup": 0
  },
  {
    "id": "prod_115",
    "name": "Panquequinha Doce com Sorvete",
    "classification": "Panquecas Doces",
    "category": "Panquecas Doces",
    "items": [
      {
        "ingredientName": "Base da Receita",
        "unit": "g",
        "weight": 150,
        "cost": 4.5
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_116",
    "name": "Panquequinha Doce de Leite com Banana",
    "classification": "Panquecas Doces",
    "category": "Panquecas Doces",
    "items": [
      {
        "ingredientName": "Base da Receita",
        "unit": "g",
        "weight": 150,
        "cost": 4.5
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_117",
    "name": "Panquequinha Chocolate com Banana",
    "classification": "Panquecas Doces",
    "category": "Panquecas Doces",
    "items": [
      {
        "ingredientName": "Base da Receita",
        "unit": "g",
        "weight": 150,
        "cost": 4.5
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_118",
    "name": "Panquequinha Doce de Leite",
    "classification": "Panquecas Doces",
    "category": "Panquecas Doces",
    "items": [
      {
        "ingredientName": "Base da Receita",
        "unit": "g",
        "weight": 150,
        "cost": 4.5
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_119",
    "name": "Panquequinha Chocolate",
    "classification": "Panquecas Doces",
    "category": "Panquecas Doces",
    "items": [
      {
        "ingredientName": "Base da Receita",
        "unit": "g",
        "weight": 150,
        "cost": 4.5
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_120",
    "name": "4 Panquecas de Frango",
    "classification": "Panquecas Salgadas",
    "category": "Panquecas Salgadas",
    "items": [
      {
        "ingredientName": "Base da Receita",
        "unit": "g",
        "weight": 150,
        "cost": 4.5
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_121",
    "name": "4 Panquecas Bolognesa",
    "classification": "Panquecas Salgadas",
    "category": "Panquecas Salgadas",
    "items": [
      {
        "ingredientName": "Base da Receita",
        "unit": "g",
        "weight": 150,
        "cost": 4.5
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_122",
    "name": "4 Panquecas Calabresa",
    "classification": "Panquecas Salgadas",
    "category": "Panquecas Salgadas",
    "items": [
      {
        "ingredientName": "Base da Receita",
        "unit": "g",
        "weight": 150,
        "cost": 4.5
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_123",
    "name": "4 Panquecas Camarão",
    "classification": "Panquecas Salgadas",
    "category": "Panquecas Salgadas",
    "items": [
      {
        "ingredientName": "Base da Receita",
        "unit": "g",
        "weight": 150,
        "cost": 4.5
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_124",
    "name": "4 Panquecas Marguerita",
    "classification": "Panquecas Salgadas",
    "category": "Panquecas Salgadas",
    "items": [
      {
        "ingredientName": "Base da Receita",
        "unit": "g",
        "weight": 150,
        "cost": 4.5
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_125",
    "name": "4 Panquecas Peito de Peru",
    "classification": "Panquecas Salgadas",
    "category": "Panquecas Salgadas",
    "items": [
      {
        "ingredientName": "Base da Receita",
        "unit": "g",
        "weight": 150,
        "cost": 4.5
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_126",
    "name": "Salada Inteira Verde com Mostarda",
    "classification": "Saladas Mega",
    "category": "Saladas Mega",
    "items": [
      {
        "ingredientName": "Base da Receita",
        "unit": "g",
        "weight": 150,
        "cost": 4.5
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_127",
    "name": "Salada Inteira Mista",
    "classification": "Saladas Mega",
    "category": "Saladas Mega",
    "items": [
      {
        "ingredientName": "Base da Receita",
        "unit": "g",
        "weight": 150,
        "cost": 4.5
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_128",
    "name": "Salada Inteira Caesar",
    "classification": "Saladas Mega",
    "category": "Saladas Mega",
    "items": [
      {
        "ingredientName": "Base da Receita",
        "unit": "g",
        "weight": 150,
        "cost": 4.5
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_129",
    "name": "Salada Inteira da Horta",
    "classification": "Saladas Mega",
    "category": "Saladas Mega",
    "items": [
      {
        "ingredientName": "Base da Receita",
        "unit": "g",
        "weight": 150,
        "cost": 4.5
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_130",
    "name": "Salada Inteira Frango Exotico",
    "classification": "Saladas Mega",
    "category": "Saladas Mega",
    "items": [
      {
        "ingredientName": "Base da Receita",
        "unit": "g",
        "weight": 150,
        "cost": 4.5
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_131",
    "name": "Salada Inteira Light",
    "classification": "Saladas Mega",
    "category": "Saladas Mega",
    "items": [
      {
        "ingredientName": "Base da Receita",
        "unit": "g",
        "weight": 150,
        "cost": 4.5
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_132",
    "name": "Salpicão",
    "classification": "Saladas Mega",
    "category": "Saladas Mega",
    "items": [
      {
        "ingredientName": "Base da Receita",
        "unit": "g",
        "weight": 150,
        "cost": 4.5
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_133",
    "name": "Meia Salada Verde com Mostarda",
    "classification": "Saladas Midi",
    "category": "Saladas Midi",
    "items": [
      {
        "ingredientName": "massa Midi",
        "unit": "g",
        "weight": 50,
        "cost": 0.27
      },
      {
        "ingredientName": "Muçarela",
        "unit": "g",
        "weight": 75,
        "cost": 2.69
      },
      {
        "ingredientName": "Presunto",
        "unit": "g",
        "weight": 75,
        "cost": 1.49
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 8,
        "cost": 0.08
      }
    ],
    "packagingItems": [],
    "storePrice": 27,
    "ifoodPrice": 33,
    "targetMarkup": 0
  },
  {
    "id": "prod_134",
    "name": "Meia Salada Mista",
    "classification": "Saladas Midi",
    "category": "Saladas Midi",
    "items": [
      {
        "ingredientName": "massa Midi",
        "unit": "g",
        "weight": 50,
        "cost": 0.27
      },
      {
        "ingredientName": "Muçarela",
        "unit": "g",
        "weight": 75,
        "cost": 2.69
      },
      {
        "ingredientName": "Presunto",
        "unit": "g",
        "weight": 75,
        "cost": 1.49
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 8,
        "cost": 0.08
      }
    ],
    "packagingItems": [],
    "storePrice": 27,
    "ifoodPrice": 33,
    "targetMarkup": 0
  },
  {
    "id": "prod_135",
    "name": "Meia Salada Caesar",
    "classification": "Saladas Midi",
    "category": "Saladas Midi",
    "items": [
      {
        "ingredientName": "massa Midi",
        "unit": "g",
        "weight": 50,
        "cost": 0.27
      },
      {
        "ingredientName": "Muçarela",
        "unit": "g",
        "weight": 75,
        "cost": 2.69
      },
      {
        "ingredientName": "Presunto",
        "unit": "g",
        "weight": 75,
        "cost": 1.49
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 8,
        "cost": 0.08
      }
    ],
    "packagingItems": [],
    "storePrice": 27,
    "ifoodPrice": 33,
    "targetMarkup": 0
  },
  {
    "id": "prod_136",
    "name": "Meia Salada da Horta",
    "classification": "Saladas Midi",
    "category": "Saladas Midi",
    "items": [
      {
        "ingredientName": "massa Midi",
        "unit": "g",
        "weight": 50,
        "cost": 0.27
      },
      {
        "ingredientName": "Muçarela",
        "unit": "g",
        "weight": 75,
        "cost": 2.69
      },
      {
        "ingredientName": "Presunto",
        "unit": "g",
        "weight": 75,
        "cost": 1.49
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 8,
        "cost": 0.08
      }
    ],
    "packagingItems": [],
    "storePrice": 27,
    "ifoodPrice": 33,
    "targetMarkup": 0
  },
  {
    "id": "prod_207",
    "name": "Meia Salada Frango Exotico",
    "classification": "Saladas Midi",
    "category": "Saladas Midi",
    "items": [
      {
        "ingredientName": "massa Midi",
        "unit": "g",
        "weight": 50,
        "cost": 0.27
      },
      {
        "ingredientName": "Muçarela",
        "unit": "g",
        "weight": 75,
        "cost": 2.69
      },
      {
        "ingredientName": "Presunto",
        "unit": "g",
        "weight": 75,
        "cost": 1.49
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 8,
        "cost": 0.08
      }
    ],
    "packagingItems": [],
    "storePrice": 27,
    "ifoodPrice": 33,
    "targetMarkup": 0
  },
  {
    "id": "prod_208",
    "name": "Meia Salada Light",
    "classification": "Saladas Midi",
    "category": "Saladas Midi",
    "items": [
      {
        "ingredientName": "massa Midi",
        "unit": "g",
        "weight": 50,
        "cost": 0.27
      },
      {
        "ingredientName": "Muçarela",
        "unit": "g",
        "weight": 75,
        "cost": 2.69
      },
      {
        "ingredientName": "Presunto",
        "unit": "g",
        "weight": 75,
        "cost": 1.49
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 8,
        "cost": 0.08
      }
    ],
    "packagingItems": [],
    "storePrice": 27,
    "ifoodPrice": 33,
    "targetMarkup": 0
  },
  {
    "id": "prod_209",
    "name": "Meio Salpicão",
    "classification": "Saladas Midi",
    "category": "Saladas Midi",
    "items": [
      {
        "ingredientName": "massa Midi",
        "unit": "g",
        "weight": 50,
        "cost": 0.27
      },
      {
        "ingredientName": "Muçarela",
        "unit": "g",
        "weight": 75,
        "cost": 2.69
      },
      {
        "ingredientName": "Presunto",
        "unit": "g",
        "weight": 75,
        "cost": 1.49
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 8,
        "cost": 0.08
      }
    ],
    "packagingItems": [],
    "storePrice": 27,
    "ifoodPrice": 33,
    "targetMarkup": 0
  },
  {
    "id": "prod_137",
    "name": "Wrap Peru, Minas e Rucula",
    "classification": "Wraps",
    "category": "Wraps",
    "items": [
      {
        "ingredientName": "Base da Receita",
        "unit": "g",
        "weight": 150,
        "cost": 4.5
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_138",
    "name": "Wrap Frango Caesar",
    "classification": "Wraps",
    "category": "Wraps",
    "items": [
      {
        "ingredientName": "Base da Receita",
        "unit": "g",
        "weight": 150,
        "cost": 4.5
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_139",
    "name": "Wrap Frango ao Curry",
    "classification": "Wraps",
    "category": "Wraps",
    "items": [
      {
        "ingredientName": "Base da Receita",
        "unit": "g",
        "weight": 150,
        "cost": 4.5
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_140",
    "name": "Tapioca Ovo Mexido",
    "classification": "Tapiocas",
    "category": "Tapiocas",
    "items": [
      {
        "ingredientName": "GOMA TAPIOCA",
        "unit": "g",
        "weight": 100,
        "cost": 1
      },
      {
        "ingredientName": "Recheio Doce / Salgado",
        "unit": "g",
        "weight": 80,
        "cost": 2.5
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_141",
    "name": "Tapioca Ovo Mexido Bacon",
    "classification": "Tapiocas",
    "category": "Tapiocas",
    "items": [
      {
        "ingredientName": "GOMA TAPIOCA",
        "unit": "g",
        "weight": 100,
        "cost": 1
      },
      {
        "ingredientName": "Recheio Doce / Salgado",
        "unit": "g",
        "weight": 80,
        "cost": 2.5
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_142",
    "name": "Tapioca Frango com Catupiry e Alho Poró",
    "classification": "Tapiocas",
    "category": "Tapiocas",
    "items": [
      {
        "ingredientName": "GOMA TAPIOCA",
        "unit": "g",
        "weight": 100,
        "cost": 1
      },
      {
        "ingredientName": "RECHEIO DE FRANGO",
        "unit": "g",
        "weight": 80,
        "cost": 3.22
      },
      {
        "ingredientName": "Catupiry Original",
        "unit": "g",
        "weight": 50,
        "cost": 1.57
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_143",
    "name": "Tapioca Queijo com Presunto Tomate e Oregano",
    "classification": "Tapiocas",
    "category": "Tapiocas",
    "items": [
      {
        "ingredientName": "GOMA TAPIOCA",
        "unit": "g",
        "weight": 100,
        "cost": 1
      },
      {
        "ingredientName": "Muçarela",
        "unit": "g",
        "weight": 60,
        "cost": 2.15
      },
      {
        "ingredientName": "Presunto",
        "unit": "g",
        "weight": 50,
        "cost": 1
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_144",
    "name": "Tapioca Calabresa com Queijo e Oregano",
    "classification": "Tapiocas",
    "category": "Tapiocas",
    "items": [
      {
        "ingredientName": "GOMA TAPIOCA",
        "unit": "g",
        "weight": 100,
        "cost": 1
      },
      {
        "ingredientName": "Muçarela",
        "unit": "g",
        "weight": 60,
        "cost": 2.15
      },
      {
        "ingredientName": "Presunto",
        "unit": "g",
        "weight": 50,
        "cost": 1
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_145",
    "name": "Tapioca Carne Seca com Catupiry e Cebola",
    "classification": "Tapiocas",
    "category": "Tapiocas",
    "items": [
      {
        "ingredientName": "GOMA TAPIOCA",
        "unit": "g",
        "weight": 100,
        "cost": 1
      },
      {
        "ingredientName": "Recheio Doce / Salgado",
        "unit": "g",
        "weight": 80,
        "cost": 2.5
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_146",
    "name": "Tapioca Peito de Peru, Minas e Manjericão",
    "classification": "Tapiocas",
    "category": "Tapiocas",
    "items": [
      {
        "ingredientName": "GOMA TAPIOCA",
        "unit": "g",
        "weight": 100,
        "cost": 1
      },
      {
        "ingredientName": "Recheio Doce / Salgado",
        "unit": "g",
        "weight": 80,
        "cost": 2.5
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_147",
    "name": "Tapioca Mucarela, Tomate, Bacon e Manjericão",
    "classification": "Tapiocas",
    "category": "Tapiocas",
    "items": [
      {
        "ingredientName": "GOMA TAPIOCA",
        "unit": "g",
        "weight": 100,
        "cost": 1
      },
      {
        "ingredientName": "Recheio Doce / Salgado",
        "unit": "g",
        "weight": 80,
        "cost": 2.5
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_148",
    "name": "Tapioca Camarão com Catupiry",
    "classification": "Tapiocas",
    "category": "Tapiocas",
    "items": [
      {
        "ingredientName": "GOMA TAPIOCA",
        "unit": "g",
        "weight": 100,
        "cost": 1
      },
      {
        "ingredientName": "Recheio Doce / Salgado",
        "unit": "g",
        "weight": 80,
        "cost": 2.5
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_149",
    "name": "Tapioca Banana Muçarela Açucar e Canela",
    "classification": "Tapiocas",
    "category": "Tapiocas",
    "items": [
      {
        "ingredientName": "GOMA TAPIOCA",
        "unit": "g",
        "weight": 100,
        "cost": 1
      },
      {
        "ingredientName": "Recheio Doce / Salgado",
        "unit": "g",
        "weight": 80,
        "cost": 2.5
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_150",
    "name": "Tapioca Goiabada com Catupiry",
    "classification": "Tapiocas",
    "category": "Tapiocas",
    "items": [
      {
        "ingredientName": "GOMA TAPIOCA",
        "unit": "g",
        "weight": 100,
        "cost": 1
      },
      {
        "ingredientName": "Recheio Doce / Salgado",
        "unit": "g",
        "weight": 80,
        "cost": 2.5
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_151",
    "name": "Tapioca Coco com Leite Condensado",
    "classification": "Tapiocas",
    "category": "Tapiocas",
    "items": [
      {
        "ingredientName": "GOMA TAPIOCA",
        "unit": "g",
        "weight": 100,
        "cost": 1
      },
      {
        "ingredientName": "Recheio Doce / Salgado",
        "unit": "g",
        "weight": 80,
        "cost": 2.5
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_152",
    "name": "Tapioca Doce de Leite com Banana",
    "classification": "Tapiocas",
    "category": "Tapiocas",
    "items": [
      {
        "ingredientName": "GOMA TAPIOCA",
        "unit": "g",
        "weight": 100,
        "cost": 1
      },
      {
        "ingredientName": "Recheio Doce / Salgado",
        "unit": "g",
        "weight": 80,
        "cost": 2.5
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_153",
    "name": "Tapioca Nutella com Morangos",
    "classification": "Tapiocas",
    "category": "Tapiocas",
    "items": [
      {
        "ingredientName": "GOMA TAPIOCA",
        "unit": "g",
        "weight": 100,
        "cost": 1
      },
      {
        "ingredientName": "Recheio Doce / Salgado",
        "unit": "g",
        "weight": 80,
        "cost": 2.5
      }
    ],
    "packagingItems": [],
    "storePrice": 34,
    "ifoodPrice": 42,
    "targetMarkup": 0
  },
  {
    "id": "prod_154",
    "name": "Crepe em Dobro Mega Frango com Catupiry",
    "classification": "Combo Mega em Dobro",
    "category": "Combo Mega em Dobro",
    "items": [
      {
        "ingredientName": "massa Mega",
        "unit": "g",
        "weight": 90,
        "cost": 0.49
      },
      {
        "ingredientName": "RECHEIO DE FRANGO",
        "unit": "g",
        "weight": 100,
        "cost": 4.02
      },
      {
        "ingredientName": "Catupiry Original",
        "unit": "g",
        "weight": 100,
        "cost": 3.15
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 10,
        "cost": 0.1
      }
    ],
    "packagingItems": [],
    "storePrice": 52,
    "ifoodPrice": 62,
    "targetMarkup": 0
  },
  {
    "id": "prod_155",
    "name": "Crepe em Dobro Mega Peito de Peru com Minas",
    "classification": "Combo Mega em Dobro",
    "category": "Combo Mega em Dobro",
    "items": [
      {
        "ingredientName": "massa Mega",
        "unit": "g",
        "weight": 90,
        "cost": 0.49
      },
      {
        "ingredientName": "Peito de Peru",
        "unit": "g",
        "weight": 100,
        "cost": 4.15
      },
      {
        "ingredientName": "Queijo Minas",
        "unit": "g",
        "weight": 100,
        "cost": 2.89
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 10,
        "cost": 0.1
      }
    ],
    "packagingItems": [],
    "storePrice": 52,
    "ifoodPrice": 62,
    "targetMarkup": 0
  },
  {
    "id": "prod_156",
    "name": "Crepe em Dobro Mega Calabresa, Muçarela e Cebola",
    "classification": "Combo Mega em Dobro",
    "category": "Combo Mega em Dobro",
    "items": [
      {
        "ingredientName": "massa Mega",
        "unit": "g",
        "weight": 90,
        "cost": 0.49
      },
      {
        "ingredientName": "Calabresa Especial",
        "unit": "g",
        "weight": 100,
        "cost": 3
      },
      {
        "ingredientName": "Muçarela",
        "unit": "g",
        "weight": 100,
        "cost": 3.59
      },
      {
        "ingredientName": "Cebola",
        "unit": "g",
        "weight": 30,
        "cost": 0.14
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 10,
        "cost": 0.1
      }
    ],
    "packagingItems": [],
    "storePrice": 52,
    "ifoodPrice": 62,
    "targetMarkup": 0
  },
  {
    "id": "prod_157",
    "name": "Crepe em Dobro Mega Queijo com Presunto Tomate e Oregano",
    "classification": "Combo Mega em Dobro",
    "category": "Combo Mega em Dobro",
    "items": [
      {
        "ingredientName": "massa Mega",
        "unit": "g",
        "weight": 90,
        "cost": 0.49
      },
      {
        "ingredientName": "Presunto",
        "unit": "g",
        "weight": 100,
        "cost": 1.99
      },
      {
        "ingredientName": "Muçarela",
        "unit": "g",
        "weight": 100,
        "cost": 3.59
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 10,
        "cost": 0.1
      }
    ],
    "packagingItems": [],
    "storePrice": 52,
    "ifoodPrice": 62,
    "targetMarkup": 0
  },
  {
    "id": "prod_158",
    "name": "Crepe Midi Especial Crepe Doce em Dobro",
    "classification": "Combo Midi em Dobro",
    "category": "Combo Midi em Dobro",
    "items": [
      {
        "ingredientName": "massa Midi",
        "unit": "g",
        "weight": 50,
        "cost": 0.27
      },
      {
        "ingredientName": "CHOCOLATE AO LEITE",
        "unit": "g",
        "weight": 80,
        "cost": 2.86
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 8,
        "cost": 0.08
      }
    ],
    "packagingItems": [],
    "storePrice": 52,
    "ifoodPrice": 62,
    "targetMarkup": 0
  },
  {
    "id": "prod_159",
    "name": "Crepe Midi Classicos em Dobro",
    "classification": "Combo Midi em Dobro",
    "category": "Combo Midi em Dobro",
    "items": [
      {
        "ingredientName": "massa Midi",
        "unit": "g",
        "weight": 50,
        "cost": 0.27
      },
      {
        "ingredientName": "Muçarela",
        "unit": "g",
        "weight": 75,
        "cost": 2.69
      },
      {
        "ingredientName": "Presunto",
        "unit": "g",
        "weight": 75,
        "cost": 1.49
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 8,
        "cost": 0.08
      }
    ],
    "packagingItems": [],
    "storePrice": 52,
    "ifoodPrice": 62,
    "targetMarkup": 0
  },
  {
    "id": "prod_160",
    "name": "Crepe Midi Especiais de Frango em Dobro",
    "classification": "Combo Midi em Dobro",
    "category": "Combo Midi em Dobro",
    "items": [
      {
        "ingredientName": "massa Midi",
        "unit": "g",
        "weight": 50,
        "cost": 0.27
      },
      {
        "ingredientName": "Muçarela",
        "unit": "g",
        "weight": 75,
        "cost": 2.69
      },
      {
        "ingredientName": "Presunto",
        "unit": "g",
        "weight": 75,
        "cost": 1.49
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 8,
        "cost": 0.08
      }
    ],
    "packagingItems": [],
    "storePrice": 52,
    "ifoodPrice": 62,
    "targetMarkup": 0
  },
  {
    "id": "prod_161",
    "name": "Crepe Midi Sabores Autenticos em Dobro",
    "classification": "Combo Midi em Dobro",
    "category": "Combo Midi em Dobro",
    "items": [
      {
        "ingredientName": "massa Midi",
        "unit": "g",
        "weight": 50,
        "cost": 0.27
      },
      {
        "ingredientName": "Muçarela",
        "unit": "g",
        "weight": 75,
        "cost": 2.69
      },
      {
        "ingredientName": "Presunto",
        "unit": "g",
        "weight": 75,
        "cost": 1.49
      },
      {
        "ingredientName": "Margarina com Salsa",
        "unit": "g",
        "weight": 8,
        "cost": 0.08
      }
    ],
    "packagingItems": [],
    "storePrice": 52,
    "ifoodPrice": 62,
    "targetMarkup": 0
  },
  {
    "id": "prod_162",
    "name": "Crepe Mega 4 Queijos + Sobremesa",
    "classification": "Combos com Sobremesa",
    "category": "Combos com Sobremesa",
    "items": [
      {
        "ingredientName": "Base da Receita",
        "unit": "g",
        "weight": 150,
        "cost": 4.5
      }
    ],
    "packagingItems": [],
    "storePrice": 52,
    "ifoodPrice": 62,
    "targetMarkup": 0
  },
  {
    "id": "prod_163",
    "name": "Crepe Mega Atum + Sobremesa",
    "classification": "Combos com Sobremesa",
    "category": "Combos com Sobremesa",
    "items": [
      {
        "ingredientName": "Base da Receita",
        "unit": "g",
        "weight": 150,
        "cost": 4.5
      }
    ],
    "packagingItems": [],
    "storePrice": 52,
    "ifoodPrice": 62,
    "targetMarkup": 0
  },
  {
    "id": "prod_164",
    "name": "Crepe Mega Camarão Catupiry + Sobremesa",
    "classification": "Combos com Sobremesa",
    "category": "Combos com Sobremesa",
    "items": [
      {
        "ingredientName": "Base da Receita",
        "unit": "g",
        "weight": 150,
        "cost": 4.5
      }
    ],
    "packagingItems": [],
    "storePrice": 52,
    "ifoodPrice": 62,
    "targetMarkup": 0
  },
  {
    "id": "prod_165",
    "name": "Crepe Mega Carne Seca + Sobremesa",
    "classification": "Combos com Sobremesa",
    "category": "Combos com Sobremesa",
    "items": [
      {
        "ingredientName": "Base da Receita",
        "unit": "g",
        "weight": 150,
        "cost": 4.5
      }
    ],
    "packagingItems": [],
    "storePrice": 52,
    "ifoodPrice": 62,
    "targetMarkup": 0
  },
  {
    "id": "prod_166",
    "name": "Crepe Mega Frango com Creme de Queijos + Sobremesa",
    "classification": "Combos com Sobremesa",
    "category": "Combos com Sobremesa",
    "items": [
      {
        "ingredientName": "Base da Receita",
        "unit": "g",
        "weight": 150,
        "cost": 4.5
      }
    ],
    "packagingItems": [],
    "storePrice": 52,
    "ifoodPrice": 62,
    "targetMarkup": 0
  },
  {
    "id": "prod_167",
    "name": "Crepe Mega Lasagna de Carne, Queijo e Presunto + Sobremesa",
    "classification": "Combos com Sobremesa",
    "category": "Combos com Sobremesa",
    "items": [
      {
        "ingredientName": "Base da Receita",
        "unit": "g",
        "weight": 150,
        "cost": 4.5
      }
    ],
    "packagingItems": [],
    "storePrice": 52,
    "ifoodPrice": 62,
    "targetMarkup": 0
  },
  {
    "id": "prod_168",
    "name": "Crepe Mega Palmito, Minas, Tomate e Cebola + Sobremesa",
    "classification": "Combos com Sobremesa",
    "category": "Combos com Sobremesa",
    "items": [
      {
        "ingredientName": "Base da Receita",
        "unit": "g",
        "weight": 150,
        "cost": 4.5
      }
    ],
    "packagingItems": [],
    "storePrice": 52,
    "ifoodPrice": 62,
    "targetMarkup": 0
  },
  {
    "id": "prod_169",
    "name": "Crepe Mega Queijo com Presunto + Sobremesa",
    "classification": "Combos com Sobremesa",
    "category": "Combos com Sobremesa",
    "items": [
      {
        "ingredientName": "Base da Receita",
        "unit": "g",
        "weight": 150,
        "cost": 4.5
      }
    ],
    "packagingItems": [],
    "storePrice": 52,
    "ifoodPrice": 62,
    "targetMarkup": 0
  },
  {
    "id": "prod_170",
    "name": "Crepe Mega Calabresa com Mucarela e Cebola + Sobremesa",
    "classification": "Combos com Sobremesa",
    "category": "Combos com Sobremesa",
    "items": [
      {
        "ingredientName": "Base da Receita",
        "unit": "g",
        "weight": 150,
        "cost": 4.5
      }
    ],
    "packagingItems": [],
    "storePrice": 52,
    "ifoodPrice": 62,
    "targetMarkup": 0
  },
  {
    "id": "prod_171",
    "name": "Crepe Mega Peito de Peru com Minas + Sobremesa",
    "classification": "Combos com Sobremesa",
    "category": "Combos com Sobremesa",
    "items": [
      {
        "ingredientName": "Base da Receita",
        "unit": "g",
        "weight": 150,
        "cost": 4.5
      }
    ],
    "packagingItems": [],
    "storePrice": 52,
    "ifoodPrice": 62,
    "targetMarkup": 0
  },
  {
    "id": "prod_172",
    "name": "Crepe Mega Bacon, Muçarela, Tomate e Manjericão + Sobremesa",
    "classification": "Combos com Sobremesa",
    "category": "Combos com Sobremesa",
    "items": [
      {
        "ingredientName": "Base da Receita",
        "unit": "g",
        "weight": 150,
        "cost": 4.5
      }
    ],
    "packagingItems": [],
    "storePrice": 52,
    "ifoodPrice": 62,
    "targetMarkup": 0
  },
  {
    "id": "prod_173",
    "name": "Crepe Mega Frango ao Molho Branco e Gorgonzola + Sobremesa",
    "classification": "Combos com Sobremesa",
    "category": "Combos com Sobremesa",
    "items": [
      {
        "ingredientName": "Base da Receita",
        "unit": "g",
        "weight": 150,
        "cost": 4.5
      }
    ],
    "packagingItems": [],
    "storePrice": 52,
    "ifoodPrice": 62,
    "targetMarkup": 0
  },
  {
    "id": "prod_174",
    "name": "Crepe Mega Frango com Bacon e Catupiry + Sobremesa",
    "classification": "Combos com Sobremesa",
    "category": "Combos com Sobremesa",
    "items": [
      {
        "ingredientName": "Base da Receita",
        "unit": "g",
        "weight": 150,
        "cost": 4.5
      }
    ],
    "packagingItems": [],
    "storePrice": 52,
    "ifoodPrice": 62,
    "targetMarkup": 0
  },
  {
    "id": "prod_175",
    "name": "Crepe Mega Frango com Catupiry + Sobremesa",
    "classification": "Combos com Sobremesa",
    "category": "Combos com Sobremesa",
    "items": [
      {
        "ingredientName": "Base da Receita",
        "unit": "g",
        "weight": 150,
        "cost": 4.5
      }
    ],
    "packagingItems": [],
    "storePrice": 52,
    "ifoodPrice": 62,
    "targetMarkup": 0
  },
  {
    "id": "prod_176",
    "name": "Crepe Mega Frango ao Curry + Sobremesa",
    "classification": "Combos com Sobremesa",
    "category": "Combos com Sobremesa",
    "items": [
      {
        "ingredientName": "Base da Receita",
        "unit": "g",
        "weight": 150,
        "cost": 4.5
      }
    ],
    "packagingItems": [],
    "storePrice": 52,
    "ifoodPrice": 62,
    "targetMarkup": 0
  },
  {
    "id": "prod_177",
    "name": "Crepe Mega Frango com Catupiry + Nutella com Morangos",
    "classification": "Combos com Sobremesa",
    "category": "Combos com Sobremesa",
    "items": [
      {
        "ingredientName": "Base da Receita",
        "unit": "g",
        "weight": 150,
        "cost": 4.5
      }
    ],
    "packagingItems": [],
    "storePrice": 52,
    "ifoodPrice": 62,
    "targetMarkup": 0
  },
  {
    "id": "prod_178",
    "name": "Crepe Mega 4 Queijos + Meia Salada",
    "classification": "Combos com Salada",
    "category": "Combos com Salada",
    "items": [
      {
        "ingredientName": "Base da Receita",
        "unit": "g",
        "weight": 150,
        "cost": 4.5
      }
    ],
    "packagingItems": [],
    "storePrice": 52,
    "ifoodPrice": 62,
    "targetMarkup": 0
  },
  {
    "id": "prod_179",
    "name": "Crepe Mega Camarão Catupiry + Meia Salada",
    "classification": "Combos com Salada",
    "category": "Combos com Salada",
    "items": [
      {
        "ingredientName": "Base da Receita",
        "unit": "g",
        "weight": 150,
        "cost": 4.5
      }
    ],
    "packagingItems": [],
    "storePrice": 52,
    "ifoodPrice": 62,
    "targetMarkup": 0
  },
  {
    "id": "prod_180",
    "name": "Crepe Mega Frango com Creme de Queijos + Meia Salada",
    "classification": "Combos com Salada",
    "category": "Combos com Salada",
    "items": [
      {
        "ingredientName": "Base da Receita",
        "unit": "g",
        "weight": 150,
        "cost": 4.5
      }
    ],
    "packagingItems": [],
    "storePrice": 52,
    "ifoodPrice": 62,
    "targetMarkup": 0
  },
  {
    "id": "prod_181",
    "name": "Crepe Mega Frango com Molho Branco e Gorgonzola + Meia Salada",
    "classification": "Combos com Salada",
    "category": "Combos com Salada",
    "items": [
      {
        "ingredientName": "Base da Receita",
        "unit": "g",
        "weight": 150,
        "cost": 4.5
      }
    ],
    "packagingItems": [],
    "storePrice": 52,
    "ifoodPrice": 62,
    "targetMarkup": 0
  },
  {
    "id": "prod_182",
    "name": "Crepe Mega Carne Seca com Catupiry + Meia Salada",
    "classification": "Combos com Salada",
    "category": "Combos com Salada",
    "items": [
      {
        "ingredientName": "Base da Receita",
        "unit": "g",
        "weight": 150,
        "cost": 4.5
      }
    ],
    "packagingItems": [],
    "storePrice": 52,
    "ifoodPrice": 62,
    "targetMarkup": 0
  },
  {
    "id": "prod_183",
    "name": "Crepe Mega Bacon, Muçarela, Tomate e Manjeticão + Meia Salada",
    "classification": "Combos com Salada",
    "category": "Combos com Salada",
    "items": [
      {
        "ingredientName": "Base da Receita",
        "unit": "g",
        "weight": 150,
        "cost": 4.5
      }
    ],
    "packagingItems": [],
    "storePrice": 52,
    "ifoodPrice": 62,
    "targetMarkup": 0
  },
  {
    "id": "prod_184",
    "name": "Crepe Mega Frango com Bacon e Catupiry + Meia Salada",
    "classification": "Combos com Salada",
    "category": "Combos com Salada",
    "items": [
      {
        "ingredientName": "Base da Receita",
        "unit": "g",
        "weight": 150,
        "cost": 4.5
      }
    ],
    "packagingItems": [],
    "storePrice": 52,
    "ifoodPrice": 62,
    "targetMarkup": 0
  },
  {
    "id": "prod_185",
    "name": "Crepe Mega Queijo com Presunto + Meia Salada",
    "classification": "Combos com Salada",
    "category": "Combos com Salada",
    "items": [
      {
        "ingredientName": "Base da Receita",
        "unit": "g",
        "weight": 150,
        "cost": 4.5
      }
    ],
    "packagingItems": [],
    "storePrice": 52,
    "ifoodPrice": 62,
    "targetMarkup": 0
  },
  {
    "id": "prod_186",
    "name": "Crepe Mega Frango ao Curry + Meia Salada",
    "classification": "Combos com Salada",
    "category": "Combos com Salada",
    "items": [
      {
        "ingredientName": "Base da Receita",
        "unit": "g",
        "weight": 150,
        "cost": 4.5
      }
    ],
    "packagingItems": [],
    "storePrice": 52,
    "ifoodPrice": 62,
    "targetMarkup": 0
  },
  {
    "id": "prod_187",
    "name": "Crepe Mega Lasagna de Carne + Meia Salada",
    "classification": "Combos com Salada",
    "category": "Combos com Salada",
    "items": [
      {
        "ingredientName": "Base da Receita",
        "unit": "g",
        "weight": 150,
        "cost": 4.5
      }
    ],
    "packagingItems": [],
    "storePrice": 52,
    "ifoodPrice": 62,
    "targetMarkup": 0
  },
  {
    "id": "prod_188",
    "name": "Crepe Mega Atum + Meia Salada",
    "classification": "Combos com Salada",
    "category": "Combos com Salada",
    "items": [
      {
        "ingredientName": "Base da Receita",
        "unit": "g",
        "weight": 150,
        "cost": 4.5
      }
    ],
    "packagingItems": [],
    "storePrice": 52,
    "ifoodPrice": 62,
    "targetMarkup": 0
  },
  {
    "id": "prod_189",
    "name": "Crepe Mega Calabresa com Muçarela e Cebola + Meia Salada",
    "classification": "Combos com Salada",
    "category": "Combos com Salada",
    "items": [
      {
        "ingredientName": "Base da Receita",
        "unit": "g",
        "weight": 150,
        "cost": 4.5
      }
    ],
    "packagingItems": [],
    "storePrice": 52,
    "ifoodPrice": 62,
    "targetMarkup": 0
  },
  {
    "id": "prod_190",
    "name": "Crepe Mega Minas, Alho Poró, Tomate, Cebola e Manjericão + Meia Salada",
    "classification": "Combos com Salada",
    "category": "Combos com Salada",
    "items": [
      {
        "ingredientName": "Base da Receita",
        "unit": "g",
        "weight": 150,
        "cost": 4.5
      }
    ],
    "packagingItems": [],
    "storePrice": 52,
    "ifoodPrice": 62,
    "targetMarkup": 0
  },
  {
    "id": "prod_191",
    "name": "Crepe Mega Peito de Peru com Minas + Meia Salada",
    "classification": "Combos com Salada",
    "category": "Combos com Salada",
    "items": [
      {
        "ingredientName": "Base da Receita",
        "unit": "g",
        "weight": 150,
        "cost": 4.5
      }
    ],
    "packagingItems": [],
    "storePrice": 52,
    "ifoodPrice": 62,
    "targetMarkup": 0
  },
  {
    "id": "prod_192",
    "name": "Crepe Mega Frango com Catupiry + Meia Salada",
    "classification": "Combos com Salada",
    "category": "Combos com Salada",
    "items": [
      {
        "ingredientName": "Base da Receita",
        "unit": "g",
        "weight": 150,
        "cost": 4.5
      }
    ],
    "packagingItems": [],
    "storePrice": 52,
    "ifoodPrice": 62,
    "targetMarkup": 0
  },
  {
    "id": "prod_194",
    "name": "Coca Cola",
    "classification": "Bebidas",
    "category": "Bebidas",
    "items": [
      {
        "ingredientName": "Coca Cola",
        "unit": "un",
        "weight": 1,
        "cost": 3.5
      }
    ],
    "packagingItems": [],
    "storePrice": 8,
    "ifoodPrice": 10,
    "targetMarkup": 0
  },
  {
    "id": "prod_195",
    "name": "Coca Zero",
    "classification": "Bebidas",
    "category": "Bebidas",
    "items": [
      {
        "ingredientName": "Coca Zero",
        "unit": "un",
        "weight": 1,
        "cost": 3.5
      }
    ],
    "packagingItems": [],
    "storePrice": 8,
    "ifoodPrice": 10,
    "targetMarkup": 0
  },
  {
    "id": "prod_196",
    "name": "Fanta",
    "classification": "Bebidas",
    "category": "Bebidas",
    "items": [
      {
        "ingredientName": "Fanta",
        "unit": "un",
        "weight": 1,
        "cost": 3.5
      }
    ],
    "packagingItems": [],
    "storePrice": 8,
    "ifoodPrice": 10,
    "targetMarkup": 0
  },
  {
    "id": "prod_197",
    "name": "Agua sem Gas",
    "classification": "Bebidas",
    "category": "Bebidas",
    "items": [
      {
        "ingredientName": "Agua sem Gas",
        "unit": "un",
        "weight": 1,
        "cost": 3.5
      }
    ],
    "packagingItems": [],
    "storePrice": 8,
    "ifoodPrice": 10,
    "targetMarkup": 0
  },
  {
    "id": "prod_198",
    "name": "Agua com gas",
    "classification": "Bebidas",
    "category": "Bebidas",
    "items": [
      {
        "ingredientName": "Agua com gas",
        "unit": "un",
        "weight": 1,
        "cost": 3.5
      }
    ],
    "packagingItems": [],
    "storePrice": 8,
    "ifoodPrice": 10,
    "targetMarkup": 0
  },
  {
    "id": "prod_199",
    "name": "Schweppes",
    "classification": "Bebidas",
    "category": "Bebidas",
    "items": [
      {
        "ingredientName": "Schweppes",
        "unit": "un",
        "weight": 1,
        "cost": 3.5
      }
    ],
    "packagingItems": [],
    "storePrice": 8,
    "ifoodPrice": 10,
    "targetMarkup": 0
  },
  {
    "id": "prod_200",
    "name": "Del Vale",
    "classification": "Bebidas",
    "category": "Bebidas",
    "items": [
      {
        "ingredientName": "Del Vale",
        "unit": "un",
        "weight": 1,
        "cost": 3.5
      }
    ],
    "packagingItems": [],
    "storePrice": 8,
    "ifoodPrice": 10,
    "targetMarkup": 0
  },
  {
    "id": "prod_201",
    "name": "Guarana Natural",
    "classification": "Bebidas",
    "category": "Bebidas",
    "items": [
      {
        "ingredientName": "Guarana Natural",
        "unit": "un",
        "weight": 1,
        "cost": 3.5
      }
    ],
    "packagingItems": [],
    "storePrice": 8,
    "ifoodPrice": 10,
    "targetMarkup": 0
  },
  {
    "id": "prod_202",
    "name": "Mates da Casa 300 ml",
    "classification": "Bebidas",
    "category": "Bebidas",
    "items": [
      {
        "ingredientName": "Mates da Casa 300 ml",
        "unit": "un",
        "weight": 1,
        "cost": 3.5
      }
    ],
    "packagingItems": [],
    "storePrice": 8,
    "ifoodPrice": 10,
    "targetMarkup": 0
  },
  {
    "id": "prod_203",
    "name": "Mates da Casa 500 ml",
    "classification": "Bebidas",
    "category": "Bebidas",
    "items": [
      {
        "ingredientName": "Mates da Casa 500 ml",
        "unit": "un",
        "weight": 1,
        "cost": 3.5
      }
    ],
    "packagingItems": [],
    "storePrice": 8,
    "ifoodPrice": 10,
    "targetMarkup": 0
  },
  {
    "id": "prod_204",
    "name": "Agua de coco",
    "classification": "Bebidas",
    "category": "Bebidas",
    "items": [
      {
        "ingredientName": "Agua de coco",
        "unit": "un",
        "weight": 1,
        "cost": 3.5
      }
    ],
    "packagingItems": [],
    "storePrice": 8,
    "ifoodPrice": 10,
    "targetMarkup": 0
  },
  {
    "id": "prod_205",
    "name": "Sprite Limonetto",
    "classification": "Bebidas",
    "category": "Bebidas",
    "items": [
      {
        "ingredientName": "Sprite Limonetto",
        "unit": "un",
        "weight": 1,
        "cost": 3.5
      }
    ],
    "packagingItems": [],
    "storePrice": 8,
    "ifoodPrice": 10,
    "targetMarkup": 0
  },
  {
    "id": "prod_206",
    "name": "Ice Tea",
    "classification": "Bebidas",
    "category": "Bebidas",
    "items": [
      {
        "ingredientName": "Ice Tea",
        "unit": "un",
        "weight": 1,
        "cost": 3.5
      }
    ],
    "packagingItems": [],
    "storePrice": 8,
    "ifoodPrice": 10,
    "targetMarkup": 0
  }
];
