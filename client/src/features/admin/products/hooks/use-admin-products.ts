import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { queryKeys, STALE_TIME } from "@/lib/query-client";
import { adminProductService } from "@/services/admin-product.service";
import { adminUserService } from "@/services/admin-user.service";
import type {
  AdminProductListQuery,
  CreateAdminProductPayload,
  UpdateAdminProductPayload,
} from "@/types/admin-product";
import type { AdminUserListQuery } from "@/types/admin-user";

export function useAdminProducts(query: AdminProductListQuery = {}, enabled = true) {
  return useQuery({
    queryKey: queryKeys.adminProducts.list(query),
    queryFn: () => adminProductService.listProducts(query),
    staleTime: STALE_TIME.adminProducts,
    enabled,
  });
}

export function useAdminProduct(productId: string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.adminProducts.detail(productId),
    queryFn: () => adminProductService.getProduct(productId),
    staleTime: STALE_TIME.adminProducts,
    enabled: enabled && Boolean(productId),
  });
}

export function useAdminDesignerUsers(query: AdminUserListQuery = {}, enabled = true) {
  return useQuery({
    queryKey: queryKeys.adminUsers.list(query),
    queryFn: () => adminUserService.listUsers(query),
    staleTime: STALE_TIME.profile,
    enabled,
  });
}

export function useCreateAdminProduct() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      payload,
      images,
    }: {
      payload: CreateAdminProductPayload;
      images?: File[];
    }) => adminProductService.createProduct(payload, images ?? []),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.adminProducts.all });
    },
  });
}

export function useUpdateAdminProduct(productId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: UpdateAdminProductPayload) =>
      adminProductService.updateProduct(productId, payload),
    onSuccess: (data) => {
      queryClient.setQueryData(queryKeys.adminProducts.detail(productId), data);
      void queryClient.invalidateQueries({ queryKey: queryKeys.adminProducts.all });
    },
  });
}

export function useDeleteAdminProduct() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (productId: string) => adminProductService.deleteProduct(productId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.adminProducts.all });
    },
  });
}

export function usePublishAdminProduct(productId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => adminProductService.publishProduct(productId),
    onSuccess: (data) => {
      queryClient.setQueryData(queryKeys.adminProducts.detail(productId), data);
      void queryClient.invalidateQueries({ queryKey: queryKeys.adminProducts.all });
    },
  });
}

export function useUnpublishAdminProduct(productId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => adminProductService.unpublishProduct(productId),
    onSuccess: (data) => {
      queryClient.setQueryData(queryKeys.adminProducts.detail(productId), data);
      void queryClient.invalidateQueries({ queryKey: queryKeys.adminProducts.all });
    },
  });
}

export function useUploadAdminProductImages(productId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (images: File[]) =>
      adminProductService.uploadProductImages(productId, images),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.adminProducts.detail(productId),
      });
      void queryClient.invalidateQueries({ queryKey: queryKeys.adminProducts.all });
    },
  });
}

export function useDeleteAdminProductImage(productId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (imageId: string) =>
      adminProductService.deleteProductImage(productId, imageId),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.adminProducts.detail(productId),
      });
      void queryClient.invalidateQueries({ queryKey: queryKeys.adminProducts.all });
    },
  });
}

export function useSetPrimaryAdminProductImage(productId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (imageId: string) =>
      adminProductService.setPrimaryProductImage(productId, imageId),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.adminProducts.detail(productId),
      });
      void queryClient.invalidateQueries({ queryKey: queryKeys.adminProducts.all });
    },
  });
}
