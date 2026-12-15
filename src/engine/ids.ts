import type { Booking, LedgerEntry, Offer } from './types';

const ALPHANUM = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

function fallbackRand(seed: number): () => number {
  let state = (seed >>> 0) || 1;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

export function generateBookingId(
  existingBookings: readonly Booking[],
  nowMs: number,
  rand?: () => number,
): string {
  const existing = new Set(existingBookings.map((b) => b.id));
  const rng = rand ?? fallbackRand(nowMs ^ (existingBookings.length * 2654435761));

  for (let attempt = 0; attempt < 10_000; attempt++) {
    let code = 'SS-';
    for (let i = 0; i < 6; i++) {
      const raw = Math.floor(rng() * ALPHANUM.length);
      const idx = ((raw + attempt * (i + 1)) % ALPHANUM.length + ALPHANUM.length) % ALPHANUM.length;
      code += ALPHANUM[idx];
    }
    if (!existing.has(code)) {
      return code;
    }
  }

  return `SS-${String(nowMs).slice(-6).padStart(6, '0')}`;
}

export function generateLedgerId(existingLedger: readonly LedgerEntry[]): string {
  const existing = new Set(existingLedger.map((entry) => entry.id));
  let seq = existingLedger.length + 1;
  while (existing.has(`led-${String(seq).padStart(3, '0')}`)) {
    seq += 1;
  }
  return `led-${String(seq).padStart(3, '0')}`;
}

export function generateOfferId(existingOffers: readonly Offer[]): string {
  const existing = new Set(existingOffers.map((offer) => offer.id));
  let seq = existingOffers.length + 1;
  while (existing.has(`off-${String(seq).padStart(2, '0')}`)) {
    seq += 1;
  }
  return `off-${String(seq).padStart(2, '0')}`;
}
