import { ArrowDownLeft, Plus, Wallet } from 'lucide-react';
import type { Transaction } from '../types/banking';
import { formatCurrencyBRL, formatTransactionDate } from '../utils/currency';

interface RecentTransactionsProps {
  transactions: Transaction[];
  onOpenDeposit: () => void;
}

export function RecentTransactions({
  transactions,
  onOpenDeposit,
}: RecentTransactionsProps) {
  return (
    <section
      aria-labelledby="recent-transactions-heading"
      className="rounded-2xl border border-[#E2E8F0] bg-white shadow-sm shadow-slate-900/[0.03] overflow-hidden"
    >
      <div className="flex items-center justify-between gap-4 border-b border-[#E2E8F0] px-5 py-4 sm:px-6">
        <h2
          id="recent-transactions-heading"
          className="text-base font-bold tracking-tight text-[#0F172A]"
        >
          Últimas movimentações
        </h2>

        {transactions.length > 0 && (
          <span className="text-xs font-medium text-slate-500 tabular-nums whitespace-nowrap">
            {transactions.length}{' '}
            {transactions.length === 1 ? 'registro' : 'registros'}
          </span>
        )}
      </div>

      {transactions.length === 0 ? (
        <div
          data-testid="recent-transactions-empty"
          className="flex flex-col items-center justify-center px-6 py-12 text-center"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-slate-400">
            <Wallet className="h-5 w-5" aria-hidden="true" />
          </div>

          <p className="mt-4 text-sm font-semibold text-[#0F172A]">
            Nenhuma movimentação registrada ainda
          </p>
          <p className="mt-1 max-w-xs text-xs leading-relaxed text-slate-500">
            Realize um depósito para testar a atualização imediata do saldo e do
            histórico da conta.
          </p>

          <button
            type="button"
            onClick={onOpenDeposit}
            className="mt-5 inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-[#E2E8F0] bg-white px-4 py-2 text-sm font-semibold text-[#0F172A] shadow-xs transition-colors hover:border-[#10B981]/50 hover:bg-[#F8FAFC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5E9] whitespace-nowrap cursor-pointer"
          >
            <Plus className="h-4 w-4 text-[#10B981]" aria-hidden="true" />
            <span>Fazer primeiro depósito</span>
          </button>
        </div>
      ) : (
        <ul
          data-testid="recent-transactions-list"
          className="divide-y divide-[#E2E8F0]"
        >
          {transactions.map((transaction) => (
            <li
              key={transaction.id}
              data-testid="transaction-item"
              className="flex items-center justify-between gap-4 px-5 py-4 sm:px-6 transition-colors hover:bg-[#F8FAFC]/80"
            >
              <div className="flex min-w-0 items-start gap-3.5">
                <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#10B981]/10 text-[#10B981]">
                  <ArrowDownLeft className="h-5 w-5" aria-hidden="true" />
                </div>

                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#0F172A]">
                    {transaction.title}
                  </p>
                  {transaction.description && (
                    <p className="mt-0.5 truncate text-xs text-slate-600">
                      {transaction.description}
                    </p>
                  )}
                  <p className="mt-1 font-mono text-[11px] tabular-nums text-slate-400">
                    {formatTransactionDate(transaction.createdAt)}
                  </p>
                </div>
              </div>

              <div className="shrink-0 text-right">
                <p className="font-mono text-sm sm:text-base font-semibold tabular-nums text-[#10B981] whitespace-nowrap">
                  + {formatCurrencyBRL(transaction.amountCents)}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
