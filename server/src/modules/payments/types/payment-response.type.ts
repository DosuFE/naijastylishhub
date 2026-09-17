import { OrderStatus } from '../../../common/enums/order.enum';
import { Currency } from '../../../common/enums/payment.enum';

export type ClientPaymentStatus = 'pending' | 'paid' | 'failed';

export interface InitializePaymentResponse {
  authorizationUrl: string;
  accessCode: string;
  reference: string;
}

export interface PaymentStatusResponse {
  reference: string;
  status: ClientPaymentStatus;
  orderNumber: string;
  orderStatus: OrderStatus;
  amount: string;
  currency: Currency;
}
