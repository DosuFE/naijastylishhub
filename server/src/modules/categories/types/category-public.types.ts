import { ProductGender } from '../../../common/enums/product.enum';

export interface CategoryPublicSummary {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  iconName: string | null;
  parentId: string | null;
  path: string | null;
  depth: number;
  gender: ProductGender | null;
  position: number;
  productCount: number;
  isFeatured: boolean;
}

export interface CategoryPublicDetail extends CategoryPublicSummary {
  culturalMeaning: string | null;
  originRegion: string | null;
  occasions: string[] | null;
  metaTitle: string | null;
  metaDescription: string | null;
  children: CategoryPublicSummary[];
  breadcrumb: CategoryPublicSummary[];
}

export interface CategoryTreeNode extends CategoryPublicSummary {
  children: CategoryTreeNode[];
}
