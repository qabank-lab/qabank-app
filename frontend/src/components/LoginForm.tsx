import { type FormEvent, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, Eye, EyeOff, Loader2 } from 'lucide-react';
import { ApiError, loginUser, setSession } from '../services/api';
import { isValidEmail } from '../utils/validation';

interface LoginFormProps {
  onNotify: (type: 'success' | 'error', message: string) => void;
}

interface LoginErrors {
  email?: string;
  password?: string;
}

export function LoginForm({ onNotify }: LoginFormProps) {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<LoginErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function validateEmail(value: string): string | undefined {
    const trimmed = value.trim();
    if (!trimmed) return 'Informe seu e-mail.';
    if (!isValidEmail(trimmed)) return 'Digite um e-mail válido.';
    return undefined;
  }

  function validatePassword(value: string): string | undefined {
    if (!value) return 'Informe sua senha.';
    return undefined;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    const emailError = validateEmail(email);
    const passwordError = validatePassword(password);

    if (emailError || passwordError) {
      setErrors({ email: emailError, password: passwordError });
      setFormError(null);
      return;
    }

    setErrors({});
    setFormError(null);
    setIsSubmitting(true);

    try {
      const response = await loginUser({
        email: email.trim().toLowerCase(),
        password,
      });

      setSession(response.accessToken, response.user);
      onNotify('success', 'Login realizado com sucesso! Redirecionando...');
      navigate('/home', { replace: true });
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.status === 401 || error.errorCode === 'INVALID_CREDENTIALS') {
          const message = error.detail || 'E-mail ou senha inválidos.';
          setFormError(message);
          onNotify('error', message);
          return;
        }
        if (error.errors) {
          setErrors({
            email: error.errors.email,
            password: error.errors.password,
          });
          onNotify('error', error.detail);
          return;
        }
        setFormError(error.detail);
        onNotify('error', error.detail);
        return;
      }

      const fallbackMessage = 'Não foi possível conectar ao servidor. Tente novamente.';
      setFormError(fallbackMessage);
      onNotify('error', fallbackMessage);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={(event) => void handleSubmit(event)} noValidate className="space-y-5">
      {formError && (
        <div
          role="alert"
          data-testid="login-form-error"
          className="flex items-start gap-2.5 rounded-lg border border-[#EF4444]/30 bg-[#FEF2F2] px-3.5 py-3 text-sm text-[#B91C1C]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#EF4444]" aria-hidden="true" />
          <span>{formError}</span>
        </div>
      )}

      <div>
        <label htmlFor="login-email" className="mb-1.5 block text-sm font-medium text-[#0F172A]">
          E-mail
        </label>
        <input
          id="login-email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="voce@exemplo.com"
          data-testid="login-email"
          value={email}
          disabled={isSubmitting}
          aria-invalid={Boolean(errors.email)}
          aria-describedby={errors.email ? 'login-email-error' : undefined}
          onChange={(e) => {
            const nextValue = e.target.value;
            setEmail(nextValue);
            if (formError) setFormError(null);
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
            id="login-email-error"
            role="alert"
            className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-[#EF4444]"
          >
            <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{errors.email}</span>
          </p>
        )}
      </div>

      <div>
        <label htmlFor="login-password" className="mb-1.5 block text-sm font-medium text-[#0F172A]">
          Senha
        </label>
        <div className="relative">
          <input
            id="login-password"
            name="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            placeholder="Digite sua senha"
            data-testid="login-password"
            value={password}
            disabled={isSubmitting}
            aria-invalid={Boolean(errors.password)}
            aria-describedby={errors.password ? 'login-password-error' : undefined}
            onChange={(e) => {
              const nextValue = e.target.value;
              setPassword(nextValue);
              if (formError) setFormError(null);
              if (errors.password) {
                setErrors((prev) => ({ ...prev, password: validatePassword(nextValue) }));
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
            data-testid="login-toggle-password"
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
            id="login-password-error"
            role="alert"
            className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-[#EF4444]"
          >
            <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{errors.password}</span>
          </p>
        )}
      </div>

      <button
        type="submit"
        data-testid="login-submit"
        disabled={isSubmitting}
        className="mt-2 flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-[#10B981] to-[#059669] px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-[#10B981]/20 transition-all hover:from-[#0EA572] hover:to-[#047857] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5E9] focus-visible:ring-offset-2 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-75 cursor-pointer"
      >
        {isSubmitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            <span>Entrando...</span>
          </>
        ) : (
          <span>Entrar</span>
        )}
      </button>
    </form>
  );
}
