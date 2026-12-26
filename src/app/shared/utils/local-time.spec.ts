import { formatSessionLocal, parseUtcDate, toDatetimeLocalValue } from './local-time';

describe('local-time', () => {
  it('parseUtcDate treats missing Z as UTC', () => {
    const withZ = parseUtcDate('2026-12-26T12:50:00Z').getTime();
    const withoutZ = parseUtcDate('2026-12-26T12:50:00').getTime();
    expect(withoutZ).toBe(withZ);
  });

  it('formatSessionLocal formats missing-Z the same as explicit UTC', () => {
    expect(formatSessionLocal('2026-12-26T12:50:00', 30)).toBe(
      formatSessionLocal('2026-12-26T12:50:00Z', 30)
    );
  });

  it('toDatetimeLocalValue matches local components of the UTC instant', () => {
    const value = toDatetimeLocalValue('2026-12-26T12:50:00');
    const expected = toDatetimeLocalValue('2026-12-26T12:50:00Z');
    expect(value).toBe(expected);
    expect(value).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
  });
});
