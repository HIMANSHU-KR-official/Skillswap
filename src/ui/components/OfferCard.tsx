import type { Offer } from '../../engine';

interface OfferCardProps {
  offer: Offer;
  mentorName: string;
  averageRating: number | null;
  openSlotCount: number;
  isOwnOffer: boolean;
  onOpenDetail: (offerId: string, triggerEl: HTMLElement | null) => void;
}

export function OfferCard({
  offer,
  mentorName,
  averageRating,
  openSlotCount,
  isOwnOffer,
  onOpenDetail,
}: OfferCardProps) {
  const isFullyBooked = openSlotCount === 0;

  return (
    <article className={`offer-card ${isFullyBooked ? 'offer-card--full' : ''}`}>
      <div className="offer-card-top">
        <div className="offer-meta-row">
          <span className="offer-tag">{offer.category}</span>
          <span className="offer-tag">{offer.level}</span>
          <span className="offer-tag tabular-nums">{offer.durationMin} min</span>
        </div>

        <div
          className="coin-stack"
          aria-label={`Cost: ${offer.cost} ${offer.cost === 1 ? 'credit' : 'credits'}`}
        >
          <span className="coin-pips" aria-hidden="true">
            {Array.from({ length: offer.cost }, (_, idx) => (
              <span key={idx} className="coin-pip" />
            ))}
          </span>
          <span className="coin-cost-label tabular-nums">{offer.cost} cr</span>
        </div>
      </div>

      <div>
        <button
          type="button"
          className="offer-title-btn"
          onClick={(e) => onOpenDetail(offer.id, e.currentTarget)}
        >
          <h2 className="offer-title">{offer.title}</h2>
        </button>
        <p className="offer-mentor">with {mentorName}</p>
      </div>

      <div className="offer-card-footer">
        <div className="offer-stats">
          <span className="tabular-nums">
            Rating: {averageRating !== null ? averageRating.toFixed(1) : 'New'}
          </span>
          <span
            className={`offer-availability tabular-nums ${
              isFullyBooked ? 'offer-availability--full' : ''
            }`}
          >
            {isFullyBooked ? 'Fully booked' : `${openSlotCount} open`}
          </span>
        </div>

        {isOwnOffer ? (
          <span className="own-offer-badge">Your offer</span>
        ) : (
          <button
            type="button"
            className={`btn ${isFullyBooked ? '' : 'btn-primary'}`}
            disabled={isFullyBooked}
            onClick={(e) => onOpenDetail(offer.id, e.currentTarget)}
          >
            {isFullyBooked ? 'Fully booked' : 'Choose a slot'}
          </button>
        )}
      </div>
    </article>
  );
}
