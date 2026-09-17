import { PartialType } from '@nestjs/swagger';

import { CreateProductDraftDto } from './create-product-draft.dto';

/**
 * Every field optional. Variants, when supplied, replace the existing set
 * wholesale rather than merging — a partial merge on a keyed collection is
 * ambiguous, and the seller's form always submits the full grid.
 */
export class UpdateProductDraftDto extends PartialType(CreateProductDraftDto) {}
