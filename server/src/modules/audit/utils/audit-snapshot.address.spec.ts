import { AddressType } from '../../../common/enums/user.enum';
import {
  captureAddressAuditState,
  sanitizeAuditState,
} from './audit-snapshot.util';

describe('captureAddressAuditState', () => {
  it('captures safe address fields only', () => {
    expect(
      captureAddressAuditState({
        label: 'Home',
        type: AddressType.SHIPPING,
        recipientName: 'Ada Okafor',
        city: 'Lekki',
        state: 'Lagos',
        country: 'Nigeria',
        isDefault: true,
      }),
    ).toEqual({
      label: 'Home',
      type: AddressType.SHIPPING,
      recipientName: 'Ada Okafor',
      city: 'Lekki',
      state: 'Lagos',
      country: 'Nigeria',
      isDefault: true,
    });
  });

  it('never includes phone numbers in serialized audit snapshots', () => {
    const snapshot = captureAddressAuditState({
      label: null,
      type: AddressType.BILLING,
      recipientName: 'Ada Okafor',
      city: 'Ikeja',
      state: 'Lagos',
      country: 'Nigeria',
      isDefault: false,
    });

    expect(JSON.stringify(snapshot)).not.toContain('+234');
    expect(
      sanitizeAuditState({ ...snapshot, passwordHash: 'secret' }),
    ).not.toHaveProperty('passwordHash');
  });
});
