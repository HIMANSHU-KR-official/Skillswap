import { generateBookingId, generateLedgerId, generateOfferId } from './ids';
import { getBalance, previewRefund } from './selectors';
import { MAX_ACTIVE, MINUTE_MS } from './time';
import {
  CATEGORIES,
  LEVELS,
  type AppState,
  type Booking,
  type BookSlotInput,
  type CancelBookingInput,
  type Category,
  type CompleteSessionInput,
  type CreateOfferInput,
  type CreditCost,
  type DurationMin,
  type LedgerEntry,
  type Level,
  type Offer,
  type RateSessionInput,
  type RatingValue,
  type Result,
} from './types';

function isCategory(value: string): value is Category {
  return (CATEGORIES as readonly string[]).includes(value);
}

function isLevel(value: string): value is Level {
  return (LEVELS as readonly string[]).includes(value);
}

function isDurationMin(value: number): value is DurationMin {
  return value === 30 || value === 60;
}

function isCreditCost(value: number): value is CreditCost {
  return Number.isInteger(value) && value >= 1 && value <= 5;
}

function isRatingValue(value: number): value is RatingValue {
  return Number.isInteger(value) && value >= 1 && value <= 5;
}

export function bookSlot(
  state: AppState,
  input: BookSlotInput,
  nowMs: number,
  rand?: () => number,
): Result<{ bookingId: string; booking: Booking }> {
  const { learnerId, offerId, slotId } = input;

  const offer = state.offers.find((o) => o.id === offerId);
  const slot = offer?.slots.find((s) => s.id === slotId);

  // 1. Offer or slot not found
  if (!offer || !slot) {
    return { ok: false, error: 'This slot no longer exists.' };
  }

  // 2. Self-booking check
  if (offer.mentorId === learnerId) {
    return { ok: false, error: "You can't book your own offer." };
  }

  // 3. Past slot check
  if (slot.startMs <= nowMs) {
    return { ok: false, error: 'This slot is in the past.' };
  }

  // 4. Slot availability check
  if (slot.bookingId !== null) {
    return { ok: false, error: 'This slot is already taken.' };
  }

  const activeLearnerBookings = state.bookings.filter(
    (b) => b.learnerId === learnerId && b.status === 'Booked',
  );

  // 5. Active booking limit
  if (activeLearnerBookings.length >= MAX_ACTIVE) {
    return {
      ok: false,
      error: 'Booking limit reached: you can hold 3 active bookings.',
    };
  }

  // 6. Overlap check [start, end)
  const newStart = slot.startMs;
  const newEnd = slot.startMs + offer.durationMin * MINUTE_MS;
  const overlaps = activeLearnerBookings.some(
    (existing) => existing.startMs < newEnd && newStart < existing.endMs,
  );
  if (overlaps) {
    return {
      ok: false,
      error: "This time overlaps with another session you've booked.",
    };
  }

  // 7. Credit balance check
  const balance = getBalance(state, learnerId);
  if (balance < offer.cost) {
    return {
      ok: false,
      error: `Not enough credits: you need ${offer.cost}, you have ${balance}.`,
    };
  }

  const bookingId = generateBookingId(state.bookings, nowMs, rand);
  const booking: Booking = {
    id: bookingId,
    offerId: offer.id,
    slotId: slot.id,
    learnerId,
    mentorId: offer.mentorId,
    startMs: newStart,
    endMs: newEnd,
    cost: offer.cost,
    status: 'Booked',
    createdAtMs: nowMs,
  };

  const ledgerEntry: LedgerEntry = {
    id: generateLedgerId(state.ledger),
    memberId: learnerId,
    type: 'booking',
    amount: -offer.cost,
    bookingId,
    createdAtMs: nowMs,
    note: `Booked "${offer.title}"`,
  };

  const nextOffers = state.offers.map((o) =>
    o.id !== offer.id
      ? o
      : {
          ...o,
          slots: o.slots.map((s) =>
            s.id !== slot.id ? s : { ...s, bookingId },
          ),
        },
  );

  const nextState: AppState = {
    ...state,
    offers: nextOffers,
    bookings: [...state.bookings, booking],
    ledger: [...state.ledger, ledgerEntry],
  };

  return {
    ok: true,
    state: nextState,
    bookingId,
    booking,
  };
}

export function cancelBooking(
  state: AppState,
  input: CancelBookingInput,
  nowMs: number,
): Result<{ refund: number; fee: number; booking: Booking }> {
  const { learnerId, bookingId } = input;
  const booking = state.bookings.find((b) => b.id === bookingId);

  if (!booking) {
    return { ok: false, error: 'Booking not found.' };
  }

  if (booking.learnerId !== learnerId) {
    return {
      ok: false,
      error: 'Only the learner who booked this session can cancel it.',
    };
  }

  if (booking.status !== 'Booked') {
    return { ok: false, error: 'Only booked sessions can be cancelled.' };
  }

  const refund = previewRefund(booking, nowMs);
  const fee = booking.cost - refund;

  const updatedBooking: Booking = {
    ...booking,
    status: 'Cancelled',
    cancelledAtMs: nowMs,
    refund,
  };

  const offer = state.offers.find((o) => o.id === booking.offerId);
  const offerTitle = offer?.title ?? 'session';

  const note =
    fee === 0
      ? `Full refund for "${offerTitle}"`
      : `Late-cancel refund for "${offerTitle}" (${fee} credit fee retained)`;

  const ledgerEntry: LedgerEntry = {
    id: generateLedgerId(state.ledger),
    memberId: learnerId,
    type: 'refund',
    amount: refund,
    bookingId: booking.id,
    createdAtMs: nowMs,
    note,
  };

  const nextOffers = state.offers.map((o) =>
    o.id !== booking.offerId
      ? o
      : {
          ...o,
          slots: o.slots.map((s) =>
            s.id !== booking.slotId ? s : { ...s, bookingId: null },
          ),
        },
  );

  const nextBookings = state.bookings.map((b) =>
    b.id !== booking.id ? b : updatedBooking,
  );

  const nextState: AppState = {
    ...state,
    offers: nextOffers,
    bookings: nextBookings,
    ledger: [...state.ledger, ledgerEntry],
  };

  return {
    ok: true,
    state: nextState,
    refund,
    fee,
    booking: updatedBooking,
  };
}

export function completeSession(
  state: AppState,
  input: CompleteSessionInput,
  nowMs: number,
): Result<{ earning: number; booking: Booking }> {
  const { mentorId, bookingId } = input;
  const booking = state.bookings.find((b) => b.id === bookingId);

  if (!booking) {
    return { ok: false, error: 'Booking not found.' };
  }

  const offer = state.offers.find((o) => o.id === booking.offerId);
  const actualMentorId = offer?.mentorId ?? booking.mentorId;

  if (actualMentorId !== mentorId) {
    return {
      ok: false,
      error: 'Only the mentor for this offer can complete the session.',
    };
  }

  if (booking.status === 'Cancelled') {
    return { ok: false, error: "A cancelled session can't be completed." };
  }

  if (booking.status === 'Completed') {
    return { ok: false, error: 'Already completed.' };
  }

  if (nowMs < booking.startMs) {
    return {
      ok: false,
      error: 'You can complete a session only after it has started.',
    };
  }

  const updatedBooking: Booking = {
    ...booking,
    status: 'Completed',
    completedAtMs: nowMs,
  };

  const offerTitle = offer?.title ?? 'session';

  const ledgerEntry: LedgerEntry = {
    id: generateLedgerId(state.ledger),
    memberId: actualMentorId,
    type: 'earning',
    amount: booking.cost,
    bookingId: booking.id,
    createdAtMs: nowMs,
    note: `Earned from "${offerTitle}"`,
  };

  const nextBookings = state.bookings.map((b) =>
    b.id !== booking.id ? b : updatedBooking,
  );

  const nextState: AppState = {
    ...state,
    bookings: nextBookings,
    ledger: [...state.ledger, ledgerEntry],
  };

  return {
    ok: true,
    state: nextState,
    earning: booking.cost,
    booking: updatedBooking,
  };
}

export function rateSession(
  state: AppState,
  input: RateSessionInput,
  _nowMs: number,
): Result<{ rating: RatingValue; booking: Booking }> {
  const { learnerId, bookingId, value } = input;
  const booking = state.bookings.find((b) => b.id === bookingId);

  if (!booking) {
    return { ok: false, error: 'Booking not found.' };
  }

  if (booking.learnerId !== learnerId) {
    return {
      ok: false,
      error: 'Only the learner who attended this session can rate it.',
    };
  }

  if (booking.status !== 'Completed') {
    return {
      ok: false,
      error: 'Only completed sessions can be rated.',
    };
  }

  if (booking.rating !== undefined) {
    return { ok: false, error: "You've already rated this session." };
  }

  if (!isRatingValue(value)) {
    return { ok: false, error: 'Rating must be an integer from 1 to 5.' };
  }

  const updatedBooking: Booking = {
    ...booking,
    rating: value,
  };

  const nextBookings = state.bookings.map((b) =>
    b.id !== booking.id ? b : updatedBooking,
  );

  const nextState: AppState = {
    ...state,
    bookings: nextBookings,
  };

  return {
    ok: true,
    state: nextState,
    rating: value,
    booking: updatedBooking,
  };
}

export function createOffer(
  state: AppState,
  input: CreateOfferInput,
  nowMs: number,
): Result<{ offer: Offer }> {
  const mentorExists = state.members.some((m) => m.id === input.mentorId);
  if (!mentorExists) {
    return { ok: false, error: 'Mentor account not found.' };
  }

  const trimmedTitle = input.title.trim();
  if (trimmedTitle.length < 3 || trimmedTitle.length > 60) {
    return {
      ok: false,
      error: 'Title must be between 3 and 60 characters.',
    };
  }

  if (!isCategory(input.category)) {
    return { ok: false, error: 'Select a valid category.' };
  }

  if (!isLevel(input.level)) {
    return { ok: false, error: 'Select a valid skill level.' };
  }

  if (!isDurationMin(input.durationMin)) {
    return { ok: false, error: 'Duration must be 30 or 60 minutes.' };
  }

  if (!isCreditCost(input.cost)) {
    return {
      ok: false,
      error: 'Cost must be a whole number from 1 to 5 credits.',
    };
  }

  if (!Array.isArray(input.slotStartsMs) || input.slotStartsMs.length === 0) {
    return { ok: false, error: 'Add at least one time slot.' };
  }

  for (const startMs of input.slotStartsMs) {
    if (!Number.isFinite(startMs) || startMs <= nowMs) {
      return { ok: false, error: 'Every slot must be in the future.' };
    }
  }

  const uniqueStarts = new Set(input.slotStartsMs);
  if (uniqueStarts.size !== input.slotStartsMs.length) {
    return { ok: false, error: 'Slot start times must be unique.' };
  }

  const sortedStarts = input.slotStartsMs.slice().sort((a, b) => a - b);
  const durationMs = input.durationMin * MINUTE_MS;
  for (let i = 0; i < sortedStarts.length - 1; i++) {
    if (sortedStarts[i] + durationMs > sortedStarts[i + 1]) {
      return {
        ok: false,
        error: 'Slots in the same offer must not overlap.',
      };
    }
  }

  const offerId = generateOfferId(state.offers);
  const slots = sortedStarts.map((startMs, index) => ({
    id: `${offerId}-slot-${index + 1}`,
    startMs,
    bookingId: null,
  }));

  const offer: Offer = {
    id: offerId,
    mentorId: input.mentorId,
    title: trimmedTitle,
    category: input.category,
    level: input.level,
    durationMin: input.durationMin,
    cost: input.cost,
    slots,
    seedRatingSum: 0,
    seedRatingCount: 0,
  };

  const nextState: AppState = {
    ...state,
    offers: [...state.offers, offer],
  };

  return {
    ok: true,
    state: nextState,
    offer,
  };
}
