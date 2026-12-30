import { useEffect, useLayoutEffect, useState } from "react";
import { publishCart, watchClicks } from "../bridge";

/**
 * Name: nextQuantity
 * Purpose: Calculate the cart quantity after adding one chair.
 * Inputs:
 *   - quantity: Number of chairs before the addition.
 *
 * Output:
 *   - A number representing the updated chair count.
 */
function nextQuantity(quantity: number) {
  return quantity + 1;
}

/**
 * Name: FixturePage
 * Purpose: Render the fixed one-product bot fixture served at "/?fixture=bot", manage its cart and connect it to
 *   the event bridge. Its markup and behavior stay frozen so browser-runner experiments remain repeatable.
 * Inputs:
 *   - None
 *
 * Output:
 *   - A React element containing the product, cart status and Add to cart button.
 */
export function FixturePage() {
  const [details, setDetails] = useState(false);
  const [quantity, setQuantity] = useState(0);
  useLayoutEffect(watchClicks, []);

  /**
   * Name: reportQuantity
   * Purpose: Publish positive cart quantities after render, skipping the initial empty cart.
   * Inputs:
   *   - None
   *
   * Output:
   *   - None (void)
   */
  function reportQuantity() {
    if (quantity > 0) publishCart(quantity);
  }
  useEffect(reportQuantity, [quantity]);

  /**
   * Name: addToCart
   * Purpose: Queue a one-chair increase using the latest cart quantity.
   * Inputs:
   *   - None
   *
   * Output:
   *   - None (void)
   */
  function addToCart() {
    setQuantity(nextQuantity);
  }

  /**
   * Name: viewChair
   * Purpose: Open the single product from the bot fixture results.
   * Inputs:
   *   - None
   * Output:
   *   - None (void)
   */
  function viewChair() {
    setDetails(true);
  }

  return (
    <div className="fixture">
      <header>
        <strong>Chairly</strong>
        <span role="status">Cart ({quantity})</span>
      </header>
      <main>
        <img src="/chair.svg" alt="Black upholstered office chair with an oak frame" />
        <section>
          <small>OFFICE COLLECTION / 01</small>
          <h1>Alder chair</h1>
          {details && <p>A curved back, a solid oak frame and soft black upholstery.</p>}
          <b>$129</b>
          {details ? <button onClick={addToCart}>Add to cart</button>
            : <button onClick={viewChair}>View chair</button>}
        </section>
      </main>
    </div>
  );
}
