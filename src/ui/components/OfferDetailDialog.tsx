import { useEffect, useMemo, useRef, useState } from 'react';
import { getAverageRating, getOpenSlots, type Booking, type Offer } from '../../engine';
import { selectBalance, useSkillSwapStore } from '../../store/useSkillSwapStore';
import { triggerCoinFlight } from '../coinFlight';
import { formatSlot } from '../formatTime';

interface OfferDetailDialogProps {
  offer: Offer | null;
  onClose: () => void;
}

type SlotStatus = 'Open' | 'Taken' | 'Booked by you' | 'Past';

interface ConfirmedSummary {
  bookingId: string;
  startMs: number;
  newBalance: number;
}

function getSlotStatus(
  slotBookingId: string | null,
  startMs: number,
  nowMs: number,
  currentMemberId: string,
  bookingById: Map<string, Booking>,
): SlotStatus {
  if (slotBookingId !== null) {
    const booking = bookingById.get(slotBookingId);
    if (booking && booking.learnerId === currentMemberId) {
      return 'Booked by you';
    }
    return 'Taken';
  }
  if (startMs <= nowMs) {
    return 'Past';
  }
  return 'Open';
}

export function OfferDetailDialog({ offer, onClose }: OfferDetailDialogProps) {
  const appState = useSkillSwapStore((s) => s.appState);
  const currentMemberId = useSkillSwapStore((s) => s.currentMemberId);
  const book = useSkillSwapStore((s) => s.book);

  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);
  const [inlineError, setInlineError] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState<ConfirmedSummary | null>(null);

  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const bookBtnRef = useRef<HTMLButtonElement | null>(null);
  const slotButtonRefs = useRef(new Map<string, HTMLButtonElement>());
  const nowMs = Date.now();

  const isOwnOffer = offer ? offer.mentorId === currentMemberId : false;

  const sortedSlots = useMemo(() => {
    if (!offer) return [];
    return offer.slots.slice().sort((a, b) => a.startMs - b.startMs);
  }, [offer]);

  const bookingById = useMemo(
    () => new Map(appState.bookings.map((b) => [b.id, b])),
    [appState.bookings],
  );

  // Reset dialog local state whenever the inspected offer or member changes
  useEffect(() => {
    setInlineError(null);
    setConfirmed(null);
    if (!offer) {
      setSelectedSlotId(null);
      return;
    }
    const open = getOpenSlots(offer, Date.now());
    setSelectedSlotId(open[0]?.id ?? null);
  }, [offer?.id, currentMemberId]);

  useEffect(() => {
    if (!offer) return;
    closeBtnRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [offer, onClose]);

  if (!offer) return null;

  const mentorName =
    appState.members.find((m) => m.id === offer.mentorId)?.name ?? 'Mentor';
  const avgRating = getAverageRating(appState, offer.id);
  const openCount = getOpenSlots(offer, nowMs).length;

  const handleBook = () => {
    if (!selectedSlotId) return;
    const sourceEl =
      slotButtonRefs.current.get(selectedSlotId) ?? bookBtnRef.current;
    const res = book(offer.id, selectedSlotId);
    if (!res.ok) {
      setInlineError(res.error);
      return;
    }
    triggerCoinFlight(sourceEl);
    const updatedState = useSkillSwapStore.getState().appState;
    setInlineError(null);
    setConfirmed({
      bookingId: res.bookingId,
      startMs: res.booking.startMs,
      newBalance: selectBalance(updatedState, currentMemberId),
    });
  };

  return (
    <div
      className="dialog-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="dialog-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="offer-dialog-title"
      >
        <div className="dialog-header">
          <div>
            <h2 id="offer-dialog-title" className="dialog-title">
              {offer.title}
            </h2>
            <p className="dialog-subtitle tabular-nums">
              Mentor: {mentorName} | {offer.category} | {offer.level} |{' '}
              {offer.durationMin} min | {offer.cost}{' '}
              {offer.cost === 1 ? 'credit' : 'credits'} | Rating:{' '}
              {avgRating !== null ? avgRating.toFixed(1) : 'New'}
            </p>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            className="btn btn-ghost"
            onClick={onClose}
          >
            Close
          </button>
        </div>

        {confirmed ? (
          <div className="booking-confirm-box">
            <h3>Session booked</h3>
            <dl className="confirm-dl">
              <dt>Booking ID</dt>
              <dd className="tabular-nums">{confirmed.bookingId}</dd>
              <dt>Skill</dt>
              <dd>{offer.title}</dd>
              <dt>Time</dt>
              <dd className="tabular-nums">
                {formatSlot(confirmed.startMs, offer.durationMin).fullLabel}
              </dd>
              <dt>New balance</dt>
              <dd className="tabular-nums">
                {confirmed.newBalance}{' '}
                {confirmed.newBalance === 1 ? 'credit' : 'credits'}
              </dd>
            </dl>
            <div className="dialog-actions">
              <button type="button" className="btn btn-primary" onClick={onClose}>
                Done
              </button>
            </div>
          </div>
        ) : (
          <>
            {isOwnOffer && (
              <p className="dialog-note">You can&apos;t book your own offer.</p>
            )}

            <ul className="slot-list" aria-label="Available time slots">
              {sortedSlots.map((slot) => {
                const status = getSlotStatus(
                  slot.bookingId,
                  slot.startMs,
                  nowMs,
                  currentMemberId,
                  bookingById,
                );
                const formatted = formatSlot(slot.startMs, offer.durationMin);
                const canSelect = status === 'Open' && !isOwnOffer;
                const isSelected = canSelect && selectedSlotId === slot.id;
                const statusClass =
                  status === 'Open'
                    ? 'slot-status--open'
                    : status === 'Booked by you'
                      ? 'slot-status--yours'
                      : status === 'Taken'
                        ? 'slot-status--taken'
                        : 'slot-status--past';

                return (
                  <li key={slot.id}>
                    {canSelect ? (
                      <button
                        ref={(el) => {
                          if (el) {
                            slotButtonRefs.current.set(slot.id, el);
                          } else {
                            slotButtonRefs.current.delete(slot.id);
                          }
                        }}
                        type="button"
                        className={`slot-row slot-row--selectable ${
                          isSelected ? 'slot-row--selected' : ''
                        }`}
                        aria-pressed={isSelected}
                        onClick={() => {
                          setSelectedSlotId(slot.id);
                          setInlineError(null);
                        }}
                      >
                        <span className="slot-datetime">
                          <span className="slot-day-date tabular-nums">
                            {formatted.day} {formatted.date}
                          </span>
                          <span className="slot-time-range tabular-nums">
                            {formatted.timeRange}
                          </span>
                        </span>
                        <span className={`slot-status ${statusClass}`}>{status}</span>
                      </button>
                    ) : (
                      <div className="slot-row slot-row--disabled">
                        <span className="slot-datetime">
                          <span className="slot-day-date tabular-nums">
                            {formatted.day} {formatted.date}
                          </span>
                          <span className="slot-time-range tabular-nums">
                            {formatted.timeRange}
                          </span>
                        </span>
                        <span className={`slot-status ${statusClass}`}>{status}</span>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>

            {inlineError && (
              <div className="inline-error" role="alert">
                {inlineError}
              </div>
            )}

            {!isOwnOffer && (
              <div className="dialog-actions">
                <button type="button" className="btn btn-ghost" onClick={onClose}>
                  Cancel
                </button>
                <button
                  ref={bookBtnRef}
                  type="button"
                  className="btn btn-primary"
                  disabled={!selectedSlotId || openCount === 0}
                  onClick={handleBook}
                >
                  {openCount === 0 ? 'Fully booked' : 'Book this slot'}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
