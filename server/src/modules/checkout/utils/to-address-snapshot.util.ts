import type { AddressResponse } from '../../users/types/address-response.type';
import type { AddressSnapshot } from '../../orders/entities/order.entity';

export const toAddressSnapshot = (
  address: AddressResponse,
): AddressSnapshot => ({
  recipientName: address.recipientName,
  phone: address.phone,
  alternatePhone: address.alternatePhone,
  addressLine1: address.addressLine1,
  addressLine2: address.addressLine2,
  city: address.city,
  state: address.state,
  postalCode: address.postalCode,
  country: address.country,
  landmark: address.landmark,
  deliveryInstructions: address.deliveryInstructions,
});
