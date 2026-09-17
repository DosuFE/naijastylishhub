import { DesignerVerificationLevel } from '../../../common/enums/designer.enum';
import type { PaginatedResult } from '../../../common/interfaces/paginated-result.interface';
import type { ProductCard } from '../../products/types/product-public.types';

export interface DesignerPublicSummary {
  id: string;
  storeName: string;
  slug: string;
  bio: string | null;
  logoUrl: string | null;
  bannerUrl: string | null;
  city: string | null;
  state: string | null;
  verificationLevel: DesignerVerificationLevel;
  ratingAverage: string;
  ratingCount: number;
  productCount: number;
  averageLeadTimeDays: number;
  isAcceptingOrders: boolean;
  instagramHandle: string | null;
}

export interface DesignerPublicDetail extends DesignerPublicSummary {
  approvedAt: Date | null;
}

export interface DesignerPublicDetailResponse {
  designer: DesignerPublicDetail;
  products: PaginatedResult<ProductCard>;
}
