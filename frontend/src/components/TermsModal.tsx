import { useEffect, useRef } from 'react';
import { FileText, X } from 'lucide-react';

interface TermsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAccept: () => void;
}

const TERMS_SECTIONS = [
  {
    title: '1. Finalidade Educacional e de Testes',
    body: 'O QA Bank Lab é um ambiente digital fictício criado exclusivamente para fins educacionais, demonstrações técnicas e prática de engenharia de qualidade de software, incluindo testes manuais, exploratórios e automação E2E.',
  },
  {
    title: '2. Dados Fictícios e Privacidade',
    body: 'Ao utilizar os formulários de cadastro e acesso, informe apenas dados fictícios ou gerados especificamente para testes. Os dados são persistidos apenas no ambiente local de testes em containers Docker com MySQL, e nenhuma informação pessoal real deve ser inserida.',
  },
  {
    title: '3. Operações em Ambiente Local de Testes',
    body: 'Todas as contas, validações, cadastros e respostas exibidas pelo QA Bank Lab são executadas em ambiente local de testes com Docker e MySQL. Nenhuma operação possui valor monetário real nem gera vínculo contratual ou financeiro.',
  },
  {
    title: '4. Responsabilidade',
    body: 'O uso desta aplicação é destinado a estudos e validação de interfaces em ambiente controlado. O QA Bank Lab não substitui instituições financeiras regulamentadas e não se responsabiliza por dados reais inseridos indevidamente durante testes.',
  },
];

export function TermsModal({ isOpen, onClose, onAccept }: TermsModalProps) {
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    closeButtonRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/65 p-4 backdrop-blur-[2px]"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="terms-modal-title"
        data-testid="terms-modal"
        className="animate-toast-enter flex w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-2xl shadow-[#0F172A]/25"
      >
        <div className="flex items-center justify-between gap-4 border-b border-[#E2E8F0] bg-[#0F172A] px-5 py-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-700/80 bg-slate-800/80 text-[#10B981]">
              <FileText className="h-4 w-4" aria-hidden="true" />
            </div>
            <h2
              id="terms-modal-title"
              className="truncate text-base font-bold tracking-tight text-white"
            >
              Termos de Uso — QA Bank Lab
            </h2>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            data-testid="terms-modal-close-icon"
            aria-label="Fechar termos de uso"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5E9] transition-colors cursor-pointer"
          >
            <X className="h-4.5 w-4.5" aria-hidden="true" />
          </button>
        </div>

        <div className="max-h-[55vh] sm:max-h-[60vh] overflow-y-auto px-5 py-5 sm:px-6 space-y-5">
          <p className="text-xs leading-relaxed text-slate-500">
            Leia atentamente as condições de uso do ambiente de testes antes de concluir seu
            cadastro.
          </p>

          <div className="space-y-4">
            {TERMS_SECTIONS.map((section) => (
              <section key={section.title} className="space-y-1.5">
                <h3 className="text-sm font-semibold text-[#0F172A]">{section.title}</h3>
                <p className="text-sm leading-relaxed text-slate-600">{section.body}</p>
              </section>
            ))}
          </div>
        </div>

        <div className="flex flex-col-reverse gap-2.5 border-t border-[#E2E8F0] bg-[#F8FAFC] px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
          <button
            type="button"
            onClick={onClose}
            data-testid="terms-modal-close"
            className="min-h-[42px] rounded-lg border border-[#E2E8F0] bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 hover:text-[#0F172A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5E9] transition-colors whitespace-nowrap cursor-pointer"
          >
            Fechar
          </button>
          <button
            type="button"
            onClick={onAccept}
            data-testid="terms-modal-accept"
            className="min-h-[42px] rounded-lg bg-gradient-to-r from-[#10B981] to-[#059669] px-5 py-2 text-sm font-semibold text-white shadow-sm shadow-[#10B981]/20 transition-all hover:from-[#0EA572] hover:to-[#047857] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5E9] focus-visible:ring-offset-2 active:scale-[0.99] whitespace-nowrap cursor-pointer"
          >
            Li e aceito
          </button>
        </div>
      </div>
    </div>
  );
}
