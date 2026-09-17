import { ProductGender } from '../../../common/enums/product.enum';
import { buildCategoryTree } from './build-category-tree.util';
import { CategoryPublicSummary } from '../types/category-public.types';

describe('buildCategoryTree', () => {
  const categories: CategoryPublicSummary[] = [
    {
      id: 'dept-1',
      name: 'Men',
      slug: 'men',
      description: null,
      imageUrl: null,
      iconName: null,
      parentId: null,
      path: 'men',
      depth: 0,
      gender: ProductGender.MEN,
      position: 0,
      productCount: 0,
      isFeatured: true,
    },
    {
      id: 'leaf-1',
      name: 'Agbada',
      slug: 'agbada',
      description: null,
      imageUrl: null,
      iconName: null,
      parentId: 'dept-1',
      path: 'men/agbada',
      depth: 1,
      gender: ProductGender.MEN,
      position: 0,
      productCount: 0,
      isFeatured: false,
    },
  ];

  it('builds nested nodes in O(n)', () => {
    const tree = buildCategoryTree(categories);

    expect(tree).toHaveLength(1);
    expect(tree[0]?.slug).toBe('men');
    expect(tree[0]?.children).toHaveLength(1);
    expect(tree[0]?.children[0]?.slug).toBe('agbada');
  });
});
