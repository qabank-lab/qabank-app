export const TOKEN_STORAGE_KEY = 'qabank_access_token';
export const USER_STORAGE_KEY = 'qabank_user';

export interface StoredUser {
  id: string;
  fullName: string;
  email: string;
  accountNumber: string;
}

export interface RegisterPayload {
  fullName: string;
  cpf: string;
  email: string;
  password: string;
  termsAccepted: boolean;
}

export interface RegisterResponse {
  id: string;
  fullName: string;
  email: string;
  accountNumber: string;
  createdAt: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface LoginResponse {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
  user: StoredUser;
}

export interface MeResponse {
  id: string;
  fullName: string;
  email: string;
  cpf: string;
  accountNumber: string;
}

export interface AccountMeResponse {
  id: string;
  accountNumber: string;
  fullName: string;
  balance: number;
  createdAt: string;
}

export interface ApiTransactionItem {
  id: string;
  type: 'DEPOSIT';
  amount: number;
  balanceAfter: number;
  description: string | null;
  createdAt: string;
}

export interface TransactionListResponse {
  items: ApiTransactionItem[];
  total: number;
}

export interface DepositApiPayload {
  amount: number;
  description?: string;
}

export interface DepositApiResponse {
  transaction: ApiTransactionItem;
  balance: number;
}

interface ProblemDetailPayload {
  title?: string;
  detail?: string;
  status?: number;
  errorCode?: string;
  requestId?: string;
  errors?: Record<string, string>;
}

export class ApiError extends Error {
  readonly status: number;
  readonly errorCode: string;
  readonly detail: string;
  readonly requestId?: string;
  readonly errors?: Record<string, string>;

  constructor(payload: {
    status: number;
    errorCode: string;
    detail: string;
    requestId?: string;
    errors?: Record<string, string>;
  }) {
    super(payload.detail);
    this.name = 'ApiError';
    this.status = payload.status;
    this.errorCode = payload.errorCode;
    this.detail = payload.detail;
    this.requestId = payload.requestId;
    this.errors = payload.errors;
  }
}

export function getStoredToken(): string | null {
  return window.localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function getStoredUser(): StoredUser | null {
  const raw = window.localStorage.getItem(USER_STORAGE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as StoredUser;
  } catch {
    return null;
  }
}

export function hasStoredToken(): boolean {
  const token = getStoredToken();
  return Boolean(token && token.trim().length > 0);
}

export function setSession(token: string, user: StoredUser): void {
  window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
  window.localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
}

export function clearSession(): void {
  window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  window.localStorage.removeItem(USER_STORAGE_KEY);
}

interface ApiFetchOptions extends RequestInit {
  skipAuthRedirect?: boolean;
}

export async function apiFetch<T>(path: string, options: ApiFetchOptions = {}): Promise<T> {
  const { skipAuthRedirect = false, headers: customHeaders, ...rest } = options;
  const headers = new Headers(customHeaders);

  if (!headers.has('Accept')) {
    headers.set('Accept', 'application/json');
  }
  if (rest.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const token = getStoredToken();
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`/api/v1${path}`, {
    ...rest,
    headers,
    cache: 'no-store',
  });

  if (response.ok) {
    if (response.status === 204) {
      return undefined as T;
    }
    return (await response.json()) as T;
  }

  let problem: ProblemDetailPayload = {};
  try {
    problem = (await response.json()) as ProblemDetailPayload;
  } catch {
    // Non-JSON error response fallback
  }

  if (response.status === 401 && !skipAuthRedirect) {
    clearSession();
    if (window.location.pathname !== '/login') {
      window.location.replace('/login');
    }
  }

  throw new ApiError({
    status: response.status,
    errorCode: problem.errorCode ?? `HTTP_${response.status}`,
    detail: problem.detail ?? problem.title ?? 'Erro inesperado ao comunicar com o servidor.',
    requestId: problem.requestId ?? response.headers.get('X-Request-Id') ?? undefined,
    errors: problem.errors,
  });
}

export function registerUser(payload: RegisterPayload): Promise<RegisterResponse> {
  return apiFetch<RegisterResponse>('/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
    skipAuthRedirect: true,
  });
}

export function loginUser(payload: LoginPayload): Promise<LoginResponse> {
  return apiFetch<LoginResponse>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
    skipAuthRedirect: true,
  });
}

export function getMe(): Promise<MeResponse> {
  return apiFetch<MeResponse>('/auth/me', {
    method: 'GET',
  });
}

export function logoutUser(): Promise<void> {
  return apiFetch<void>('/auth/logout', {
    method: 'POST',
    skipAuthRedirect: true,
  });
}

export function getAccountMe(): Promise<AccountMeResponse> {
  return apiFetch<AccountMeResponse>('/accounts/me', {
    method: 'GET',
  });
}

export function getAccountTransactions(limit = 10): Promise<TransactionListResponse> {
  return apiFetch<TransactionListResponse>(`/accounts/me/transactions?limit=${limit}`, {
    method: 'GET',
  });
}

export function createDeposit(payload: DepositApiPayload): Promise<DepositApiResponse> {
  return apiFetch<DepositApiResponse>('/accounts/me/deposits', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}
