export interface PaystackInitializePayload {
  email: string;
  amount: number;
  reference: string;
  currency: string;
  callback_url: string;
}

export interface PaystackInitializeData {
  authorization_url: string;
  access_code: string;
  reference: string;
}

export interface PaystackVerifyTransaction {
  id: number;
  status: string;
  reference: string;
  amount: number;
  currency: string;
  paid_at?: string;
  channel?: string;
  fees?: number;
  gateway_response?: string;
}

export interface PaystackApiResponse<T> {
  status: boolean;
  message: string;
  data: T;
}

export interface PaystackWebhookEvent {
  event: string;
  data: PaystackVerifyTransaction & { id: number };
}
