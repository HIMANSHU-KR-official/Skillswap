import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  CATEGORIES,
  getAverageRating,
  getOpenSlots,
  LEVELS,
  MINUTE_MS,
  type Booking,
} from '../../engine';
import {
  selectLedger,
  selectMentorBookings,
  useSkillSwapStore,
} from '../../store/useSkillSwapStore';
import {
  formatSlot,
  formatTimeOnly,
  toDateTimeLocalValue,
} from '../formatTime';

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

export function MentorDeskPage() {
  const appState = useSkillSwapStore((s) => s.appState);
  const currentMemberId = useSkillSwapStore((s) => s.currentMemberId);
  const createOffer = useSkillSwapStore((s) => s.createOffer);
  const complete = useSkillSwapStore((s) => s.complete);

  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 30_000);
    return () => window.clearInterval(timer);
  }, []);

  // Create offer form state
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<string>(CATEGORIES[0]);
  const [level, setLevel] = useState<string>(LEVELS[0]);
  const [durationMin, setDurationMin] = useState<number>(60);
  const [cost, setCost] = useState<number>(2);
  const [slotInput, setSlotInput] = useState<string>('');
  const [slotStartsMs, setSlotStartsMs] = useState<number[]>([]);
  const [formError, setFormError] = useState<string | null>(null);

  const ledger = selectLedger(currentMemberId, appState);
  const mentorBookings = selectMentorBookings(currentMemberId, appState);

  const earnedCredits = useMemo(
    () =>
      ledger
        .filter((entry) => entry.type === 'earning')
        .reduce((sum, entry) => sum + entry.amount, 0),
    [ledger],
  );

  const completedCount = useMemo(
    () => mentorBookings.filter((b) => b.status === 'Completed').length,
    [mentorBookings],
  );

  const myOffers = useMemo(
    () => appState.offers.filter((o) => o.mentorId === currentMemberId),
    [appState.offers, currentMemberId],
  );

  const offerById = useMemo(
    () => new Map(appState.offers.map((o) => [o.id, o])),
    [appState.offers],
  );

  const memberById = useMemo(
    () => new Map(appState.members.map((m) => [m.id, m])),
    [appState.members],
  );

  const handleAddSlot = () => {
    if (!slotInput) {
      setFormError('Choose a date and time before adding a slot.');
      return;
    }
    const parsedMs = new Date(slotInput).getTime();
    if (!Number.isFinite(parsedMs)) {
      setFormError('Enter a valid date and time.');
      return;
    }
    setFormError(null);
    setSlotStartsMs((prev) => [...prev, parsedMs].sort((a, b) => a - b));
    setSlotInput('');
  };

  const handleRemoveSlot = (indexToRemove: number) => {
    setSlotStartsMs((prev) => prev.filter((_, idx) => idx !== indexToRemove));
  };

  const handleSubmitOffer = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const res = createOffer({
      title,
      category,
      level,
      durationMin,
      cost,
      slotStartsMs,
    });
    if (!res.ok) {
      setFormError(res.error);
      return;
    }
    setFormError(null);
    setTitle('');
    setCategory(CATEGORIES[0]);
    setLevel(LEVELS[0]);
    setDurationMin(60);
    setCost(2);
    setSlotInput('');
    setSlotStartsMs([]);
  };

  const getDurationMin = (booking: Booking): number => {
    const offer = offerById.get(booking.offerId);
    if (offer) return offer.durationMin;
    return Math.round((booking.endMs - booking.startMs) / MINUTE_MS);
  };

  return (
    <section aria-labelledby="mentor-heading">
      <div className="page-header">
        <h1 id="mentor-heading" className="page-title">
          Mentor desk
        </h1>
        <p className="page-meta tabular-nums">
          {myOffers.length} {myOffers.length === 1 ? 'offer' : 'offers'}
        </p>
      </div>

      <div className="mentor-summary-bar tabular-nums">
        <div className="mentor-stat">
          <span>Earned so far:</span>
          <strong className="mentor-stat-mint">
            {earnedCredits} {earnedCredits === 1 ? 'credit' : 'credits'}
          </strong>
        </div>
        <div className="mentor-stat">
          <span>Completed sessions:</span>
          <strong>{completedCount}</strong>
        </div>
      </div>

      <div className="mentor-grid">
        <section className="mentor-panel" aria-labelledby="create-offer-heading">
          <h2 id="create-offer-heading" className="section-heading">
            Create an offer
          </h2>

          <form className="offer-form" onSubmit={handleSubmitOffer} noValidate>
            <div className="form-field">
              <label htmlFor="offer-title">Title</label>
              <input
                id="offer-title"
                type="text"
                className="input-control"
                placeholder="e.g. React State Debugging"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            <div className="form-grid-2">
              <div className="form-field">
                <label htmlFor="offer-category">Category</label>
                <select
                  id="offer-category"
                  className="select-control"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label htmlFor="offer-level">Level</label>
                <select
                  id="offer-level"
                  className="select-control"
                  value={level}
                  onChange={(e) => setLevel(e.target.value)}
                >
                  {LEVELS.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {lvl}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label htmlFor="offer-duration">Duration</label>
                <select
                  id="offer-duration"
                  className="select-control"
                  value={durationMin}
                  onChange={(e) => setDurationMin(Number(e.target.value))}
                >
                  <option value={30}>30 min</option>
                  <option value={60}>60 min</option>
                </select>
              </div>

              <div className="form-field">
                <label htmlFor="offer-cost">Credit cost</label>
                <select
                  id="offer-cost"
                  className="select-control"
                  value={cost}
                  onChange={(e) => setCost(Number(e.target.value))}
                >
                  {[1, 2, 3, 4, 5].map((value) => (
                    <option key={value} value={value}>
                      {value} {value === 1 ? 'credit' : 'credits'}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-field">
              <label htmlFor="offer-slot-datetime">Time slots</label>
              <div className="slot-adder-row">
                <input
                  id="offer-slot-datetime"
                  type="datetime-local"
                  className="input-control tabular-nums"
                  min={toDateTimeLocalValue(nowMs)}
                  value={slotInput}
                  onChange={(e) => setSlotInput(e.target.value)}
                />
                <button
                  type="button"
                  className="btn"
                  onClick={handleAddSlot}
                >
                  Add slot
                </button>
              </div>
            </div>

            {slotStartsMs.length > 0 && (
              <ul className="draft-slots-list" aria-label="Added time slots">
                {slotStartsMs.map((startMs, index) => (
                  <li key={`${startMs}-${index}`} className="draft-slot-item">
                    <span className="tabular-nums">
                      {formatSlot(startMs, durationMin).fullLabel}
                    </span>
                    <button
                      type="button"
                      className="btn btn-ghost"
                      onClick={() => handleRemoveSlot(index)}
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            )}

            {formError && (
              <div className="inline-error" role="alert">
                {formError}
              </div>
            )}

            <button type="submit" className="btn btn-primary">
              Create offer
            </button>
          </form>
        </section>

        <section className="mentor-panel" aria-labelledby="your-offers-heading">
          <h2 id="your-offers-heading" className="section-heading">
            Your offers
          </h2>

          {myOffers.length === 0 ? (
            <div className="empty-state">
              <p>
                No offers yet. Create your first skill offer using the form to
                start mentoring.
              </p>
            </div>
          ) : (
            <ul className="mentor-offers-list">
              {myOffers.map((offer) => {
                const openCount = getOpenSlots(offer, nowMs).length;
                const avgRating = getAverageRating(appState, offer.id);
                return (
                  <li key={offer.id} className="mentor-offer-item">
                    <div className="mentor-offer-top">
                      <span className="mentor-offer-title">{offer.title}</span>
                      <span className="mentor-offer-cost tabular-nums">
                        {offer.cost} cr
                      </span>
                    </div>
                    <div className="mentor-offer-meta tabular-nums">
                      <span>{offer.category}</span>
                      <span>{offer.level}</span>
                      <span>{offer.durationMin} min</span>
                      <span>
                        {openCount === 0 ? 'Fully booked' : `${openCount} open`}
                      </span>
                      <span>
                        Rating: {avgRating !== null ? avgRating.toFixed(1) : 'New'}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      <section aria-labelledby="mentor-bookings-heading">
        <h2 id="mentor-bookings-heading" className="section-heading">
          Bookings on your offers
        </h2>

        {mentorBookings.length === 0 ? (
          <div className="empty-state">
            <p>No bookings on your offers yet.</p>
          </div>
        ) : (
          <ul className="sessions-list">
            {mentorBookings.map((booking) => {
              const offer = offerById.get(booking.offerId);
              const learnerName =
                memberById.get(booking.learnerId)?.name ?? 'Learner';
              const skillTitle = offer?.title ?? 'Skill session';
              const duration = getDurationMin(booking);
              const formatted = formatSlot(booking.startMs, duration);
              const canComplete = nowMs >= booking.startMs;

              return (
                <li key={booking.id} className="session-row">
                  <div className="session-main">
                    <div className="session-top-line">
                      <span className={statusBadgeClass(booking.status)}>
                        {booking.status}
                      </span>
                      <span className="session-id tabular-nums">
                        {booking.id}
                      </span>
                    </div>

                    <h3 className="session-title">{skillTitle}</h3>

                    <div className="session-details tabular-nums">
                      <span>Learner: {learnerName}</span>
                      <span>{formatted.fullLabel}</span>
                      <span>{duration} min</span>
                      <span>
                        {booking.cost}{' '}
                        {booking.cost === 1 ? 'credit' : 'credits'}
                      </span>
                    </div>
                  </div>

                  {booking.status === 'Booked' && (
                    <div className="mentor-action-group">
                      <button
                        type="button"
                        className="btn btn-primary"
                        disabled={!canComplete}
                        onClick={() => complete(booking.id)}
                      >
                        Mark as completed
                      </button>
                      {!canComplete && (
                        <span className="mentor-helper-text tabular-nums">
                          Available after it starts at{' '}
                          {formatTimeOnly(booking.startMs)}
                        </span>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </section>
  );
}
