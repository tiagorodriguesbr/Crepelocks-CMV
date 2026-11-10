# Replicação de Lojas, Painel de Categorias e Correção de Exclusão In-App

Plano de arquitetura e implementação para permitir replicação seletiva de dados entre lojas, adicionar um painel dedicado de gestão de categorias e corrigir definitivamente as exclusões de produtos, receitas e insumos que estavam travadas pelo bloqueio de `window.confirm` no iframe.

---

## Decisões Confirmadas com o Usuário

> [!IMPORTANT]
> **Decisões Alinhadas no Turno 1:**
> - **Replicação de Lojas:** O usuário escolheu replicar **apenas para uma loja selecionada por vez** (com seleção da loja de destino e confirmação de segurança).
> - **Gestão de Categorias:** O usuário escolheu um **painel dedicado para cadastrar e organizar todas as categorias**, garantindo que novas categorias apareçam imediatamente nas buscas e filtros tanto em Precificação quanto nas Fichas Técnicas.
> - **Correção de Exclusões:** Identificamos que o motivo de nenhum produto estar sendo excluído é o uso de `window.confirm(...)`, que é silenciosamente bloqueado pelas políticas de segurança do sandbox do iframe. Substituiremos todas as confirmações por um **Modal de Confirmação In-App** moderno e seguro.

---

## 1. Visão Geral & Escopo

1. **Replicação Entre Lojas (1 para 1)**:
   - Botão **"Replicar Loja"** na barra superior ao lado do seletor de lojas ativas.
   - Modal com:
     - Loja de Origem (loja ativa atual).
     - Seletor da Loja de Destino (qualquer uma das outras lojas cadastradas).
     - Seleção modular do que copiar: Fichas Técnicas (Produtos), Base de Custos (Insumos), Cálculo de Receitas (Sub-receitas) e/ou Parâmetros de Markup.
     - Confirmação explícita para evitar substituição acidental e registro no Log de Auditoria.

2. **Painel Dedicado de Gestão de Categorias**:
   - Botão **"Gerenciar Categorias"** presente nas abas de Precificação e Fichas Técnicas.
   - Modal completo para:
     - Listar todas as categorias com contador de produtos associados.
     - Cadastrar nova categoria (com validação de duplicidade).
     - Renomear categoria existente (atualizando automaticamente todos os produtos daquela categoria).
     - Excluir categoria (com remanejamento de produtos para 'Geral').
   - Os dropdowns de filtro e busca em **Precificação** e **Fichas Técnicas** passarão a ler a lista oficial de categorias ativas da loja, exibindo qualquer nova categoria instantaneamente.

3. **Correção de Exclusão de Produtos e Entidades (In-App Confirm)**:
   - Eliminação de qualquer chamada a `window.confirm` / `confirm(...)`.
   - Criação de um componente reutilizável `ConfirmModal` com design profissional, indicando o nome do item a ser excluído, alerta de ação irreversível e botão destrutivo vermelho.
   - Aplicação consistente na exclusão de:
     - Produtos (em Precificação e Fichas Técnicas).
     - Insumos da Base de Custos.
     - Sub-receitas no Cálculo de Receitas.
     - Usuários no painel de Acessos.

---

## 2. Experiência do Usuário & Telas

```
┌──────────────────────────────────────────────────────────────────────────────────┐
│ Crepelocks ERP                  [Loja: Americas ▼]  [Replicar Loja]  [Admin ▼]   │
├──────────────────────────────────────────────────────────────────────────────────┤
│ [Precificação]  [Fichas Técnicas]  [Base Custos]  [Cálculo Receitas]  [Auditoria]│
├──────────────────────────────────────────────────────────────────────────────────┤
│ Barra de Ferramentas:                                                            │
│ [Buscar crepe...]  [Filtro Categoria: Todas ▼]  [+ Gerenciar Categorias]  [+ Prod]│
├──────────────────────────────────────────────────────────────────────────────────┤
│ Tabela de Produtos / Fichas                                       [Ações: ✏️ 🗑️] │
└──────────────────────────────────────────────────────────────────────────────────┘
```

### Fluxo 1: Replicação de Loja
1. O usuário clica em **"Replicar Loja"** no topo da tela.
2. Abre o modal:
   - Origem: **Americas** (fixa na loja ativa atual).
   - Destino: Dropdown com as outras lojas (ex: **Botafogo**, **Barra Shopping**, etc.).
   - Módulos a transferir: `[x] Produtos e Fichas`, `[x] Insumos`, `[x] Sub-receitas`, `[x] Markups`.
3. O usuário clica em **"Confirmar Replicação para Botafogo"**.
4. Os dados são clonados de forma isolada para a loja de destino, um Toast verde confirma a operação e o histórico de auditoria registra a data, usuário e lojas envolvidas.

### Fluxo 2: Painel de Categorias
1. O usuário clica em **"Gerenciar Categorias"**.
2. O modal exibe todas as categorias cadastradas (ex: *Crepe Mega*, *Crepe Midi*, *Doces*, *Saladas*, *Wraps*, *Bebidas*).
3. Campo para digitar o nome de uma nova categoria (ex: *"Linha Vegana"* ou *"Crepes Especiais"*) e botão **"Adicionar"**.
4. Ao fechar o modal, a nova categoria já aparece imediatamente nos filtros de categoria de todas as abas e na tela de adicionar produto.

### Fluxo 3: Exclusão Segura de Produto
1. O usuário clica no ícone de lixeira `🗑️` em qualquer produto na tabela de Precificação ou Ficha Técnica.
2. Em vez de travar ou disparar pop-up bloqueado do navegador, surge um modal centralizado:
   - *"Excluir Produto: [Nome do Produto]"*
   - *"Esta ação removerá o produto e sua ficha técnica da loja atual."*
   - Botões: `[Cancelar]` e `[Sim, Excluir Produto]`.
3. Ao confirmar, o produto é removido do estado e do armazenamento local instantaneamente com Toast de sucesso.

---

## 3. Arquitetura Técnica & Modelo de Dados

```
┌────────────────────────────────────────────────────────┐
│ AppState (src/services/storage.ts)                     │
│ ├─ stores: Record<string, StoreData>                   │
│ │   └─ [storeId]: {                                    │
│ │        ingredients, products, subRecipes,            │
│ │        markupConfig, categories: string[]            │
│ │      }                                               │
│ ├─ currentStoreId: string                              │
│ ├─ users: SystemUser[]                                 │
│ └─ auditLogs: AuditLog[]                               │
└──────────────────────────┬─────────────────────────────┘
                           │
         ┌─────────────────┼─────────────────┐
         ▼                 ▼                 ▼
┌─────────────────┐ ┌───────────────┐ ┌───────────────┐
│ StoreReplication│ │CategoryManager│ │ ConfirmModal  │
│ Modal (1 p/ 1)  │ │ Modal & State │ │ (In-App Safe) │
└─────────────────┘ └───────────────┘ └───────────────┘
```

### Alterações Principais de Código:
1. `src/data/initialData.ts`:
   - Adicionar `categories: string[]` em `StoreData` com lista inicial padrão.
2. `src/services/storage.ts`:
   - Garantir que `loadInitialState` e `saveStateToLocal` preservem `categories` por loja.
3. `src/components/ConfirmModal.tsx`:
   - Novo componente de diálogo de confirmação in-app com suporte a título, mensagem, botão destrutivo e ícone de alerta.
4. `src/components/CategoryManagerModal.tsx`:
   - Novo componente com visual limpo para adicionar, renomear e excluir categorias.
5. `src/components/StoreReplicationModal.tsx`:
   - Novo componente para replicar os dados da loja ativa para uma loja selecionada por vez.
6. `src/components/PricingView.tsx` & `src/components/RecipesView.tsx`:
   - Conectar o gerenciador de categorias e o filtro unificado por categoria.
   - Conectar o `ConfirmModal` na lixeira de produtos.
7. `src/components/IngredientsView.tsx`, `src/components/SubRecipesView.tsx` e `src/components/UsersAndAuditView.tsx`:
   - Conectar o `ConfirmModal` nas lixeiras de insumos, receitas base e usuários, extinguindo qualquer chamada a `window.confirm`.

---

## 4. Plano de Verificação

1. **Verificação de Exclusão:**
   - Criar produto de teste.
   - Clicar na lixeira em Precificação e Ficha Técnica.
   - Confirmar no modal in-app e verificar se o produto sumiu da lista e do armazenamento.
2. **Verificação de Categorias:**
   - Abrir o Painel de Categorias, adicionar uma nova categoria (ex: *"Linha Fit"*).
   - Abrir o filtro de categoria em Precificação e Ficha Técnica e constatar que ela aparece.
   - Criar produto associado a essa categoria e filtrar por ela.
3. **Verificação de Replicação de Loja:**
   - Estando na loja **Americas**, alterar um valor ou criar um item.
   - Abrir "Replicar Loja", selecionar **Botafogo** como destino e confirmar.
   - Alternar para **Botafogo** e constatar que os dados foram replicados com precisão.
4. **Build & Lint:**
   - Rodar `compile_applet` e `lint_applet` simultaneamente para garantir 0 erros de TypeScript e sintaxe.
