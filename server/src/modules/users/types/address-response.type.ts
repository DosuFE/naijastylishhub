import { AddressType } from '../../../common/enums/user.enum';

/** Safe address shape returned by /users/me/addresses. */
export interface AddressResponse {
  id: string;
  label: string | null;
  type: AddressType;
  recipientName: string;
  phone: string;
  alternatePhone: string | null;
  addressLine1: string;
  addressLine2: string | null;
  city: string;
  state: string;
  postalCode: string | null;
  country: string;
  landmark: string | null;
  deliveryInstructions: string | null;
  isDefault: boolean;
  createdAt: Date;
  updatedAt: Date;
}
