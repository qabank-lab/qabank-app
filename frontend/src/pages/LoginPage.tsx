import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { CheckCircle2, ScanLine, ShieldCheck } from 'lucide-react';
import { AuthToast, type ToastMessage } from '../components/AuthToast';
import { LoginForm } from '../components/LoginForm';
import { QABankLogo } from '../components/QABankLogo';
import { RegisterForm } from '../components/RegisterForm';

type AuthTab = 'login' | 'register';

interface LoginLocationState {
  toast?: {
    type: 'success' | 'error';
    message: string;
  };
}

const HIGHLIGHTS = [
  {
    icon: ShieldCheck,
    title: 'Acessibilidade e semântica',
    description: 'Labels associados, foco visível e alertas estruturados com role="alert".',
  },
  {
    icon: CheckCircle2,
    title: 'Validação determinística',
    description: 'Máscara de CPF em tempo real e critérios claros de segurança de senha.',
  },
  {
    icon: ScanLine,
    title: 'Seletores estáveis para E2E',
    description: 'Atributos data-testid consistentes em todos os campos e ações principais.',
  },
];

export function LoginPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<AuthTab>('login');
  const [toast, setToast] = useState<ToastMessage | null>(null);

  useEffect(() => {
    const state = location.state as LoginLocationState | null;
    if (state?.toast) {
      setToast({
        id: Date.now(),
        type: state.toast.type,
        message: state.toast.message,
      });
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.pathname, location.state, navigate]);

  const handleNotify = useCallback((type: 'success' | 'error', message: string) => {
    setToast({
      id: Date.now(),
      type,
      message,
    });
  }, []);

  const handleCloseToast = useCallback(() => {
    setToast(null);
  }, []);

  const handleSwitchTab = useCallback((nextTab: AuthTab) => {
    setActiveTab(nextTab);
  }, []);

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-[#F8FAFC] text-[#0F172A] flex flex-col lg:flex-row">
      <AuthToast toast={toast} onClose={handleCloseToast} />

      <header className="lg:hidden w-full bg-[#0F172A] px-5 py-4 border-b border-slate-800/80">
        <div className="mx-auto flex max-w-[448px] items-center justify-between">
          <QABankLogo compact />
        </div>
      </header>

      <aside className="hidden lg:flex lg:w-[42%] lg:min-h-screen relative flex-col justify-between overflow-hidden bg-[#0F172A] px-12 xl:px-16 py-12 text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -left-24 h-80 w-80 rounded-full bg-[#10B981]/12 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-28 -right-24 h-96 w-96 rounded-full bg-[#0EA5E9]/12 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.04] bg-[linear-gradient(to_right,#FFFFFF_1px,transparent_1px),linear-gradient(to_bottom,#FFFFFF_1px,transparent_1px)] bg-[size:48px_48px]"
        />

        <div className="relative z-10">
          <QABankLogo />
        </div>

        <div className="relative z-10 my-auto py-12 max-w-md">
          <h1 className="text-3xl xl:text-[2.25rem] font-bold tracking-tight leading-[1.18] text-white [text-wrap:balance]">
            Banco Digital para Engenharia de QA
          </h1>
          <p className="mt-4 text-[15px] leading-relaxed text-slate-300 tracking-[0.01em]">
            Explore e valide fluxos de autenticação com comportamento previsível, validação inline
            acessível e arquitetura pensada para testes.
          </p>

          <ul className="mt-10 space-y-6">
            {HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.title} className="flex items-start gap-4">
                  <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-700/80 bg-slate-800/70 text-[#10B981]">
                    <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-sm font-semibold text-white tracking-[0.01em]">
                      {item.title}
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-slate-400">
                      {item.description}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>

        <footer className="relative z-10 text-xs text-slate-500">
          © 2026 QA Bank Lab · Todos os direitos reservados
        </footer>
      </aside>

      <main className="flex flex-1 lg:w-[58%] items-center justify-center bg-[#F8FAFC] px-4 py-6 sm:px-6 sm:py-10 lg:px-12">
        <div className="w-full max-w-[448px]">
          <section
            aria-label="Acesso à conta QA Bank Lab"
            className="w-full rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-8 shadow-sm shadow-slate-900/[0.04]"
          >
            <div
              role="tablist"
              aria-label="Modo de acesso"
              className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1"
            >
              <button
                type="button"
                role="tab"
                id="tab-btn-login"
                data-testid="tab-login"
                aria-selected={activeTab === 'login'}
                aria-controls="panel-login"
                onClick={() => handleSwitchTab('login')}
                className={`min-h-[40px] rounded-lg px-3 py-2 text-sm font-semibold whitespace-nowrap transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5E9] cursor-pointer ${
                  activeTab === 'login'
                    ? 'bg-white text-[#0F172A] shadow-sm shadow-slate-900/5'
                    : 'text-slate-600 hover:text-[#0F172A]'
                }`}
              >
                Entrar
              </button>

              <button
                type="button"
                role="tab"
                id="tab-btn-register"
                data-testid="tab-register"
                aria-selected={activeTab === 'register'}
                aria-controls="panel-register"
                onClick={() => handleSwitchTab('register')}
                className={`min-h-[40px] rounded-lg px-3 py-2 text-sm font-semibold whitespace-nowrap transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5E9] cursor-pointer ${
                  activeTab === 'register'
                    ? 'bg-white text-[#0F172A] shadow-sm shadow-slate-900/5'
                    : 'text-slate-600 hover:text-[#0F172A]'
                }`}
              >
                Criar Conta
              </button>
            </div>

            <div className="mt-6 mb-6">
              <h2 className="text-xl font-bold tracking-tight text-[#0F172A]">
                {activeTab === 'login' ? 'Bem-vindo de volta' : 'Crie sua conta'}
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                {activeTab === 'login'
                  ? 'Informe seu e-mail e senha para acessar sua conta.'
                  : 'Preencha os dados abaixo para abrir sua conta no QA Bank Lab.'}
              </p>
            </div>

            {activeTab === 'login' ? (
              <div id="panel-login" role="tabpanel" aria-labelledby="tab-btn-login">
                <LoginForm onNotify={handleNotify} />
              </div>
            ) : (
              <div id="panel-register" role="tabpanel" aria-labelledby="tab-btn-register">
                <RegisterForm
                  onNotify={handleNotify}
                  onSuccessRedirectToLogin={() => handleSwitchTab('login')}
                />
              </div>
            )}

            <div className="mt-6 text-center text-sm text-slate-600">
              {activeTab === 'login' ? (
                <p>
                  Ainda não tem uma conta?{' '}
                  <button
                    type="button"
                    data-testid="footer-switch-to-register"
                    onClick={() => handleSwitchTab('register')}
                    className="font-semibold text-[#0EA5E9] hover:text-[#0284C7] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5E9] rounded px-0.5 transition-colors cursor-pointer"
                  >
                    Criar conta
                  </button>
                </p>
              ) : (
                <p>
                  Já possui uma conta?{' '}
                  <button
                    type="button"
                    data-testid="footer-switch-to-login"
                    onClick={() => handleSwitchTab('login')}
                    className="font-semibold text-[#0EA5E9] hover:text-[#0284C7] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5E9] rounded px-0.5 transition-colors cursor-pointer"
                  >
                    Entrar
                  </button>
                </p>
              )}
            </div>

            <div className="mt-6 border-t border-[#E2E8F0] pt-4 text-center">
              <p className="text-xs text-slate-400">
                Ambiente QA Lab • v1.0 •{' '}
                <Link
                  to="/status"
                  data-testid="login-status-link"
                  className="font-medium text-[#0EA5E9] hover:text-[#0284C7] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5E9] rounded"
                >
                  Status
                </Link>
              </p>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
