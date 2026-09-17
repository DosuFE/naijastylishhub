import { Category } from '../entities/category.entity';
import {
  CategoryPublicDetail,
  CategoryPublicSummary,
  CategoryTreeNode,
} from '../types/category-public.types';

export const toCategoryPublicSummary = (
  category: Category,
): CategoryPublicSummary => ({
  id: category.id,
  name: category.name,
  slug: category.slug,
  description: category.description,
  imageUrl: category.imageUrl,
  iconName: category.iconName,
  parentId: category.parentId,
  path: category.path,
  depth: category.depth,
  gender: category.gender,
  position: category.position,
  productCount: category.productCount,
  isFeatured: category.isFeatured,
});

export const toCategoryPublicDetail = (
  category: Category,
  options: {
    children: Category[];
    breadcrumb: Category[];
  },
): CategoryPublicDetail => ({
  ...toCategoryPublicSummary(category),
  culturalMeaning: category.culturalMeaning,
  originRegion: category.originRegion,
  occasions: category.occasions,
  metaTitle: category.metaTitle,
  metaDescription: category.metaDescription,
  children: options.children.map(toCategoryPublicSummary),
  breadcrumb: options.breadcrumb.map(toCategoryPublicSummary),
});
