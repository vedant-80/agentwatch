/**
 * Name: Stars
 * Purpose: Show a star rating with an accessible text equivalent.
 * Inputs:
 *   - rating: Average or individual rating from 0 to 5; drawn rounded to the nearest whole star.
 *   - count: Optional number of reviews behind an average rating.
 *
 * Output:
 *   - A span element such as "★★★★☆ 4.5 (212)" labeled "Rated 4.5 out of 5 from 212 reviews".
 */
export function Stars({ rating, count }: { rating: number; count?: number }) {
  const filled = Math.round(rating);
  const label = `Rated ${rating} out of 5${count === undefined ? "" : ` from ${count} reviews`}`;
  return (
    <span className="stars" role="img" aria-label={label}>
      <span aria-hidden="true">{"★".repeat(filled)}<span className="stars-empty">{"★".repeat(5 - filled)}</span></span>
      {count !== undefined && <span className="stars-count" aria-hidden="true"> {rating.toFixed(1)} ({count})</span>}
    </span>
  );
}
