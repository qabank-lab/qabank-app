import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowDownLeft,
  ArrowLeftRight,
  Barcode,
  Check,
  Copy,
  Loader2,
} from 'lucide-react';
import { BalanceCard } from '../components/BalanceCard';
import { DepositModal, type DepositPayload } from '../components/DepositModal';
import { MobileBottomNav, MobileHeader } from '../components/MobileNav';
import { RecentTransactions } from '../components/RecentTransactions';
import { Sidebar } from '../components/Sidebar';
import { Toast } from '../components/Toast';
import { useIsDesktop } from '../hooks/useIsDesktop';
import {
  ApiError,
  type ApiTransactionItem,
  clearSession,
  createDeposit,
  getAccountMe,
  getAccountTransactions,
  logoutUser,
} from '../services/api';
import type {
  AccountProfile,
  ToastItem,
  ToastVariant,
  Transaction,
} from '../types/banking';
import { formatCurrencyBRL, parseAccountNumber } from '../utils/currency';

const EMPTY_ACCOUNT: AccountProfile = {
  holderName: '',
  branch: '0001',
  accountNumber: '',
  fullAccountNumber: '',
};

const RECENT_TRANSACTIONS_LIMIT = 10;

function mapApiTransaction(item: ApiTransactionItem): Transaction {
  return {
    id: item.id,
    type: 'deposit',
    title: 'Depósito',
    description: item.description ?? undefined,
    amountCents: Math.round(Number(item.amount) * 100),
    createdAt: item.createdAt,
  };
}

export function HomePage() {
  const navigate = useNavigate();
  const isDesktop = useIsDesktop();

  const [account, setAccount] = useState<AccountProfile>(EMPTY_ACCOUNT);
  const [balanceCents, setBalanceCents] = useState(0);
  const [isBalanceVisible, setIsBalanceVisible] = useState(true);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isDepositModalOpen, setIsDepositModalOpen] = useState(false);
  const [copiedAccount, setCopiedAccount] = useState(false);
  const [toast, setToast] = useState<ToastItem | null>(null);

  const copyTimerRef = useRef<number | null>(null);
  const isLoggingOutRef = useRef(false);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const showToast = useCallback((variant: ToastVariant, message: string) => {
    setToast({
      id: Date.now(),
      variant,
      message,
    });
  }, []);

  const handleCloseToast = useCallback(() => {
    setToast(null);
  }, []);

  useEffect(() => {
    let active = true;

    async function loadAccountData() {
      setIsLoading(true);
      setLoadError(null);

      try {
        const [accountData, txList] = await Promise.all([
          getAccountMe(),
          getAccountTransactions(RECENT_TRANSACTIONS_LIMIT),
        ]);

        if (!active) return;

        const parsedAccount = parseAccountNumber(accountData.accountNumber);
        setAccount({
          holderName: accountData.fullName,
          branch: parsedAccount.branch,
          accountNumber: parsedAccount.accountNumber,
          fullAccountNumber: parsedAccount.fullAccountNumber,
        });
        setBalanceCents(Math.round(Number(accountData.balance) * 100));
        setTransactions(txList.items.map(mapApiTransaction));
      } catch (err) {
        if (!active) return;

        if (err instanceof ApiError && err.status === 401) {
          clearSession();
          navigate('/login', { replace: true });
          return;
        }

        const message =
          err instanceof ApiError
            ? err.detail
            : 'Não foi possível carregar os dados da sua conta.';
        setLoadError(message);
        showToast('error', message);
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void loadAccountData();

    return () => {
      active = false;
    };
  }, [navigate, showToast]);

  const handleCopyAccount = useCallback(async () => {
    const accountText = account.fullAccountNumber;
    if (!accountText) return;

    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(accountText);
      } else {
        const tempInput = document.createElement('textarea');
        tempInput.value = accountText;
        tempInput.setAttribute('readonly', '');
        tempInput.style.position = 'absolute';
        tempInput.style.left = '-9999px';
        document.body.appendChild(tempInput);
        tempInput.select();
        document.execCommand('copy');
        document.body.removeChild(tempInput);
      }
    } catch {
      // Fallback gracefully in restricted clipboard contexts while still showing visual confirmation
    }

    setCopiedAccount(true);
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      setCopiedAccount(false);
    }, 2000);
  }, [account.fullAccountNumber]);

  const handleOpenDeposit = useCallback(() => {
    setIsDepositModalOpen(true);
  }, []);

  const handleCloseDeposit = useCallback(() => {
    setIsDepositModalOpen(false);
  }, []);

  const handleConfirmDeposit = useCallback(
    async ({ amountCents, description }: DepositPayload): Promise<void> => {
      try {
        const response = await createDeposit({
          amount: Number((amountCents / 100).toFixed(2)),
          description,
        });

        const createdTx = mapApiTransaction(response.transaction);
        setBalanceCents(Math.round(Number(response.balance) * 100));
        setTransactions((prev) =>
          [createdTx, ...prev].slice(0, RECENT_TRANSACTIONS_LIMIT)
        );
        setIsDepositModalOpen(false);

        showToast(
          'success',
          `Depósito de ${formatCurrencyBRL(createdTx.amountCents)} realizado com sucesso!`
        );
      } catch (err) {
        if (err instanceof ApiError && err.status >= 500) {
          showToast('error', err.detail);
        } else if (!(err instanceof ApiError)) {
          showToast('error', 'Erro de comunicação ao realizar o depósito.');
        }
        throw err;
      }
    },
    [showToast]
  );

  const handleUpcomingFeature = useCallback(
    (message: string) => {
      showToast('info', message);
    },
    [showToast]
  );

  const handleCheckStatus = useCallback(() => {
    navigate('/status');
  }, [navigate]);

  const handleLogout = useCallback(async () => {
    if (isLoggingOutRef.current) return;
    isLoggingOutRef.current = true;

    try {
      await logoutUser();
    } catch {
      // Clear local session even if token is already expired/revoked
    } finally {
      clearSession();
      isLoggingOutRef.current = false;
      navigate('/login', {
        replace: true,
        state: {
          toast: {
            type: 'success',
            message: 'Sessão encerrada com sucesso.',
          },
        },
      });
    }
  }, [navigate]);

  const handleSelectHome = useCallback(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-[#F8FAFC] text-[#0F172A] flex flex-col lg:flex-row">
      <Toast toast={toast} onClose={handleCloseToast} />

      {isDesktop ? (
        <Sidebar
          onSelectHome={handleSelectHome}
          onUpcomingFeature={handleUpcomingFeature}
          onCheckStatus={handleCheckStatus}
          onLogout={() => void handleLogout()}
        />
      ) : (
        <MobileHeader
          account={account}
          onCheckStatus={handleCheckStatus}
          onLogout={() => void handleLogout()}
        />
      )}

      <main className="flex-1 min-w-0">
        {isLoading ? (
          <div
            className="flex min-h-[60vh] flex-col items-center justify-center gap-3 px-4 py-16 text-slate-500"
            aria-busy="true"
          >
            <Loader2 className="h-7 w-7 animate-spin text-[#0EA5E9]" aria-hidden="true" />
            <p className="text-sm font-medium">Carregando dados da sua conta...</p>
          </div>
        ) : loadError ? (
          <div className="mx-auto w-full max-w-4xl px-4 py-12 sm:px-6 lg:px-10">
            <section
              role="alert"
              className="rounded-2xl border border-[#EF4444]/30 bg-white p-6 text-center shadow-sm"
            >
              <p className="text-base font-bold text-[#0F172A]">
                Não foi possível carregar sua conta
              </p>
              <p className="mt-1 text-sm text-slate-600">{loadError}</p>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="mt-4 inline-flex min-h-[42px] items-center justify-center rounded-xl bg-[#0F172A] px-5 py-2 text-sm font-semibold text-white hover:bg-slate-800 cursor-pointer"
              >
                Tentar novamente
              </button>
            </section>
          </div>
        ) : (
          <div className="mx-auto w-full max-w-4xl px-4 py-6 pb-24 sm:px-6 sm:py-8 lg:px-10 lg:py-10 lg:pb-12 space-y-6 sm:space-y-8">
            {/* Account Header */}
            <header className="flex flex-col gap-2">
              <h1
                data-testid="home-greeting"
                className="text-2xl sm:text-[1.75rem] font-bold tracking-tight text-[#0F172A] [text-wrap:balance]"
              >
                Olá, {account.holderName}
              </h1>

              <div className="flex flex-wrap items-center gap-2">
                <p
                  data-testid="home-account-number"
                  className="font-mono text-xs sm:text-sm tabular-nums text-slate-600"
                >
                  Agência {account.branch} • Conta {account.accountNumber}
                </p>

                <button
                  type="button"
                  data-testid="home-copy-account"
                  onClick={() => void handleCopyAccount()}
                  aria-label="Copiar número da conta"
                  className={`inline-flex min-h-[30px] items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5E9] whitespace-nowrap cursor-pointer ${
                    copiedAccount
                      ? 'border-[#10B981]/40 bg-[#10B981]/10 text-[#047857]'
                      : 'border-[#E2E8F0] bg-white text-slate-600 hover:border-slate-300 hover:text-[#0F172A]'
                  }`}
                >
                  {copiedAccount ? (
                    <>
                      <Check className="h-3.5 w-3.5 shrink-0 text-[#10B981]" aria-hidden="true" />
                      <span>Copiado!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>Copiar</span>
                    </>
                  )}
                </button>
              </div>
            </header>

            {/* Hero Balance Card */}
            <BalanceCard
              balanceCents={balanceCents}
              isBalanceVisible={isBalanceVisible}
              onToggleVisibility={() => setIsBalanceVisible((prev) => !prev)}
              onOpenDeposit={handleOpenDeposit}
            />

            {/* Quick Actions */}
            <section aria-label="Ações rápidas">
              <h2 className="mb-3 text-sm font-semibold text-slate-600">
                Ações rápidas
              </h2>
              <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
                <button
                  type="button"
                  data-testid="action-deposit-btn"
                  onClick={handleOpenDeposit}
                  className="group flex flex-col items-center sm:items-start gap-2 rounded-2xl border border-[#E2E8F0] bg-white px-2.5 py-3.5 sm:p-5 text-center sm:text-left shadow-xs transition-all hover:border-[#10B981]/50 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5E9] cursor-pointer"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#10B981]/10 text-[#10B981] transition-colors group-hover:bg-[#10B981] group-hover:text-white">
                    <ArrowDownLeft className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 w-full">
                    <p className="text-xs sm:text-sm font-semibold leading-tight text-[#0F172A]">
                      Depositar
                    </p>
                    <p className="mt-0.5 hidden sm:block text-xs text-slate-500">
                      Adicionar saldo na conta
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  data-testid="action-transfer-btn"
                  onClick={() =>
                    handleUpcomingFeature('Disponível na próxima entrega (QA-03)')
                  }
                  className="flex flex-col items-center sm:items-start gap-2 rounded-2xl border border-[#E2E8F0] bg-white/75 px-2.5 py-3.5 sm:p-5 text-center sm:text-left transition-colors hover:border-slate-300 hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5E9] cursor-pointer"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-400">
                    <ArrowLeftRight className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 w-full">
                    <p className="text-xs sm:text-sm font-semibold leading-tight text-slate-500">
                      Transferir
                    </p>
                    <p className="mt-0.5 text-[11px] sm:text-xs font-medium text-[#0EA5E9]">
                      Em breve
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  data-testid="action-bill-btn"
                  onClick={() =>
                    handleUpcomingFeature('Disponível na próxima entrega (QA-04)')
                  }
                  className="flex flex-col items-center sm:items-start gap-2 rounded-2xl border border-[#E2E8F0] bg-white/75 px-2.5 py-3.5 sm:p-5 text-center sm:text-left transition-colors hover:border-slate-300 hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5E9] cursor-pointer"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-400">
                    <Barcode className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 w-full">
                    <p className="text-xs sm:text-sm font-semibold leading-tight text-slate-500">
                      Pagar Boleto
                    </p>
                    <p className="mt-0.5 text-[11px] sm:text-xs font-medium text-[#0EA5E9]">
                      Em breve
                    </p>
                  </div>
                </button>
              </div>
            </section>

            {/* Recent Transactions */}
            <RecentTransactions
              transactions={transactions}
              onOpenDeposit={handleOpenDeposit}
            />
          </div>
        )}
      </main>

      {!isDesktop && (
        <MobileBottomNav
          onSelectHome={handleSelectHome}
          onUpcomingFeature={handleUpcomingFeature}
        />
      )}

      <DepositModal
        isOpen={isDepositModalOpen}
        onClose={handleCloseDeposit}
        onConfirmDeposit={handleConfirmDeposit}
      />
    </div>
  );
}
