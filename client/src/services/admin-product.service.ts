import { apiRequest } from "@/lib/api-client";
import {
  buildAdminProductCreateFormData,
  buildAdminProductImagesFormData,
} from "@/features/admin/products/lib/build-admin-product-form-data";
import type {
  AdminProductDetail,
  AdminProductImage,
  AdminProductListQuery,
  AdminProductListResult,
  CreateAdminProductPayload,
  UpdateAdminProductPayload,
} from "@/types/admin-product";

export const adminProductService = {
  listProducts(query: AdminProductListQuery = {}): Promise<AdminProductListResult> {
    return apiRequest<AdminProductListResult>({
      method: "GET",
      url: "/admin/products",
      params: query,
    });
  },

  getProduct(productId: string): Promise<AdminProductDetail> {
    return apiRequest<AdminProductDetail>({
      method: "GET",
      url: `/admin/products/${productId}`,
    });
  },

  createProduct(
    payload: CreateAdminProductPayload,
    images: File[] = [],
  ): Promise<AdminProductDetail> {
    return apiRequest<AdminProductDetail>({
      method: "POST",
      url: "/admin/products",
      data: buildAdminProductCreateFormData(payload, images),
    });
  },

  updateProduct(
    productId: string,
    payload: UpdateAdminProductPayload,
  ): Promise<AdminProductDetail> {
    return apiRequest<AdminProductDetail>({
      method: "PATCH",
      url: `/admin/products/${productId}`,
      data: payload,
    });
  },

  deleteProduct(productId: string): Promise<null> {
    return apiRequest<null>({
      method: "DELETE",
      url: `/admin/products/${productId}`,
    });
  },

  publishProduct(productId: string): Promise<AdminProductDetail> {
    return apiRequest<AdminProductDetail>({
      method: "POST",
      url: `/admin/products/${productId}/publish`,
    });
  },

  unpublishProduct(productId: string): Promise<AdminProductDetail> {
    return apiRequest<AdminProductDetail>({
      method: "POST",
      url: `/admin/products/${productId}/unpublish`,
    });
  },

  uploadProductImages(
    productId: string,
    images: File[],
  ): Promise<AdminProductImage[]> {
    return apiRequest<AdminProductImage[]>({
      method: "POST",
      url: `/admin/products/${productId}/images`,
      data: buildAdminProductImagesFormData(images),
    });
  },

  deleteProductImage(
    productId: string,
    imageId: string,
  ): Promise<AdminProductImage[]> {
    return apiRequest<AdminProductImage[]>({
      method: "DELETE",
      url: `/admin/products/${productId}/images/${imageId}`,
    });
  },

  setPrimaryProductImage(
    productId: string,
    imageId: string,
  ): Promise<AdminProductImage[]> {
    return apiRequest<AdminProductImage[]>({
      method: "PATCH",
      url: `/admin/products/${productId}/images/${imageId}/primary`,
    });
  },
};
