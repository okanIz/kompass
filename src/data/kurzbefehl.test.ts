import { describe, expect, it } from 'vitest';
import { tokenErzeugen, tokenHash } from './kurzbefehl';

describe('Kurzbefehl-Token', () => {
  it('ist zufällig, 64 Zeichen lang und wird als SHA-256 gehasht', async () => {
    const a = tokenErzeugen();
    expect(a).toMatch(/^[0-9a-f]{64}$/);
    expect(tokenErzeugen()).not.toBe(a);
    expect(await tokenHash('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  });
});
