"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/lib/query-client";
import { addressService } from "@/services/address.service";
import type { CreateAddressPayload } from "@/schemas/address.schema";
import type { Address } from "@/types/address";

export function useCreateAddress() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateAddressPayload) =>
      addressService.createAddress(input),
    onSuccess: async (address) => {
      queryClient.setQueryData<Address[]>(queryKeys.addresses.all, (current) => {
        const existing = current ?? [];

        if (existing.some((item) => item.id === address.id)) {
          return existing;
        }

        return [...existing, address];
      });

      await queryClient.invalidateQueries({ queryKey: queryKeys.addresses.all });
    },
  });
}
