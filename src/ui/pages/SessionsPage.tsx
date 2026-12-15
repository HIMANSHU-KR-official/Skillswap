import { useMemo, useRef, useState } from 'react';
import { MINUTE_MS, type Booking } from '../../engine';
import { selectMySessions, useSkillSwapStore } from '../../store/useSkillSwapStore';
import { CancelSessionDialog } from '../components/CancelSessionDialog';
import { RatingControl } from '../components/RatingControl';
import { formatSlot } from '../formatTime';
import { getRouteHash } from '../router';

function statusBadgeClass(status: Booking['status']): string {
  switch (status) {
    case 'Booked':
      return 'status-chip status-chip--booked';
    case 'Completed':
      return 'status-chip status-chip--completed';
    case 'Cancelled':
      return 'status-chip status-chip--cancelled';
  }
}

export function SessionsPage() {
  const appState = useSkillSwapStore((s) => s.appState);
  const currentMemberId = useSkillSwapStore((s) => s.currentMemberId);
  const cancel = useSkillSwapStore((s) => s.cancel);
  const rate = useSkillSwapStore((s) => s.rate);

  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);

  const rawSessions = selectMySessions(currentMemberId, appState);

  // Order: Booked sessions first (soonest start first), then Completed and Cancelled (newest start first)
  const orderedSessions = useMemo(() => {
    const booked = rawSessions
      .filter((b) => b.status === 'Booked')
      .slice()
      .sort((a, b) => a.startMs - b.startMs);
    const past = rawSessions
      .filter((b) => b.status !== 'Booked')
      .slice()
      .sort((a, b) => b.startMs - a.startMs);
    return [...booked, ...past];
  }, [rawSessions]);

  const offerById = useMemo(
    () => new Map(appState.offers.map((o) => [o.id, o])),
    [appState.offers],
  );
  const memberById = useMemo(
    () => new Map(appState.members.map((m) => [m.id, m])),
    [appState.members],
  );

  const cancellingBooking =
    orderedSessions.find((b) => b.id === cancellingId) ?? null;

  const getDurationMin = (booking: Booking): number => {
    const offer = offerById.get(booking.offerId);
    if (offer) return offer.durationMin;
    return Math.round((booking.endMs - booking.startMs) / MINUTE_MS);
  };

  const handleOpenCancel = (bookingId: string, triggerEl: HTMLElement) => {
    returnFocusRef.current = triggerEl;
    setCancellingId(bookingId);
  };

  const handleCloseCancel = () => {
    setCancellingId(null);
    const trigger = returnFocusRef.current;
    returnFocusRef.current = null;
    requestAnimationFrame(() => {
      trigger?.focus();
    });
  };

  return (
    <section aria-labelledby="sessions-heading">
      <div className="page-header">
        <h1 id="sessions-heading" className="page-title">
          My sessions
        </h1>
        <p className="page-meta tabular-nums">
          {orderedSessions.length}{' '}
          {orderedSessions.length === 1 ? 'session' : 'sessions'}
        </p>
      </div>

      {orderedSessions.length === 0 ? (
        <div className="empty-state">
          <p>No sessions yet. Browse skills to book your first hour.</p>
          <a href={getRouteHash('marketplace')} className="btn btn-primary">
            Browse skills
          </a>
        </div>
      ) : (
        <ul className="sessions-list">
          {orderedSessions.map((booking) => {
            const offer = offerById.get(booking.offerId);
            const mentorName =
              memberById.get(booking.mentorId)?.name ?? 'Mentor';
            const title = offer?.title ?? 'Skill session';
            const durationMin = getDurationMin(booking);
            const formatted = formatSlot(booking.startMs, durationMin);

            return (
              <li key={booking.id} className="session-row">
                <div className="session-main">
                  <div className="session-top-line">
                    <span className={statusBadgeClass(booking.status)}>
                      {booking.status}
                    </span>
                    <span className="session-id tabular-nums">{booking.id}</span>
                  </div>

                  <h2 className="session-title">{title}</h2>

                  <div className="session-details tabular-nums">
                    <span>Mentor: {mentorName}</span>
                    <span>{formatted.fullLabel}</span>
                    <span>{durationMin} min</span>
                    <span>
                      {booking.cost}{' '}
                      {booking.cost === 1 ? 'credit' : 'credits'}
                    </span>
                  </div>

                  {booking.status === 'Cancelled' && (
                    <p className="session-refund-note tabular-nums">
                      Refund given: {booking.refund ?? 0}{' '}
                      {(booking.refund ?? 0) === 1 ? 'credit' : 'credits'}
                    </p>
                  )}
                </div>

                <div className="session-actions">
                  {booking.status === 'Booked' && (
                    <button
                      type="button"
                      className="btn"
                      onClick={(e) =>
                        handleOpenCancel(booking.id, e.currentTarget)
                      }
                    >
                      Cancel session
                    </button>
                  )}

                  {booking.status === 'Completed' && (
                    <RatingControl
                      bookingId={booking.id}
                      existingRating={booking.rating}
                      onSubmit={(id, value) => rate(id, value)}
                    />
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <CancelSessionDialog
        booking={cancellingBooking}
        skillTitle={
          cancellingBooking
            ? (offerById.get(cancellingBooking.offerId)?.title ?? 'Session')
            : ''
        }
        durationMin={cancellingBooking ? getDurationMin(cancellingBooking) : 60}
        onConfirm={(id) => cancel(id)}
        onClose={handleCloseCancel}
      />
    </section>
  );
}
