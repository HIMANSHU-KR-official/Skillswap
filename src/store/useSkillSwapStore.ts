import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import {
  bookSlot,
  cancelBooking,
  completeSession,
  createOffer as engineCreateOffer,
  getBalance,
  rateSession,
  type AppState,
  type Booking,
  type CreateOfferInput,
  type LedgerEntry,
  type Offer,
  type RatingValue,
  type Result,
} from '../engine';
import { createSeed, DEFAULT_MEMBER_ID } from '../seed/seed';

export const STORAGE_KEY = 'skillswap:v1';
const PERSIST_VERSION = 1;

export interface Toast {
  id: string;
  kind: 'success' | 'error';
  message: string;
}

export type NewOfferInput = Omit<CreateOfferInput, 'mentorId'>;

export interface SkillSwapStore {
  appState: AppState;
  currentMemberId: string;
  toasts: Toast[];
  book: (
    offerId: string,
    slotId: string,
  ) => Result<{ bookingId: string; booking: Booking }>;
  cancel: (
    bookingId: string,
  ) => Result<{ refund: number; fee: number; booking: Booking }>;
  complete: (
    bookingId: string,
  ) => Result<{ earning: number; booking: Booking }>;
  rate: (
    bookingId: string,
    value: number,
  ) => Result<{ rating: RatingValue; booking: Booking }>;
  createOffer: (input: NewOfferInput) => Result<{ offer: Offer }>;
  switchMember: (id: string) => void;
  resetDemo: () => void;
  dismissToast: (id: string) => void;
}

interface PersistedSlice {
  appState: AppState;
  currentMemberId: string;
}

function isObjectRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isValidAppState(value: unknown): value is AppState {
  if (!isObjectRecord(value)) return false;
  return (
    value.version === PERSIST_VERSION &&
    typeof value.seededAtMs === 'number' &&
    Array.isArray(value.members) &&
    value.members.length > 0 &&
    Array.isArray(value.offers) &&
    Array.isArray(value.bookings) &&
    Array.isArray(value.ledger)
  );
}

function isValidPersistedSlice(value: unknown): value is PersistedSlice {
  if (!isObjectRecord(value)) return false;
  if (!isValidAppState(value.appState)) return false;
  if (typeof value.currentMemberId !== 'string') return false;
  return value.appState.members.some((m) => m.id === value.currentMemberId);
}

function getBrowserLocalStorage(): Storage | null {
  try {
    if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis) {
      return globalThis.localStorage ?? null;
    }
    return null;
  } catch {
    return null;
  }
}

function createSafeStateStorage(): StateStorage {
  return {
    getItem: (name: string): string | null => {
      const storage = getBrowserLocalStorage();
      if (!storage) return null;
      try {
        const raw = storage.getItem(name);
        if (!raw) return null;
        const parsed: unknown = JSON.parse(raw);
        if (!isObjectRecord(parsed)) return null;
        if (parsed.version !== PERSIST_VERSION) return null;
        if (!isValidPersistedSlice(parsed.state)) return null;
        return raw;
      } catch {
        return null;
      }
    },
    setItem: (name: string, value: string): void => {
      const storage = getBrowserLocalStorage();
      if (!storage) return;
      try {
        storage.setItem(name, value);
      } catch {
        // Ignore quota or restricted storage errors
      }
    },
    removeItem: (name: string): void => {
      const storage = getBrowserLocalStorage();
      if (!storage) return;
      try {
        storage.removeItem(name);
      } catch {
        // Ignore restricted storage errors
      }
    },
  };
}

let toastCounter = 0;

function makeToast(kind: Toast['kind'], message: string): Toast {
  toastCounter += 1;
  return {
    id: `toast-${Date.now()}-${toastCounter}`,
    kind,
    message,
  };
}

function createFreshPersistedDefaults(): PersistedSlice {
  return {
    appState: createSeed(Date.now()),
    currentMemberId: DEFAULT_MEMBER_ID,
  };
}

export const useSkillSwapStore = create<SkillSwapStore>()(
  persist(
    (set, get) => ({
      ...createFreshPersistedDefaults(),
      toasts: [],

      book: (offerId, slotId) => {
        const { appState, currentMemberId, toasts } = get();
        const res = bookSlot(
          appState,
          { learnerId: currentMemberId, offerId, slotId },
          Date.now(),
          Math.random,
        );
        if (!res.ok) {
          set({ toasts: [...toasts, makeToast('error', res.error)] });
          return res;
        }
        set({
          appState: res.state,
          toasts: [
            ...toasts,
            makeToast('success', `Session booked. ID ${res.bookingId}`),
          ],
        });
        return res;
      },

      cancel: (bookingId) => {
        const { appState, currentMemberId, toasts } = get();
        const res = cancelBooking(
          appState,
          { learnerId: currentMemberId, bookingId },
          Date.now(),
        );
        if (!res.ok) {
          set({ toasts: [...toasts, makeToast('error', res.error)] });
          return res;
        }
        const refundText =
          res.refund === 1 ? '1 credit refunded.' : `${res.refund} credits refunded.`;
        set({
          appState: res.state,
          toasts: [
            ...toasts,
            makeToast('success', `Session cancelled. ${refundText}`),
          ],
        });
        return res;
      },

      complete: (bookingId) => {
        const { appState, currentMemberId, toasts } = get();
        const res = completeSession(
          appState,
          { mentorId: currentMemberId, bookingId },
          Date.now(),
        );
        if (!res.ok) {
          set({ toasts: [...toasts, makeToast('error', res.error)] });
          return res;
        }
        const creditWord = res.earning === 1 ? 'credit' : 'credits';
        set({
          appState: res.state,
          toasts: [
            ...toasts,
            makeToast(
              'success',
              `Session marked as completed. +${res.earning} ${creditWord} earned.`,
            ),
          ],
        });
        return res;
      },

      rate: (bookingId, value) => {
        const { appState, currentMemberId, toasts } = get();
        const res = rateSession(
          appState,
          { learnerId: currentMemberId, bookingId, value },
          Date.now(),
        );
        if (!res.ok) {
          set({ toasts: [...toasts, makeToast('error', res.error)] });
          return res;
        }
        set({
          appState: res.state,
          toasts: [
            ...toasts,
            makeToast('success', `Rating submitted (${res.rating}/5).`),
          ],
        });
        return res;
      },

      createOffer: (input) => {
        const { appState, currentMemberId, toasts } = get();
        const res = engineCreateOffer(
          appState,
          { ...input, mentorId: currentMemberId },
          Date.now(),
        );
        if (!res.ok) {
          set({ toasts: [...toasts, makeToast('error', res.error)] });
          return res;
        }
        set({
          appState: res.state,
          toasts: [
            ...toasts,
            makeToast('success', `Offer "${res.offer.title}" created.`),
          ],
        });
        return res;
      },

      switchMember: (id) => {
        const { appState, toasts } = get();
        const member = appState.members.find((m) => m.id === id);
        if (!member) {
          set({
            toasts: [...toasts, makeToast('error', 'Member not found.')],
          });
          return;
        }
        set({ currentMemberId: member.id });
      },

      resetDemo: () => {
        const { currentMemberId, toasts } = get();
        const fresh = createSeed(Date.now());
        const memberStillExists = fresh.members.some((m) => m.id === currentMemberId);
        set({
          appState: fresh,
          currentMemberId: memberStillExists ? currentMemberId : DEFAULT_MEMBER_ID,
          toasts: [
            ...toasts,
            makeToast('success', 'Demo reset with fresh sessions.'),
          ],
        });
      },

      dismissToast: (id) => {
        set((state) => ({
          toasts: state.toasts.filter((t) => t.id !== id),
        }));
      },
    }),
    {
      name: STORAGE_KEY,
      version: PERSIST_VERSION,
      storage: createJSONStorage(createSafeStateStorage),
      partialize: (state): PersistedSlice => ({
        appState: state.appState,
        currentMemberId: state.currentMemberId,
      }),
      merge: (persistedState, currentState): SkillSwapStore => {
        if (isValidPersistedSlice(persistedState)) {
          return {
            ...currentState,
            appState: persistedState.appState,
            currentMemberId: persistedState.currentMemberId,
          };
        }
        return {
          ...currentState,
          ...createFreshPersistedDefaults(),
        };
      },
    },
  ),
);

export function selectBalance(state: AppState, memberId: string): number {
  return getBalance(state, memberId);
}

export function selectLedger(
  memberId: string,
  state: AppState = useSkillSwapStore.getState().appState,
): LedgerEntry[] {
  return state.ledger
    .map((entry, index) => ({ entry, index }))
    .filter(({ entry }) => entry.memberId === memberId)
    .sort((a, b) => {
      if (b.entry.createdAtMs !== a.entry.createdAtMs) {
        return b.entry.createdAtMs - a.entry.createdAtMs;
      }
      return b.index - a.index;
    })
    .map(({ entry }) => entry);
}

export function selectMySessions(
  memberId: string,
  state: AppState = useSkillSwapStore.getState().appState,
): Booking[] {
  return state.bookings
    .filter((booking) => booking.learnerId === memberId)
    .slice()
    .sort((a, b) => b.startMs - a.startMs);
}

export function selectMentorBookings(
  memberId: string,
  state: AppState = useSkillSwapStore.getState().appState,
): Booking[] {
  const mentorOfferIds = new Set(
    state.offers.filter((offer) => offer.mentorId === memberId).map((offer) => offer.id),
  );
  return state.bookings
    .filter((booking) => mentorOfferIds.has(booking.offerId))
    .slice()
    .sort((a, b) => a.startMs - b.startMs);
}
