import {
  Activity,
  ArrowLeftRight,
  Barcode,
  Home,
  LogOut,
  ReceiptText,
} from 'lucide-react';
import { QABankLogo } from './QABankLogo';

interface SidebarProps {
  onSelectHome: () => void;
  onUpcomingFeature: (message: string) => void;
  onCheckStatus: () => void;
  onLogout: () => void;
}

export function Sidebar({
  onSelectHome,
  onUpcomingFeature,
  onCheckStatus,
  onLogout,
}: SidebarProps) {
  return (
    <aside className="sticky top-0 flex h-screen w-[264px] shrink-0 flex-col justify-between border-r border-slate-800/80 bg-[#0F172A] px-4 py-6 text-white">
      {/* Brand + Primary Navigation */}
      <div className="space-y-8">
        <div className="px-2">
          <QABankLogo compact />
        </div>

        <nav aria-label="Navegação principal" className="space-y-1.5">
          <button
            type="button"
            data-testid="nav-home"
            aria-current="page"
            onClick={onSelectHome}
            className="flex min-h-[44px] w-full items-center gap-3 rounded-xl bg-slate-800/90 px-3.5 py-2.5 text-left text-sm font-semibold text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5E9] cursor-pointer"
          >
            <Home className="h-4.5 w-4.5 shrink-0 text-[#10B981]" aria-hidden="true" />
            <span className="truncate whitespace-nowrap">Início</span>
          </button>

          <button
            type="button"
            data-testid="nav-transfer"
            onClick={() => onUpcomingFeature('Disponível na próxima entrega (QA-03)')}
            className="flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium text-slate-300 transition-colors hover:bg-slate-800/60 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5E9] cursor-pointer"
          >
            <span className="flex min-w-0 items-center gap-3">
              <ArrowLeftRight
                className="h-4.5 w-4.5 shrink-0 text-slate-400"
                aria-hidden="true"
              />
              <span className="truncate whitespace-nowrap">Transferir</span>
            </span>
            <span className="shrink-0 rounded-md bg-[#0EA5E9]/15 px-2 py-0.5 text-[11px] font-medium text-[#38BDF8] whitespace-nowrap">
              Em breve
            </span>
          </button>

          <button
            type="button"
            data-testid="nav-bills"
            onClick={() => onUpcomingFeature('Disponível na próxima entrega (QA-04)')}
            className="flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium text-slate-300 transition-colors hover:bg-slate-800/60 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5E9] cursor-pointer"
          >
            <span className="flex min-w-0 items-center gap-3">
              <Barcode
                className="h-4.5 w-4.5 shrink-0 text-slate-400"
                aria-hidden="true"
              />
              <span className="truncate whitespace-nowrap">Pagar Boleto</span>
            </span>
            <span className="shrink-0 rounded-md bg-[#0EA5E9]/15 px-2 py-0.5 text-[11px] font-medium text-[#38BDF8] whitespace-nowrap">
              Em breve
            </span>
          </button>

          <button
            type="button"
            data-testid="nav-statement"
            onClick={() => onUpcomingFeature('Disponível na próxima entrega (QA-04)')}
            className="flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium text-slate-300 transition-colors hover:bg-slate-800/60 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5E9] cursor-pointer"
          >
            <span className="flex min-w-0 items-center gap-3">
              <ReceiptText
                className="h-4.5 w-4.5 shrink-0 text-slate-400"
                aria-hidden="true"
              />
              <span className="truncate whitespace-nowrap">Extrato</span>
            </span>
            <span className="shrink-0 rounded-md bg-[#0EA5E9]/15 px-2 py-0.5 text-[11px] font-medium text-[#38BDF8] whitespace-nowrap">
              Em breve
            </span>
          </button>
        </nav>
      </div>

      {/* Footer Actions */}
      <div className="space-y-1.5 border-t border-slate-800/80 pt-4">
        <button
          type="button"
          data-testid="nav-status"
          onClick={onCheckStatus}
          className="flex min-h-[40px] w-full items-center gap-3 rounded-xl px-3.5 py-2 text-left text-xs font-medium text-slate-400 transition-colors hover:bg-slate-800/50 hover:text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5E9] cursor-pointer"
        >
          <Activity className="h-4 w-4 shrink-0 text-[#10B981]" aria-hidden="true" />
          <span className="truncate whitespace-nowrap">Status do Sistema</span>
        </button>

        <button
          type="button"
          data-testid="home-logout-btn"
          onClick={onLogout}
          className="flex min-h-[42px] w-full items-center gap-3 rounded-xl px-3.5 py-2 text-left text-sm font-medium text-slate-300 transition-colors hover:bg-slate-800/70 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5E9] cursor-pointer"
        >
          <LogOut className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
          <span className="truncate whitespace-nowrap">Sair</span>
        </button>
      </div>
    </aside>
  );
}
