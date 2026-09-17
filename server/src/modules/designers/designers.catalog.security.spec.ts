import {
  DesignerVerificationLevel,
  DesignerStatus,
} from '../../common/enums/designer.enum';
import { Designer } from './entities/designer.entity';
import {
  assertDesignerPublicSafe,
  toDesignerPublicSummary,
} from './utils/to-designer-public.util';

describe('Designer catalog public payload safety (Phase 2.2.12.3)', () => {
  it('does not expose pending or suspended designers through the public mapper contract', () => {
    const hiddenDesigner = {
      id: '11111111-1111-1111-1111-111111111111',
      userId: '22222222-2222-2222-2222-222222222222',
      storeName: 'Hidden Store',
      slug: 'hidden-store',
      bio: null,
      logoUrl: null,
      bannerUrl: null,
      status: DesignerStatus.PENDING,
      verificationLevel: DesignerVerificationLevel.UNVERIFIED,
      city: null,
      state: null,
      contactPhone: '+2348031234567',
      whatsappNumber: null,
      instagramHandle: null,
      commissionRate: '10.00',
      totalEarnings: 0,
      pendingPayout: 0,
      ratingAverage: '0',
      ratingCount: 0,
      totalOrders: 0,
      productCount: 0,
      averageLeadTimeDays: 7,
      isAcceptingOrders: true,
      approvedAt: null,
      rejectionReason: 'Incomplete docs',
      activeSubscriptionId: null,
      spaceExpiresAt: null,
    } as unknown as Designer;

    const summary = toDesignerPublicSummary(hiddenDesigner);

    assertDesignerPublicSafe(summary);
    expect(JSON.stringify(summary)).not.toContain('userId');
    expect(JSON.stringify(summary)).not.toContain('contactPhone');
    expect(JSON.stringify(summary)).not.toContain('rejectionReason');
  });
});
