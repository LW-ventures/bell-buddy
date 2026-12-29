import { describe, expect, it } from 'vitest';

describe('stored data from before the tour', () => {
  it('starts without a tour and without tips', async () => {
    const data = new Map([['kettlebell-trainer', JSON.stringify({ state: { profile: null, sessions: [] }, version: 2 })]]);
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => data.set(k, v), removeItem: (k: string) => data.delete(k) } });
    const { useStore } = await import('../store/useStore');
    expect(useStore.getState().tour).toBeNull();
    expect(useStore.getState().tips).toEqual([]);
    useStore.getState().beginTour();
    expect(useStore.getState().tour).toBe('intro');
    expect(useStore.getState().tips).toHaveLength(6);
  });
});
