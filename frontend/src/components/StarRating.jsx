// Clickable stars when onChange is given, read-only otherwise.
export default function StarRating({ value = 0, onChange, size = 22 }) {
  return (
    <span className="stars" role={onChange ? 'radiogroup' : 'img'} aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) =>
        onChange ? (
          <button
            key={n}
            type="button"
            className={n <= value ? 'star on' : 'star'}
            style={{ fontSize: size }}
            onClick={() => onChange(n)}
            aria-label={`${n} star${n > 1 ? 's' : ''}`}
          >
            ★
          </button>
        ) : (
          <span key={n} className={n <= Math.round(value) ? 'star on' : 'star'} style={{ fontSize: size }}>
            ★
          </span>
        )
      )}
    </span>
  );
}

// Shows "4.5" or "No ratings yet" next to stars
export function RatingValue({ value }) {
  if (value === null || value === undefined) return <span className="muted">No ratings yet</span>;
  return (
    <span className="rating-value">
      <StarRating value={value} size={16} /> <strong>{value}</strong>
    </span>
  );
}
