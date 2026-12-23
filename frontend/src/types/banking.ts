export type TransactionType = 'deposit';

export interface Transaction {
  id: string;
  type: TransactionType;
  title: string;
  description?: string;
  amountCents: number;
  createdAt: string;
}

export interface AccountProfile {
  holderName: string;
  branch: string;
  accountNumber: string;
  fullAccountNumber: string;
}

export type ToastVariant = 'success' | 'info' | 'error';

export interface ToastItem {
  id: number;
  variant: ToastVariant;
  message: string;
}
