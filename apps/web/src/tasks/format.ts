/**
 * Name: dollars
 * Purpose: Format a cent amount as US dollars for result text. Purchase records carry integer cents, so any
 *   task or panel that shows a price uses this one format.
 * Inputs:
 *   - cents: An integer amount in cents.
 *
 * Output:
 *   - A string such as "$149.99".
 */
export function dollars(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

/**
 * Name: titleCase
 * Purpose: Capitalize an identifier for display, such as "black" to "Black".
 * Inputs:
 *   - value: A lowercase identifier.
 *
 * Output:
 *   - The value with its first letter capitalized.
 */
export function titleCase(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}
