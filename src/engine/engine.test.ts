import { describe, expect, it } from 'vitest';
import {
  bookSlot,
  cancelBooking,
  checkIntegrity,
  completeSession,
  createOffer,
  filterAndSortOffers,
  getAverageRating,
  getBalance,
  getOpenSlots,
  HOUR_MS,
  MINUTE_MS,
  previewRefund,
  rateSession,
  START_CREDITS,
  type AppState,
  type Booking,
  type Category,
  type CreditCost,
  type DurationMin,
  type LedgerEntry,
  type Level,
  type Member,
  type Offer,
} from './index';
import { createSeed, DEFAULT_MEMBER_ID } from '../seed/seed';

const NOW = 1_765_800_000_000;

interface BuildStateOptions {
  members?: Array<Partial<Member> & { id: string }>;
  offers?: Array<{
    id: string;
    mentorId: string;
    title?: string;
    category?: Category;
    level?: Level;
    durationMin?: DurationMin;
    cost?: CreditCost;
    seedRatingSum?: number;
    seedRatingCount?: number;
    slots: Array<{ id: string; startMs: number; bookingId?: string | null }>;
  }>;
  bookings?: Booking[];
  ledger?: LedgerEntry[];
}

function buildState(opts: BuildStateOptions = {}): AppState {
  const members: Member[] = (
    opts.members ?? [{ id: 'm1', name: 'Alice' }, { id: 'm2', name: 'Bob' }]
  ).map((m, i) => ({
    id: m.id,
    name: m.name ?? m.id.toUpperCase(),
    avatarHue: m.avatarHue ?? (i * 60) % 360,
  }));

  const offers: Offer[] = (opts.offers ?? []).map((o) => ({
    id: o.id,
    mentorId: o.mentorId,
    title: o.title ?? `Offer ${o.id}`,
    category: o.category ?? 'Coding',
    level: o.level ?? 'Beginner',
    durationMin: o.durationMin ?? 60,
    cost: o.cost ?? 2,
    seedRatingSum: o.seedRatingSum ?? 0,
    seedRatingCount: o.seedRatingCount ?? 0,
    slots: o.slots.map((s) => ({
      id: s.id,
      startMs: s.startMs,
      bookingId: s.bookingId ?? null,
    })),
  }));

  return {
    members,
    offers,
    bookings: opts.bookings ?? [],
    ledger: opts.ledger ?? [],
    seededAtMs: NOW,
    version: 1,
  };
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe('SkillSwap Engine', () => {
  it('1. books a 3-credit session with 10 credits: balance 7, booking ledger -3, slot.bookingId set, valid SS-XXXXXX ID', () => {
    const state = buildState({
      offers: [
        {
          id: 'o1',
          mentorId: 'm2',
          cost: 3,
          slots: [{ id: 's1', startMs: NOW + 4 * HOUR_MS }],
        },
      ],
    });

    const res = bookSlot(state, { learnerId: 'm1', offerId: 'o1', slotId: 's1' }, NOW, mulberry32(42));
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(res.bookingId).toMatch(/^SS-[A-Z0-9]{6}$/);
    expect(getBalance(res.state, 'm1')).toBe(7);
    expect(getBalance(res.state, 'm2')).toBe(10);

    const bookingEntries = res.state.ledger.filter((e) => e.type === 'booking');
    expect(bookingEntries).toHaveLength(1);
    expect(bookingEntries[0].amount).toBe(-3);
    expect(bookingEntries[0].memberId).toBe('m1');
    expect(bookingEntries[0].bookingId).toBe(res.bookingId);

    const updatedSlot = res.state.offers[0].slots[0];
    expect(updatedSlot.bookingId).toBe(res.bookingId);
  });

  it('2. blocks booking a 5-credit session with 4 credits using exact message', () => {
    const state = buildState({
      offers: [
        {
          id: 'o1',
          mentorId: 'm2',
          cost: 5,
          slots: [{ id: 's1', startMs: NOW + 4 * HOUR_MS }],
        },
      ],
      ledger: [
        {
          id: 'led-1',
          memberId: 'm1',
          type: 'booking',
          amount: -6,
          bookingId: 'SS-OLD001',
          createdAtMs: NOW - HOUR_MS,
          note: 'Prior spend',
        },
      ],
    });

    expect(getBalance(state, 'm1')).toBe(4);
    const res = bookSlot(state, { learnerId: 'm1', offerId: 'o1', slotId: 's1' }, NOW);
    expect(res).toEqual({
      ok: false,
      error: 'Not enough credits: you need 5, you have 4.',
    });
  });

  it('3. blocks booking your own offer', () => {
    const state = buildState({
      offers: [
        {
          id: 'o1',
          mentorId: 'm1',
          slots: [{ id: 's1', startMs: NOW + 3 * HOUR_MS }],
        },
      ],
    });

    const res = bookSlot(state, { learnerId: 'm1', offerId: 'o1', slotId: 's1' }, NOW);
    expect(res).toEqual({ ok: false, error: "You can't book your own offer." });
  });

  it('4. blocks booking a slot already taken by another member', () => {
    const state = buildState({
      members: [{ id: 'm1' }, { id: 'm2' }, { id: 'm3' }],
      offers: [
        {
          id: 'o1',
          mentorId: 'm2',
          slots: [{ id: 's1', startMs: NOW + 3 * HOUR_MS, bookingId: 'SS-TAKEN1' }],
        },
      ],
    });

    const res = bookSlot(state, { learnerId: 'm1', offerId: 'o1', slotId: 's1' }, NOW);
    expect(res).toEqual({ ok: false, error: 'This slot is already taken.' });
  });

  it('5. blocks holding more than 3 Booked bookings, while Cancelled and Completed do not count toward the limit', () => {
    const state = buildState({
      offers: [
        {
          id: 'o1',
          mentorId: 'm2',
          cost: 1,
          slots: [
            { id: 's1', startMs: NOW + 2 * HOUR_MS },
            { id: 's2', startMs: NOW + 4 * HOUR_MS },
            { id: 's3', startMs: NOW + 6 * HOUR_MS },
            { id: 's4', startMs: NOW + 8 * HOUR_MS },
            { id: 's5', startMs: NOW + 10 * HOUR_MS },
          ],
        },
      ],
      bookings: [
        {
          id: 'SS-DONE01',
          offerId: 'o1',
          slotId: 'sx1',
          learnerId: 'm1',
          mentorId: 'm2',
          startMs: NOW - 4 * HOUR_MS,
          endMs: NOW - 3 * HOUR_MS,
          cost: 1,
          status: 'Completed',
          createdAtMs: NOW - 5 * HOUR_MS,
          completedAtMs: NOW - 3 * HOUR_MS,
        },
        {
          id: 'SS-CANC01',
          offerId: 'o1',
          slotId: 'sx2',
          learnerId: 'm1',
          mentorId: 'm2',
          startMs: NOW + 12 * HOUR_MS,
          endMs: NOW + 13 * HOUR_MS,
          cost: 1,
          status: 'Cancelled',
          createdAtMs: NOW - 5 * HOUR_MS,
          cancelledAtMs: NOW - HOUR_MS,
          refund: 1,
        },
      ],
    });

    const r1 = bookSlot(state, { learnerId: 'm1', offerId: 'o1', slotId: 's1' }, NOW);
    expect(r1.ok).toBe(true);
    if (!r1.ok) return;
    const r2 = bookSlot(r1.state, { learnerId: 'm1', offerId: 'o1', slotId: 's2' }, NOW);
    expect(r2.ok).toBe(true);
    if (!r2.ok) return;
    const r3 = bookSlot(r2.state, { learnerId: 'm1', offerId: 'o1', slotId: 's3' }, NOW);
    expect(r3.ok).toBe(true);
    if (!r3.ok) return;

    const r4 = bookSlot(r3.state, { learnerId: 'm1', offerId: 'o1', slotId: 's4' }, NOW);
    expect(r4).toEqual({
      ok: false,
      error: 'Booking limit reached: you can hold 3 active bookings.',
    });
  });

  it('6. blocks partial, containing, and identical-start overlaps while allowing back-to-back slots', () => {
    const baseStart = NOW + 10 * HOUR_MS;
    const state = buildState({
      members: [{ id: 'm1' }, { id: 'm2' }, { id: 'm3' }],
      offers: [
        {
          id: 'o1',
          mentorId: 'm2',
          durationMin: 60,
          cost: 1,
          slots: [
            { id: 's-base', startMs: baseStart },
            { id: 's-back-to-back', startMs: baseStart + 60 * MINUTE_MS },
          ],
        },
        {
          id: 'o2',
          mentorId: 'm3',
          durationMin: 60,
          cost: 1,
          slots: [
            { id: 's-partial', startMs: baseStart + 30 * MINUTE_MS },
            { id: 's-identical', startMs: baseStart },
          ],
        },
        {
          id: 'o3',
          mentorId: 'm3',
          durationMin: 60,
          cost: 1,
          slots: [{ id: 's-containing', startMs: baseStart - 15 * MINUTE_MS }],
        },
      ],
    });

    // Make o1's base slot 30 min? Test containing by having a 30-min booking inside a 60-min slot:
    const stateForContain: AppState = {
      ...state,
      offers: state.offers.map((o) =>
        o.id === 'o1' ? { ...o, durationMin: 30 } : o,
      ),
    };

    const booked = bookSlot(
      stateForContain,
      { learnerId: 'm1', offerId: 'o1', slotId: 's-base' },
      NOW,
    );
    expect(booked.ok).toBe(true);
    if (!booked.ok) return;

    // Booked [baseStart, baseStart + 30m)
    // Partial overlap: [baseStart + 15m, ...) -> test o2 partial at +30m wouldn't overlap 30m, so adjust partial
    const partialRes = bookSlot(
      booked.state,
      { learnerId: 'm1', offerId: 'o3', slotId: 's-containing' }, // [baseStart - 15m, baseStart + 45m) contains [baseStart, baseStart + 30m)
      NOW,
    );
    expect(partialRes).toEqual({
      ok: false,
      error: "This time overlaps with another session you've booked.",
    });

    const identicalRes = bookSlot(
      booked.state,
      { learnerId: 'm1', offerId: 'o2', slotId: 's-identical' },
      NOW,
    );
    expect(identicalRes).toEqual({
      ok: false,
      error: "This time overlaps with another session you've booked.",
    });

    // Partial tail overlap: book [baseStart + 60m, baseStart + 120m) then try [baseStart + 30m, baseStart + 90m)
    const state60 = buildState({
      members: [{ id: 'm1' }, { id: 'm2' }, { id: 'm3' }],
      offers: [
        {
          id: 'o1',
          mentorId: 'm2',
          durationMin: 60,
          cost: 1,
          slots: [
            { id: 's1', startMs: baseStart },
            { id: 's-b2b', startMs: baseStart + 60 * MINUTE_MS },
          ],
        },
        {
          id: 'o2',
          mentorId: 'm3',
          durationMin: 60,
          cost: 1,
          slots: [{ id: 's-part', startMs: baseStart + 30 * MINUTE_MS }],
        },
      ],
    });
    const rBase = bookSlot(state60, { learnerId: 'm1', offerId: 'o1', slotId: 's1' }, NOW);
    expect(rBase.ok).toBe(true);
    if (!rBase.ok) return;

    const rPartial = bookSlot(rBase.state, { learnerId: 'm1', offerId: 'o2', slotId: 's-part' }, NOW);
    expect(rPartial).toEqual({
      ok: false,
      error: "This time overlaps with another session you've booked.",
    });

    // Back-to-back (end === next start) is allowed
    const rB2B = bookSlot(rBase.state, { learnerId: 'm1', offerId: 'o1', slotId: 's-b2b' }, NOW);
    expect(rB2B.ok).toBe(true);
  });

  it('7. blocks booking a past or present slot (startMs <= now)', () => {
    const state = buildState({
      offers: [
        {
          id: 'o1',
          mentorId: 'm2',
          slots: [
            { id: 's-past', startMs: NOW - MINUTE_MS },
            { id: 's-now', startMs: NOW },
          ],
        },
      ],
    });

    expect(bookSlot(state, { learnerId: 'm1', offerId: 'o1', slotId: 's-past' }, NOW)).toEqual({
      ok: false,
      error: 'This slot is in the past.',
    });
    expect(bookSlot(state, { learnerId: 'm1', offerId: 'o1', slotId: 's-now' }, NOW)).toEqual({
      ok: false,
      error: 'This slot is in the past.',
    });
  });

  it('8. enforces strict check order and returns the FIRST failing rule message', () => {
    const slotTime = NOW - HOUR_MS; // past
    const state = buildState({
      offers: [
        {
          id: 'o-self',
          mentorId: 'm1',
          cost: 5,
          slots: [{ id: 's-all', startMs: slotTime, bookingId: 'SS-TAKEN1' }],
        },
        {
          id: 'o-other',
          mentorId: 'm2',
          cost: 5,
          slots: [
            { id: 's-past-taken', startMs: slotTime, bookingId: 'SS-TAKEN2' },
            { id: 's-taken-future', startMs: NOW + 3 * HOUR_MS, bookingId: 'SS-TAKEN3' },
            { id: 's-overlap', startMs: NOW + 3 * HOUR_MS },
          ],
        },
      ],
      bookings: [
        {
          id: 'SS-ACT001',
          offerId: 'o-other',
          slotId: 'sx1',
          learnerId: 'm1',
          mentorId: 'm2',
          startMs: NOW + 3 * HOUR_MS,
          endMs: NOW + 4 * HOUR_MS,
          cost: 2,
          status: 'Booked',
          createdAtMs: NOW - HOUR_MS,
        },
        {
          id: 'SS-ACT002',
          offerId: 'o-other',
          slotId: 'sx2',
          learnerId: 'm1',
          mentorId: 'm2',
          startMs: NOW + 5 * HOUR_MS,
          endMs: NOW + 6 * HOUR_MS,
          cost: 2,
          status: 'Booked',
          createdAtMs: NOW - HOUR_MS,
        },
        {
          id: 'SS-ACT003',
          offerId: 'o-other',
          slotId: 'sx3',
          learnerId: 'm1',
          mentorId: 'm2',
          startMs: NOW + 7 * HOUR_MS,
          endMs: NOW + 8 * HOUR_MS,
          cost: 2,
          status: 'Booked',
          createdAtMs: NOW - HOUR_MS,
        },
      ],
      ledger: [
        {
          id: 'l1',
          memberId: 'm1',
          type: 'booking',
          amount: -6,
          bookingId: 'SS-ACT001',
          createdAtMs: NOW - HOUR_MS,
          note: 'spent',
        },
      ],
    });

    // 1 before 2..7
    expect(bookSlot(state, { learnerId: 'm1', offerId: 'missing', slotId: 's-all' }, NOW)).toEqual({
      ok: false,
      error: 'This slot no longer exists.',
    });
    // 2 before 3..7
    expect(bookSlot(state, { learnerId: 'm1', offerId: 'o-self', slotId: 's-all' }, NOW)).toEqual({
      ok: false,
      error: "You can't book your own offer.",
    });
    // 3 before 4..7
    expect(
      bookSlot(state, { learnerId: 'm1', offerId: 'o-other', slotId: 's-past-taken' }, NOW),
    ).toEqual({
      ok: false,
      error: 'This slot is in the past.',
    });
    // 4 before 5..7
    expect(
      bookSlot(state, { learnerId: 'm1', offerId: 'o-other', slotId: 's-taken-future' }, NOW),
    ).toEqual({
      ok: false,
      error: 'This slot is already taken.',
    });
    // 5 before 6..7
    expect(
      bookSlot(state, { learnerId: 'm1', offerId: 'o-other', slotId: 's-overlap' }, NOW),
    ).toEqual({
      ok: false,
      error: 'Booking limit reached: you can hold 3 active bookings.',
    });

    // Drop to 2 active bookings -> 6 before 7
    const twoActiveState: AppState = {
      ...state,
      bookings: state.bookings.slice(0, 2),
    };
    expect(
      bookSlot(twoActiveState, { learnerId: 'm1', offerId: 'o-other', slotId: 's-overlap' }, NOW),
    ).toEqual({
      ok: false,
      error: "This time overlaps with another session you've booked.",
    });
  });

  it('9. cancels 5 hours before start (cost 3): full refund 3, frees slot, and allows rebooking by another member', () => {
    const state = buildState({
      members: [{ id: 'm1' }, { id: 'm2' }, { id: 'm3' }],
      offers: [
        {
          id: 'o1',
          mentorId: 'm2',
          cost: 3,
          slots: [{ id: 's1', startMs: NOW + 5 * HOUR_MS }],
        },
      ],
    });

    const booked = bookSlot(state, { learnerId: 'm1', offerId: 'o1', slotId: 's1' }, NOW);
    expect(booked.ok).toBe(true);
    if (!booked.ok) return;

    const cancelled = cancelBooking(
      booked.state,
      { learnerId: 'm1', bookingId: booked.bookingId },
      NOW,
    );
    expect(cancelled.ok).toBe(true);
    if (!cancelled.ok) return;

    expect(cancelled.refund).toBe(3);
    expect(cancelled.fee).toBe(0);
    expect(getBalance(cancelled.state, 'm1')).toBe(10);
    expect(getBalance(cancelled.state, 'm2')).toBe(10);
    expect(cancelled.state.offers[0].slots[0].bookingId).toBeNull();

    const rebooked = bookSlot(
      cancelled.state,
      { learnerId: 'm3', offerId: 'o1', slotId: 's1' },
      NOW,
    );
    expect(rebooked.ok).toBe(true);
  });

  it('10. enforces exact refund boundaries including 0-refund ledger entry and started sessions', () => {
    const makeBookedState = (cost: CreditCost, startOffsetMs: number): { state: AppState; bookingId: string } => {
      const base = buildState({
        offers: [
          {
            id: 'o1',
            mentorId: 'm2',
            cost,
            slots: [{ id: 's1', startMs: NOW + startOffsetMs }],
          },
        ],
      });
      const booked = bookSlot(base, { learnerId: 'm1', offerId: 'o1', slotId: 's1' }, NOW - 24 * HOUR_MS);
      if (!booked.ok) throw new Error(booked.error);
      return { state: booked.state, bookingId: booked.bookingId };
    };

    // Exactly 2:00:00 before start -> full refund
    const exact2h = makeBookedState(3, 2 * HOUR_MS);
    expect(previewRefund(exact2h.state.bookings[0], NOW)).toBe(3);
    const resExact = cancelBooking(exact2h.state, { learnerId: 'm1', bookingId: exact2h.bookingId }, NOW);
    expect(resExact.ok && resExact.refund).toBe(3);

    // 1h59m59s before start (cost 3) -> floor(1.5) = 1
    const under2h = makeBookedState(3, 2 * HOUR_MS - 1000);
    expect(previewRefund(under2h.state.bookings[0], NOW)).toBe(1);
    const resUnder = cancelBooking(under2h.state, { learnerId: 'm1', bookingId: under2h.bookingId }, NOW);
    expect(resUnder.ok && resUnder.refund).toBe(1);
    if (resUnder.ok) {
      expect(getBalance(resUnder.state, 'm2')).toBe(10); // mentor never gets fee
      expect(resUnder.fee).toBe(2);
    }

    // Cost 1 under 2h -> refund 0, and a 0-amount refund ledger entry exists
    const cost1 = makeBookedState(1, 30 * MINUTE_MS);
    const resCost1 = cancelBooking(cost1.state, { learnerId: 'm1', bookingId: cost1.bookingId }, NOW);
    expect(resCost1.ok).toBe(true);
    if (resCost1.ok) {
      expect(resCost1.refund).toBe(0);
      const refundEntry = resCost1.state.ledger.find((e) => e.type === 'refund');
      expect(refundEntry).toBeDefined();
      expect(refundEntry?.amount).toBe(0);
    }

    // Cost 5 under 2h -> floor(2.5) = 2
    const cost5 = makeBookedState(5, HOUR_MS);
    const resCost5 = cancelBooking(cost5.state, { learnerId: 'm1', bookingId: cost5.bookingId }, NOW);
    expect(resCost5.ok && resCost5.refund).toBe(2);

    // Already-started Booked session -> 50% rule
    const started = makeBookedState(4, -10 * MINUTE_MS);
    const resStarted = cancelBooking(started.state, { learnerId: 'm1', bookingId: started.bookingId }, NOW);
    expect(resStarted.ok && resStarted.refund).toBe(2);
  });

  it('11. blocks cancelling Completed, Cancelled, or another member’s booking', () => {
    const state = buildState({
      members: [{ id: 'm1' }, { id: 'm2' }, { id: 'm3' }],
      offers: [
        {
          id: 'o1',
          mentorId: 'm2',
          slots: [
            { id: 's1', startMs: NOW + 3 * HOUR_MS, bookingId: 'SS-B00001' },
            { id: 's2', startMs: NOW - 3 * HOUR_MS, bookingId: 'SS-C00001' },
            { id: 's3', startMs: NOW + 5 * HOUR_MS },
          ],
        },
      ],
      bookings: [
        {
          id: 'SS-B00001',
          offerId: 'o1',
          slotId: 's1',
          learnerId: 'm1',
          mentorId: 'm2',
          startMs: NOW + 3 * HOUR_MS,
          endMs: NOW + 4 * HOUR_MS,
          cost: 2,
          status: 'Booked',
          createdAtMs: NOW - HOUR_MS,
        },
        {
          id: 'SS-C00001',
          offerId: 'o1',
          slotId: 's2',
          learnerId: 'm1',
          mentorId: 'm2',
          startMs: NOW - 3 * HOUR_MS,
          endMs: NOW - 2 * HOUR_MS,
          cost: 2,
          status: 'Completed',
          createdAtMs: NOW - 5 * HOUR_MS,
          completedAtMs: NOW - 2 * HOUR_MS,
        },
        {
          id: 'SS-X00001',
          offerId: 'o1',
          slotId: 's3',
          learnerId: 'm1',
          mentorId: 'm2',
          startMs: NOW + 5 * HOUR_MS,
          endMs: NOW + 6 * HOUR_MS,
          cost: 2,
          status: 'Cancelled',
          createdAtMs: NOW - 5 * HOUR_MS,
          cancelledAtMs: NOW - HOUR_MS,
          refund: 2,
        },
      ],
    });

    expect(cancelBooking(state, { learnerId: 'm1', bookingId: 'SS-UNKNOWN' }, NOW)).toEqual({
      ok: false,
      error: 'Booking not found.',
    });
    expect(cancelBooking(state, { learnerId: 'm3', bookingId: 'SS-B00001' }, NOW).ok).toBe(false);
    expect(cancelBooking(state, { learnerId: 'm1', bookingId: 'SS-C00001' }, NOW)).toEqual({
      ok: false,
      error: 'Only booked sessions can be cancelled.',
    });
    expect(cancelBooking(state, { learnerId: 'm1', bookingId: 'SS-X00001' }, NOW)).toEqual({
      ok: false,
      error: 'Only booked sessions can be cancelled.',
    });
  });

  it('12. enforces completion rules: only mentor, only Booked, only after start, credits arrive at completion only', () => {
    const startMs = NOW + 2 * HOUR_MS;
    const base = buildState({
      members: [{ id: 'm1' }, { id: 'm2' }, { id: 'm3' }],
      offers: [
        {
          id: 'o1',
          mentorId: 'm2',
          cost: 4,
          slots: [
            { id: 's1', startMs },
            { id: 's2', startMs: NOW + 5 * HOUR_MS },
          ],
        },
      ],
    });

    const booked = bookSlot(base, { learnerId: 'm1', offerId: 'o1', slotId: 's1' }, NOW);
    expect(booked.ok).toBe(true);
    if (!booked.ok) return;

    // At booking time, mentor balance is unchanged
    expect(getBalance(booked.state, 'm2')).toBe(10);

    // Before start: blocked
    expect(
      completeSession(booked.state, { mentorId: 'm2', bookingId: booked.bookingId }, NOW),
    ).toEqual({
      ok: false,
      error: 'You can complete a session only after it has started.',
    });

    // Non-mentor cannot complete
    expect(
      completeSession(booked.state, { mentorId: 'm3', bookingId: booked.bookingId }, startMs).ok,
    ).toBe(false);

    // Unknown booking
    expect(completeSession(booked.state, { mentorId: 'm2', bookingId: 'SS-NONE00' }, startMs)).toEqual({
      ok: false,
      error: 'Booking not found.',
    });

    // After start: mentor earns +cost
    const completed = completeSession(
      booked.state,
      { mentorId: 'm2', bookingId: booked.bookingId },
      startMs,
    );
    expect(completed.ok).toBe(true);
    if (!completed.ok) return;

    expect(getBalance(completed.state, 'm2')).toBe(14);
    const earnings = completed.state.ledger.filter((e) => e.type === 'earning');
    expect(earnings).toHaveLength(1);
    expect(earnings[0].amount).toBe(4);
    expect(earnings[0].memberId).toBe('m2');

    // Completing twice: blocked
    expect(
      completeSession(completed.state, { mentorId: 'm2', bookingId: booked.bookingId }, startMs + MINUTE_MS),
    ).toEqual({
      ok: false,
      error: 'Already completed.',
    });

    // Completing a Cancelled booking: blocked
    const booked2 = bookSlot(completed.state, { learnerId: 'm1', offerId: 'o1', slotId: 's2' }, NOW);
    expect(booked2.ok).toBe(true);
    if (!booked2.ok) return;
    const cancelled2 = cancelBooking(
      booked2.state,
      { learnerId: 'm1', bookingId: booked2.bookingId },
      NOW,
    );
    expect(cancelled2.ok).toBe(true);
    if (!cancelled2.ok) return;

    expect(
      completeSession(
        cancelled2.state,
        { mentorId: 'm2', bookingId: booked2.bookingId },
        NOW + 6 * HOUR_MS,
      ),
    ).toEqual({
      ok: false,
      error: "A cancelled session can't be completed.",
    });
  });

  it('13. enforces rating rules and computes derived average rating with seed ratings and null when unrated', () => {
    const state = buildState({
      members: [{ id: 'm1' }, { id: 'm2' }, { id: 'm3' }],
      offers: [
        {
          id: 'o-seeded',
          mentorId: 'm2',
          seedRatingSum: 13,
          seedRatingCount: 3,
          slots: [{ id: 's1', startMs: NOW - 2 * HOUR_MS, bookingId: 'SS-COMP01' }],
        },
        {
          id: 'o-unrated',
          mentorId: 'm2',
          seedRatingSum: 0,
          seedRatingCount: 0,
          slots: [{ id: 's2', startMs: NOW + 3 * HOUR_MS, bookingId: 'SS-BOOK01' }],
        },
      ],
      bookings: [
        {
          id: 'SS-COMP01',
          offerId: 'o-seeded',
          slotId: 's1',
          learnerId: 'm1',
          mentorId: 'm2',
          startMs: NOW - 2 * HOUR_MS,
          endMs: NOW - HOUR_MS,
          cost: 2,
          status: 'Completed',
          createdAtMs: NOW - 4 * HOUR_MS,
          completedAtMs: NOW - HOUR_MS,
        },
        {
          id: 'SS-BOOK01',
          offerId: 'o-unrated',
          slotId: 's2',
          learnerId: 'm1',
          mentorId: 'm2',
          startMs: NOW + 3 * HOUR_MS,
          endMs: NOW + 4 * HOUR_MS,
          cost: 2,
          status: 'Booked',
          createdAtMs: NOW - HOUR_MS,
        },
      ],
    });

    expect(getAverageRating(state, 'o-unrated')).toBeNull();
    expect(getAverageRating(state, 'o-seeded')).toBe(4.3);

    expect(rateSession(state, { learnerId: 'm1', bookingId: 'SS-MISSING', value: 5 }, NOW)).toEqual({
      ok: false,
      error: 'Booking not found.',
    });
    expect(rateSession(state, { learnerId: 'm3', bookingId: 'SS-COMP01', value: 5 }, NOW).ok).toBe(
      false,
    );
    expect(rateSession(state, { learnerId: 'm1', bookingId: 'SS-BOOK01', value: 5 }, NOW).ok).toBe(
      false,
    );
    expect(rateSession(state, { learnerId: 'm1', bookingId: 'SS-COMP01', value: 0 }, NOW).ok).toBe(
      false,
    );
    expect(rateSession(state, { learnerId: 'm1', bookingId: 'SS-COMP01', value: 6 }, NOW).ok).toBe(
      false,
    );
    expect(rateSession(state, { learnerId: 'm1', bookingId: 'SS-COMP01', value: 3.5 }, NOW).ok).toBe(
      false,
    );

    const rated = rateSession(state, { learnerId: 'm1', bookingId: 'SS-COMP01', value: 5 }, NOW);
    expect(rated.ok).toBe(true);
    if (!rated.ok) return;

    // (13 + 5) / (3 + 1) = 4.5
    expect(getAverageRating(rated.state, 'o-seeded')).toBe(4.5);

    // Second attempt blocked
    expect(
      rateSession(rated.state, { learnerId: 'm1', bookingId: 'SS-COMP01', value: 4 }, NOW),
    ).toEqual({
      ok: false,
      error: "You've already rated this session.",
    });
  });

  it('14. validates all createOffer fields individually and accepts a valid offer', () => {
    const state = buildState();
    const baseInput = {
      mentorId: 'm1',
      title: 'Clean React Patterns',
      category: 'Coding',
      level: 'Intermediate',
      durationMin: 60,
      cost: 3,
      slotStartsMs: [NOW + 2 * HOUR_MS, NOW + 4 * HOUR_MS],
    };

    const invalidCases: Array<{ label: string; input: typeof baseInput }> = [
      { label: 'unknown mentorId', input: { ...baseInput, mentorId: 'ghost' } },
      { label: 'whitespace title', input: { ...baseInput, title: '   ' } },
      { label: 'short title', input: { ...baseInput, title: 'ab' } },
      { label: 'long title', input: { ...baseInput, title: 'x'.repeat(61) } },
      { label: 'bad category', input: { ...baseInput, category: 'Cooking' } },
      { label: 'bad level', input: { ...baseInput, level: 'Expert' } },
      { label: 'bad duration', input: { ...baseInput, durationMin: 45 } },
      { label: 'cost 0', input: { ...baseInput, cost: 0 } },
      { label: 'cost 6', input: { ...baseInput, cost: 6 } },
      { label: 'cost 2.5', input: { ...baseInput, cost: 2.5 } },
      { label: 'zero slots', input: { ...baseInput, slotStartsMs: [] } },
      { label: 'past slot', input: { ...baseInput, slotStartsMs: [NOW - MINUTE_MS] } },
      {
        label: 'duplicate slots',
        input: { ...baseInput, slotStartsMs: [NOW + 3 * HOUR_MS, NOW + 3 * HOUR_MS] },
      },
      {
        label: 'overlapping slots',
        input: {
          ...baseInput,
          durationMin: 60,
          slotStartsMs: [NOW + 3 * HOUR_MS, NOW + 3 * HOUR_MS + 30 * MINUTE_MS],
        },
      },
    ];

    for (const tc of invalidCases) {
      const res = createOffer(state, tc.input, NOW);
      expect(res.ok, `expected ${tc.label} to fail`).toBe(false);
      if (!res.ok) {
        expect(res.error.length).toBeGreaterThan(0);
      }
    }

    // Back-to-back slots inside one offer are allowed
    const validRes = createOffer(
      state,
      {
        ...baseInput,
        title: '  Clean React Patterns  ',
        slotStartsMs: [NOW + 3 * HOUR_MS, NOW + 2 * HOUR_MS],
      },
      NOW,
    );
    expect(validRes.ok).toBe(true);
    if (!validRes.ok) return;

    expect(validRes.state.offers).toHaveLength(1);
    expect(validRes.offer.title).toBe('Clean React Patterns');
    expect(validRes.offer.slots).toHaveLength(2);
    expect(validRes.offer.slots[0].startMs).toBeLessThan(validRes.offer.slots[1].startMs);
  });

  it('15. filterAndSortOffers combines filters/search/sort, puts null ratings last in both directions, and computes openSlots', () => {
    const state = buildState({
      members: [
        { id: 'm1', name: 'Aarav' },
        { id: 'm2', name: 'Diya' },
      ],
      offers: [
        {
          id: 'o1',
          mentorId: 'm1',
          title: 'TypeScript Basics',
          category: 'Coding',
          level: 'Beginner',
          cost: 3,
          seedRatingSum: 8,
          seedRatingCount: 2, // 4.0
          slots: [{ id: 's1', startMs: NOW + HOUR_MS }],
        },
        {
          id: 'o2',
          mentorId: 'm2',
          title: 'Advanced TypeScript',
          category: 'Coding',
          level: 'Beginner',
          cost: 1,
          seedRatingSum: 0,
          seedRatingCount: 0, // null
          slots: [
            { id: 's2a', startMs: NOW - HOUR_MS }, // past
            { id: 's2b', startMs: NOW + 2 * HOUR_MS, bookingId: 'SS-FULL01' }, // booked
          ],
        },
        {
          id: 'o3',
          mentorId: 'm2',
          title: 'TypeScript Architecture',
          category: 'Coding',
          level: 'Beginner',
          cost: 5,
          seedRatingSum: 10,
          seedRatingCount: 2, // 5.0
          slots: [{ id: 's3', startMs: NOW + 3 * HOUR_MS }],
        },
        {
          id: 'o4',
          mentorId: 'm1',
          title: 'Guitar Chords',
          category: 'Music',
          level: 'Beginner',
          cost: 2,
          seedRatingSum: 9,
          seedRatingCount: 2, // 4.5
          slots: [{ id: 's4', startMs: NOW + 4 * HOUR_MS }],
        },
      ],
    });

    // Combined filter: query by title OR mentor + category + level + cost-asc
    const byDiyaCoding = filterAndSortOffers(
      state,
      { query: 'diya', category: 'Coding', level: 'Beginner', sort: 'cost-asc' },
      NOW,
    );
    expect(byDiyaCoding.map((o) => o.id)).toEqual(['o2', 'o3']);

    // Unrated offer sorts AFTER rated offers in BOTH rating-high and rating-low
    const ratingHigh = filterAndSortOffers(
      state,
      { query: 'typescript', category: 'Coding', level: 'Beginner', sort: 'rating-high' },
      NOW,
    );
    expect(ratingHigh.map((o) => o.id)).toEqual(['o3', 'o1', 'o2']);

    const ratingLow = filterAndSortOffers(
      state,
      { query: 'typescript', category: 'Coding', level: 'Beginner', sort: 'rating-low' },
      NOW,
    );
    expect(ratingLow.map((o) => o.id)).toEqual(['o1', 'o3', 'o2']);

    // Cost desc
    const costDesc = filterAndSortOffers(state, { sort: 'cost-desc' }, NOW);
    expect(costDesc.map((o) => o.id)).toEqual(['o3', 'o1', 'o4', 'o2']);

    // Offer with all slots past or booked has 0 open slots
    const closedOffer = state.offers.find((o) => o.id === 'o2');
    expect(closedOffer).toBeDefined();
    if (closedOffer) {
      expect(getOpenSlots(closedOffer, NOW)).toHaveLength(0);
    }
  });

  it('16. preserves global credit conservation and rejects invalid actions cleanly across 500 PRNG actions', () => {
    const rng = mulberry32(2601030114);
    let now = NOW;

    let state = buildState({
      members: [
        { id: 'm1', name: 'M1' },
        { id: 'm2', name: 'M2' },
        { id: 'm3', name: 'M3' },
        { id: 'm4', name: 'M4' },
      ],
      offers: [
        {
          id: 'o1',
          mentorId: 'm1',
          cost: 2,
          durationMin: 60,
          slots: [
            { id: 's1', startMs: NOW + 1 * HOUR_MS },
            { id: 's2', startMs: NOW + 3 * HOUR_MS },
            { id: 's3', startMs: NOW + 5 * HOUR_MS },
          ],
        },
        {
          id: 'o2',
          mentorId: 'm2',
          cost: 5,
          durationMin: 60,
          slots: [
            { id: 's4', startMs: NOW + 1 * HOUR_MS },
            { id: 's5', startMs: NOW + 4 * HOUR_MS },
          ],
        },
        {
          id: 'o3',
          mentorId: 'm3',
          cost: 1,
          durationMin: 30,
          slots: [
            { id: 's6', startMs: NOW + 90 * MINUTE_MS },
            { id: 's7', startMs: NOW + 6 * HOUR_MS },
          ],
        },
      ],
    });

    const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(rng() * arr.length)];

    for (let step = 0; step < 500; step++) {
      if (step % 25 === 0) {
        now += 20 * MINUTE_MS;
      }

      const prevSnapshot = structuredClone(state);
      const actionType = Math.floor(rng() * 5);
      const memberIds = state.members.map((m) => m.id);
      let ok = false;
      let nextState = state;

      if (actionType === 0) {
        const offer = pick(state.offers);
        const slot = pick(offer.slots);
        const res = bookSlot(
          state,
          { learnerId: pick(memberIds), offerId: offer.id, slotId: slot.id },
          now,
          rng,
        );
        ok = res.ok;
        if (res.ok) nextState = res.state;
      } else if (actionType === 1) {
        const bookingId =
          state.bookings.length > 0 && rng() > 0.15 ? pick(state.bookings).id : 'SS-BAD001';
        const res = cancelBooking(state, { learnerId: pick(memberIds), bookingId }, now);
        ok = res.ok;
        if (res.ok) nextState = res.state;
      } else if (actionType === 2) {
        const bookingId =
          state.bookings.length > 0 && rng() > 0.15 ? pick(state.bookings).id : 'SS-BAD002';
        const res = completeSession(state, { mentorId: pick(memberIds), bookingId }, now);
        ok = res.ok;
        if (res.ok) nextState = res.state;
      } else if (actionType === 3) {
        const bookingId =
          state.bookings.length > 0 && rng() > 0.15 ? pick(state.bookings).id : 'SS-BAD003';
        const value = Math.floor(rng() * 7); // 0..6 includes invalid 0 and 6
        const res = rateSession(state, { learnerId: pick(memberIds), bookingId, value }, now);
        ok = res.ok;
        if (res.ok) nextState = res.state;
      } else {
        const res = createOffer(
          state,
          {
            mentorId: rng() > 0.1 ? pick(memberIds) : 'unknown',
            title: rng() > 0.15 ? `Skill ${step}` : 'x',
            category: rng() > 0.1 ? 'Coding' : 'InvalidCat',
            level: 'Beginner',
            durationMin: rng() > 0.5 ? 60 : 30,
            cost: rng() > 0.1 ? Math.floor(rng() * 5) + 1 : 9,
            slotStartsMs: [
              now + (Math.floor(rng() * 10) + 1) * HOUR_MS,
              now + (Math.floor(rng() * 10) + 12) * HOUR_MS,
            ],
          },
          now,
        );
        ok = res.ok;
        if (res.ok) nextState = res.state;
      }

      // Input state was never mutated, regardless of ok/fail
      expect(state).toEqual(prevSnapshot);

      if (ok) {
        state = nextState;
      }

      const integrity = checkIntegrity(state, now);
      expect(integrity.ok).toBe(true);

      const sumBalances = state.members.reduce((sum, m) => sum + getBalance(state, m.id), 0);
      const bookedCost = state.bookings
        .filter((b) => b.status === 'Booked')
        .reduce((sum, b) => sum + b.cost, 0);
      const cancelledFees = state.bookings
        .filter((b) => b.status === 'Cancelled')
        .reduce((sum, b) => sum + (b.cost - (b.refund ?? 0)), 0);

      expect(sumBalances + bookedCost + cancelledFees).toBe(state.members.length * START_CREDITS);
    }
  });

  it('17. keeps input state completely immutable across all actions (structuredClone check)', () => {
    const base = buildState({
      offers: [
        {
          id: 'o1',
          mentorId: 'm2',
          cost: 2,
          slots: [
            { id: 's1', startMs: NOW + 4 * HOUR_MS },
            { id: 's2', startMs: NOW - 10 * MINUTE_MS },
          ],
        },
      ],
    });

    const snap0 = structuredClone(base);
    const booked = bookSlot(base, { learnerId: 'm1', offerId: 'o1', slotId: 's1' }, NOW);
    expect(base).toEqual(snap0);
    expect(booked.ok).toBe(true);
    if (!booked.ok) return;

    const snap1 = structuredClone(booked.state);
    const cancelled = cancelBooking(booked.state, { learnerId: 'm1', bookingId: booked.bookingId }, NOW);
    expect(booked.state).toEqual(snap1);
    expect(cancelled.ok).toBe(true);
    if (!cancelled.ok) return;

    const snap2 = structuredClone(cancelled.state);
    const created = createOffer(
      cancelled.state,
      {
        mentorId: 'm1',
        title: 'Pure FP',
        category: 'Coding',
        level: 'Advanced',
        durationMin: 30,
        cost: 3,
        slotStartsMs: [NOW + 8 * HOUR_MS],
      },
      NOW,
    );
    expect(cancelled.state).toEqual(snap2);
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    // Seed a started booking and test complete + rate immutability
    const startedState = buildState({
      offers: [
        {
          id: 'o1',
          mentorId: 'm2',
          cost: 2,
          slots: [{ id: 's1', startMs: NOW - 20 * MINUTE_MS, bookingId: 'SS-START1' }],
        },
      ],
      bookings: [
        {
          id: 'SS-START1',
          offerId: 'o1',
          slotId: 's1',
          learnerId: 'm1',
          mentorId: 'm2',
          startMs: NOW - 20 * MINUTE_MS,
          endMs: NOW + 40 * MINUTE_MS,
          cost: 2,
          status: 'Booked',
          createdAtMs: NOW - 2 * HOUR_MS,
        },
      ],
    });

    const snap3 = structuredClone(startedState);
    const completed = completeSession(startedState, { mentorId: 'm2', bookingId: 'SS-START1' }, NOW);
    expect(startedState).toEqual(snap3);
    expect(completed.ok).toBe(true);
    if (!completed.ok) return;

    const snap4 = structuredClone(completed.state);
    const rated = rateSession(completed.state, { learnerId: 'm1', bookingId: 'SS-START1', value: 5 }, NOW);
    expect(completed.state).toEqual(snap4);
    expect(rated.ok).toBe(true);
  });

  it('18. createSeed(NOW) passes checkIntegrity().ok and lets Aarav complete every started Booked session on his offers', () => {
    let state = createSeed(NOW);
    expect(checkIntegrity(state, NOW).ok).toBe(true);

    const startedOnAarav = state.bookings.filter(
      (b) =>
        b.mentorId === DEFAULT_MEMBER_ID &&
        b.status === 'Booked' &&
        b.startMs <= NOW,
    );
    expect(startedOnAarav.length).toBeGreaterThanOrEqual(2);

    for (const booking of startedOnAarav) {
      const res = completeSession(state, { mentorId: DEFAULT_MEMBER_ID, bookingId: booking.id }, NOW);
      expect(res.ok).toBe(true);
      if (res.ok) {
        state = res.state;
      }
    }

    expect(checkIntegrity(state, NOW).ok).toBe(true);
  });
});
