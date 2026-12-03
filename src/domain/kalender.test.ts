import { describe, expect, it } from 'vitest';
import { datumBerlin, kalenderwoche, naechsterMontag, plusTage, uhrzeitBerlin, wochenbeginn, wochentag } from './kalender';

describe('kalender', () => {
  it('rechnet in Europe/Berlin', () => {
    // 23:30 UTC am 3. Dezember ist in Berlin schon der 4. Dezember
    const d = new Date('2026-12-03T23:30:00Z');
    expect(datumBerlin(d)).toBe('2026-12-04');
    expect(uhrzeitBerlin(d)).toBe('00:30');
    // Sommerzeit
    expect(uhrzeitBerlin(new Date('2027-07-01T19:00:00Z'))).toBe('21:00');
  });

  it('Wochen beginnen am Montag', () => {
    expect(wochentag('2026-12-03')).toBe(4);
    expect(wochentag('2026-12-06')).toBe(7);
    expect(wochenbeginn('2026-12-06')).toBe('2026-11-30');
    expect(naechsterMontag('2026-12-03')).toBe('2026-12-07');
    expect(naechsterMontag('2026-12-07')).toBe('2026-12-14');
  });

  it('Kalenderwochen nach deutscher Regel', () => {
    expect(kalenderwoche('2026-12-03')).toEqual({ jahr: 2026, kw: 49 });
    expect(kalenderwoche('2027-01-01')).toEqual({ jahr: 2026, kw: 53 });
    expect(kalenderwoche('2027-01-04')).toEqual({ jahr: 2027, kw: 1 });
    expect(kalenderwoche('2025-12-29')).toEqual({ jahr: 2026, kw: 1 });
  });

  it('plusTage über Monatsgrenzen', () => {
    expect(plusTage('2026-12-31', 1)).toBe('2027-01-01');
    expect(plusTage('2027-03-01', -1)).toBe('2027-02-28');
  });
});
