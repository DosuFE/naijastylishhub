import { ConfigService } from '@nestjs/config';

import { CartSessionService } from './cart-session.service';

describe('CartSessionService', () => {
  const secret = 'a'.repeat(32);
  let service: CartSessionService;

  beforeEach(() => {
    service = new CartSessionService({
      getOrThrow: jest.fn((key: string) => {
        if (key === 'jwt.accessSecret') {
          return secret;
        }

        throw new Error(`Unexpected key ${key}`);
      }),
      get: jest.fn((key: string) =>
        key === 'app.environment' ? 'test' : undefined,
      ),
    } as unknown as ConfigService);
  });

  it('signs and verifies a session id', () => {
    const sessionId = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee';
    const signed = service.sign(sessionId);

    expect(service.readSessionId(signed)).toBe(sessionId);
  });

  it('rejects tampered signatures', () => {
    const sessionId = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee';
    expect(service.readSessionId(`${sessionId}.forged`)).toBeNull();
  });

  it('rejects malformed cookie values', () => {
    expect(service.readSessionId('not-a-valid-session')).toBeNull();
    expect(service.readSessionId('')).toBeNull();
  });

  it('issues a new session when none exists', () => {
    const session = service.issueSession(null);

    expect(session.isNew).toBe(true);
    expect(session.sessionId).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    );
  });

  it('reuses a valid existing session id', () => {
    const existing = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee';
    const session = service.issueSession(existing);

    expect(session).toEqual({
      sessionId: existing,
      isNew: false,
      rotated: false,
    });
  });

  it('rotates to a fresh session id', () => {
    const rotated = service.rotateSession();

    expect(rotated.rotated).toBe(true);
    expect(rotated.isNew).toBe(true);
  });
});
