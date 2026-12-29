import { describe, expect, it } from 'vitest';
import { allowedTurn, isCutShort } from './viewport';

describe('isCutShort', () => {
  const phone = { installed: true, screen: 874, page: 812, safeTop: 62 };
  it('recognises a page that ends one status bar too early', () => expect(isCutShort(phone)).toBe(true));
  it('leaves a page over the whole screen alone', () => expect(isCutShort({ ...phone, page: 874 })).toBe(false));
  it('leaves a page below the status bar alone', () => expect(isCutShort({ ...phone, safeTop: 0 })).toBe(false));
  it('leaves the browser alone', () => expect(isCutShort({ ...phone, installed: false })).toBe(false));
});

describe('allowedTurn', () => {
  it('lets tablets turn, whichever way they are held', () => {
    expect(allowedTurn(800, 1280)).toBe('any');
    expect(allowedTurn(1280, 800)).toBe('any');
    expect(allowedTurn(600, 960)).toBe('any');
  });
  it('keeps phones upright, whichever way they are held', () => {
    expect(allowedTurn(412, 915)).toBe('portrait');
    expect(allowedTurn(915, 412)).toBe('portrait');
  });
});
