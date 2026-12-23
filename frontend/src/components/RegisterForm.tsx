import { type FormEvent, useState } from 'react';
import { AlertCircle, Check, Circle, Eye, EyeOff, Loader2 } from 'lucide-react';
import { ApiError, registerUser } from '../services/api';
import {
  checkPasswordRules,
  formatCPF,
  getCPFDigits,
  isValidEmail,
} from '../utils/validation';
import { TermsModal } from './TermsModal';

interface RegisterFormProps {
  onNotify: (type: 'success' | 'error', message: string) => void;
  onSuccessRedirectToLogin: () => void;
}

interface RegisterErrors {
  name?: string;
  cpf?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
  terms?: string;
}

export function RegisterForm({
  onNotify,
  onSuccessRedirectToLogin,
}: RegisterFormProps) {
  const [name, setName] = useState('');
  const [cpf, setCpf] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isTermsModalOpen, setIsTermsModalOpen] = useState(false);
  const [errors, setErrors] = useState<RegisterErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const passwordRules = checkPasswordRules(password);

  function validateName(value: string): string | undefined {
    const trimmed = value.trim();
    if (!trimmed) return 'Informe seu nome completo.';
    if (trimmed.length < 3) return 'O nome deve ter no mínimo 3 caracteres.';
    return undefined;
  }

  function validateCpf(value: string): string | undefined {
    const digits = getCPFDigits(value);
    if (!digits) return 'Informe seu CPF.';
    if (digits.length < 11) return 'Informe um CPF completo com 11 dígitos.';
    return undefined;
  }

  function validateEmail(value: string): string | undefined {
    const trimmed = value.trim();
    if (!trimmed) return 'Informe seu e-mail.';
    if (!isValidEmail(trimmed)) return 'Digite um e-mail válido.';
    return undefined;
  }

  function validatePassword(value: string): string | undefined {
    if (!value) return 'Crie uma senha.';
    const rules = checkPasswordRules(value);
    if (!rules.hasMinLength || !rules.hasLetterAndNumber) {
      return 'A senha precisa atender a todos os critérios abaixo.';
    }
    return undefined;
  }

  function validateConfirmPassword(
    confirmValue: string,
    passwordValue: string
  ): string | undefined {
    if (!confirmValue) return 'Confirme sua senha.';
    if (confirmValue !== passwordValue) return 'As senhas não coincidem.';
    return undefined;
  }

  function validateTerms(checked: boolean): string | undefined {
    if (!checked) return 'Aceite os Termos de Uso para criar sua conta.';
    return undefined;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    const nextErrors: RegisterErrors = {
      name: validateName(name),
      cpf: validateCpf(cpf),
      email: validateEmail(email),
      password: validatePassword(password),
      confirmPassword: validateConfirmPassword(confirmPassword, password),
      terms: validateTerms(termsAccepted),
    };

    const hasError = Object.values(nextErrors).some(Boolean);
    if (hasError) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setIsSubmitting(true);

    try {
      const response = await registerUser({
        fullName: name.trim(),
        cpf,
        email: email.trim().toLowerCase(),
        password,
        termsAccepted,
      });

      onNotify(
        'success',
        `Conta ${response.accountNumber} criada com sucesso! Faça login para continuar.`
      );
      onSuccessRedirectToLogin();
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.errorCode === 'INVALID_CPF') {
          const message = error.detail || 'CPF inválido.';
          setErrors({ cpf: message });
          onNotify('error', message);
          return;
        }
        if (error.errorCode === 'CPF_ALREADY_EXISTS') {
          const message = error.detail || 'CPF já cadastrado no sistema.';
          setErrors({ cpf: message });
          onNotify('error', message);
          return;
        }
        if (error.errorCode === 'EMAIL_ALREADY_EXISTS') {
          const message = error.detail || 'E-mail já cadastrado no sistema.';
          setErrors({ email: message });
          onNotify('error', message);
          return;
        }
        if (error.errorCode === 'VALIDATION_ERROR' && error.errors) {
          setErrors({
            name: error.errors.fullName,
            cpf: error.errors.cpf,
            email: error.errors.email,
            password: error.errors.password,
            terms: error.errors.termsAccepted,
          });
          onNotify('error', error.detail || 'Revise os campos destacados.');
          return;
        }
        onNotify('error', error.detail);
        return;
      }

      onNotify('error', 'Não foi possível conectar ao servidor. Tente novamente.');
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleAcceptTerms() {
    setTermsAccepted(true);
    setErrors((prev) => ({ ...prev, terms: undefined }));
    setIsTermsModalOpen(false);
  }

  return (
    <>
      <form onSubmit={(event) => void handleSubmit(event)} noValidate className="space-y-4">
        <div>
          <label
            htmlFor="register-name"
            className="mb-1.5 block text-sm font-medium text-[#0F172A]"
          >
            Nome completo
          </label>
          <input
            id="register-name"
            name="name"
            type="text"
            autoComplete="name"
            placeholder="Ex.: Mariana Souza"
            data-testid="register-name"
            value={name}
            disabled={isSubmitting}
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? 'register-name-error' : undefined}
            onChange={(e) => {
              const nextValue = e.target.value;
              setName(nextValue);
              if (errors.name) {
                setErrors((prev) => ({ ...prev, name: validateName(nextValue) }));
              }
            }}
            onBlur={() => {
              if (name.length > 0) {
                setErrors((prev) => ({ ...prev, name: validateName(name) }));
              }
            }}
            className={`w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-slate-400 transition-colors focus-visible:outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500 ${
              errors.name
                ? 'border-[#EF4444] focus-visible:border-[#EF4444] focus-visible:ring-[#EF4444]/20'
                : 'border-[#E2E8F0] hover:border-slate-300 focus-visible:border-[#0EA5E9] focus-visible:ring-[#0EA5E9]/25'
            }`}
          />
          {errors.name && (
            <p
              id="register-name-error"
              role="alert"
              className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-[#EF4444]"
            >
              <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{errors.name}</span>
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="register-cpf"
            className="mb-1.5 block text-sm font-medium text-[#0F172A]"
          >
            CPF
          </label>
          <input
            id="register-cpf"
            name="cpf"
            type="text"
            inputMode="numeric"
            maxLength={14}
            placeholder="000.000.000-00"
            data-testid="register-cpf"
            value={cpf}
            disabled={isSubmitting}
            aria-invalid={Boolean(errors.cpf)}
            aria-describedby={errors.cpf ? 'register-cpf-error' : undefined}
            onChange={(e) => {
              const masked = formatCPF(e.target.value);
              setCpf(masked);
              if (errors.cpf) {
                setErrors((prev) => ({ ...prev, cpf: validateCpf(masked) }));
              }
            }}
            onBlur={() => {
              if (cpf.length > 0) {
                setErrors((prev) => ({ ...prev, cpf: validateCpf(cpf) }));
              }
            }}
            className={`w-full rounded-lg border bg-white px-3.5 py-2.5 font-mono text-sm tabular-nums text-[#0F172A] placeholder:font-sans placeholder:text-slate-400 transition-colors focus-visible:outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500 ${
              errors.cpf
                ? 'border-[#EF4444] focus-visible:border-[#EF4444] focus-visible:ring-[#EF4444]/20'
                : 'border-[#E2E8F0] hover:border-slate-300 focus-visible:border-[#0EA5E9] focus-visible:ring-[#0EA5E9]/25'
            }`}
          />
          {errors.cpf && (
            <p
              id="register-cpf-error"
              role="alert"
              className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-[#EF4444]"
            >
              <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{errors.cpf}</span>
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="register-email"
            className="mb-1.5 block text-sm font-medium text-[#0F172A]"
          >
            E-mail
          </label>
          <input
            id="register-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="voce@exemplo.com"
            data-testid="register-email"
            value={email}
            disabled={isSubmitting}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? 'register-email-error' : undefined}
            onChange={(e) => {
              const nextValue = e.target.value;
              setEmail(nextValue);
              if (errors.email) {
                setErrors((prev) => ({ ...prev, email: validateEmail(nextValue) }));
              }
            }}
            onBlur={() => {
              if (email.length > 0) {
                setErrors((prev) => ({ ...prev, email: validateEmail(email) }));
              }
            }}
            className={`w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-slate-400 transition-colors focus-visible:outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500 ${
              errors.email
                ? 'border-[#EF4444] focus-visible:border-[#EF4444] focus-visible:ring-[#EF4444]/20'
                : 'border-[#E2E8F0] hover:border-slate-300 focus-visible:border-[#0EA5E9] focus-visible:ring-[#0EA5E9]/25'
            }`}
          />
          {errors.email && (
            <p
              id="register-email-error"
              role="alert"
              className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-[#EF4444]"
            >
              <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{errors.email}</span>
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="register-password"
            className="mb-1.5 block text-sm font-medium text-[#0F172A]"
          >
            Senha
          </label>
          <div className="relative">
            <input
              id="register-password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="Crie uma senha forte"
              data-testid="register-password"
              value={password}
              disabled={isSubmitting}
              aria-invalid={Boolean(errors.password)}
              aria-describedby={
                errors.password
                  ? 'register-password-error register-password-rules'
                  : 'register-password-rules'
              }
              onChange={(e) => {
                const nextValue = e.target.value;
                setPassword(nextValue);
                if (errors.password) {
                  setErrors((prev) => ({
                    ...prev,
                    password: validatePassword(nextValue),
                  }));
                }
                if (confirmPassword.length > 0 && errors.confirmPassword) {
                  setErrors((prev) => ({
                    ...prev,
                    confirmPassword: validateConfirmPassword(confirmPassword, nextValue),
                  }));
                }
              }}
              className={`w-full rounded-lg border bg-white py-2.5 pl-3.5 pr-11 text-sm text-[#0F172A] placeholder:text-slate-400 transition-colors focus-visible:outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500 ${
                errors.password
                  ? 'border-[#EF4444] focus-visible:border-[#EF4444] focus-visible:ring-[#EF4444]/20'
                  : 'border-[#E2E8F0] hover:border-slate-300 focus-visible:border-[#0EA5E9] focus-visible:ring-[#0EA5E9]/25'
              }`}
            />
            <button
              type="button"
              data-testid="register-toggle-password"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
              aria-pressed={showPassword}
              disabled={isSubmitting}
              className="absolute inset-y-0 right-1 flex w-10 items-center justify-center rounded-md text-slate-400 hover:text-[#0F172A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5E9] disabled:opacity-50 transition-colors cursor-pointer"
            >
              {showPassword ? (
                <EyeOff className="h-4.5 w-4.5" aria-hidden="true" />
              ) : (
                <Eye className="h-4.5 w-4.5" aria-hidden="true" />
              )}
            </button>
          </div>

          {errors.password && (
            <p
              id="register-password-error"
              role="alert"
              className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-[#EF4444]"
            >
              <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{errors.password}</span>
            </p>
          )}

          <ul
            id="register-password-rules"
            aria-label="Requisitos da senha"
            className="mt-2 space-y-1 text-xs"
          >
            <li
              data-testid="password-rule-length"
              data-valid={passwordRules.hasMinLength ? 'true' : 'false'}
              className={`flex items-center gap-2 transition-colors ${
                passwordRules.hasMinLength ? 'text-[#047857] font-medium' : 'text-slate-500'
              }`}
            >
              {passwordRules.hasMinLength ? (
                <Check className="h-3.5 w-3.5 shrink-0 text-[#10B981]" aria-hidden="true" />
              ) : (
                <Circle className="h-3.5 w-3.5 shrink-0 text-slate-300" aria-hidden="true" />
              )}
              <span>Mínimo 8 caracteres</span>
            </li>
            <li
              data-testid="password-rule-alphanumeric"
              data-valid={passwordRules.hasLetterAndNumber ? 'true' : 'false'}
              className={`flex items-center gap-2 transition-colors ${
                passwordRules.hasLetterAndNumber
                  ? 'text-[#047857] font-medium'
                  : 'text-slate-500'
              }`}
            >
              {passwordRules.hasLetterAndNumber ? (
                <Check className="h-3.5 w-3.5 shrink-0 text-[#10B981]" aria-hidden="true" />
              ) : (
                <Circle className="h-3.5 w-3.5 shrink-0 text-slate-300" aria-hidden="true" />
              )}
              <span>Pelo menos 1 letra e 1 número</span>
            </li>
          </ul>
        </div>

        <div>
          <label
            htmlFor="register-confirm-password"
            className="mb-1.5 block text-sm font-medium text-[#0F172A]"
          >
            Confirmar senha
          </label>
          <div className="relative">
            <input
              id="register-confirm-password"
              name="confirmPassword"
              type={showConfirmPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="Repita sua senha"
              data-testid="register-confirm-password"
              value={confirmPassword}
              disabled={isSubmitting}
              aria-invalid={Boolean(errors.confirmPassword)}
              aria-describedby={
                errors.confirmPassword ? 'register-confirm-password-error' : undefined
              }
              onChange={(e) => {
                const nextValue = e.target.value;
                setConfirmPassword(nextValue);
                if (errors.confirmPassword || nextValue.length > 0) {
                  setErrors((prev) => ({
                    ...prev,
                    confirmPassword: validateConfirmPassword(nextValue, password),
                  }));
                }
              }}
              onBlur={() => {
                if (confirmPassword.length > 0) {
                  setErrors((prev) => ({
                    ...prev,
                    confirmPassword: validateConfirmPassword(confirmPassword, password),
                  }));
                }
              }}
              className={`w-full rounded-lg border bg-white py-2.5 pl-3.5 pr-11 text-sm text-[#0F172A] placeholder:text-slate-400 transition-colors focus-visible:outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500 ${
                errors.confirmPassword
                  ? 'border-[#EF4444] focus-visible:border-[#EF4444] focus-visible:ring-[#EF4444]/20'
                  : 'border-[#E2E8F0] hover:border-slate-300 focus-visible:border-[#0EA5E9] focus-visible:ring-[#0EA5E9]/25'
              }`}
            />
            <button
              type="button"
              data-testid="register-toggle-confirm-password"
              onClick={() => setShowConfirmPassword((prev) => !prev)}
              aria-label={
                showConfirmPassword
                  ? 'Ocultar confirmação de senha'
                  : 'Mostrar confirmação de senha'
              }
              aria-pressed={showConfirmPassword}
              disabled={isSubmitting}
              className="absolute inset-y-0 right-1 flex w-10 items-center justify-center rounded-md text-slate-400 hover:text-[#0F172A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5E9] disabled:opacity-50 transition-colors cursor-pointer"
            >
              {showConfirmPassword ? (
                <EyeOff className="h-4.5 w-4.5" aria-hidden="true" />
              ) : (
                <Eye className="h-4.5 w-4.5" aria-hidden="true" />
              )}
            </button>
          </div>
          {errors.confirmPassword && (
            <p
              id="register-confirm-password-error"
              role="alert"
              className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-[#EF4444]"
            >
              <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{errors.confirmPassword}</span>
            </p>
          )}
        </div>

        <div className="pt-1">
          <div className="flex items-start gap-2.5">
            <input
              id="register-terms"
              name="terms"
              type="checkbox"
              data-testid="register-terms"
              checked={termsAccepted}
              disabled={isSubmitting}
              aria-invalid={Boolean(errors.terms)}
              aria-describedby={errors.terms ? 'register-terms-error' : undefined}
              onChange={(e) => {
                const checked = e.target.checked;
                setTermsAccepted(checked);
                if (errors.terms) {
                  setErrors((prev) => ({ ...prev, terms: validateTerms(checked) }));
                }
              }}
              className="mt-0.5 h-4 w-4 shrink-0 rounded border-[#CBD5E1] text-[#10B981] accent-[#10B981] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5E9] focus-visible:ring-offset-1 cursor-pointer"
            />
            <label
              htmlFor="register-terms"
              className="text-xs leading-relaxed text-slate-600 cursor-pointer select-none"
            >
              Li e concordo com os{' '}
              <button
                type="button"
                data-testid="register-terms-link"
                onClick={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                  setIsTermsModalOpen(true);
                }}
                className="inline font-semibold text-[#0EA5E9] hover:text-[#0284C7] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5E9] rounded px-0.5 transition-colors cursor-pointer"
              >
                Termos de Uso
              </button>{' '}
              do QA Bank Lab
            </label>
          </div>
          {errors.terms && (
            <p
              id="register-terms-error"
              role="alert"
              className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-[#EF4444]"
            >
              <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{errors.terms}</span>
            </p>
          )}
        </div>

        <button
          type="submit"
          data-testid="register-submit"
          disabled={isSubmitting}
          className="mt-2 flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-[#10B981] to-[#059669] px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-[#10B981]/20 transition-all hover:from-[#0EA572] hover:to-[#047857] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5E9] focus-visible:ring-offset-2 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-75 cursor-pointer"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>Criando conta...</span>
            </>
          ) : (
            <span>Criar conta</span>
          )}
        </button>
      </form>

      <TermsModal
        isOpen={isTermsModalOpen}
        onClose={() => setIsTermsModalOpen(false)}
        onAccept={handleAcceptTerms}
      />
    </>
  );
}
