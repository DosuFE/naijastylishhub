import { apiRequest } from "@/lib/api-client";
import type { CreateAddressPayload } from "@/schemas/address.schema";
import type { Address } from "@/types/address";

export const addressService = {
  listAddresses(): Promise<Address[]> {
    return apiRequest<Address[]>({
      method: "GET",
      url: "/users/me/addresses",
    });
  },

  createAddress(input: CreateAddressPayload): Promise<Address> {
    return apiRequest<Address>({
      method: "POST",
      url: "/users/me/addresses",
      data: input,
    });
  },
};
