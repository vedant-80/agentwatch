import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { publishCart, watchClicks } from "./bridge";
import "./style.css";

function Store() {
  const [quantity, setQuantity] = useState(0);
  useEffect(watchClicks, []);
  useEffect(() => {
    if (quantity > 0) publishCart(quantity);
  }, [quantity]);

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
          <p>A curved back, a solid oak frame and soft black upholstery.</p>
          <b>$129</b>
          <button onClick={() => setQuantity(count => count + 1)}>Add to cart</button>
        </section>
      </main>
    </>
  );
}

createRoot(document.getElementById("root")!).render(<Store />);
