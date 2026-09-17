"use client";

import { useState } from "react";
import Image from "next/image";

import { ListingThumbnail } from "@/components/marketplace/listing-thumbnail";
import { productSwatchIndex } from "@/lib/catalog-display";
import { cn } from "@/lib/utils";

export function ProductMedia({
  productId,
  label,
  imageUrl,
  altText,
  className,
  priority = false,
}: {
  productId: string;
  label: string;
  imageUrl?: string | null;
  altText?: string | null;
  className?: string;
  priority?: boolean;
}) {
  const [imageFailed, setImageFailed] = useState(false);

  if (!imageUrl || imageFailed) {
    return (
      <ListingThumbnail
        label={label}
        swatch={productSwatchIndex(productId)}
        className={className}
      />
    );
  }

  return (
    <div className={cn("relative overflow-hidden bg-muted", className)}>
      <Image
        src={imageUrl}
        alt={altText ?? label}
        fill
        priority={priority}
        sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
        className="object-cover"
        onError={() => setImageFailed(true)}
      />
    </div>
  );
}
