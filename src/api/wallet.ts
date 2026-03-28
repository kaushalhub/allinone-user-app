import { apiRequest } from '../config/api';

export type WalletTransactionRecord = {
  _id: string;
  userId: string;
  type: 'credit' | 'debit';
  amount: number;
  reason: string;
  meta?: Record<string, unknown>;
  createdAt?: string;
};

export async function fetchWalletBalance(token: string) {
  return apiRequest<{ wallet: number }>('/wallet', { token });
}

export async function fetchWalletTransactions(token: string) {
  return apiRequest<{ transactions: WalletTransactionRecord[] }>('/wallet/transactions', { token });
}
