"use client";

import { useQuery } from "@tanstack/react-query";

import { queryKeys, STALE_TIME } from "@/lib/query-client";
import { addressService } from "@/services/address.service";

export function useAddresses() {
  return useQuery({
    queryKey: queryKeys.addresses.all,
    queryFn: addressService.listAddresses,
    staleTime: STALE_TIME.profile,
  });
}
