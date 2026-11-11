import React, { useState } from 'react';
import { ShieldAlert, KeyRound, Check, X } from 'lucide-react';

interface TwoFactorModalProps {
  isOpen: boolean;
  actionTitle: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export const TwoFactorModal: React.FC<TwoFactorModalProps> = ({
  isOpen,
  actionTitle,
  onConfirm,
  onCancel,
}) => {
  const [code, setCode] = useState(['', '', '', '', '', '']);
  const [error, setError] = useState(false);

  if (!isOpen) return null;

  const handleChange = (index: number, val: string) => {
    if (val.length > 1) {
      val = val.slice(-1);
    }
    const newCode = [...code];
    newCode[index] = val;
    setCode(newCode);
    setError(false);

    // Auto-focus next input
    if (val && index < 5) {
      const nextInput = document.getElementById(`2fa-input-${index + 1}`);
      nextInput?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !code[index] && index > 0) {
      const prevInput = document.getElementById(`2fa-input-${index - 1}`);
      prevInput?.focus();
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const fullCode = code.join('');
    // For local prototype simulation, any 6-digit code or default 123456 passes
    if (fullCode.length === 6) {
      onConfirm();
    } else {
      setError(true);
    }
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-xl max-w-sm w-full p-6 shadow-2xl text-center">
        <div className="w-12 h-12 bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 rounded-full flex items-center justify-center mx-auto mb-3">
          <KeyRound className="w-6 h-6" />
        </div>

        <h3 className="text-base font-bold text-stone-900 dark:text-stone-100 mb-1">
          Confirmação de Segurança (2FA)
        </h3>
        <p className="text-xs text-stone-500 mb-4">
          Digite o código de 6 dígitos do seu app autenticador para autorizar:{' '}
          <strong className="text-stone-700 dark:text-stone-300 block mt-1">{actionTitle}</strong>
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex justify-center gap-2">
            {code.map((digit, idx) => (
              <input
                key={idx}
                id={`2fa-input-${idx}`}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={digit}
                onChange={(e) => handleChange(idx, e.target.value)}
                onKeyDown={(e) => handleKeyDown(idx, e)}
                className="w-10 h-12 text-center text-lg font-mono font-bold bg-stone-50 dark:bg-stone-800 border border-stone-300 dark:border-stone-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
                autoFocus={idx === 0}
              />
            ))}
          </div>

          {error && (
            <div className="text-xs text-rose-500 font-semibold">
              Digite todos os 6 dígitos para validar.
            </div>
          )}

          <div className="text-[11px] text-stone-400">
            Dica: Digite qualquer código de 6 dígitos (ex: 123456)
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-stone-200 dark:border-stone-800">
            <button
              type="button"
              onClick={onCancel}
              className="w-1/2 py-2 text-xs font-semibold text-stone-600 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800 rounded-md"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="w-1/2 py-2 text-xs font-semibold text-stone-950 bg-amber-500 hover:bg-amber-400 rounded-md font-bold"
            >
              Confirmar
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
