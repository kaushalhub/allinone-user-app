import { NativeModules } from 'react-native';

/**
 * Cashfree's RN SDK constructs NativeEventEmitter(CashfreeEventEmitter) at import time on iOS.
 * In Expo Go those modules are missing → crash if we static-import the SDK. Only dynamic-import
 * after this check passes (development build with Cashfree linked).
 */
export function isCashfreeNativeAvailable(): boolean {
  return Boolean(NativeModules.CashfreePgApi && NativeModules.CashfreeEventEmitter);
}

export type CashfreeWebCheckoutParams = {
  paymentSessionId: string;
  orderId: string;
  environment: 'SANDBOX' | 'PRODUCTION';
  onVerify: (orderId: string) => void | Promise<void>;
  onError: (message: string) => void;
};

export async function launchCashfreeWebCheckout(params: CashfreeWebCheckoutParams): Promise<void> {
  const { CFSession, CFEnvironment } = await import('cashfree-pg-api-contract');
  const { CFPaymentGatewayService } = await import('react-native-cashfree-pg-sdk');

  const cfEnv =
    params.environment === 'PRODUCTION' ? CFEnvironment.PRODUCTION : CFEnvironment.SANDBOX;
  const session = new CFSession(params.paymentSessionId, params.orderId, cfEnv);

  CFPaymentGatewayService.setCallback({
    onVerify: (orderID) => {
      CFPaymentGatewayService.removeCallback();
      void Promise.resolve(params.onVerify(orderID));
    },
    onError: (error, _orderID) => {
      CFPaymentGatewayService.removeCallback();
      const msg =
        typeof error.getMessage === 'function' ? error.getMessage() : 'Payment did not complete';
      params.onError(msg);
    },
  });

  CFPaymentGatewayService.doWebPayment(session);
}
