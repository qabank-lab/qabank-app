export function getCPFDigits(value: string): string {
  return value.replace(/\D/g, '').slice(0, 11);
}

export function formatCPF(value: string): string {
  const digits = getCPFDigits(value);
  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 3)}.${digits.slice(3)}`;
  if (digits.length <= 9) {
    return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`;
  }
  return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9, 11)}`;
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}

export interface PasswordRules {
  hasMinLength: boolean;
  hasLetterAndNumber: boolean;
}

export function checkPasswordRules(password: string): PasswordRules {
  return {
    hasMinLength: password.length >= 8,
    hasLetterAndNumber: /[A-Za-zÀ-ÿ]/.test(password) && /\d/.test(password),
  };
}
