import { useEffect } from 'react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';

export interface ToastMessage {
  id: number;
  type: 'success' | 'error';
  message: string;
}

interface AuthToastProps {
  toast: ToastMessage | null;
  onClose: () => void;
}

export function AuthToast({ toast, onClose }: AuthToastProps) {
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => {
      onClose();
    }, 4000);

    return () => window.clearTimeout(timer);
  }, [toast, onClose]);

  if (!toast) return null;

  const isSuccess = toast.type === 'success';

  return (
    <div
      className="fixed top-4 right-4 left-4 sm:left-auto z-50 sm:w-full sm:max-w-sm pointer-events-none"
      aria-live="polite"
    >
      <div
        data-testid="auth-toast"
        role={isSuccess ? 'status' : 'alert'}
        className={`pointer-events-auto animate-toast-enter flex items-start gap-3 rounded-xl bg-white p-4 shadow-lg border transition-all ${
          isSuccess
            ? 'border-[#10B981]/35 shadow-[#0F172A]/10'
            : 'border-[#EF4444]/35 shadow-[#0F172A]/10'
        }`}
      >
        <div
          className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
            isSuccess ? 'bg-[#10B981]/10 text-[#10B981]' : 'bg-[#EF4444]/10 text-[#EF4444]'
          }`}
        >
          {isSuccess ? (
            <CheckCircle2 className="h-4.5 w-4.5" aria-hidden="true" />
          ) : (
            <AlertCircle className="h-4.5 w-4.5" aria-hidden="true" />
          )}
        </div>

        <div className="min-w-0 flex-1 pt-0.5">
          <p
            className={`text-xs font-semibold ${
              isSuccess ? 'text-[#047857]' : 'text-[#DC2626]'
            }`}
          >
            {isSuccess ? 'Operação concluída' : 'Atenção'}
          </p>
          <p className="mt-0.5 text-sm leading-snug text-[#0F172A] break-words">
            {toast.message}
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          data-testid="auth-toast-close"
          aria-label="Fechar notificação"
          className="shrink-0 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5E9] transition-colors cursor-pointer"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
