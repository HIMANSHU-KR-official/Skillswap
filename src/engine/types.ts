export const CATEGORIES = [
  'Languages',
  'Coding',
  'Music',
  'Design',
  'Academics',
  'Wellness',
  'Creative Writing',
  'Career',
] as const;

export type Category = (typeof CATEGORIES)[number];

export const LEVELS = ['Beginner', 'Intermediate', 'Advanced'] as const;

export type Level = (typeof LEVELS)[number];

export type DurationMin = 30 | 60;
export type CreditCost = 1 | 2 | 3 | 4 | 5;
export type RatingValue = 1 | 2 | 3 | 4 | 5;

export interface Member {
  id: string;
  name: string;
  avatarHue: number;
}

export interface Slot {
  id: string;
  startMs: number;
  bookingId: string | null;
}

export interface Offer {
  id: string;
  mentorId: string;
  title: string;
  category: Category;
  level: Level;
  durationMin: DurationMin;
  cost: CreditCost;
  slots: Slot[];
  seedRatingSum: number;
  seedRatingCount: number;
}

export type BookingStatus = 'Booked' | 'Completed' | 'Cancelled';

export interface Booking {
  id: string;
  offerId: string;
  slotId: string;
  learnerId: string;
  mentorId: string;
  startMs: number;
  endMs: number;
  cost: CreditCost;
  status: BookingStatus;
  createdAtMs: number;
  cancelledAtMs?: number;
  refund?: number;
  completedAtMs?: number;
  rating?: RatingValue;
}

export type LedgerEntryType = 'booking' | 'refund' | 'earning';

export interface LedgerEntry {
  id: string;
  memberId: string;
  type: LedgerEntryType;
  amount: number;
  bookingId: string;
  createdAtMs: number;
  note: string;
}

export interface AppState {
  members: Member[];
  offers: Offer[];
  bookings: Booking[];
  ledger: LedgerEntry[];
  seededAtMs: number;
  version: number;
}

export type Result<T = Record<string, never>> =
  | ({ ok: true; state: AppState } & T)
  | { ok: false; error: string };

export interface BookSlotInput {
  learnerId: string;
  offerId: string;
  slotId: string;
}

export interface CancelBookingInput {
  learnerId: string;
  bookingId: string;
}

export interface CompleteSessionInput {
  mentorId: string;
  bookingId: string;
}

export interface RateSessionInput {
  learnerId: string;
  bookingId: string;
  value: number;
}

export interface CreateOfferInput {
  mentorId: string;
  title: string;
  category: string;
  level: string;
  durationMin: number;
  cost: number;
  slotStartsMs: number[];
}

export type MarketplaceSort = 'cost-asc' | 'cost-desc' | 'rating-high' | 'rating-low';

export interface MarketplaceQuery {
  query?: string;
  category?: Category | 'All' | '';
  level?: Level | 'All' | '';
  sort?: MarketplaceSort;
}

export interface IntegrityReport {
  perMember: Record<string, boolean>;
  conservation: boolean;
  ok: boolean;
}
