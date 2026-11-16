import React, { useState } from 'react';
import { Upload, FileSpreadsheet, CheckCircle2, AlertTriangle, X } from 'lucide-react';
import * as XLSX from 'xlsx';
import { Product, Ingredient } from '../data/initialData';

interface ImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportData: (newProducts: Product[], newIngredients: Ingredient[]) => void;
}

export const ImportModal: React.FC<ImportModalProps> = ({ isOpen, onClose, onImportData }) => {
  const [file, setFile] = useState<File | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [previewSummary, setPreviewSummary] = useState<{
    ingredientsCount: number;
    productsCount: number;
    parsedProducts: Product[];
    parsedIngredients: Ingredient[];
  } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (!selected) return;

    setFile(selected);
    setErrorMsg(null);
    setIsProcessing(true);

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const bstr = evt.target?.result;
        const wb = XLSX.read(bstr, { type: 'binary' });

        const sheetNames = wb.SheetNames;
        let parsedIngredients: Ingredient[] = [];
        let parsedProducts: Product[] = [];

        // Check for "Insumos" or "Base Custos" sheet
        const insumosSheetName = sheetNames.find(
          (n) => n.toLowerCase().includes('insumo') || n.toLowerCase().includes('custo')
        );

        if (insumosSheetName) {
          const ws = wb.Sheets[insumosSheetName];
          const rawData: any[] = XLSX.utils.sheet_to_json(ws);
          parsedIngredients = rawData.map((row, idx) => ({
            id: `ing_imp_${idx + 1}`,
            name: row['Insumo'] || row['Nome'] || row['Ingrediente'] || `Insumo ${idx + 1}`,
            category: row['Categoria'] || 'Geral',
            unit: (row['Unidade'] || row['Un'] || 'kg').toLowerCase(),
            cost: parseFloat(row['Custo / Unidade'] || row['Custo'] || 0),
            costPerKg: parseFloat(row['Preço Kg'] || row['Custo Kg'] || row['Preço / Kg'] || 0) || (parseFloat(row['Custo / Unidade'] || row['Custo'] || 0) * 1000),
            packageWeight: parseFloat(row['Qtd Embalagem'] || row['Tamanho'] || 1),
            packageCost: parseFloat(row['Preço Embalagem'] || row['Preço'] || 0),
            lossFactor: 0,
            currentStock: parseFloat(row['Estoque Atual'] || 10),
            minStock: parseFloat(row['Estoque Mínimo'] || 2),
            supplier: row['Fornecedor'] || '',
          }));
        }

        // Check for "Precificação" or "Produtos" sheet
        const precSheetName = sheetNames.find(
          (n) =>
            n.toLowerCase().includes('precific') ||
            n.toLowerCase().includes('produto') ||
            n.toLowerCase().includes('cardapio')
        );

        if (precSheetName) {
          const ws = wb.Sheets[precSheetName];
          const rawData: any[] = XLSX.utils.sheet_to_json(ws);
          parsedProducts = rawData.map((row, idx) => ({
            id: `prod_imp_${idx + 1}`,
            name: row['Produto'] || row['Nome'] || `Receita ${idx + 1}`,
            classification: row['Classificação'] || row['Categoria'] || 'Crepes Salgados Mega',
            category: row['Classificação'] || row['Categoria'] || 'Crepes Salgados Mega',
            items: [],
            packagingItems: [],
            storePrice: parseFloat(row['Preço Loja'] || row['Preço Balcão'] || 25),
            ifoodPrice: parseFloat(row['Preço iFood'] || row['Preço Delivery'] || 30),
            targetMarkup: 2.8,
          }));
        }

        if (parsedIngredients.length === 0 && parsedProducts.length === 0) {
          const firstSheet = wb.Sheets[sheetNames[0]];
          const rawData: any[] = XLSX.utils.sheet_to_json(firstSheet);
          parsedProducts = rawData.slice(0, 50).map((row, idx) => ({
            id: `prod_imp_${idx + 1}`,
            name: row['Produto'] || row['Nome'] || Object.values(row)[0]?.toString() || `Item ${idx + 1}`,
            classification: 'Bebidas',
            category: 'Bebidas',
            items: [],
            packagingItems: [],
            storePrice: parseFloat(row['Preço Loja'] || 25),
            ifoodPrice: parseFloat(row['Preço iFood'] || 30),
            targetMarkup: 2.8,
          }));
        }

        setPreviewSummary({
          ingredientsCount: parsedIngredients.length,
          productsCount: parsedProducts.length,
          parsedProducts,
          parsedIngredients,
        });
      } catch (err: any) {
        setErrorMsg('Erro ao ler a planilha. Certifique-se de que é um arquivo .xlsx ou .csv válido.');
      } finally {
        setIsProcessing(false);
      }
    };

    reader.onerror = () => {
      setErrorMsg('Erro ao carregar o arquivo do seu computador.');
      setIsProcessing(false);
    };

    reader.readAsBinaryString(selected);
  };

  const handleConfirmImport = () => {
    if (!previewSummary) return;
    onImportData(previewSummary.parsedProducts, previewSummary.parsedIngredients);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-lg w-full p-6 shadow-2xl relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2 mb-2">
          <FileSpreadsheet className="w-5 h-5 text-amber-500" />
          <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            Importar Dados da Planilha (Excel / CSV)
          </h3>
        </div>

        <p className="text-xs text-slate-500 mb-6">
          Atualize sua base de custos e produtos subindo uma planilha exportada anteriormente ou mantida no seu OneDrive/Google Drive.
        </p>

        {/* Upload Drop Zone */}
        <div className="border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-xl p-6 text-center hover:border-amber-500 transition-colors bg-slate-50/50 dark:bg-slate-800/30 mb-4">
          <input
            type="file"
            accept=".xlsx, .xls, .csv"
            id="spreadsheet-input"
            onChange={handleFileUpload}
            className="hidden"
          />
          <label htmlFor="spreadsheet-input" className="cursor-pointer block">
            <Upload className="w-8 h-8 text-slate-400 mx-auto mb-2" />
            <span className="text-sm font-semibold text-slate-700 dark:text-slate-300 block">
              {file ? file.name : 'Clique para selecionar a planilha (.xlsx ou .csv)'}
            </span>
            <span className="text-xs text-slate-400 mt-1 block">
              Compatível com os formatos de exportação do Crepelocks
            </span>
          </label>
        </div>

        {errorMsg && (
          <div className="p-3 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 rounded-lg text-xs text-rose-600 dark:text-rose-400 flex items-center gap-2 mb-4">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {previewSummary && (
          <div className="p-4 bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/40 rounded-lg text-xs mb-4">
            <div className="font-semibold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5 mb-2">
              <CheckCircle2 className="w-4 h-4" />
              Arquivo pronto para importação
            </div>
            <ul className="text-emerald-700 dark:text-emerald-400 space-y-1 list-disc pl-5">
              <li>{previewSummary.ingredientsCount} novos insumos encontrados</li>
              <li>{previewSummary.productsCount} fichas / produtos encontrados</li>
            </ul>
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={!previewSummary || isProcessing}
            onClick={handleConfirmImport}
            className="px-4 py-2 text-xs font-semibold text-slate-950 bg-amber-500 hover:bg-amber-400 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg font-bold"
          >
            {isProcessing ? 'Processando...' : 'Confirmar Importação'}
          </button>
        </div>
      </div>
    </div>
  );
};
