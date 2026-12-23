export const MAX_DEPOSIT_CENTS = 5_000_000; // R$ 50.000,00
export const MAX_INPUT_CENTS = 99_999_999; // R$ 999.999,99

/**
 * Formats an integer cent amount as Brazilian decimal digits without currency symbol.
 * Example: 15000 -> "150,00" | 125050 -> "1.250,50"
 */
export function formatCentsToBRLInput(cents: number): string {
  const safeCents = Math.max(0, Math.floor(cents));
  const reais = Math.floor(safeCents / 100);
  const centavos = safeCents % 100;
  const formattedReais = reais.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const formattedCentavos = centavos.toString().padStart(2, '0');
  return `${formattedReais},${formattedCentavos}`;
}

/**
 * Formats an integer cent amount with "R$ " prefix using a standard ASCII space
 * for deterministic UI rendering and reliable E2E text assertions.
 */
export function formatCurrencyBRL(cents: number): string {
  return `R$ ${formatCentsToBRLInput(cents)}`;
}

/**
 * Parses a raw user input string into integer cents (digits only).
 * Example: "15000" -> 15000 | "1.250,50" -> 125050
 */
export function parseBRLInputToCents(rawValue: string): number {
  const digitsOnly = rawValue.replace(/\D/g, '');
  if (!digitsOnly) return 0;
  const parsed = Number.parseInt(digitsOnly, 10);
  if (Number.isNaN(parsed)) return 0;
  return Math.min(parsed, MAX_INPUT_CENTS);
}

/**
 * Formats an ISO timestamp into pt-BR "DD/MM/YYYY · HH:mm".
 */
export function formatTransactionDate(isoDate: string): string {
  const date = new Date(isoDate);
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${day}/${month}/${year} · ${hours}:${minutes}`;
}

/**
 * Splits a combined account identifier like "0001-376560" into branch ("0001")
 * and account number ("376560"), avoiding duplicate agency display while keeping
 * the full value available for copy actions.
 */
export function parseAccountNumber(rawAccountNumber: string): {
  branch: string;
  accountNumber: string;
  fullAccountNumber: string;
} {
  const trimmed = rawAccountNumber.trim();
  const match = trimmed.match(/^(\d+)-(.+)$/);
  if (match) {
    return {
      branch: match[1],
      accountNumber: match[2],
      fullAccountNumber: trimmed,
    };
  }
  return {
    branch: '0001',
    accountNumber: trimmed,
    fullAccountNumber: trimmed,
  };
}
