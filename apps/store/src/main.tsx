import { useEffect, useLayoutEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { publishCart, watchClicks } from "./bridge";
import "./style.css";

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
 * Name: Store
 * Purpose: Render Chairly, manage its cart and connect the embedded store to the event bridge.
 * Inputs:
 *   - None
 *
 * Output:
 *   - A React element containing the product, cart status and Add to cart button.
 */
function Store() {
  const [details, setDetails] = useState(new URLSearchParams(location.search).get("fixture") !== "bot");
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
    <>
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
    </>
  );
}

createRoot(document.getElementById("root")!).render(<Store />);
