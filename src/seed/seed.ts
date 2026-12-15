import { DAY_MS, HOUR_MS, MINUTE_MS } from '../engine/time';
import type {
  AppState,
  Booking,
  LedgerEntry,
  Member,
  Offer,
  RatingValue,
} from '../engine/types';

export const DEFAULT_MEMBER_ID = 'aarav';

export function createSeed(nowMs: number): AppState {
  const members: Member[] = [
    { id: 'aarav', name: 'Aarav', avatarHue: 165 },
    { id: 'diya', name: 'Diya', avatarHue: 38 },
    { id: 'kabir', name: 'Kabir', avatarHue: 205 },
    { id: 'meera', name: 'Meera', avatarHue: 320 },
    { id: 'zoya', name: 'Zoya', avatarHue: 275 },
  ];

  const offers: Offer[] = [
    {
      id: 'off-01',
      mentorId: 'aarav',
      title: 'TypeScript Type Gymnastics',
      category: 'Coding',
      level: 'Advanced',
      durationMin: 60,
      cost: 3,
      seedRatingSum: 24,
      seedRatingCount: 5,
      slots: [
        { id: 'slot-01a', startMs: nowMs - 15 * MINUTE_MS, bookingId: 'SS-4K9M2Q' },
        { id: 'slot-01b', startMs: nowMs + 1 * DAY_MS + 2 * HOUR_MS, bookingId: null },
        { id: 'slot-01c', startMs: nowMs + 3 * DAY_MS + 4 * HOUR_MS, bookingId: null },
        { id: 'slot-01d', startMs: nowMs + 5 * DAY_MS + 1 * HOUR_MS, bookingId: null },
      ],
    },
    {
      id: 'off-02',
      mentorId: 'aarav',
      title: 'Conversational Hindi for Travel',
      category: 'Languages',
      level: 'Beginner',
      durationMin: 30,
      cost: 1,
      seedRatingSum: 18,
      seedRatingCount: 4,
      slots: [
        { id: 'slot-02a', startMs: nowMs - 22 * MINUTE_MS, bookingId: 'SS-8P3X7N' },
        { id: 'slot-02b', startMs: nowMs + 2 * DAY_MS + 3 * HOUR_MS, bookingId: null },
        { id: 'slot-02c', startMs: nowMs + 4 * DAY_MS + 5 * HOUR_MS, bookingId: null },
      ],
    },
    {
      id: 'off-03',
      mentorId: 'aarav',
      title: 'Portfolio Architecture Critique',
      category: 'Career',
      level: 'Intermediate',
      durationMin: 60,
      cost: 4,
      seedRatingSum: 14,
      seedRatingCount: 3,
      slots: [
        { id: 'slot-03a', startMs: nowMs - 28 * MINUTE_MS, bookingId: 'SS-2R6V9W' },
        { id: 'slot-03b', startMs: nowMs + 1 * DAY_MS + 6 * HOUR_MS, bookingId: null },
        { id: 'slot-03c', startMs: nowMs + 6 * DAY_MS + 2 * HOUR_MS, bookingId: null },
      ],
    },
    {
      id: 'off-04',
      mentorId: 'diya',
      title: 'Systems Design Mock Interview',
      category: 'Coding',
      level: 'Advanced',
      durationMin: 60,
      cost: 5,
      seedRatingSum: 29,
      seedRatingCount: 6,
      slots: [
        // Overlaps slot-07a (starts 26h30m from now) for overlap testing
        { id: 'slot-04a', startMs: nowMs + 26 * HOUR_MS, bookingId: null },
        { id: 'slot-04b', startMs: nowMs + 2 * DAY_MS + 6 * HOUR_MS, bookingId: null },
        { id: 'slot-04c', startMs: nowMs + 4 * DAY_MS + 2 * HOUR_MS, bookingId: null },
        { id: 'slot-04d', startMs: nowMs + 6 * DAY_MS + 4 * HOUR_MS, bookingId: null },
      ],
    },
    {
      id: 'off-05',
      mentorId: 'diya',
      title: 'Editorial Typography & Grid Systems',
      category: 'Design',
      level: 'Intermediate',
      durationMin: 60,
      cost: 2,
      seedRatingSum: 23,
      seedRatingCount: 5,
      slots: [
        // ~1h45m from now: 50% refund test
        { id: 'slot-05a', startMs: nowMs + 105 * MINUTE_MS, bookingId: 'SS-5T8L4C' },
        { id: 'slot-05b', startMs: nowMs + 1 * DAY_MS + 5 * HOUR_MS, bookingId: null },
        { id: 'slot-05c', startMs: nowMs + 3 * DAY_MS + 1 * HOUR_MS, bookingId: null },
        { id: 'slot-05d', startMs: nowMs + 5 * DAY_MS + 3 * HOUR_MS, bookingId: null },
      ],
    },
    {
      id: 'off-06',
      mentorId: 'diya',
      title: 'Breathwork & Focus Reset',
      category: 'Wellness',
      level: 'Beginner',
      durationMin: 30,
      cost: 1,
      seedRatingSum: 13,
      seedRatingCount: 3,
      slots: [
        // ~7h from now: full refund test
        { id: 'slot-06a', startMs: nowMs + 7 * HOUR_MS, bookingId: 'SS-9M4J2H' },
        { id: 'slot-06b', startMs: nowMs + 2 * DAY_MS + 1 * HOUR_MS, bookingId: null },
        { id: 'slot-06c', startMs: nowMs + 4 * DAY_MS + 4 * HOUR_MS, bookingId: null },
      ],
    },
    {
      id: 'off-07',
      mentorId: 'kabir',
      title: 'Fingerstyle Acoustic Guitar',
      category: 'Music',
      level: 'Intermediate',
      durationMin: 60,
      cost: 3,
      seedRatingSum: 19,
      seedRatingCount: 4,
      slots: [
        // Overlaps slot-04a (starts 26h from now, duration 60m)
        { id: 'slot-07a', startMs: nowMs + 26 * HOUR_MS + 30 * MINUTE_MS, bookingId: null },
        { id: 'slot-07b', startMs: nowMs + 3 * DAY_MS + 3 * HOUR_MS, bookingId: null },
        { id: 'slot-07c', startMs: nowMs + 5 * DAY_MS + 6 * HOUR_MS, bookingId: null },
        { id: 'slot-07d', startMs: nowMs - 3 * DAY_MS, bookingId: 'SS-3D7F5B' },
      ],
    },
    {
      id: 'off-08',
      mentorId: 'kabir',
      title: 'Linear Algebra Intuition',
      category: 'Academics',
      level: 'Intermediate',
      durationMin: 60,
      cost: 2,
      seedRatingSum: 21,
      seedRatingCount: 5,
      slots: [
        { id: 'slot-08a', startMs: nowMs + 1 * DAY_MS + 4 * HOUR_MS, bookingId: null },
        { id: 'slot-08b', startMs: nowMs + 2 * DAY_MS + 8 * HOUR_MS, bookingId: null },
        { id: 'slot-08c', startMs: nowMs + 5 * DAY_MS + 2 * HOUR_MS, bookingId: null },
      ],
    },
    {
      id: 'off-09',
      mentorId: 'kabir',
      title: 'Short Fiction Scene Craft',
      category: 'Creative Writing',
      level: 'Beginner',
      durationMin: 30,
      cost: 1,
      seedRatingSum: 17,
      seedRatingCount: 4,
      slots: [
        // Every slot booked by other members -> Fully Booked offer
        { id: 'slot-09a', startMs: nowMs + 1 * DAY_MS + 3 * HOUR_MS, bookingId: 'SS-6W2N8Y' },
        { id: 'slot-09b', startMs: nowMs + 3 * DAY_MS + 5 * HOUR_MS, bookingId: 'SS-1Q5Z9K' },
        { id: 'slot-09c', startMs: nowMs + 5 * DAY_MS + 4 * HOUR_MS, bookingId: 'SS-7B3C6P' },
      ],
    },
    {
      id: 'off-10',
      mentorId: 'meera',
      title: 'Spanish Conversation Lab',
      category: 'Languages',
      level: 'Intermediate',
      durationMin: 30,
      cost: 1,
      seedRatingSum: 22,
      seedRatingCount: 5,
      slots: [
        // Completed session by Aarav with no rating yet
        { id: 'slot-10a', startMs: nowMs - 2 * DAY_MS, bookingId: 'SS-4H8G1D' },
        { id: 'slot-10b', startMs: nowMs + 1 * DAY_MS + 8 * HOUR_MS, bookingId: null },
        { id: 'slot-10c', startMs: nowMs + 3 * DAY_MS + 7 * HOUR_MS, bookingId: null },
        { id: 'slot-10d', startMs: nowMs + 6 * DAY_MS + 1 * HOUR_MS, bookingId: null },
      ],
    },
    {
      id: 'off-11',
      mentorId: 'meera',
      title: 'Design Systems in Plain CSS',
      category: 'Design',
      level: 'Advanced',
      durationMin: 60,
      cost: 4,
      seedRatingSum: 15,
      seedRatingCount: 3,
      slots: [
        { id: 'slot-11a', startMs: nowMs + 2 * DAY_MS + 2 * HOUR_MS, bookingId: null },
        { id: 'slot-11b', startMs: nowMs + 4 * DAY_MS + 6 * HOUR_MS, bookingId: null },
        { id: 'slot-11c', startMs: nowMs + 6 * DAY_MS + 3 * HOUR_MS, bookingId: null },
      ],
    },
    {
      id: 'off-12',
      mentorId: 'meera',
      title: 'Technical Essay Editing',
      category: 'Creative Writing',
      level: 'Advanced',
      durationMin: 60,
      cost: 3,
      seedRatingSum: 16,
      seedRatingCount: 4,
      slots: [
        { id: 'slot-12a', startMs: nowMs - 4 * DAY_MS, bookingId: 'SS-9V2X4R' },
        { id: 'slot-12b', startMs: nowMs + 2 * DAY_MS + 4 * HOUR_MS, bookingId: null },
        { id: 'slot-12c', startMs: nowMs + 4 * DAY_MS + 8 * HOUR_MS, bookingId: null },
        { id: 'slot-12d', startMs: nowMs + 6 * DAY_MS + 5 * HOUR_MS, bookingId: null },
      ],
    },
    {
      id: 'off-13',
      mentorId: 'zoya',
      title: 'Music Theory & Chord Voicings',
      category: 'Music',
      level: 'Beginner',
      durationMin: 30,
      cost: 2,
      seedRatingSum: 12,
      seedRatingCount: 3,
      slots: [
        { id: 'slot-13a', startMs: nowMs + 1 * DAY_MS + 7 * HOUR_MS, bookingId: null },
        { id: 'slot-13b', startMs: nowMs + 3 * DAY_MS + 2 * HOUR_MS, bookingId: null },
        { id: 'slot-13c', startMs: nowMs + 5 * DAY_MS + 5 * HOUR_MS, bookingId: null },
      ],
    },
    {
      id: 'off-14',
      mentorId: 'zoya',
      title: 'Organic Chemistry Problem Solving',
      category: 'Academics',
      level: 'Advanced',
      durationMin: 60,
      cost: 5,
      seedRatingSum: 9,
      seedRatingCount: 2,
      slots: [
        { id: 'slot-14a', startMs: nowMs + 2 * DAY_MS + 5 * HOUR_MS, bookingId: null },
        { id: 'slot-14b', startMs: nowMs + 4 * DAY_MS + 3 * HOUR_MS, bookingId: null },
        { id: 'slot-14c', startMs: nowMs + 6 * DAY_MS + 6 * HOUR_MS, bookingId: null },
      ],
    },
    {
      id: 'off-15',
      mentorId: 'zoya',
      title: 'Posture & Desk Mobility',
      category: 'Wellness',
      level: 'Beginner',
      durationMin: 30,
      cost: 1,
      seedRatingSum: 8,
      seedRatingCount: 2,
      slots: [
        { id: 'slot-15a', startMs: nowMs + 1 * DAY_MS + 1 * HOUR_MS, bookingId: null },
        { id: 'slot-15b', startMs: nowMs + 3 * DAY_MS + 6 * HOUR_MS, bookingId: null },
        { id: 'slot-15c', startMs: nowMs + 5 * DAY_MS + 7 * HOUR_MS, bookingId: null },
      ],
    },
  ];

  const offerById = new Map(offers.map((offer) => [offer.id, offer]));
  const slotById = new Map(
    offers.flatMap((offer) => offer.slots.map((slot) => [slot.id, slot])),
  );

  interface SeedBookingSpec {
    id: string;
    offerId: string;
    slotId: string;
    learnerId: string;
    status: 'Booked' | 'Completed';
    createdAtMs: number;
    completedAtMs?: number;
    rating?: RatingValue;
  }

  const bookingSpecs: SeedBookingSpec[] = [
    // Started Booked sessions on Aarav's offers (mentor can complete immediately)
    {
      id: 'SS-4K9M2Q',
      offerId: 'off-01',
      slotId: 'slot-01a',
      learnerId: 'diya',
      status: 'Booked',
      createdAtMs: nowMs - 6 * HOUR_MS,
    },
    {
      id: 'SS-8P3X7N',
      offerId: 'off-02',
      slotId: 'slot-02a',
      learnerId: 'kabir',
      status: 'Booked',
      createdAtMs: nowMs - 5 * HOUR_MS,
    },
    {
      id: 'SS-2R6V9W',
      offerId: 'off-03',
      slotId: 'slot-03a',
      learnerId: 'meera',
      status: 'Booked',
      createdAtMs: nowMs - 4 * HOUR_MS,
    },
    // Aarav's 2 active learner bookings (1h45m -> 50% refund; 7h -> full refund)
    {
      id: 'SS-5T8L4C',
      offerId: 'off-05',
      slotId: 'slot-05a',
      learnerId: 'aarav',
      status: 'Booked',
      createdAtMs: nowMs - 3 * HOUR_MS,
    },
    {
      id: 'SS-9M4J2H',
      offerId: 'off-06',
      slotId: 'slot-06a',
      learnerId: 'aarav',
      status: 'Booked',
      createdAtMs: nowMs - 2 * HOUR_MS,
    },
    // Fully Booked offer (off-09) booked by Diya & Meera
    {
      id: 'SS-6W2N8Y',
      offerId: 'off-09',
      slotId: 'slot-09a',
      learnerId: 'diya',
      status: 'Booked',
      createdAtMs: nowMs - 8 * HOUR_MS,
    },
    {
      id: 'SS-1Q5Z9K',
      offerId: 'off-09',
      slotId: 'slot-09b',
      learnerId: 'meera',
      status: 'Booked',
      createdAtMs: nowMs - 7 * HOUR_MS,
    },
    {
      id: 'SS-7B3C6P',
      offerId: 'off-09',
      slotId: 'slot-09c',
      learnerId: 'meera',
      status: 'Booked',
      createdAtMs: nowMs - 6 * HOUR_MS,
    },
    // Completed unrated session for Aarav (rating test)
    {
      id: 'SS-4H8G1D',
      offerId: 'off-10',
      slotId: 'slot-10a',
      learnerId: 'aarav',
      status: 'Completed',
      createdAtMs: nowMs - 3 * DAY_MS,
      completedAtMs: nowMs - 2 * DAY_MS + 35 * MINUTE_MS,
    },
    // Completed rated sessions for Zoya so Zoya's balance is exactly 4
    {
      id: 'SS-3D7F5B',
      offerId: 'off-07',
      slotId: 'slot-07d',
      learnerId: 'zoya',
      status: 'Completed',
      createdAtMs: nowMs - 4 * DAY_MS,
      completedAtMs: nowMs - 3 * DAY_MS + 65 * MINUTE_MS,
      rating: 5,
    },
    {
      id: 'SS-9V2X4R',
      offerId: 'off-12',
      slotId: 'slot-12a',
      learnerId: 'zoya',
      status: 'Completed',
      createdAtMs: nowMs - 5 * DAY_MS,
      completedAtMs: nowMs - 4 * DAY_MS + 65 * MINUTE_MS,
      rating: 4,
    },
  ];

  const bookings: Booking[] = [];
  const ledger: LedgerEntry[] = [];
  let ledgerSeq = 1;

  for (const spec of bookingSpecs) {
    const offer = offerById.get(spec.offerId);
    const slot = slotById.get(spec.slotId);
    if (!offer || !slot) {
      throw new Error(`Invalid seed reference: ${spec.offerId} / ${spec.slotId}`);
    }

    const endMs = slot.startMs + offer.durationMin * MINUTE_MS;
    const booking: Booking = {
      id: spec.id,
      offerId: offer.id,
      slotId: slot.id,
      learnerId: spec.learnerId,
      mentorId: offer.mentorId,
      startMs: slot.startMs,
      endMs,
      cost: offer.cost,
      status: spec.status,
      createdAtMs: spec.createdAtMs,
      ...(spec.completedAtMs !== undefined ? { completedAtMs: spec.completedAtMs } : {}),
      ...(spec.rating !== undefined ? { rating: spec.rating } : {}),
    };

    bookings.push(booking);

    ledger.push({
      id: `led-${String(ledgerSeq++).padStart(3, '0')}`,
      memberId: spec.learnerId,
      type: 'booking',
      amount: -offer.cost,
      bookingId: booking.id,
      createdAtMs: spec.createdAtMs,
      note: `Booked "${offer.title}"`,
    });

    if (spec.status === 'Completed' && spec.completedAtMs !== undefined) {
      ledger.push({
        id: `led-${String(ledgerSeq++).padStart(3, '0')}`,
        memberId: offer.mentorId,
        type: 'earning',
        amount: offer.cost,
        bookingId: booking.id,
        createdAtMs: spec.completedAtMs,
        note: `Completed "${offer.title}"`,
      });
    }
  }

  return {
    members,
    offers,
    bookings,
    ledger,
    seededAtMs: nowMs,
    version: 1,
  };
}
