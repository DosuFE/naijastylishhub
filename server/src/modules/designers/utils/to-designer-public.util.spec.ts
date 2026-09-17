import { DesignerVerificationLevel } from '../../../common/enums/designer.enum';
import { Designer } from '../entities/designer.entity';
import {
  assertDesignerPublicSafe,
  toDesignerPublicDetail,
  toDesignerPublicSummary,
} from './to-designer-public.util';

describe('to-designer-public.util', () => {
  const designer = {
    id: '11111111-1111-1111-1111-111111111111',
    userId: '22222222-2222-2222-2222-222222222222',
    storeName: 'Adeyemi Couture',
    slug: 'adeyemi-couture',
    bio: 'Ceremonial menswear',
    logoUrl: 'https://cdn.example.com/logo.webp',
    bannerUrl: null,
    status: 'approved',
    verificationLevel: DesignerVerificationLevel.BUSINESS_VERIFIED,
    city: 'Lekki',
    state: 'Lagos',
    contactPhone: '+2348031234567',
    whatsappNumber: '+2348031234567',
    instagramHandle: 'adeyemi.couture',
    commissionRate: '12.50',
    totalEarnings: 500000,
    pendingPayout: 12000,
    ratingAverage: '4.90',
    ratingCount: 412,
    totalOrders: 88,
    productCount: 24,
    averageLeadTimeDays: 14,
    isAcceptingOrders: true,
    approvedAt: new Date('2025-01-01T00:00:00.000Z'),
    rejectionReason: null,
    activeSubscriptionId: '33333333-3333-3333-3333-333333333333',
    spaceExpiresAt: new Date('2026-12-31T00:00:00.000Z'),
  } as unknown as Designer;

  it('maps public summary fields', () => {
    const summary = toDesignerPublicSummary(designer);

    expect(summary.storeName).toBe('Adeyemi Couture');
    expect(summary.state).toBe('Lagos');
    assertDesignerPublicSafe(summary);
  });

  it('maps detail without private payout or ownership fields', () => {
    const detail = toDesignerPublicDetail(designer);

    expect(detail.approvedAt).toEqual(designer.approvedAt);
    expect(JSON.stringify(detail)).not.toContain('userId');
    expect(JSON.stringify(detail)).not.toContain('commissionRate');
    assertDesignerPublicSafe(detail);
  });
});
