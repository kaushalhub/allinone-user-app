import { apiRequest } from '../config/api';

export type CashfreeOrderResponse = {
  payment_session_id: string;
  order_id: string;
  environment: 'SANDBOX' | 'PRODUCTION';
};

export async function createCashfreeOrder(
  token: string,
  body: { order_amount: number; order_note?: string }
) {
  return apiRequest<CashfreeOrderResponse>('/payment/cashfree/order', {
    method: 'POST',
    token,
    body,
  });
}
