import { ArrowDownLeft, Eye, EyeOff } from 'lucide-react';
import { formatCurrencyBRL } from '../utils/currency';

interface BalanceCardProps {
  balanceCents: number;
  isBalanceVisible: boolean;
  onToggleVisibility: () => void;
  onOpenDeposit: () => void;
}

export function BalanceCard({
  balanceCents,
  isBalanceVisible,
  onToggleVisibility,
  onOpenDeposit,
}: BalanceCardProps) {
  return (
    <section
      data-testid="balance-card"
      aria-label="Saldo da conta"
      className="relative overflow-hidden rounded-2xl border border-slate-800 bg-[#0F172A] p-6 sm:p-8 text-white shadow-lg shadow-[#0F172A]/10"
    >
      {/* Subtle atmospheric lighting & grid matching QA Bank Lab identity */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-20 h-72 w-72 rounded-full bg-[#10B981]/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-[#0EA5E9]/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.04] bg-[linear-gradient(to_right,#FFFFFF_1px,transparent_1px),linear-gradient(to_bottom,#FFFFFF_1px,transparent_1px)] bg-[size:48px_48px]"
      />

      <div className="relative z-10 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5">
            <span className="text-sm font-medium text-slate-300 tracking-[0.01em]">
              Saldo disponível
            </span>
            <button
              type="button"
              data-testid="balance-toggle-visibility"
              onClick={onToggleVisibility}
              aria-label={isBalanceVisible ? 'Ocultar saldo' : 'Exibir saldo'}
              aria-pressed={isBalanceVisible}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700/80 bg-slate-800/70 text-slate-300 transition-colors hover:border-slate-600 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5E9] cursor-pointer"
            >
              {isBalanceVisible ? (
                <Eye className="h-4 w-4" aria-hidden="true" />
              ) : (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>

          <p
            data-testid="balance-value"
            className="mt-3 font-mono text-3xl sm:text-4xl font-bold tracking-tight tabular-nums text-white break-words"
          >
            {isBalanceVisible ? formatCurrencyBRL(balanceCents) : 'R$ ••••••'}
          </p>
        </div>

        <div className="shrink-0">
          <button
            type="button"
            data-testid="balance-deposit-btn"
            onClick={onOpenDeposit}
            className="inline-flex min-h-[46px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#10B981] to-[#059669] px-6 py-2.5 text-sm font-semibold text-white shadow-sm shadow-[#10B981]/25 transition-all hover:from-[#0EA572] hover:to-[#047857] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5E9] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0F172A] active:scale-[0.99] whitespace-nowrap cursor-pointer"
          >
            <ArrowDownLeft className="h-4.5 w-4.5 shrink-0" aria-hidden="true" />
            <span>Depositar</span>
          </button>
        </div>
      </div>
    </section>
  );
}
