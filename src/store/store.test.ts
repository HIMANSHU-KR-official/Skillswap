import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getOpenSlots } from '../engine';

function createMemoryStorage(): Storage {
  const data = new Map<string, string>();
  return {
    get length() {
      return data.size;
    },
    clear() {
      data.clear();
    },
    getItem(key: string) {
      return data.has(key) ? data.get(key) ?? null : null;
    },
    key(index: number) {
      return Array.from(data.keys())[index] ?? null;
    },
    removeItem(key: string) {
      data.delete(key);
    },
    setItem(key: string, value: string) {
      data.set(key, String(value));
    },
  };
}

describe('useSkillSwapStore', () => {
  let storage: Storage;

  beforeEach(() => {
    vi.resetModules();
    storage = createMemoryStorage();
    vi.stubGlobal('localStorage', storage);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('persists state and currentMemberId under skillswap:v1 without persisting toasts (round-trip)', async () => {
    const mod1 = await import('./useSkillSwapStore');
    const store1 = mod1.useSkillSwapStore.getState();

    expect(store1.currentMemberId).toBe('aarav');

    // Find an open future slot on an offer by another mentor (not aarav)
    const now = Date.now();
    const targetOffer = store1.appState.offers.find(
      (o) => o.mentorId !== 'aarav' && getOpenSlots(o, now).length > 0 && o.cost <= 4,
    );
    expect(targetOffer).toBeDefined();
    if (!targetOffer) return;

    const openSlot = getOpenSlots(targetOffer, now)[0];
    const bookRes = store1.book(targetOffer.id, openSlot.id);
    expect(bookRes.ok).toBe(true);
    if (!bookRes.ok) return;

    // Verify success toast contains booking ID
    const latestState = mod1.useSkillSwapStore.getState();
    expect(latestState.toasts.some((t) => t.kind === 'success' && t.message.includes(bookRes.bookingId))).toBe(true);

    // Switch member and verify persisted JSON excludes toasts
    latestState.switchMember('diya');
    const raw = storage.getItem(mod1.STORAGE_KEY);
    expect(raw).not.toBeNull();
    if (!raw) return;
    const parsed = JSON.parse(raw) as { state: Record<string, unknown>; version: number };
    expect(parsed.version).toBe(1);
    expect(parsed.state.currentMemberId).toBe('diya');
    expect('toasts' in parsed.state).toBe(false);

    // Re-import store in fresh module context -> must hydrate persisted booking & member without reseeding
    vi.resetModules();
    const mod2 = await import('./useSkillSwapStore');
    const hydrated = mod2.useSkillSwapStore.getState();

    expect(hydrated.currentMemberId).toBe('diya');
    expect(hydrated.toasts).toEqual([]);
    expect(hydrated.appState.bookings.some((b) => b.id === bookRes.bookingId)).toBe(true);
  });

  it('falls back to fresh seed with Aarav on corrupted JSON or wrong-version storage', async () => {
    storage.setItem('skillswap:v1', '{broken-json!!!');

    const mod1 = await import('./useSkillSwapStore');
    const state1 = mod1.useSkillSwapStore.getState();
    expect(state1.currentMemberId).toBe('aarav');
    expect(state1.appState.members).toHaveLength(5);
    expect(state1.appState.offers.length).toBeGreaterThanOrEqual(14);

    // Wrong version fallback
    vi.resetModules();
    storage.setItem(
      'skillswap:v1',
      JSON.stringify({
        version: 99,
        state: {
          currentMemberId: 'zoya',
          appState: { ...state1.appState, version: 99 },
        },
      }),
    );

    const mod2 = await import('./useSkillSwapStore');
    const state2 = mod2.useSkillSwapStore.getState();
    expect(state2.currentMemberId).toBe('aarav');
    expect(state2.appState.version).toBe(1);
  });

  it('resetDemo regenerates seed, preserves selected member, and pushes a success toast', async () => {
    const mod = await import('./useSkillSwapStore');
    const store = mod.useSkillSwapStore.getState();

    store.switchMember('zoya');
    const now = Date.now();
    const offer = store.appState.offers.find(
      (o) => o.mentorId !== 'zoya' && getOpenSlots(o, now).length > 0 && o.cost <= 4,
    );
    expect(offer).toBeDefined();
    if (!offer) return;

    const slot = getOpenSlots(offer, now)[0];
    const booked = mod.useSkillSwapStore.getState().book(offer.id, slot.id);
    expect(booked.ok).toBe(true);
    if (!booked.ok) return;

    mod.useSkillSwapStore.getState().resetDemo();

    const afterReset = mod.useSkillSwapStore.getState();
    expect(afterReset.currentMemberId).toBe('zoya');
    expect(afterReset.appState.bookings.some((b) => b.id === booked.bookingId)).toBe(false);
    expect(afterReset.toasts[afterReset.toasts.length - 1]?.kind).toBe('success');
  });

  it('leaves appState and ledger unchanged on engine error and emits verbatim error toast', async () => {
    const mod = await import('./useSkillSwapStore');
    const store = mod.useSkillSwapStore.getState();

    // Zoya has 4 credits; booking a 5-credit offer must fail
    store.switchMember('zoya');
    const fiveCreditOffer = mod.useSkillSwapStore
      .getState()
      .appState.offers.find((o) => o.cost === 5 && o.mentorId !== 'zoya');
    expect(fiveCreditOffer).toBeDefined();
    if (!fiveCreditOffer) return;

    const openSlot = getOpenSlots(fiveCreditOffer, Date.now())[0];
    expect(openSlot).toBeDefined();

    const beforeAppState = structuredClone(mod.useSkillSwapStore.getState().appState);
    const beforeLedger = structuredClone(beforeAppState.ledger);

    const res = mod.useSkillSwapStore.getState().book(fiveCreditOffer.id, openSlot.id);
    expect(res).toEqual({
      ok: false,
      error: 'Not enough credits: you need 5, you have 4.',
    });

    const after = mod.useSkillSwapStore.getState();
    expect(after.appState).toEqual(beforeAppState);
    expect(after.appState.ledger).toEqual(beforeLedger);
    expect(after.toasts[after.toasts.length - 1]).toMatchObject({
      kind: 'error',
      message: 'Not enough credits: you need 5, you have 4.',
    });
  });

  it('selector helpers return accurate balance, newest-first ledger, newest-start learner sessions, and ascending mentor bookings', async () => {
    const mod = await import('./useSkillSwapStore');
    const { appState } = mod.useSkillSwapStore.getState();

    expect(mod.selectBalance(appState, 'zoya')).toBe(4);
    expect(mod.selectBalance(appState, 'aarav')).toBeGreaterThanOrEqual(6);

    const ledger = mod.selectLedger('aarav');
    for (let i = 0; i < ledger.length - 1; i++) {
      expect(ledger[i].createdAtMs).toBeGreaterThanOrEqual(ledger[i + 1].createdAtMs);
    }

    const mySessions = mod.selectMySessions('aarav');
    expect(mySessions.every((b) => b.learnerId === 'aarav')).toBe(true);
    for (let i = 0; i < mySessions.length - 1; i++) {
      expect(mySessions[i].startMs).toBeGreaterThanOrEqual(mySessions[i + 1].startMs);
    }

    const mentorBookings = mod.selectMentorBookings('aarav');
    expect(mentorBookings.every((b) => b.mentorId === 'aarav')).toBe(true);
    for (let i = 0; i < mentorBookings.length - 1; i++) {
      expect(mentorBookings[i].startMs).toBeLessThanOrEqual(mentorBookings[i + 1].startMs);
    }
  });
});
