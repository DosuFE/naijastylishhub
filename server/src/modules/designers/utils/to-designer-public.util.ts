import { Designer } from '../entities/designer.entity';
import {
  DesignerPublicDetail,
  DesignerPublicSummary,
} from '../types/designer-public.types';

export const toDesignerPublicSummary = (
  designer: Designer,
): DesignerPublicSummary => ({
  id: designer.id,
  storeName: designer.storeName,
  slug: designer.slug,
  bio: designer.bio,
  logoUrl: designer.logoUrl,
  bannerUrl: designer.bannerUrl,
  city: designer.city,
  state: designer.state,
  verificationLevel: designer.verificationLevel,
  ratingAverage: designer.ratingAverage,
  ratingCount: designer.ratingCount,
  productCount: designer.productCount,
  averageLeadTimeDays: designer.averageLeadTimeDays,
  isAcceptingOrders: designer.isAcceptingOrders,
  instagramHandle: designer.instagramHandle,
});

export const toDesignerPublicDetail = (
  designer: Designer,
): DesignerPublicDetail => ({
  ...toDesignerPublicSummary(designer),
  approvedAt: designer.approvedAt,
});

/** Ensures public payloads never leak seller or payout internals. */
export const assertDesignerPublicSafe = (payload: unknown): void => {
  const serialized = JSON.stringify(payload);

  for (const forbidden of [
    'userId',
    'commissionRate',
    'totalEarnings',
    'pendingPayout',
    'contactPhone',
    'whatsappNumber',
    'rejectionReason',
    'activeSubscriptionId',
    'spaceExpiresAt',
    'totalOrders',
  ]) {
    if (serialized.includes(`"${forbidden}"`)) {
      throw new Error(`Public designer payload leaked ${forbidden}`);
    }
  }
};
