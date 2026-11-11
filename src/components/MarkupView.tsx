import React, { useState, useEffect } from 'react';
import {
  MarkupConfig,
  MarkupCardItem,
  calculateCardMarkup,
  DEFAULT_MARKUP_CONFIG,
} from '../services/storage';
import { ConfirmModal } from './ConfirmModal';
import {
  Calculator,
  Truck,
  Store,
  Tag,
  Zap,
  Check,
  Package,
  ArrowRight,
} from 'lucide-react';

interface MarkupViewProps {
  markupConfig: MarkupConfig;
  onUpdateMarkupConfig: (newConfig: MarkupConfig) => void;
  onApplyMarkupToPricing?: (channel: 'delivery' | 'store', markup: number) => void;
  canEdit: boolean;
}

export const MarkupView: React.FC<MarkupViewProps> = ({
  markupConfig,
  onUpdateMarkupConfig,
  onApplyMarkupToPricing,
  canEdit,
}) => {
  // Ensure cards exist
  const [cards, setCards] = useState(
    markupConfig.cards || DEFAULT_MARKUP_CONFIG.cards
  );
  const [kitViagemCost, setKitViagemCost] = useState<number>(
    markupConfig.kitViagemCost ?? 1.69
  );
  const [embalagemLojaCost, setEmbalagemLojaCost] = useState<number>(
    markupConfig.embalagemLojaCost ?? 0.27
  );
  const [roundingRule, setRoundingRule] = useState<'half' | 'ceil' | 'exact'>(
    markupConfig.roundingRule || 'half'
  );

  const [appliedFeedback, setAppliedFeedback] = useState<string | null>(null);
  const [genericConfirm, setGenericConfirm] = useState<{
    title: string;
    message: string;
    confirmLabel?: string;
    variant?: 'danger' | 'warning' | 'primary';
    action: () => void;
  } | null>(null);

  useEffect(() => {
    if (markupConfig.cards) setCards(markupConfig.cards);
    if (markupConfig.kitViagemCost !== undefined) setKitViagemCost(markupConfig.kitViagemCost);
    if (markupConfig.embalagemLojaCost !== undefined)
      setEmbalagemLojaCost(markupConfig.embalagemLojaCost);
    if (markupConfig.roundingRule) setRoundingRule(markupConfig.roundingRule);
  }, [markupConfig]);

  // Handle single card field change and auto-persist
  const handleCardFieldChange = (
    cardKey: 'delivery' | 'store' | 'promo1' | 'promo2',
    field: keyof Omit<MarkupCardItem, 'id' | 'key' | 'title' | 'icon' | 'color' | 'despesasTotais' | 'markupDivisor'>,
    val: number
  ) => {
    const currentCard = cards[cardKey];
    const updatedDraft = {
      ...currentCard,
      [field]: val,
    };
    const { totalExpenses, markupDivisor } = calculateCardMarkup(updatedDraft);

    const updatedCard: MarkupCardItem = {
      ...updatedDraft,
      despesasTotais: totalExpenses,
      markupDivisor,
    };

    const newCards = {
      ...cards,
      [cardKey]: updatedCard,
    };

    setCards(newCards);

    // Sync legacy delivery/store objects for backward compatibility
    const newConfig: MarkupConfig = {
      ...markupConfig,
      delivery: {
        ...markupConfig.delivery,
        comissaoIfood: newCards.delivery.ifoodCom,
        taxaTransacao: newCards.delivery.trans,
        imposto: newCards.delivery.tax,
        incentivosBrindes: newCards.delivery.gift,
        lucroDesejado: newCards.delivery.profit,
        incentivosLoja: newCards.delivery.storeInc,
        despesasTotais: newCards.delivery.despesasTotais,
        markup: newCards.delivery.markupDivisor,
      },
      store: {
        ...markupConfig.store,
        despesasFixas: newCards.store.ifoodCom,
        taxaTransacao: newCards.store.trans,
        imposto: newCards.store.tax,
        lucroDesejado: newCards.store.profit,
        outrosIncentivos: newCards.store.storeInc,
        despesasTotais: newCards.store.despesasTotais,
        markup: newCards.store.markupDivisor,
      },
      cards: newCards,
      kitViagemCost,
      embalagemLojaCost,
      roundingRule,
    };

    onUpdateMarkupConfig(newConfig);
  };

  const handleKitViagemChange = (val: number) => {
    setKitViagemCost(val);
    onUpdateMarkupConfig({
      ...markupConfig,
      cards,
      kitViagemCost: val,
      embalagemLojaCost,
      roundingRule,
    });
  };

  const handleEmbalagemLojaChange = (val: number) => {
    setEmbalagemLojaCost(val);
    onUpdateMarkupConfig({
      ...markupConfig,
      cards,
      kitViagemCost,
      embalagemLojaCost: val,
      roundingRule,
    });
  };

  const handleRoundingRuleChange = (rule: 'half' | 'ceil' | 'exact') => {
    setRoundingRule(rule);
    onUpdateMarkupConfig({
      ...markupConfig,
      cards,
      kitViagemCost,
      embalagemLojaCost,
      roundingRule: rule,
    });
  };

  const handleApplyToPricing = (
    channel: 'delivery' | 'store',
    cardTitle: string,
    markup: number
  ) => {
    if (!onApplyMarkupToPricing) return;
    const channelName = channel === 'delivery' ? 'Delivery (iFood)' : 'Loja Física';
    setGenericConfirm({
      title: 'Aplicar Markup na Precificação',
      message: `Deseja aplicar o Markup de ${markup.toFixed(2)} (${cardTitle}) para todos os produtos do canal ${channelName}?`,
      confirmLabel: 'Sim, Aplicar Markup',
      variant: 'primary',
      action: () => {
        onApplyMarkupToPricing(channel, markup);
        setAppliedFeedback(`${cardTitle} (Markup ${markup.toFixed(2)}) aplicado na Precificação!`);
        setTimeout(() => setAppliedFeedback(null), 3500);
      },
    });
  };

  const handleResetDefaults = () => {
    setGenericConfirm({
      title: 'Restaurar Parâmetros Padrão',
      message: 'Deseja restaurar todas as taxas, comissões e markups do Crepelocks para os valores de fábrica recomendados?',
      confirmLabel: 'Sim, Restaurar',
      variant: 'warning',
      action: () => {
        setCards(DEFAULT_MARKUP_CONFIG.cards);
        setKitViagemCost(1.69);
        setEmbalagemLojaCost(0.27);
        setRoundingRule('half');
        onUpdateMarkupConfig(DEFAULT_MARKUP_CONFIG);
      },
    });
  };

  const cardList: {
    key: 'delivery' | 'store' | 'promo1' | 'promo2';
    targetChannel: 'delivery' | 'store';
    borderAccent: string;
    bgAccent: string;
    textAccent: string;
    icon: typeof Truck;
  }[] = [
    {
      key: 'delivery',
      targetChannel: 'delivery',
      borderAccent: 'border-red-500/40 dark:border-red-500/30',
      bgAccent: 'bg-red-500/10 text-red-600 dark:text-red-400',
      textAccent: 'text-red-600 dark:text-red-400',
      icon: Truck,
    },
    {
      key: 'store',
      targetChannel: 'store',
      borderAccent: 'border-emerald-500/40 dark:border-emerald-500/30',
      bgAccent: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
      textAccent: 'text-emerald-600 dark:text-emerald-400',
      icon: Store,
    },
    {
      key: 'promo1',
      targetChannel: 'delivery',
      borderAccent: 'border-amber-500/40 dark:border-amber-500/30',
      bgAccent: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
      textAccent: 'text-amber-600 dark:text-amber-400',
      icon: Tag,
    },
    {
      key: 'promo2',
      targetChannel: 'store',
      borderAccent: 'border-indigo-500/40 dark:border-indigo-500/30',
      bgAccent: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400',
      textAccent: 'text-indigo-600 dark:text-indigo-400',
      icon: Zap,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Intro Header */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Calculator className="w-5 h-5 text-red-500" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              Calculadora de Markup & Taxas (4 Cenários)
            </h2>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Configure suas taxas reais e lucros desejados. Clique em <strong>"Usar na Precificação"</strong> para carregar o multiplicador diretamente na aba de Precificação.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {appliedFeedback && (
            <div className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 rounded-xl border border-emerald-200 dark:border-emerald-800 animate-in fade-in">
              <Check className="w-3.5 h-3.5" />
              <span>{appliedFeedback}</span>
            </div>
          )}

          <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 rounded-lg border border-emerald-200 dark:border-emerald-900/60">
            <Check className="w-3.5 h-3.5" />
            <span>Salvo em tempo real</span>
          </div>

          {canEdit && (
            <button
              onClick={handleResetDefaults}
              className="px-3 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 transition"
            >
              Restaurar Padrão
            </button>
          )}
        </div>
      </div>

      {/* 4 Cards Grid (Exact Gemini layout) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {cardList.map((cfg) => {
          const card = cards[cfg.key];
          const Icon = cfg.icon;

          return (
            <div
              key={cfg.key}
              className={`bg-white dark:bg-slate-950 border ${cfg.borderAccent} rounded-2xl p-6 shadow-xs space-y-4 flex flex-col justify-between`}
            >
              <div>
                {/* Card Header */}
                <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800/80">
                  <div className="flex items-center gap-2.5">
                    <div className={`p-2 rounded-xl ${cfg.bgAccent}`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                        {card.title}
                      </h3>
                      <span className="text-[10px] text-slate-400">
                        Canal:{' '}
                        {cfg.targetChannel === 'delivery'
                          ? 'Delivery (iFood)'
                          : 'Loja Física'}
                      </span>
                    </div>
                  </div>

                  {canEdit && (
                    <button
                      onClick={() =>
                        handleApplyToPricing(
                          cfg.targetChannel,
                          card.title,
                          card.markupDivisor
                        )
                      }
                      className="inline-flex items-center gap-1 px-3 py-1.5 bg-slate-900 text-white dark:bg-slate-800 dark:text-slate-100 hover:bg-slate-800 dark:hover:bg-slate-700 rounded-xl text-xs font-semibold transition border border-slate-200 dark:border-slate-700 shadow-2xs cursor-pointer"
                      title="Aplicar este Markup na Precificação"
                    >
                      <span>Usar na Precificação</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* 6 Input Fields */}
                <div className="grid grid-cols-2 gap-3 text-xs pt-3">
                  <div>
                    <label className="block text-slate-500 dark:text-slate-400 mb-1 font-medium">
                      {cfg.key === 'store'
                        ? 'Despesas Fixas (%)'
                        : 'Comissão iFood (%)'}
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      disabled={!canEdit}
                      value={card.ifoodCom}
                      onChange={(e) =>
                        handleCardFieldChange(
                          cfg.key,
                          'ifoodCom',
                          parseFloat(e.target.value) || 0
                        )
                      }
                      className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 font-mono text-xs focus:ring-1 focus:ring-red-500"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-500 dark:text-slate-400 mb-1 font-medium">
                      Taxa de transação (%)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      disabled={!canEdit}
                      value={card.trans}
                      onChange={(e) =>
                        handleCardFieldChange(
                          cfg.key,
                          'trans',
                          parseFloat(e.target.value) || 0
                        )
                      }
                      className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 font-mono text-xs focus:ring-1 focus:ring-red-500"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-500 dark:text-slate-400 mb-1 font-medium">
                      Imposto (%)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      disabled={!canEdit}
                      value={card.tax}
                      onChange={(e) =>
                        handleCardFieldChange(
                          cfg.key,
                          'tax',
                          parseFloat(e.target.value) || 0
                        )
                      }
                      className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 font-mono text-xs focus:ring-1 focus:ring-red-500"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-500 dark:text-slate-400 mb-1 font-medium">
                      Incentivos / Brindes (%)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      disabled={!canEdit}
                      value={card.gift}
                      onChange={(e) =>
                        handleCardFieldChange(
                          cfg.key,
                          'gift',
                          parseFloat(e.target.value) || 0
                        )
                      }
                      className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 font-mono text-xs focus:ring-1 focus:ring-red-500"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-500 dark:text-slate-400 mb-1 font-bold text-red-600 dark:text-red-400">
                      Lucro desejado (%)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      disabled={!canEdit}
                      value={card.profit}
                      onChange={(e) =>
                        handleCardFieldChange(
                          cfg.key,
                          'profit',
                          parseFloat(e.target.value) || 0
                        )
                      }
                      className="w-full bg-red-50/50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/60 rounded-xl px-3 py-2 text-red-700 dark:text-red-300 font-mono text-xs font-bold focus:ring-1 focus:ring-red-500"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-500 dark:text-slate-400 mb-1 font-medium">
                      {cfg.key === 'store'
                        ? 'Outros Incentivos (%)'
                        : 'Incentivos Loja (%)'}
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      disabled={!canEdit}
                      value={card.storeInc}
                      onChange={(e) =>
                        handleCardFieldChange(
                          cfg.key,
                          'storeInc',
                          parseFloat(e.target.value) || 0
                        )
                      }
                      className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 font-mono text-xs focus:ring-1 focus:ring-red-500"
                    />
                  </div>
                </div>
              </div>

              {/* Bottom Result KPI Box */}
              <div className="bg-slate-50 dark:bg-slate-900/90 p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between mt-3">
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Despesas Totais:{' '}
                    <strong className="text-slate-900 dark:text-slate-100 font-mono">
                      {card.despesasTotais.toFixed(1)}%
                    </strong>
                  </div>
                  <div className="text-[10px] text-slate-400 font-mono">
                    Fórmula: 100 / (100 - {card.despesasTotais.toFixed(1)}%)
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">
                    Markup Calculado
                  </div>
                  <div className={`text-2xl font-extrabold font-mono ${cfg.textAccent}`}>
                    {card.markupDivisor.toFixed(2)}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Packaging Costs & Rounding Rule Setup */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
          <Package className="w-4 h-4 text-slate-500" />
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
            Custos de Embalagem & Regras de Arredondamento da Tabela
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          {/* Kit Viagem */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
              Custo Kit Viagem Delivery (Sacola + Lacre + Caixinha)
            </label>
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-mono text-slate-400">R$</span>
              <input
                type="number"
                step="0.01"
                disabled={!canEdit}
                value={kitViagemCost}
                onChange={(e) =>
                  handleKitViagemChange(parseFloat(e.target.value) || 0)
                }
                className="w-full px-3 py-2 text-sm font-mono font-bold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
              />
            </div>
            <p className="text-[10px] text-slate-400 mt-1">
              Padrão Crepelocks: R$ 1,69 (ou R$ 0,81 sacola+lacre simples).
            </p>
          </div>

          {/* Embalagem Salao */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
              Custo Embalagem Salão (Guardanapo + Lâmina + Saco)
            </label>
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-mono text-slate-400">R$</span>
              <input
                type="number"
                step="0.01"
                disabled={!canEdit}
                value={embalagemLojaCost}
                onChange={(e) =>
                  handleEmbalagemLojaChange(parseFloat(e.target.value) || 0)
                }
                className="w-full px-3 py-2 text-sm font-mono font-bold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
              />
            </div>
            <p className="text-[10px] text-slate-400 mt-1">
              Padrão Crepelocks: R$ 0,27 por atendimento no salão.
            </p>
          </div>

          {/* Rounding Rule */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
              Regra de Arredondamento da Tabela
            </label>
            <select
              disabled={!canEdit}
              value={roundingRule}
              onChange={(e) =>
                handleRoundingRuleChange(e.target.value as 'half' | 'ceil' | 'exact')
              }
              className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-slate-200 font-semibold"
            >
              <option value="half">
                Múltiplo de R$ 0,50 (Ex: 41,82 ➔ R$ 42,00) [Padrão]
              </option>
              <option value="ceil">
                Teto Inteiro R$ 1,00 (Ex: 41,20 ➔ R$ 42,00)
              </option>
              <option value="exact">
                Decimal Exato (Ex: R$ 41,82 sem arredondar)
              </option>
            </select>
            <p className="text-[10px] text-slate-400 mt-1">
              Calcula automaticamente a sugestão arredondada da Tabela.
            </p>
          </div>
        </div>
      </div>

      {/* Confirmation Modal */}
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
    </div>
  );
};
