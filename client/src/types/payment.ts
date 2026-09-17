export type ClientPaymentStatus = "pending" | "paid" | "failed";

export interface InitializePaymentInput {
  orderNumber: string;
}

export interface InitializePaymentResult {
  authorizationUrl: string;
  accessCode: string;
  reference: string;
}

export interface PaymentStatusResult {
  reference: string;
  status: ClientPaymentStatus;
  orderNumber: string;
  orderStatus: string;
  amount: string;
  currency: string;
}
