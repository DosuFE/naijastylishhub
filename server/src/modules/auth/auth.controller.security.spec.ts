import { AuthController } from './auth.controller';

describe('AuthController — security throttling (Phase 2.2.7.9)', () => {
  const readThrottle = (methodName: keyof AuthController) => {
    const handler = AuthController.prototype[methodName] as (
      ...args: unknown[]
    ) => unknown;

    return {
      limit: Reflect.getMetadata('THROTTLER:LIMITdefault', handler),
      ttl: Reflect.getMetadata('THROTTLER:TTLdefault', handler),
    };
  };

  it('applies route-specific throttling to sensitive auth endpoints', () => {
    expect(readThrottle('register')).toEqual({ limit: 5, ttl: 60_000 });
    expect(readThrottle('login')).toEqual({ limit: 10, ttl: 60_000 });
    expect(readThrottle('refresh')).toEqual({ limit: 30, ttl: 60_000 });
    expect(readThrottle('forgotPassword')).toEqual({
      limit: 3,
      ttl: 3_600_000,
    });
    expect(readThrottle('resetPassword')).toEqual({ limit: 10, ttl: 60_000 });
    expect(readThrottle('changePassword')).toEqual({ limit: 5, ttl: 60_000 });
    expect(readThrottle('verifyEmail')).toEqual({ limit: 10, ttl: 60_000 });
    expect(readThrottle('resendVerificationEmail')).toEqual({
      limit: 3,
      ttl: 3_600_000,
    });
    expect(readThrottle('sendPhoneVerificationOtp')).toEqual({
      limit: 3,
      ttl: 3_600_000,
    });
    expect(readThrottle('confirmPhoneVerificationOtp')).toEqual({
      limit: 10,
      ttl: 60_000,
    });
    expect(readThrottle('resendPhoneVerificationOtp')).toEqual({
      limit: 3,
      ttl: 3_600_000,
    });
    expect(readThrottle('googleLogin')).toEqual({ limit: 20, ttl: 60_000 });
    expect(readThrottle('googleCallback')).toEqual({ limit: 30, ttl: 60_000 });
    expect(readThrottle('facebookLogin')).toEqual({ limit: 20, ttl: 60_000 });
    expect(readThrottle('facebookCallback')).toEqual({
      limit: 30,
      ttl: 60_000,
    });
  });
});
