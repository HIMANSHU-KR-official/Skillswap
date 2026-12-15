import { describe, expect, it } from 'vitest';
import { HOUR_MS, MINUTE_MS, START_CREDITS } from '../engine/time';
import { createSeed, DEFAULT_MEMBER_ID } from './seed';

const FIXED_NOW = 1_765_800_000_000;

function computeBalance(state: ReturnType<typeof createSeed>, memberId: string): number {
  const sum = state.ledger
    .filter((entry) => entry.memberId === memberId)
    .reduce((acc, entry) => acc + entry.amount, 0);
  return START_CREDITS + sum;
}

describe('createSeed', () => {
  it('generates at least 12 offers (and 14+ per rules) across all categories with valid costs and durations', () => {
    const state = createSeed(FIXED_NOW);
    expect(state.members).toHaveLength(5);
    expect(state.offers.length).toBeGreaterThanOrEqual(14);
    expect(state.offers.length).toBeGreaterThanOrEqual(12);

    for (const offer of state.offers) {
      expect([1, 2, 3, 4, 5]).toContain(offer.cost);
      expect([30, 60]).toContain(offer.durationMin);
      expect(offer.slots.length).toBeGreaterThanOrEqual(3);
      expect(offer.slots.length).toBeLessThanOrEqual(6);
    }

    expect(state.offers.some((offer) => offer.cost === 5)).toBe(true);
  });

  it('includes a fully booked offer and all deliberate test-case scenarios', () => {
    const state = createSeed(FIXED_NOW);

    // Fully booked offer (0 open future slots)
    const fullyBooked = state.offers.filter((offer) =>
      offer.slots.every((slot) => slot.bookingId !== null || slot.startMs <= FIXED_NOW),
    );
    expect(fullyBooked.length).toBeGreaterThanOrEqual(1);

    // Default member Aarav scenarios: 2 Booked (~1h45m, ~7h), 1 unrated Completed, balance >= 6
    const aaravLearnerBooked = state.bookings.filter(
      (b) => b.learnerId === DEFAULT_MEMBER_ID && b.status === 'Booked',
    );
    expect(aaravLearnerBooked).toHaveLength(2);
    expect(
      aaravLearnerBooked.some(
        (b) => b.startMs - FIXED_NOW > 90 * MINUTE_MS && b.startMs - FIXED_NOW < 2 * HOUR_MS,
      ),
    ).toBe(true);
    expect(
      aaravLearnerBooked.some(
        (b) => b.startMs - FIXED_NOW >= 6 * HOUR_MS && b.startMs - FIXED_NOW <= 8 * HOUR_MS,
      ),
    ).toBe(true);

    const aaravUnratedCompleted = state.bookings.filter(
      (b) =>
        b.learnerId === DEFAULT_MEMBER_ID &&
        b.status === 'Completed' &&
        b.rating === undefined,
    );
    expect(aaravUnratedCompleted).toHaveLength(1);
    expect(computeBalance(state, DEFAULT_MEMBER_ID)).toBeGreaterThanOrEqual(6);

    // Started Booked sessions on Aarav's offers (10 to 30 minutes ago)
    const startedMentorBookings = state.bookings.filter(
      (b) =>
        b.mentorId === DEFAULT_MEMBER_ID &&
        b.status === 'Booked' &&
        FIXED_NOW - b.startMs >= 10 * MINUTE_MS &&
        FIXED_NOW - b.startMs <= 30 * MINUTE_MS,
    );
    expect(startedMentorBookings.length).toBeGreaterThanOrEqual(2);

    // Zoya has exactly 4 credits
    expect(computeBalance(state, 'zoya')).toBe(4);
  });

  it('keeps all member balances non-negative, derived as 10 + ledger sum, and satisfies global credit conservation', () => {
    const state = createSeed(FIXED_NOW);

    let totalMemberBalances = 0;
    for (const member of state.members) {
      const ledgerSum = state.ledger
        .filter((entry) => entry.memberId === member.id)
        .reduce((acc, entry) => acc + entry.amount, 0);
      const balance = computeBalance(state, member.id);

      expect(balance).toBe(START_CREDITS + ledgerSum);
      expect(balance).toBeGreaterThanOrEqual(0);
      totalMemberBalances += balance;
    }

    const bookedEscrow = state.bookings
      .filter((b) => b.status === 'Booked')
      .reduce((acc, b) => acc + b.cost, 0);

    const cancellationFees = state.bookings
      .filter((b) => b.status === 'Cancelled')
      .reduce((acc, b) => acc + (b.cost - (b.refund ?? 0)), 0);

    expect(totalMemberBalances + bookedEscrow + cancellationFees).toBe(
      state.members.length * START_CREDITS,
    );
  });
});
