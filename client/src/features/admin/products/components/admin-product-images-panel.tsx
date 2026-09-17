"use client";

import { Star, Trash2, Upload } from "lucide-react";
import { useRef, useState } from "react";

import { AdminInlineNotice } from "@/features/admin/components/admin-inline-notice";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  adminProductErrorMessage,
} from "@/features/admin/products/lib/admin-product-errors";
import {
  useDeleteAdminProductImage,
  useSetPrimaryAdminProductImage,
  useUploadAdminProductImages,
} from "@/features/admin/products/hooks/use-admin-products";
import type { AdminProductImage } from "@/types/admin-product";

const MAX_IMAGES = 10;
const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ACCEPT = "image/jpeg,image/png,image/webp";

export function AdminProductImagesPanel({
  productId,
  images,
}: {
  productId: string;
  images: AdminProductImage[];
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const [localSuccess, setLocalSuccess] = useState<string | null>(null);
  const uploadMutation = useUploadAdminProductImages(productId);
  const deleteMutation = useDeleteAdminProductImage(productId);
  const primaryMutation = useSetPrimaryAdminProductImage(productId);

  const pending =
    uploadMutation.isPending ||
    deleteMutation.isPending ||
    primaryMutation.isPending;

  function validateFiles(fileList: FileList | null): File[] {
    if (!fileList?.length) {
      return [];
    }

    const files = Array.from(fileList);

    if (images.length + files.length > MAX_IMAGES) {
      setLocalError(`You can upload up to ${MAX_IMAGES} images per product.`);
      return [];
    }

    for (const file of files) {
      if (!ACCEPT.split(",").includes(file.type)) {
        setLocalError("Use JPEG, PNG, or WebP images.");
        return [];
      }

      if (file.size > MAX_FILE_BYTES) {
        setLocalError("Each image must be 5 MB or smaller.");
        return [];
      }
    }

    setLocalError(null);
    return files;
  }

  async function onFilesSelected(fileList: FileList | null) {
    const files = validateFiles(fileList);

    if (!files.length) {
      return;
    }

    try {
      await uploadMutation.mutateAsync(files);
      setLocalSuccess("Images uploaded.");
      setLocalError(null);
      if (inputRef.current) {
        inputRef.current.value = "";
      }
    } catch (error) {
      setLocalSuccess(null);
      setLocalError(adminProductErrorMessage(error));
    }
  }

  async function onDelete(imageId: string) {
    if (!window.confirm("Remove this image?")) {
      return;
    }

    try {
      await deleteMutation.mutateAsync(imageId);
      setLocalSuccess("Image removed.");
      setLocalError(null);
    } catch (error) {
      setLocalSuccess(null);
      setLocalError(adminProductErrorMessage(error));
    }
  }

  async function onSetPrimary(imageId: string) {
    try {
      await primaryMutation.mutateAsync(imageId);
      setLocalSuccess("Primary image updated.");
      setLocalError(null);
    } catch (error) {
      setLocalSuccess(null);
      setLocalError(adminProductErrorMessage(error));
    }
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-3">
        <CardTitle className="text-lg">Images</CardTitle>
        <div>
          <input
            ref={inputRef}
            type="file"
            accept={ACCEPT}
            multiple
            className="sr-only"
            id="admin-product-images-input"
            disabled={pending}
            onChange={(event) => {
              void onFilesSelected(event.target.files);
            }}
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={pending}
            onClick={() => inputRef.current?.click()}
          >
            <Upload className="size-4" aria-hidden />
            Upload
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {localSuccess ? (
          <AdminInlineNotice variant="success" message={localSuccess} />
        ) : null}
        {localError ? (
          <AdminInlineNotice variant="error" message={localError} />
        ) : null}
        {uploadMutation.isPending ? (
          <p className="text-sm text-muted-foreground">Uploading…</p>
        ) : null}
        {!images.length ? (
          <p className="text-sm text-muted-foreground">
            No images yet. Upload at least one before publishing.
          </p>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {images.map((image) => (
              <li
                key={image.id}
                className="overflow-hidden rounded-xl border border-border"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={image.url}
                  alt={image.altText ?? "Product image"}
                  className="aspect-square w-full object-cover"
                />
                <div className="flex flex-wrap gap-2 p-3">
                  {image.isPrimary ? (
                    <span className="text-xs font-medium text-brand-700">
                      Primary
                    </span>
                  ) : (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={pending}
                      onClick={() => {
                        void onSetPrimary(image.id);
                      }}
                    >
                      <Star className="size-4" aria-hidden />
                      Set primary
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={pending}
                    onClick={() => {
                      void onDelete(image.id);
                    }}
                  >
                    <Trash2 className="size-4" aria-hidden />
                    Delete
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
