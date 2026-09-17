import {
  generateVerificationToken,
  hashVerificationToken,
} from './verification-token.util';

describe('verification-token.util (Phase 2.2.7.7)', () => {
  it('generates high-entropy base64url tokens', () => {
    const first = generateVerificationToken();
    const second = generateVerificationToken();

    expect(first).not.toBe(second);
    expect(first.length).toBeGreaterThanOrEqual(40);
  });

  it('hashes tokens deterministically without storing raw values', () => {
    const rawToken = generateVerificationToken();
    const firstHash = hashVerificationToken(rawToken);
    const secondHash = hashVerificationToken(rawToken);

    expect(firstHash).toBe(secondHash);
    expect(firstHash).not.toBe(rawToken);
    expect(firstHash).toMatch(/^[a-f0-9]{64}$/);
  });
});
