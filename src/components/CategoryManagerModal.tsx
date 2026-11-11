import React, { useState } from 'react';
import { Tag, Plus, Edit2, Trash2, Check, X, Search, AlertCircle, ShoppingBag } from 'lucide-react';
import { Product } from '../data/initialData';
import { ConfirmModal } from './ConfirmModal';

interface CategoryManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  categories: string[];
  products: Product[];
  onAddCategory: (categoryName: string) => void;
  onRenameCategory: (oldName: string, newName: string) => void;
  onDeleteCategory: (categoryName: string) => void;
}

export const CategoryManagerModal: React.FC<CategoryManagerModalProps> = ({
  isOpen,
  onClose,
  categories,
  products,
  onAddCategory,
  onRenameCategory,
  onDeleteCategory,
}) => {
  const [newCatName, setNewCatName] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [editingCat, setEditingCat] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [catToDelete, setCatToDelete] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [genericConfirm, setGenericConfirm] = useState<{
    title: string;
    message: string;
    confirmLabel?: string;
    variant?: 'danger' | 'warning' | 'primary';
    action: () => void;
  } | null>(null);

  if (!isOpen) return null;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newCatName.trim();
    if (!trimmed) return;

    if (categories.some((c) => c.toLowerCase() === trimmed.toLowerCase())) {
      setErrorMsg('Essa categoria já existe.');
      return;
    }

    setGenericConfirm({
      title: 'Cadastrar Categoria',
      message: `Deseja cadastrar a nova categoria "${trimmed}"?`,
      confirmLabel: 'Sim, Cadastrar',
      variant: 'primary',
      action: () => {
        onAddCategory(trimmed);
        setNewCatName('');
        setErrorMsg(null);
      },
    });
  };

  const startEdit = (cat: string) => {
    setEditingCat(cat);
    setEditValue(cat);
    setErrorMsg(null);
  };

  const handleSaveEdit = (oldName: string) => {
    const trimmed = editValue.trim();
    if (!trimmed || trimmed === oldName) {
      setEditingCat(null);
      return;
    }

    if (
      categories.some(
        (c) => c.toLowerCase() === trimmed.toLowerCase() && c.toLowerCase() !== oldName.toLowerCase()
      )
    ) {
      setErrorMsg('Já existe outra categoria com esse nome.');
      return;
    }

    setGenericConfirm({
      title: 'Renomear Categoria',
      message: `Deseja renomear a categoria de "${oldName}" para "${trimmed}"? Todos os produtos vinculados serão atualizados.`,
      confirmLabel: 'Sim, Renomear',
      variant: 'primary',
      action: () => {
        onRenameCategory(oldName, trimmed);
        setEditingCat(null);
        setErrorMsg(null);
      },
    });
  };

  const filteredCategories = categories.filter((c) =>
    c.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getProductCount = (categoryName: string) => {
    return products.filter(
      (p) =>
        (p.classification && p.classification.toLowerCase() === categoryName.toLowerCase()) ||
        (p.category && p.category.toLowerCase() === categoryName.toLowerCase())
    ).length;
  };

  return (
    <>
      <div
        role="dialog"
        aria-modal="true"
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
      >
        <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl overflow-hidden border border-slate-100 flex flex-col max-h-[85vh]">
          {/* Header */}
          <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/60">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shadow-sm shadow-amber-200">
                <Tag className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-800">Gerenciar Categorias</h3>
                <p className="text-xs text-slate-500">
                  Cadastre, renomeie e organize categorias de produtos e fichas técnicas
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-200/60 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Form to add new category */}
          <div className="p-6 border-b border-slate-100 bg-white">
            <form onSubmit={handleAdd} className="flex gap-2">
              <div className="relative flex-1">
                <input
                  type="text"
                  placeholder="Nome da nova categoria (ex: Crepes Especiais, Bebidas...)"
                  value={newCatName}
                  onChange={(e) => {
                    setNewCatName(e.target.value);
                    if (errorMsg) setErrorMsg(null);
                  }}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500"
                />
              </div>
              <button
                type="submit"
                disabled={!newCatName.trim()}
                className="px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white font-medium text-sm transition-colors flex items-center gap-1.5 shadow-sm shadow-amber-200"
              >
                <Plus className="w-4 h-4" />
                Cadastrar
              </button>
            </form>

            {errorMsg && (
              <div className="mt-2.5 flex items-center gap-1.5 text-xs text-rose-600">
                <AlertCircle className="w-4 h-4" />
                <span>{errorMsg}</span>
              </div>
            )}
          </div>

          {/* Search bar & count */}
          <div className="px-6 py-3 bg-slate-50 border-b border-slate-100 flex items-center justify-between gap-4">
            <div className="relative flex-1 max-w-xs">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Buscar categoria..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
              />
            </div>
            <span className="text-xs font-medium text-slate-500">
              Total: {categories.length} {categories.length === 1 ? 'categoria' : 'categorias'}
            </span>
          </div>

          {/* Category List */}
          <div className="p-6 overflow-y-auto flex-1 divide-y divide-slate-100 space-y-2">
            {filteredCategories.length === 0 ? (
              <div className="text-center py-8 text-slate-400 text-sm">
                Nenhuma categoria encontrada.
              </div>
            ) : (
              filteredCategories.map((cat) => {
                const count = getProductCount(cat);
                const isEditing = editingCat === cat;

                return (
                  <div
                    key={cat}
                    className="pt-2 pb-2 flex items-center justify-between gap-3 group hover:bg-slate-50/80 px-3 py-2 rounded-xl transition-colors"
                  >
                    {isEditing ? (
                      <div className="flex-1 flex items-center gap-2">
                        <input
                          type="text"
                          value={editValue}
                          onChange={(e) => setEditValue(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleSaveEdit(cat);
                            if (e.key === 'Escape') setEditingCat(null);
                          }}
                          autoFocus
                          className="flex-1 px-3 py-1.5 border border-amber-400 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/30"
                        />
                        <button
                          type="button"
                          onClick={() => handleSaveEdit(cat)}
                          className="p-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg transition-colors"
                          title="Salvar"
                        >
                          <Check className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingCat(null)}
                          className="p-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-lg transition-colors"
                          title="Cancelar"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <>
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="font-semibold text-slate-800 text-sm truncate">
                            {cat}
                          </span>
                          <span
                            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-600 shrink-0"
                            title={`${count} produtos vinculados`}
                          >
                            <ShoppingBag className="w-3 h-3 text-slate-400" />
                            {count} {count === 1 ? 'produto' : 'produtos'}
                          </span>
                        </div>

                        <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity">
                          <button
                            type="button"
                            onClick={() => startEdit(cat)}
                            className="p-1.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors"
                            title="Renomear categoria"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setCatToDelete(cat)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                            title="Excluir categoria"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* Footer */}
          <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-between">
            <span className="text-xs text-slate-500">
              Ao renomear uma categoria, todos os produtos correspondentes são atualizados automaticamente.
            </span>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-semibold transition-colors"
            >
              Fechar
            </button>
          </div>
        </div>
      </div>

      {/* Confirmation Modal for Deleting Category */}
      <ConfirmModal
        isOpen={!!catToDelete}
        title="Excluir Categoria"
        message={
          catToDelete
            ? `Deseja realmente remover a categoria "${catToDelete}"? Os produtos vinculados manterão seus dados, mas não terão mais esta categoria sugerida nos filtros.`
            : ''
        }
        confirmLabel="Remover Categoria"
        onConfirm={() => {
          if (catToDelete) {
            onDeleteCategory(catToDelete);
            setCatToDelete(null);
          }
        }}
        onCancel={() => setCatToDelete(null)}
      />

      {/* Generic Confirmation Modal */}
      {genericConfirm && (
        <ConfirmModal
          isOpen={true}
          title={genericConfirm.title}
          message={genericConfirm.message}
          confirmLabel={genericConfirm.confirmLabel || 'Confirmar'}
          variant={genericConfirm.variant || 'primary'}
          onConfirm={() => {
            const act = genericConfirm.action;
            setGenericConfirm(null);
            act();
          }}
          onCancel={() => setGenericConfirm(null)}
        />
      )}
    </>
  );
};
