import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import { Product, Ingredient, SubRecipe } from '../data/initialData';
import { MarkupConfig, calculateProductPricing } from './storage';

export function exportToExcel(
  products: Product[],
  ingredients: Ingredient[],
  markupConfig: MarkupConfig,
  subRecipes: SubRecipe[] = []
) {
  const wb = XLSX.utils.book_new();

  // 1. Tabela Precificação Loja Física
  const storePricingData = products.map((p) => {
    const m = calculateProductPricing(
      p,
      ingredients,
      'store',
      markupConfig,
      undefined,
      subRecipes,
      products
    );
    return {
      'Classificação': p.classification,
      'Categoria': p.category,
      'Produto': p.name,
      'Custo Insumos (R$)': m.custoInsumos,
      'Embalagem Loja (R$)': m.custoKitViagem,
      'Markup Aplicado': `${m.markupAplicado}x`,
      'Sugestão de Preço (R$)': m.sugestaoPreco,
      'CMV Sugestão (%)': `${m.cmvSugestao}%`,
      'Desconto Combo (R$)': m.descontoValor,
      'Tabela Preço Loja (R$)': m.tabelaPreco,
      'CMV Tabela Loja (%)': `${m.cmvTabela}%`,
    };
  });
  const wsStore = XLSX.utils.json_to_sheet(storePricingData);
  XLSX.utils.book_append_sheet(wb, wsStore, 'Precificação Loja');

  // 2. Tabela Precificação Delivery (iFood)
  const deliveryPricingData = products.map((p) => {
    const m = calculateProductPricing(
      p,
      ingredients,
      'delivery',
      markupConfig,
      undefined,
      subRecipes,
      products
    );
    return {
      'Classificação': p.classification,
      'Categoria': p.category,
      'Produto': p.name,
      'Custo Insumos (R$)': m.custoInsumos,
      'Embalagem Delivery (R$)': m.custoKitViagem,
      'Markup Aplicado': `${m.markupAplicado}x`,
      'Sugestão de Preço (R$)': m.sugestaoPreco,
      'CMV Sugestão (%)': `${m.cmvSugestao}%`,
      'Desconto Combo (R$)': m.descontoValor,
      'Tabela Preço iFood (R$)': m.tabelaPreco,
      'CMV Tabela iFood (%)': `${m.cmvTabela}%`,
    };
  });
  const wsDelivery = XLSX.utils.json_to_sheet(deliveryPricingData);
  XLSX.utils.book_append_sheet(wb, wsDelivery, 'Precificação Delivery');

  // 3. Fichas Técnicas Detalhadas
  const recipeData: Record<string, string | number>[] = [];
  products.forEach((p) => {
    p.items.forEach((item) => {
      recipeData.push({
        'Produto': p.name,
        'Classificação': p.classification,
        'Categoria': p.category,
        'Tipo Item': item.itemType === 'product' || item.productId ? 'Produto' : 'Insumo / Receita',
        'Ficha Técnica': item.channel === 'delivery' ? 'Delivery' : item.channel === 'loja' ? 'Loja Padrão' : item.channel === 'express' ? 'Express' : 'Todas as Fichas',
        'Ingrediente': item.ingredientName,
        'Quantidade': item.weight,
        'Unidade': item.unit,
        'Custo Calculado (R$)': item.cost,
      });
    });
  });
  const wsRecipes = XLSX.utils.json_to_sheet(recipeData);
  XLSX.utils.book_append_sheet(wb, wsRecipes, 'Fichas Técnicas');

  // 4. Base de Custos dos Insumos
  const ingData = ingredients.map((ing) => ({
    'Código': ing.id,
    'Nome Insumo': ing.name,
    'Categoria': ing.category,
    'Unidade': ing.unit,
    'Custo / Unidade (R$)': ing.cost,
    'Embalagem Peso': ing.packageWeight,
    'Embalagem Custo (R$)': ing.packageCost,
    'Fator de Perda': ing.lossFactor,
    'Estoque Atual': ing.currentStock,
    'Estoque Mínimo': ing.minStock,
    'Fornecedor': ing.supplier || '',
  }));
  const wsIng = XLSX.utils.json_to_sheet(ingData);
  XLSX.utils.book_append_sheet(wb, wsIng, 'Base Insumos');

  // 5. Parâmetros de Markup
  const markupSheetData = [
    {
      Canal: 'Delivery (iFood)',
      'Comissão iFood (%)': markupConfig.delivery.comissaoIfood,
      'Taxa Transação (%)': markupConfig.delivery.taxaTransacao,
      'Imposto (%)': markupConfig.delivery.imposto,
      'Incentivos Loja (%)': markupConfig.delivery.incentivosLoja,
      'Lucro Desejado (%)': markupConfig.delivery.lucroDesejado,
      'Despesas Totais (%)': markupConfig.delivery.despesasTotais,
      'Markup Calculado': markupConfig.delivery.markup,
      'Embalagens': 'Via Base de Custos / Ficha Técnica',
    },
    {
      Canal: 'Loja Física Padrão',
      'Despesas Fixas (%)': markupConfig.store.despesasFixas,
      'Taxa Transação (%)': markupConfig.store.taxaTransacao,
      'Imposto (%)': markupConfig.store.imposto,
      'Outros Incentivos (%)': markupConfig.store.outrosIncentivos,
      'Lucro Desejado (%)': markupConfig.store.lucroDesejado,
      'Despesas Totais (%)': markupConfig.store.despesasTotais,
      'Markup Calculado': markupConfig.store.markup,
      'Embalagens': 'Via Base de Custos / Ficha Técnica',
    },
  ];
  const wsMarkup = XLSX.utils.json_to_sheet(markupSheetData);
  XLSX.utils.book_append_sheet(wb, wsMarkup, 'Configuração Markup');

  XLSX.writeFile(
    wb,
    `Crepelocks_Precificacao_CMV_${new Date().toISOString().slice(0, 10)}.xlsx`
  );
}

export function exportToPDF(
  products: Product[],
  ingredients: Ingredient[],
  markupConfig: MarkupConfig,
  subRecipes: SubRecipe[] = []
) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });

  // Header Title
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(23, 23, 23);
  doc.text('CREPELOCKS — TABELA DE PRECIFICAÇÃO E CMV', 14, 15);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(115, 115, 115);
  doc.text(
    `Gerado em ${new Date().toLocaleDateString('pt-BR')} | Markup Delivery: ${markupConfig.delivery.markup.toFixed(2)} | Markup Loja: ${markupConfig.store.markup.toFixed(2)}`,
    14,
    21
  );

  // Table header line
  doc.setFillColor(241, 245, 249);
  doc.rect(14, 25, 269, 8, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(30, 41, 59);

  const headers = [
    { name: 'Produto', x: 16 },
    { name: 'Classificação', x: 74 },
    { name: 'Custo Insumos', x: 114 },
    { name: 'Embalagem', x: 140 },
    { name: 'Sug. Loja', x: 165 },
    { name: 'Preço Loja', x: 190 },
    { name: 'CMV Loja', x: 215 },
    { name: 'Preço iFood', x: 240 },
    { name: 'CMV iFood', x: 265 },
  ];

  headers.forEach((h) => doc.text(h.name, h.x, 30));

  doc.setDrawColor(203, 213, 225);
  doc.line(14, 33, 283, 33);

  // Table rows
  doc.setFont('helvetica', 'normal');
  let y = 39;
  const pageLimit = 185;

  products.slice(0, 24).forEach((p, idx) => {
    const lojaM = calculateProductPricing(
      p,
      ingredients,
      'store',
      markupConfig,
      undefined,
      subRecipes,
      products
    );
    const delivM = calculateProductPricing(
      p,
      ingredients,
      'delivery',
      markupConfig,
      undefined,
      subRecipes,
      products
    );

    if (idx % 2 === 1) {
      doc.setFillColor(248, 250, 252);
      doc.rect(14, y - 4.5, 269, 6, 'F');
    }

    doc.setTextColor(30, 41, 59);
    doc.text(p.name.slice(0, 30), 16, y);
    doc.text(p.classification.slice(0, 18), 74, y);

    doc.text(`R$ ${lojaM.custoInsumos.toFixed(2)}`, 114, y);
    doc.text(`R$ ${delivM.custoKitViagem.toFixed(2)}`, 140, y);
    doc.text(`R$ ${lojaM.sugestaoPreco.toFixed(2)}`, 165, y);
    doc.text(`R$ ${lojaM.tabelaPreco.toFixed(2)}`, 190, y);
    doc.text(`${lojaM.cmvTabela.toFixed(1)}%`, 215, y);

    doc.text(`R$ ${delivM.tabelaPreco.toFixed(2)}`, 240, y);
    doc.text(`${delivM.cmvTabela.toFixed(1)}%`, 265, y);

    y += 6.2;
    if (y > pageLimit) {
      doc.addPage();
      y = 20;
    }
  });

  doc.setTextColor(148, 163, 184);
  doc.setFontSize(7);
  doc.text(
    '* Preços e CMVs calculados com base nas fórmulas oficiais Crepelocks: (Custo Insumos + Embalagens da Ficha Técnica) * Markup.',
    14,
    195
  );

  doc.save(`Crepelocks_Relatorio_${new Date().toISOString().slice(0, 10)}.pdf`);
}
