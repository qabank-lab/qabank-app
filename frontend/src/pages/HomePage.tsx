import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Activity, CreditCard, Loader2, LogOut, ShieldCheck } from 'lucide-react';
import { QABankLogo } from '../components/QABankLogo';
import {
  clearSession,
  getMe,
  logoutUser,
  type MeResponse,
} from '../services/api';

export function HomePage() {
  const navigate = useNavigate();
  const [user, setUser] = useState<MeResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadSession() {
      try {
        const me = await getMe();
        if (active) {
          setUser(me);
        }
      } catch {
        clearSession();
        if (active) {
          navigate('/login', { replace: true });
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadSession();
    return () => {
      active = false;
    };
  }, [navigate]);

  async function handleLogout() {
    if (isLoggingOut) return;
    setIsLoggingOut(true);

    try {
      await logoutUser();
    } catch {
      // Clear local session even if the token is already expired/revoked
    } finally {
      clearSession();
      setIsLoggingOut(false);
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
  }

  return (
    <div className="min-h-screen bg-[#0F172A] text-white flex flex-col">
      <header className="border-b border-slate-800/80 bg-[#0F172A]/95">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-5 py-4">
          <QABankLogo compact />

          <nav className="flex items-center gap-3" aria-label="Ações da conta">
            <Link
              to="/status"
              data-testid="home-status-link"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-xs sm:text-sm font-medium text-slate-200 hover:border-[#0EA5E9] hover:text-[#0EA5E9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5E9] transition-colors"
            >
              <Activity className="h-4 w-4" aria-hidden="true" />
              <span>Status</span>
            </Link>

            <button
              type="button"
              onClick={() => void handleLogout()}
              disabled={isLoggingOut || loading}
              data-testid="logout-button"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800/80 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white hover:border-[#10B981] hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5E9] disabled:opacity-60 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              {isLoggingOut ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <LogOut className="h-4 w-4" aria-hidden="true" />
              )}
              <span>Sair</span>
            </button>
          </nav>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center px-5 py-10">
        {loading ? (
          <div
            className="flex flex-col items-center justify-center gap-3 py-16 text-slate-300"
            aria-busy="true"
          >
            <Loader2 className="h-7 w-7 animate-spin text-[#0EA5E9]" aria-hidden="true" />
            <p className="text-sm">Validando sessão segura...</p>
          </div>
        ) : (
          <section
            aria-label="Resumo provisório da conta autenticada"
            className="rounded-2xl border border-slate-800 bg-[#1E293B] p-6 sm:p-8 shadow-xl shadow-slate-950/40 space-y-6"
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#10B981]/30 bg-[#10B981]/10 px-3 py-1 text-xs font-semibold text-[#10B981]">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  Sessão autenticada
                </span>
                <h1 className="mt-4 text-2xl sm:text-3xl font-bold tracking-tight text-white">
                  Olá,{' '}
                  <span data-testid="home-user-name" className="text-[#10B981]">
                    {user?.fullName}
                  </span>
                </h1>
                <p className="mt-1 text-sm text-slate-400">
                  Bem-vindo ao ambiente autenticado do QA Bank Lab.
                </p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-700/80 bg-[#0F172A]/70 p-5">
                <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-slate-400">
                  <CreditCard className="h-4 w-4 text-[#0EA5E9]" aria-hidden="true" />
                  Número da conta
                </div>
                <p
                  data-testid="home-account-number"
                  className="mt-2 font-mono text-2xl font-medium tracking-wide text-white tabular-nums"
                >
                  {user?.accountNumber}
                </p>
                <p className="mt-1 text-xs text-slate-400">Conta digital vinculada ao seu cadastro</p>
              </div>

              <div className="rounded-xl border border-slate-700/80 bg-[#0F172A]/70 p-5 flex flex-col justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-white">Próxima entrega</h2>
                  <p className="mt-2 text-sm leading-relaxed text-slate-300">
                    O Dashboard completo com visualização de saldo e operação de depósito será
                    entregue no card <span className="font-mono text-[#0EA5E9]">QA-02</span>.
                  </p>
                </div>
              </div>
            </div>
          </section>
        )}
      </main>

      <footer className="border-t border-slate-800/80 py-4 text-center text-xs text-slate-500">
        QA Bank Lab · Sessão protegida por JWT (HS256) com revogação no logoff
      </footer>
    </div>
  );
}
