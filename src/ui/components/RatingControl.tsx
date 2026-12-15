import { useId, useState } from 'react';

interface RatingControlProps {
  bookingId: string;
  existingRating?: number;
  onSubmit: (bookingId: string, value: number) => { ok: boolean; error?: string };
}

export function RatingControl({
  bookingId,
  existingRating,
  onSubmit,
}: RatingControlProps) {
  const groupName = useId();
  const [selected, setSelected] = useState<number>(5);

  if (existingRating !== undefined) {
    return (
      <div className="rating-readonly tabular-nums" aria-label={`Rated ${existingRating} out of 5`}>
        <span className="rating-star-accent" aria-hidden="true">
          ★
        </span>
        <span>Rated {existingRating}/5</span>
      </div>
    );
  }

  return (
    <form
      className="rating-form"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(bookingId, selected);
      }}
    >
      <fieldset className="rating-fieldset">
        <legend className="sr-only">Rate session from 1 to 5 stars</legend>
        {[1, 2, 3, 4, 5].map((value) => (
          <label
            key={value}
            className={`rating-option tabular-nums ${
              selected === value ? 'rating-option--active' : ''
            }`}
          >
            <input
              type="radio"
              name={groupName}
              value={value}
              checked={selected === value}
              onChange={() => setSelected(value)}
            />
            <span>{value}★</span>
          </label>
        ))}
      </fieldset>
      <button type="submit" className="btn btn-primary">
        Submit rating
      </button>
    </form>
  );
}
