import { escapeIlikePattern, toIlikeContains } from './ilike.util';

describe('ilike.util', () => {
  it('escapes wildcard characters', () => {
    expect(escapeIlikePattern('100% off')).toBe('100\\% off');
    expect(escapeIlikePattern('a_b')).toBe('a\\_b');
  });

  it('builds a bounded contains pattern', () => {
    expect(toIlikeContains('lace')).toBe('%lace%');
    expect(toIlikeContains('100%')).toBe('%100\\%%');
  });
});
