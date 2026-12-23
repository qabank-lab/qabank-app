import { type FormEvent, useEffect, useRef, useState } from 'react';
import { AlertCircle, ArrowDownLeft, Loader2, X } from 'lucide-react';
import { ApiError } from '../services/api';
import {
  formatCentsToBRLInput,
  MAX_DEPOSIT_CENTS,
  MAX_INPUT_CENTS,
  parseBRLInputToCents,
} from '../utils/currency';

export interface DepositPayload {
  amountCents: number;
  description?: string;
}

interface DepositModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirmDeposit: (payload: DepositPayload) => Promise<void>;
}

const QUICK_AMOUNTS = [
  { label: '+ R$ 50', cents: 5_000, testId: 'deposit-quick-50' },
  { label: '+ R$ 100', cents: 10_000, testId: 'deposit-quick-100' },
  { label: '+ R$ 500', cents: 50_000, testId: 'deposit-quick-500' },
  { label: '+ R$ 1.000', cents: 100_000, testId: 'deposit-quick-1000' },
] as const;

const MAX_DESCRIPTION_LENGTH = 100;

export function DepositModal({
  isOpen,
  onClose,
  onConfirmDeposit,
}: DepositModalProps) {
  const [amountCents, setAmountCents] = useState(0);
  const [hasTypedAmount, setHasTypedAmount] = useState(false);
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const amountInputRef = useRef<HTMLInputElement | null>(null);
  const isSubmittingRef = useRef(false);

  useEffect(() => {
    isSubmittingRef.current = isSubmitting;
  }, [isSubmitting]);

  useEffect(() => {
    if (!isOpen) return;

    setAmountCents(0);
    setHasTypedAmount(false);
    setDescription('');
    setError(null);
    setIsSubmitting(false);

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = window.setTimeout(() => {
      amountInputRef.current?.focus();
    }, 20);

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && !isSubmittingRef.current) {
        event.preventDefault();
        onClose();
      }
    }

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const formattedAmountValue =
    !hasTypedAmount && amountCents === 0 ? '' : formatCentsToBRLInput(amountCents);

  function validateAmount(cents: number): string | null {
    if (cents <= 0) {
      return 'Informe um valor maior que R$ 0,00';
    }
    if (cents > MAX_DEPOSIT_CENTS) {
      return 'O limite máximo por depósito é de R$ 50.000,00';
    }
    return null;
  }

  function handleAmountChange(rawValue: string) {
    if (rawValue.includes('-')) {
      setAmountCents(0);
      setHasTypedAmount(false);
      setError('Informe um valor maior que R$ 0,00');
      return;
    }

    if (rawValue.trim() === '') {
      setAmountCents(0);
      setHasTypedAmount(false);
      if (error) setError(null);
      return;
    }

    const nextCents = parseBRLInputToCents(rawValue);
    setAmountCents(nextCents);
    setHasTypedAmount(true);

    if (error) {
      setError(validateAmount(nextCents));
    }
  }

  function handleQuickAdd(addCents: number) {
    if (isSubmitting) return;
    const nextCents = Math.min(amountCents + addCents, MAX_INPUT_CENTS);
    setAmountCents(nextCents);
    setHasTypedAmount(true);

    const validationError = validateAmount(nextCents);
    setError(validationError);
  }

  function handleRequestClose() {
    if (isSubmitting) return;
    onClose();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    const validationError = validateAmount(amountCents);
    if (validationError) {
      setError(validationError);
      return;
    }

    const trimmedDescription = description.trim();
    const payload: DepositPayload = {
      amountCents,
      description: trimmedDescription || undefined,
    };

    setError(null);
    setIsSubmitting(true);

    try {
      await onConfirmDeposit(payload);
    } catch (err) {
      if (err instanceof ApiError) {
        const fieldError = err.errors?.amount ?? err.errors?.description;
        setError(fieldError ?? err.detail);
      } else {
        setError('Não foi possível realizar o depósito. Tente novamente.');
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          handleRequestClose();
        }
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/65 p-4 backdrop-blur-[2px]"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="deposit-modal-title"
        data-testid="deposit-modal"
        className="animate-toast-enter w-full max-w-md overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-2xl shadow-[#0F172A]/25"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-[#E2E8F0] bg-[#0F172A] px-5 py-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-700/80 bg-slate-800/80 text-[#10B981]">
              <ArrowDownLeft className="h-4.5 w-4.5" aria-hidden="true" />
            </div>
            <h2
              id="deposit-modal-title"
              className="truncate text-base font-bold tracking-tight text-white"
            >
              Realizar depósito
            </h2>
          </div>

          <button
            type="button"
            onClick={handleRequestClose}
            disabled={isSubmitting}
            aria-label="Fechar modal de depósito"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-800 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5E9] disabled:opacity-50 cursor-pointer"
          >
            <X className="h-4.5 w-4.5" aria-hidden="true" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={(event) => void handleSubmit(event)} noValidate>
          <div className="space-y-5 px-5 py-5 sm:px-6">
            {/* Amount Field */}
            <div>
              <label
                htmlFor="deposit-amount-input"
                className="mb-1.5 block text-sm font-medium text-[#0F172A]"
              >
                Valor do depósito (R$)
              </label>

              <div className="relative">
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center font-mono text-base font-semibold text-slate-400"
                >
                  R$
                </span>
                <input
                  ref={amountInputRef}
                  id="deposit-amount-input"
                  name="amount"
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder="0,00"
                  data-testid="deposit-amount-input"
                  value={formattedAmountValue}
                  disabled={isSubmitting}
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? 'deposit-error-message' : 'deposit-limit-hint'}
                  onChange={(e) => handleAmountChange(e.target.value)}
                  className={`w-full rounded-xl border bg-white py-3 pl-11 pr-4 font-mono text-xl font-semibold tabular-nums text-[#0F172A] placeholder:text-slate-300 transition-colors focus-visible:outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500 ${
                    error
                      ? 'border-[#EF4444] focus-visible:border-[#EF4444] focus-visible:ring-[#EF4444]/20'
                      : 'border-[#E2E8F0] hover:border-slate-300 focus-visible:border-[#0EA5E9] focus-visible:ring-[#0EA5E9]/25'
                  }`}
                />
              </div>

              {error ? (
                <p
                  id="deposit-error-message"
                  data-testid="deposit-error-message"
                  role="alert"
                  className="mt-2 flex items-center gap-1.5 text-xs font-medium text-[#EF4444]"
                >
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{error}</span>
                </p>
              ) : (
                <p
                  id="deposit-limit-hint"
                  className="mt-1.5 text-xs text-slate-500"
                >
                  Limite máximo por operação:{' '}
                  <span className="font-mono font-medium tabular-nums text-slate-700">
                    R$ 50.000,00
                  </span>
                </p>
              )}

              {/* Quick amount shortcuts */}
              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {QUICK_AMOUNTS.map((item) => (
                  <button
                    key={item.testId}
                    type="button"
                    data-testid={item.testId}
                    disabled={isSubmitting}
                    onClick={() => handleQuickAdd(item.cents)}
                    className="min-h-[38px] rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 font-mono text-xs font-semibold tabular-nums text-[#0F172A] transition-colors hover:border-[#0EA5E9]/50 hover:bg-[#0EA5E9]/5 hover:text-[#0284C7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5E9] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap cursor-pointer"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Optional Description Field */}
            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label
                  htmlFor="deposit-description-input"
                  className="block text-sm font-medium text-[#0F172A]"
                >
                  Descrição{' '}
                  <span className="font-normal text-slate-400">(opcional)</span>
                </label>
                <span className="font-mono text-[11px] tabular-nums text-slate-400">
                  {description.length}/{MAX_DESCRIPTION_LENGTH}
                </span>
              </div>
              <input
                id="deposit-description-input"
                name="description"
                type="text"
                maxLength={MAX_DESCRIPTION_LENGTH}
                placeholder="Ex.: Depósito inicial"
                data-testid="deposit-description-input"
                value={description}
                disabled={isSubmitting}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-slate-400 transition-colors hover:border-slate-300 focus-visible:border-[#0EA5E9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5E9]/25 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500"
              />
            </div>
          </div>

          {/* Footer Actions */}
          <div className="flex flex-col-reverse gap-2.5 border-t border-[#E2E8F0] bg-[#F8FAFC] px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
            <button
              type="button"
              data-testid="deposit-cancel-btn"
              onClick={handleRequestClose}
              disabled={isSubmitting}
              className="min-h-[44px] rounded-xl border border-[#E2E8F0] bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 hover:text-[#0F172A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5E9] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap cursor-pointer"
            >
              Cancelar
            </button>

            <button
              type="submit"
              data-testid="deposit-submit-btn"
              disabled={isSubmitting}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#10B981] to-[#059669] px-5 py-2 text-sm font-semibold text-white shadow-sm shadow-[#10B981]/20 transition-all hover:from-[#0EA572] hover:to-[#047857] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5E9] focus-visible:ring-offset-2 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-75 whitespace-nowrap cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Confirmando...</span>
                </>
              ) : (
                <span>Confirmar depósito</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
