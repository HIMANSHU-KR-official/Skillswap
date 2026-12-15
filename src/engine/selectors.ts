import { REFUND_WINDOW_MS, START_CREDITS } from './time';
import type {
  AppState,
  Booking,
  IntegrityReport,
  MarketplaceQuery,
  Offer,
  Slot,
} from './types';

export function getBalance(state: AppState, memberId: string): number {
  let sum = 0;
  for (const entry of state.ledger) {
    if (entry.memberId === memberId) {
      sum += entry.amount;
    }
  }
  return START_CREDITS + sum;
}

export function getOpenSlots(offer: Offer, nowMs: number): Slot[] {
  return offer.slots
    .filter((slot) => slot.bookingId === null && slot.startMs > nowMs)
    .slice()
    .sort((a, b) => a.startMs - b.startMs);
}

export function getAverageRating(state: AppState, offerId: string): number | null {
  const offer = state.offers.find((o) => o.id === offerId);
  if (!offer) {
    return null;
  }

  let totalSum = offer.seedRatingSum;
  let totalCount = offer.seedRatingCount;

  for (const booking of state.bookings) {
    if (booking.offerId === offerId && booking.rating !== undefined) {
      totalSum += booking.rating;
      totalCount += 1;
    }
  }

  if (totalCount === 0) {
    return null;
  }

  return Math.round((totalSum / totalCount) * 10) / 10;
}

export function previewRefund(booking: Pick<Booking, 'startMs' | 'cost'>, nowMs: number): number {
  const msUntilStart = booking.startMs - nowMs;
  if (msUntilStart >= REFUND_WINDOW_MS) {
    return booking.cost;
  }
  return Math.floor(booking.cost * 0.5);
}

export function filterAndSortOffers(
  state: AppState,
  filters: MarketplaceQuery,
  _nowMs: number,
): Offer[] {
  const memberNameById = new Map(state.members.map((m) => [m.id, m.name.toLowerCase()]));
  const query = filters.query?.trim().toLowerCase() ?? '';
  const category = filters.category && filters.category !== 'All' ? filters.category : null;
  const level = filters.level && filters.level !== 'All' ? filters.level : null;

  const filtered = state.offers.filter((offer) => {
    if (category && offer.category !== category) {
      return false;
    }
    if (level && offer.level !== level) {
      return false;
    }
    if (query.length > 0) {
      const titleMatch = offer.title.toLowerCase().includes(query);
      const mentorName = memberNameById.get(offer.mentorId) ?? '';
      const mentorMatch = mentorName.includes(query);
      if (!titleMatch && !mentorMatch) {
        return false;
      }
    }
    return true;
  });

  if (!filters.sort) {
    return filtered;
  }

  const ratingByOfferId = new Map<string, number | null>();
  if (filters.sort === 'rating-high' || filters.sort === 'rating-low') {
    for (const offer of filtered) {
      ratingByOfferId.set(offer.id, getAverageRating(state, offer.id));
    }
  }

  const sorted = filtered.slice();
  sorted.sort((a, b) => {
    switch (filters.sort) {
      case 'cost-asc':
        return a.cost - b.cost;
      case 'cost-desc':
        return b.cost - a.cost;
      case 'rating-high': {
        const ra = ratingByOfferId.get(a.id) ?? null;
        const rb = ratingByOfferId.get(b.id) ?? null;
        if (ra === null && rb === null) return 0;
        if (ra === null) return 1;
        if (rb === null) return -1;
        return rb - ra;
      }
      case 'rating-low': {
        const ra = ratingByOfferId.get(a.id) ?? null;
        const rb = ratingByOfferId.get(b.id) ?? null;
        if (ra === null && rb === null) return 0;
        if (ra === null) return 1;
        if (rb === null) return -1;
        return ra - rb;
      }
      default:
        return 0;
    }
  });

  return sorted;
}

export function checkIntegrity(state: AppState, _nowMs?: number): IntegrityReport {
  const perMember: Record<string, boolean> = {};
  let totalMemberBalances = 0;

  for (const member of state.members) {
    let ledgerSum = 0;
    for (const entry of state.ledger) {
      if (entry.memberId === member.id) {
        ledgerSum += entry.amount;
      }
    }
    const derived = getBalance(state, member.id);
    const expected = START_CREDITS + ledgerSum;
    perMember[member.id] = derived === expected && derived >= 0;
    totalMemberBalances += derived;
  }

  let bookedEscrow = 0;
  let cancelledFees = 0;

  for (const booking of state.bookings) {
    if (booking.status === 'Booked') {
      bookedEscrow += booking.cost;
    } else if (booking.status === 'Cancelled') {
      cancelledFees += booking.cost - (booking.refund ?? 0);
    }
  }

  const conservation =
    totalMemberBalances + bookedEscrow + cancelledFees === state.members.length * START_CREDITS;

  const allMembersOk = Object.values(perMember).every(Boolean);

  return {
    perMember,
    conservation,
    ok: allMembersOk && conservation,
  };
}
