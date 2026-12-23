import { useEffect } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import type { ToastItem } from '../types/banking';

interface ToastProps {
  toast: ToastItem | null;
  onClose: () => void;
}

const VARIANT_STYLES = {
  success: {
    border: 'border-[#10B981]/35',
    iconBg: 'bg-[#10B981]/10 text-[#10B981]',
    titleColor: 'text-[#047857]',
    title: 'Sucesso',
    Icon: CheckCircle2,
  },
  info: {
    border: 'border-[#0EA5E9]/35',
    iconBg: 'bg-[#0EA5E9]/10 text-[#0EA5E9]',
    titleColor: 'text-[#0369A1]',
    title: 'Informação',
    Icon: Info,
  },
  error: {
    border: 'border-[#EF4444]/35',
    iconBg: 'bg-[#EF4444]/10 text-[#EF4444]',
    titleColor: 'text-[#DC2626]',
    title: 'Atenção',
    Icon: AlertCircle,
  },
} as const;

export function Toast({ toast, onClose }: ToastProps) {
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => {
      onClose();
    }, 4000);

    return () => window.clearTimeout(timer);
  }, [toast, onClose]);

  if (!toast) return null;

  const style = VARIANT_STYLES[toast.variant];
  const Icon = style.Icon;

  return (
    <div
      className="fixed top-4 right-4 left-4 sm:left-auto z-50 sm:w-full sm:max-w-sm pointer-events-none"
      aria-live="polite"
    >
      <div
        data-testid="toast-notification"
        role={toast.variant === 'error' ? 'alert' : 'status'}
        className={`pointer-events-auto animate-toast-enter flex items-start gap-3 rounded-xl bg-white p-4 shadow-lg shadow-[#0F172A]/10 border ${style.border}`}
      >
        <div
          className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${style.iconBg}`}
        >
          <Icon className="h-4.5 w-4.5" aria-hidden="true" />
        </div>

        <div className="min-w-0 flex-1 pt-0.5">
          <p className={`text-xs font-semibold ${style.titleColor}`}>{style.title}</p>
          <p className="mt-0.5 text-sm leading-snug text-[#0F172A] break-words">
            {toast.message}
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar notificação"
          className="shrink-0 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5E9] transition-colors cursor-pointer"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
