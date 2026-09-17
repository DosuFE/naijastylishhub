export interface TransactionalEmailPayload {
  to: string;
  from: string;
  subject: string;
  html: string;
  text: string;
}

export class EmailDeliveryFailedError extends Error {
  constructor(message = 'Email delivery failed') {
    super(message);
    this.name = 'EmailDeliveryFailedError';
  }
}
