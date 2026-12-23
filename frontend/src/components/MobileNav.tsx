import {
  Activity,
  ArrowLeftRight,
  Barcode,
  Home,
  LogOut,
  ReceiptText,
} from 'lucide-react';
import type { AccountProfile } from '../types/banking';
import { QABankLogo } from './QABankLogo';

interface MobileHeaderProps {
  account: AccountProfile;
  onCheckStatus: () => void;
  onLogout: () => void;
}

export function MobileHeader({
  account,
  onCheckStatus,
  onLogout,
}: MobileHeaderProps) {
  return (
    <header className="sticky top-0 z-30 w-full border-b border-slate-800/80 bg-[#0F172A] px-4 py-3 text-white">
      <div className="mx-auto flex max-w-3xl items-center justify-between gap-2">
        <div className="min-w-0">
          <QABankLogo compact />
          <p className="mt-0.5 truncate font-mono text-[11px] tabular-nums text-slate-400">
            Ag {account.branch} · {account.accountNumber}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            data-testid="nav-status"
            onClick={onCheckStatus}
            aria-label="Status do Sistema"
            title="Status do Sistema"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-700/80 bg-slate-800/60 text-[#10B981] transition-colors hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5E9] cursor-pointer"
          >
            <Activity className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            data-testid="home-logout-btn"
            onClick={onLogout}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-800/60 px-3 py-2 text-xs font-semibold text-slate-200 transition-colors hover:bg-slate-800 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5E9] whitespace-nowrap cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Sair</span>
          </button>
        </div>
      </div>
    </header>
  );
}

interface MobileBottomNavProps {
  onSelectHome: () => void;
  onUpcomingFeature: (message: string) => void;
}

export function MobileBottomNav({
  onSelectHome,
  onUpcomingFeature,
}: MobileBottomNavProps) {
  return (
    <nav
      aria-label="Navegação principal"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-[#E2E8F0] bg-white/95 backdrop-blur-md"
    >
      <div className="mx-auto grid max-w-3xl grid-cols-4">
        <button
          type="button"
          data-testid="nav-home"
          aria-current="page"
          onClick={onSelectHome}
          className="flex min-h-[58px] flex-col items-center justify-center gap-1 px-1 py-2 text-[#0F172A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0EA5E9] cursor-pointer"
        >
          <Home className="h-4.5 w-4.5 text-[#10B981]" aria-hidden="true" />
          <span className="text-[11px] font-semibold whitespace-nowrap">Início</span>
        </button>

        <button
          type="button"
          data-testid="nav-transfer"
          onClick={() => onUpcomingFeature('Disponível na próxima entrega (QA-03)')}
          className="flex min-h-[58px] flex-col items-center justify-center gap-1 px-1 py-2 text-slate-500 transition-colors hover:text-[#0F172A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0EA5E9] cursor-pointer"
        >
          <ArrowLeftRight className="h-4.5 w-4.5" aria-hidden="true" />
          <span className="text-[11px] font-medium whitespace-nowrap">Transferir</span>
        </button>

        <button
          type="button"
          data-testid="nav-bills"
          aria-label="Pagar Boleto"
          onClick={() => onUpcomingFeature('Disponível na próxima entrega (QA-04)')}
          className="flex min-h-[58px] flex-col items-center justify-center gap-1 px-1 py-2 text-slate-500 transition-colors hover:text-[#0F172A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0EA5E9] cursor-pointer"
        >
          <Barcode className="h-4.5 w-4.5" aria-hidden="true" />
          <span className="text-[11px] font-medium whitespace-nowrap">Boletos</span>
        </button>

        <button
          type="button"
          data-testid="nav-statement"
          onClick={() => onUpcomingFeature('Disponível na próxima entrega (QA-04)')}
          className="flex min-h-[58px] flex-col items-center justify-center gap-1 px-1 py-2 text-slate-500 transition-colors hover:text-[#0F172A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0EA5E9] cursor-pointer"
        >
          <ReceiptText className="h-4.5 w-4.5" aria-hidden="true" />
          <span className="text-[11px] font-medium whitespace-nowrap">Extrato</span>
        </button>
      </div>
    </nav>
  );
}
