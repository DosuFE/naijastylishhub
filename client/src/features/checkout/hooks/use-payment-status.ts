"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";

import { queryKeys, STALE_TIME } from "@/lib/query-client";
import { paymentService } from "@/services/payment.service";

const PAYMENT_POLL_INTERVAL_MS = 2000;
export const PAYMENT_POLL_MAX_ATTEMPTS = 15;

export function isPaymentPollExhausted(input: {
  status: string | undefined;
  isFetching: boolean;
  fetchFailureCount: number;
  dataUpdateCount: number;
}): boolean {
  if (input.status !== "pending") {
    return false;
  }

  if (input.isFetching) {
    return false;
  }

  return input.fetchFailureCount + input.dataUpdateCount >= PAYMENT_POLL_MAX_ATTEMPTS;
}

export function usePaymentStatus(reference: string | null, enabled = true) {
  const queryClient = useQueryClient();
  const queryKey = queryKeys.payments.status(reference ?? "unknown");

  const query = useQuery({
    queryKey,
    queryFn: () => paymentService.getPaymentStatus(reference!),
    enabled: enabled && Boolean(reference),
    staleTime: STALE_TIME.orders,
    refetchInterval: (currentQuery) => {
      const status = currentQuery.state.data?.status;
      const fetchCount =
        currentQuery.state.fetchFailureCount + currentQuery.state.dataUpdateCount;

      if (status && status !== "pending") {
        return false;
      }

      if (fetchCount >= PAYMENT_POLL_MAX_ATTEMPTS) {
        return false;
      }

      return PAYMENT_POLL_INTERVAL_MS;
    },
  });

  const queryState = queryClient.getQueryState(queryKey);
  const isPollExhausted = isPaymentPollExhausted({
    status: query.data?.status,
    isFetching: query.isFetching,
    fetchFailureCount: queryState?.fetchFailureCount ?? 0,
    dataUpdateCount: queryState?.dataUpdateCount ?? 0,
  });

  return {
    ...query,
    isPollExhausted,
  };
}
