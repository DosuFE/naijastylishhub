import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { DesignerStatus } from '../../../common/enums/designer.enum';
import { ProductStatus } from '../../../common/enums/product.enum';
import { isInventoryConstrained } from '../../inventory/utils/inventory.util';
import {
  InsufficientStockException,
  VariantInactiveException,
  VariantNotFoundException,
} from '../../inventory/exceptions/inventory.exceptions';
import { Product } from '../../products/entities/product.entity';
import { ProductVariant } from '../../products/entities/product-variant.entity';
import type { ItemCustomization } from '../../../common/interfaces/customization.interface';
import {
  CartProductInactiveException,
  CartProductNotFoundException,
  CartVariantProductMismatchException,
  CartVariantRequiredException,
} from '../exceptions/cart.exceptions';
import {
  assertQuantityWithinBounds,
  countActiveVariants,
  findVariantOnProduct,
  validateCustomizationPayload,
} from '../utils/cart-validation.util';
import { resolveUnitPrice } from '../utils/cart-pricing.util';

export interface ValidatedCartLine {
  product: Product;
  variant: ProductVariant | null;
  unitPrice: number;
  customization: ItemCustomization | null;
}

@Injectable()
export class CartCatalogService {
  constructor(
    @InjectRepository(Product)
    private readonly products: Repository<Product>,
    @InjectRepository(ProductVariant)
    private readonly variants: Repository<ProductVariant>,
  ) {}

  async validateLineInput(input: {
    productId: string;
    variantId?: string | null;
    quantity: number;
    customization?: ItemCustomization | null;
  }): Promise<ValidatedCartLine> {
    assertQuantityWithinBounds(input.quantity);

    const product = await this.loadVisibleProduct(input.productId);

    if (!product) {
      throw new CartProductNotFoundException(input.productId);
    }

    const variant = await this.resolveVariant(product, input.variantId ?? null);
    const customization = validateCustomizationPayload(
      product,
      input.customization,
    );

    this.assertStockAvailable(product, variant, input.quantity);

    return {
      product,
      variant,
      unitPrice: resolveUnitPrice(product, variant),
      customization,
    };
  }

  validateQuantityChange(input: {
    product: Product;
    variant: ProductVariant | null;
    quantity: number;
  }): void {
    assertQuantityWithinBounds(input.quantity);
    this.assertStockAvailable(input.product, input.variant, input.quantity);
  }

  private async loadVisibleProduct(productId: string): Promise<Product | null> {
    return this.products
      .createQueryBuilder('product')
      .innerJoin(
        'product.category',
        'category',
        'category.isActive = :categoryActive',
        { categoryActive: true },
      )
      .leftJoin('product.designer', 'designer')
      .leftJoinAndSelect('product.images', 'images')
      .leftJoinAndSelect('product.variants', 'variants')
      .where('product.id = :productId', { productId })
      .andWhere('product.status = :status', { status: ProductStatus.ACTIVE })
      .andWhere(
        '(product.designerId IS NULL OR designer.status = :designerStatus)',
        { designerStatus: DesignerStatus.APPROVED },
      )
      .orderBy('images.position', 'ASC')
      .getOne();
  }

  private async resolveVariant(
    product: Product,
    variantId: string | null,
  ): Promise<ProductVariant | null> {
    const activeVariantCount = countActiveVariants(product);

    if (
      isInventoryConstrained(product.fulfilmentType) &&
      activeVariantCount > 0
    ) {
      if (!variantId) {
        throw new CartVariantRequiredException(product.id);
      }
    }

    if (!variantId) {
      return null;
    }

    const embeddedVariant = findVariantOnProduct(product, variantId);

    if (embeddedVariant) {
      if (!embeddedVariant.isActive) {
        throw new VariantInactiveException(variantId);
      }

      return embeddedVariant;
    }

    const variant = await this.variants.findOne({
      where: { id: variantId },
    });

    if (!variant) {
      throw new VariantNotFoundException(variantId);
    }

    if (variant.productId !== product.id) {
      throw new CartVariantProductMismatchException(variantId, product.id);
    }

    if (!variant.isActive) {
      throw new VariantInactiveException(variantId);
    }

    return variant;
  }

  private assertStockAvailable(
    product: Product,
    variant: ProductVariant | null,
    quantity: number,
  ): void {
    if (!isInventoryConstrained(product.fulfilmentType)) {
      return;
    }

    const available = variant ? variant.availableStock : product.availableStock;

    if (quantity > available) {
      throw new InsufficientStockException(variant?.id ?? product.id);
    }
  }

  async assertProductStillActive(productId: string): Promise<Product> {
    const product = await this.loadVisibleProduct(productId);

    if (!product) {
      throw new CartProductInactiveException(productId);
    }

    return product;
  }
}
