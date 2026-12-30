import { addToCart, emptyCart, removeFromCart, setQuantity, type Cart } from "../cart/cart";
import type { Product } from "../catalog/types";
import { createOrder, type Order } from "./order";

/** An immutable view of the shop. A new object is created on every change, so React can compare by reference. */
export type ShopSnapshot = Readonly<{ cart: Cart; orders: ReadonlyMap<string, Order> }>;

/**
 * Name: Shop
 * Purpose: Hold one shopper's cart and placed orders in memory. Every change is synchronous, so placing an order
 *   empties the cart before any second click can be handled and a double submission creates one order.
 *   Independent of React; useShop adapts it. Every public member is bound to the instance, so it can be passed
 *   directly as a callback or to useSyncExternalStore.
 */
export class Shop {
  #snapshot: ShopSnapshot = { cart: emptyCart, orders: new Map() };
  #listeners = new Set<() => void>();
  #nextOrderNumber = 1001;
  readonly #catalog: readonly Product[];

  /**
   * Name: constructor
   * Purpose: Create an empty shop over a catalog.
   * Inputs:
   *   - catalog: The products whose variants can be bought.
   *
   * Output:
   *   - A new Shop with an empty cart and no orders.
   */
  constructor(catalog: readonly Product[]) {
    this.#catalog = catalog;
  }

  /**
   * Name: getSnapshot
   * Purpose: Read the current cart and orders.
   * Inputs:
   *   - None
   *
   * Output:
   *   - The current ShopSnapshot; the same object until the next change.
   */
  getSnapshot = (): ShopSnapshot => this.#snapshot;

  /**
   * Name: subscribe
   * Purpose: Register a listener that runs after every change.
   * Inputs:
   *   - listener: Function called with no arguments after the snapshot changes.
   *
   * Output:
   *   - A function that unregisters the listener.
   */
  subscribe = (listener: () => void): (() => void) => {
    this.#listeners.add(listener);
    return this.#unsubscriber(listener);
  };

  /**
   * Name: #unsubscriber
   * Purpose: Build the function that removes one listener.
   * Inputs:
   *   - listener: The listener to remove later.
   *
   * Output:
   *   - A function that removes it.
   */
  #unsubscriber(listener: () => void): () => void {
    const listeners = this.#listeners;
    /**
     * Name: unsubscribe
     * Purpose: Stop notifying the listener.
     * Inputs:
     *   - None
     *
     * Output:
     *   - None (void)
     */
    return function unsubscribe() {
      listeners.delete(listener);
    };
  }

  /**
   * Name: #update
   * Purpose: Replace the snapshot and notify listeners.
   * Inputs:
   *   - next: The new snapshot.
   *
   * Output:
   *   - None (void)
   */
  #update(next: ShopSnapshot): void {
    this.#snapshot = next;
    for (const listener of this.#listeners) listener();
  }

  /**
   * Name: add
   * Purpose: Add one unit of a variant to the cart.
   * Inputs:
   *   - variantId: The variant to add.
   *
   * Output:
   *   - None (void)
   */
  add = (variantId: string): void => {
    this.#update({ ...this.#snapshot, cart: addToCart(this.#snapshot.cart, variantId) });
  };

  /**
   * Name: setQuantity
   * Purpose: Change how many units of a variant are in the cart.
   * Inputs:
   *   - variantId: The line to change.
   *   - quantity: Integer from 1 to the per-line maximum.
   *
   * Output:
   *   - None (void)
   */
  setQuantity = (variantId: string, quantity: number): void => {
    this.#update({ ...this.#snapshot, cart: setQuantity(this.#snapshot.cart, variantId, quantity) });
  };

  /**
   * Name: remove
   * Purpose: Delete a variant's line from the cart.
   * Inputs:
   *   - variantId: The line to delete.
   *
   * Output:
   *   - None (void)
   */
  remove = (variantId: string): void => {
    this.#update({ ...this.#snapshot, cart: removeFromCart(this.#snapshot.cart, variantId) });
  };

  /**
   * Name: placeOrder
   * Purpose: Purchase the whole cart: snapshot it into a numbered order, keep the order and empty the cart in
   *   one synchronous step.
   * Inputs:
   *   - None
   *
   * Output:
   *   - The new Order, or null when the cart is already empty (for example on a repeated submission).
   */
  placeOrder = (): Order | null => {
    const { cart, orders } = this.#snapshot;
    if (cart.length === 0) return null;
    const order = createOrder(`CH-${this.#nextOrderNumber}`, cart, this.#catalog);
    this.#nextOrderNumber += 1;
    this.#update({ cart: emptyCart, orders: new Map(orders).set(order.id, order) });
    return order;
  };
}
