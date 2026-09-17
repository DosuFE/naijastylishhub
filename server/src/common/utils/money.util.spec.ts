import { fromKobo, toKobo } from './money.util';

describe('money.util', () => {
  it('converts naira to kobo as an integer', () => {
    expect(toKobo(15000)).toBe(1_500_000);
    expect(toKobo(2500.5)).toBe(250_050);
  });

  it('converts kobo back to naira safely', () => {
    expect(fromKobo(1_500_000)).toBe(15000);
    expect(fromKobo(250_050)).toBe(2500.5);
  });
});
