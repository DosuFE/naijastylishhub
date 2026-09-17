import { Address } from '../entities/address.entity';
import { AddressResponse } from '../types/address-response.type';

/** Maps an Address entity to the API response shape. */
export function toAddressResponse(address: Address): AddressResponse {
  return {
    id: address.id,
    label: address.label,
    type: address.type,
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
    isDefault: address.isDefault,
    createdAt: address.createdAt,
    updatedAt: address.updatedAt,
  };
}
