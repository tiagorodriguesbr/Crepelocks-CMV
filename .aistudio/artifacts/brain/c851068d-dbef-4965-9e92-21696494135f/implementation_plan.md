# Crepelocks - Fusão de Projetos & Sistema de Edição Total Estilo Excel

Unificação definitiva do sistema Crepelocks com **total autonomia de edição (estilo Excel)**: permita editar nomes de produtos, categorias, composições de fichas técnicas, custos de insumos, receitas, embalagens e fórmulas de cálculo diretamente nas telas, com os **4 Cards de Markup** do projeto Gemini e recálculo reativo em cascata.

---

## Revisão do Usuário & Decisões Confirmadas

> [!IMPORTANT]
> **Autonomia Total de Edição ("Editar Tudo como no Excel")**:
> 1. **Nomes de Produtos e Categorias Editáveis**: Possibilidade de clicar e editar o nome de qualquer crepe ou produto, alterar sua categoria/classificação, adicionar novos produtos e excluir itens obsoletos diretamente na Precificação ou Fichas Técnicas.
> 2. **Markup em 4 Cards Dinâmicos**: Os 4 cards (Delivery Padrão iFood, Loja Física Padrão, Promo 1 Campanha, Promo 2 Festival/Eventos) com despesas parametrizadas e botão "Usar na Precificação".
> 3. **Fórmulas de Cálculo e Arredondamento Personalizáveis**: Opção de alternar entre markup divisor `100 / (100 - Despesas)` ou multiplicador direto, e definir a regra de arredondamento da Tabela de Preço (ex.: R$ 0,50 ou teto).
> 4. **Fichas Técnicas com Inclusão Livre de Insumos**: Adicionar qualquer insumo digitando nome, gramatura e custo/kg na hora (sem travas ou listas restritas).
> 5. **Base de Insumos e Sub-receitas 100% Editáveis**: Editar nomes, unidades, preços por kg/litro/unidade e rendimentos de bateladas.
> 6. **Recálculo em Cascata ao Vivo**: Qualquer alteração em um nome, custo ou fórmula propaga instantaneamente para todo o sistema e persiste no banco de dados.

---

## 1. Visão Geral & Funcionalidades de Autonomia

### A. Tabela de Precificação (Loja Física e Delivery)
- **Edição Inline de Nomes e Categorias**: Ao passar o mouse ou clicar no nome do produto, é possível renomeá-lo ou ajustar sua categoria diretamente na tabela.
- **Edição de Preço de Venda e Tabela**: Campo numérico para digitar o preço praticado, com cálculo ao vivo do CMV real resultante.
- **Custo Kit Viagem / Embalagem Editável**: Ajuste por linha ou via parâmetro global.
- **Campo de Markup Geral**: Multiplicador no topo para aplicar em todos os itens simultaneamente ou personalizar por item.
- **Ações Rápidas**: Adicionar novo produto ao cardápio, duplicar item ou excluir.

### B. Módulo de Markup com 4 Cards
- `Card 1 - Markup Delivery Padrão (iFood)`: Comissão iFood (21%), Taxa (2.8%), Imposto (4%), Brindes (0%), Lucro (33.5%), Incentivos loja (17%) $\rightarrow$ Despesas: 78.3% $\rightarrow$ Markup: 4.61.
- `Card 2 - Markup Loja Física Padrão`: Despesas fixas (41%), Taxa (2.5%), Imposto (11%), Lucro (21.5%) $\rightarrow$ Despesas: 76.0% $\rightarrow$ Markup: 4.17.
- `Card 3 - Markup Promo 1 (Campanha iFood)`: Comissão (12%), Taxa (2.8%), Imposto (4%), Brindes (5%), Lucro (20%), Incentivos (10%) $\rightarrow$ Despesas: 53.8% $\rightarrow$ Markup: 2.16.
- `Card 4 - Markup Promo 2 (Festival / Loja Promo)`: Taxa (2.5%), Imposto (8%), Lucro (15%) $\rightarrow$ Despesas: 25.5% $\rightarrow$ Markup: 1.34.
- **Botão "Usar na Precificação"** em cada card para transferir o valor com um clique para o canal ativo.

### C. Fichas Técnicas Operacionais (3 Sub-abas: Loja, Delivery, Express)
- **Edição de Composição**: Ajuste de gramatura direta em cada insumo da receita.
- **Remoção e Inclusão Livre**: Adição instantânea de insumo digitando o nome livremente, peso em gramas e custo/kg opcional (adicionando automaticamente à base se for novo).
- **Cálculo de Custo de Insumos**: Soma automática e dinâmica dos custos ponderados.

### D. Cálculo de Receitas / Sub-preparações
- **Massas, Recheios e Caldas**: Edição de ingredientes da batelada e rendimento final em gramas.
- O custo por grama resultante é vinculado automaticamente às Fichas Técnicas que utilizam aquela base.

### E. Base de Custos de Insumos Brutos
- Tabela limpa e objetiva: Nome do Insumo, Unidade (kg, l, un) e Preço de Custo (R$) editável direto na linha.

---

## 2. Diagrama de Dados e Vínculos Estilo Planilha Excel

```
┌────────────────────────────────────────────────────────────────────────┐
│                        BASE DE INSUMOS BRUTOS                          │
│   Nome, Unidade e Preço por Kg/L/Un (totalmente editáveis)             │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ recalcula custo/g
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│                     CÁLCULO DE SUB-RECEITAS / BASES                    │
│   Nome da base, Ingredientes, Rendimento (g) e Custo da Batelada       │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ recalcula custo unitário
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│                    FICHAS TÉCNICAS OPERACIONAIS                        │
│   Nome do Produto, Insumos, Gramaturas (editáveis livremente)          │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ Custo Insumos
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│                     MÓDULO DE MARKUP (4 CARDS)                         │
│   [Delivery Padrão] [Loja Padrão] [Promo 1 Campanha] [Promo 2 Festival]│
│               └─► Botão "Usar na Precificação" ─►                      │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ Markup Aplicado + Kit Viagem
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│                        TABELA DE PRECIFICAÇÃO                          │
│   Edição de Nome, Categoria, Preço Tabela, Sugestão e CMV em tempo real│
└────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Plano de Implementação Detalhado

1. **Camada de Dados & Tipos (`storage.ts` & `initialData.ts`)**:
   - Atualizar a configuração de Markup para suportar os 4 Cards (`delivery`, `store`, `promo1`, `promo2`).
   - Adicionar funções de atualização de nomes de produtos, categorias, custos de kit viagem e fórmulas de arredondamento.
2. **Componente de Markup (`MarkupView.tsx`)**:
   - Reconstruir o componente com a grade de 4 Cards exata do Gemini, permitindo editar todas as alíquotas e despesas com salvamento automático.
   - Adicionar botão "Usar na Precificação" em cada card.
3. **Componente de Precificação (`PricingView.tsx`)**:
   - Permitir edição inline do nome do produto e categoria com duplo clique ou botão de lápis.
   - Permitir edição de Preço de Tabela com salvamento em tempo real.
   - Integrar botão de alternância de fórmula e regras de arredondamento (arredondar para R$ 0,50 ou teto).
   - Botão para adicionar novo produto com preenchimento livre.
4. **Componente de Fichas Técnicas (`RecipesView.tsx`)**:
   - Permitir editar o nome do produto na ficha.
   - Integrar o painel inline de inclusão rápida de insumo livre com nome, quantidade (g/un) e custo/kg.
5. **Componente de Sub-receitas (`SubRecipesView.tsx`)**:
   - Permitir editar nomes de receitas, rendimento e ingredientes com auto-save.
6. **Componente de Insumos (`IngredientsView.tsx`)**:
   - Edição de nomes de insumos e preços por kg diretamente na tabela.
7. **Verificação & Qualidade**:
   - Execução simultânea de `compile_applet` e `lint_applet` para garantir zero falhas e reinicialização do dev server.
