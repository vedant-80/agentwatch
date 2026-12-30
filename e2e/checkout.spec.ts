import { expect, test, type Page } from "@playwright/test";
import { storeOrigin } from "../local-servers";

declare global {
  interface Window {
    checkoutKeydowns: number;
  }
}

/**
 * Name: countKeydowns
 * Purpose: Count keydown events in the store so a test can prove the purchase needed no typing.
 *   Runs as an init script before the store's own code.
 * Inputs:
 *   - None
 *
 * Output:
 *   - None (void); sets window.checkoutKeydowns and increments it on every keydown.
 */
function countKeydowns() {
  window.checkoutKeydowns = 0;
  window.addEventListener("keydown",
    /**
     * Name: recordKeydown
     * Purpose: Increment the keydown counter.
     * Inputs:
     *   - None
     *
     * Output:
     *   - None (void)
     */
    function recordKeydown() {
      window.checkoutKeydowns += 1;
    },
    { capture: true },
  );
}

/**
 * Name: expectSummary
 * Purpose: Check every row of the order summary on the current page.
 * Inputs:
 *   - page: The Playwright Page showing a cart, checkout or confirmation.
 *   - rows: The expected Subtotal, Shipping, Tax and Total text, in that order.
 *
 * Output:
 *   - Promise<void> that resolves when the summary matches exactly.
 */
async function expectSummary(page: Page, rows: [string, string, string, string]) {
  const summary = page.getByLabel("Order summary");
  await expect(summary.locator("dt")).toHaveText(["Subtotal", "Shipping", "Tax", "Total"]);
  await expect(summary.locator("dd")).toHaveText(rows);
}

test("buys a qualifying chair by pointer alone: add, change quantity, remove, check out and confirm once",
  /**
   * Name: verifyPurchasePath
   * Purpose: Exercise adding, changing quantity, removing and purchasing without a keystroke, then check that a
   *   double-clicked Place order produces one confirmation and Back cannot return to checkout.
   * Inputs:
   *   - page: Playwright Page fixture.
   *
   * Output:
   *   - Promise<void> that resolves after every check passes.
   */
  async function verifyPurchasePath({ page }) {
    const errors: string[] = [];
    page.on("pageerror",
      /**
       * Name: recordPageError
       * Purpose: Keep uncaught store errors, so a double submission that throws instead of being ignored fails.
       * Inputs:
       *   - error: The uncaught Error from the page.
       *
       * Output:
       *   - None (void)
       */
      function recordPageError(error: Error) {
        errors.push(error.message);
      },
    );
    await page.addInitScript(countKeydowns);
    await page.goto(storeOrigin);
    await page.getByRole("checkbox", { name: "Office chair" }).click();
    await page.getByRole("checkbox", { name: "Black" }).click();
    await page.getByRole("radio", { name: "Under $150" }).click();
    await page.getByRole("img", { name: "Black Alder Task Chair" }).click();
    await page.getByRole("button", { name: "Add to cart" }).click();
    await expect(page.getByRole("status")).toHaveText("Cart (1)");
    await page.goBack();
    await page.getByRole("checkbox", { name: "Office chair" }).click();
    await page.getByRole("checkbox", { name: "Black" }).click();
    await page.getByRole("radio", { name: "Any price" }).click();
    await page.getByRole("img", { name: "White Tove Side Chair" }).click();
    await page.getByRole("button", { name: "Add to cart" }).click();
    await expect(page.getByRole("status")).toHaveText("Cart (2)");
    await page.getByRole("link", { name: "View cart" }).click();

    await expect(page).toHaveURL(`${storeOrigin}/cart`);
    const items = page.getByRole("list", { name: "Cart items" }).getByRole("listitem");
    await expect(items).toHaveCount(2);
    await expect(items.locator(".cart-line-name")).toHaveText(["Black Alder Task Chair", "White Tove Side Chair"]);
    await expectSummary(page, ["$208.00", "Free", "$17.16", "$225.16"]);

    await expect(page.getByRole("combobox", { name: "Quantity for Black Alder Task Chair" }).locator("option"))
      .toHaveText(["1", "2", "3", "4", "5", "6", "7", "8", "9", "10"]);
    await page.getByRole("combobox", { name: "Quantity for Black Alder Task Chair" }).selectOption("3");
    await expect(page.getByRole("status")).toHaveText("Cart (4)");
    await expect(items.locator(".cart-line-name")).toHaveText(["Black Alder Task Chair", "White Tove Side Chair"]);
    await expect(items.first().locator(".cart-line-total")).toHaveText("$387.00");
    await page.getByRole("button", { name: "Remove White Tove Side Chair" }).click();
    await expect(items).toHaveCount(1);
    await expect(page.getByRole("status")).toHaveText("Cart (3)");
    await expectSummary(page, ["$387.00", "Free", "$31.93", "$418.93"]);

    await page.getByRole("link", { name: "Proceed to checkout" }).click();
    await expect(page).toHaveURL(`${storeOrigin}/checkout`);
    await expect(page.getByText("Sam Sample")).toBeVisible();
    await expect(page.getByRole("radio", { name: "Demo payment (no card required)" })).toBeChecked();
    await expect(page.getByRole("textbox")).toHaveCount(0);
    const fields = page.getByRole("main").locator("input, textarea, select, [contenteditable]");
    await expect(fields).toHaveCount(1);
    await expect(fields).toHaveAttribute("type", "radio");
    await expect(page.locator("[autocomplete^='cc-']")).toHaveCount(0);
    await expect(page.getByRole("list", { name: "Items" }).getByRole("listitem")).toHaveText(["3 × Black Alder Task Chair $387.00"]);
    await expectSummary(page, ["$387.00", "Free", "$31.93", "$418.93"]);
    const entries = await page.evaluate("window.history.length");

    await page.getByRole("button", { name: "Place order" }).evaluate(
      /**
       * Name: submitTwice
       * Purpose: Click Place order twice in the same task, before the page can change, as a double submission would.
       * Inputs:
       *   - button: The Place order button element.
       *
       * Output:
       *   - None (void)
       */
      function submitTwice(button: HTMLElement) {
        button.click();
        button.click();
      },
    );
    await expect(page).toHaveURL(`${storeOrigin}/orders/CH-1001`);
    await expect(page.getByRole("heading", { name: "Thank you for your order" })).toHaveCount(1);
    await expect(page.getByText("Order CH-1001 is confirmed.")).toBeVisible();
    await expect(page.getByRole("list", { name: "Purchased items" }).getByRole("listitem")).toHaveText(["3 × Black Alder Task Chair $387.00"]);
    await expectSummary(page, ["$387.00", "Free", "$31.93", "$418.93"]);
    await expect(page.getByRole("status")).toHaveText("Cart (0)");
    expect(await page.evaluate("window.history.length")).toBe(entries);

    await page.goBack();
    await expect(page).toHaveURL(`${storeOrigin}/cart`);
    await expect(page.getByText("Your cart is empty.")).toBeVisible();
    await page.goForward();
    await expect(page.getByText("Order CH-1001 is confirmed.")).toBeVisible();
    await expect(page.getByText(/Order CH-1002/)).toHaveCount(0);
    expect(await page.evaluate("window.checkoutKeydowns")).toBe(0);
    expect(errors).toEqual([]);
  },
);

test("charges flat shipping under $100 and numbers later orders in sequence",
  /**
   * Name: verifySmallOrder
   * Purpose: A $69 stool pays $9.99 shipping and 8.25% tax on the subtotal only; a second order gets CH-1002.
   * Inputs:
   *   - page: Playwright Page fixture.
   *
   * Output:
   *   - Promise<void> that resolves after every check passes.
   */
  async function verifySmallOrder({ page }) {
    await page.goto(`${storeOrigin}/products/perch-bar-stool?variant=perch-bar-stool-black`);
    await page.getByRole("button", { name: "Add to cart" }).click();
    await page.getByRole("link", { name: "Cart (1)" }).click();
    await expectSummary(page, ["$69.00", "$9.99", "$5.69", "$84.68"]);
    await page.getByRole("link", { name: "Proceed to checkout" }).click();
    await page.getByRole("button", { name: "Place order" }).click();
    await expect(page.getByText("Order CH-1001 is confirmed.")).toBeVisible();

    await page.getByRole("link", { name: "Continue shopping" }).click();
    await page.getByRole("img", { name: "Black Corvo Mesh Office Chair" }).click();
    await page.getByRole("button", { name: "Add to cart" }).click();
    await page.getByRole("link", { name: "Cart (1)" }).click();
    await expectSummary(page, ["$149.99", "Free", "$12.37", "$162.36"]);
    await page.getByRole("link", { name: "Proceed to checkout" }).click();
    await page.getByRole("button", { name: "Place order" }).click();
    await expect(page).toHaveURL(`${storeOrigin}/orders/CH-1002`);
    await expect(page.getByRole("list", { name: "Purchased items" }).getByRole("listitem")).toHaveText(["1 × Black Corvo Mesh Office Chair $149.99"]);
  },
);

test("empty carts cannot check out and a refreshed confirmation never repeats the purchase",
  /**
   * Name: verifyEmptyStates
   * Purpose: The cart and checkout explain an empty cart, and an order number after refresh is unknown rather
   *   than re-placed.
   * Inputs:
   *   - page: Playwright Page fixture.
   *
   * Output:
   *   - Promise<void> that resolves after every check passes.
   */
  async function verifyEmptyStates({ page }) {
    await page.goto(`${storeOrigin}/cart`);
    await expect(page.getByText("Your cart is empty.")).toBeVisible();
    await expect(page.getByRole("link", { name: "Proceed to checkout" })).toHaveCount(0);
    await page.goto(`${storeOrigin}/checkout`);
    await expect(page.getByText("Your cart is empty.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Place order" })).toHaveCount(0);

    await page.goto(`${storeOrigin}/products/fenn-dining-chair`);
    await page.getByRole("button", { name: "Add to cart" }).click();
    await page.getByRole("link", { name: "Cart (1)" }).click();
    await page.getByRole("link", { name: "Proceed to checkout" }).click();
    await page.getByRole("button", { name: "Place order" }).click();
    await expect(page).toHaveURL(`${storeOrigin}/orders/CH-1001`);
    await page.reload();
    await expect(page.getByRole("heading", { name: "We couldn't find order CH-1001" })).toBeVisible();
    await expect(page.getByRole("status")).toHaveText("Cart (0)");
  },
);

test("an unknown order number never purchases the cart that is open when it is revisited",
  /**
   * Name: verifyUnknownOrderKeepsCart
   * Purpose: After a refresh forgets CH-1001, the shopper fills the cart again and returns to the stale
   *   confirmation through Back. The page must say the order is unknown and leave the new cart untouched.
   * Inputs:
   *   - page: Playwright Page fixture.
   *
   * Output:
   *   - Promise<void> that resolves after every check passes.
   */
  async function verifyUnknownOrderKeepsCart({ page }) {
    await page.goto(`${storeOrigin}/products/fenn-dining-chair`);
    await page.getByRole("button", { name: "Add to cart" }).click();
    await page.getByRole("link", { name: "Cart (1)" }).click();
    await page.getByRole("link", { name: "Proceed to checkout" }).click();
    await page.getByRole("button", { name: "Place order" }).click();
    await expect(page).toHaveURL(`${storeOrigin}/orders/CH-1001`);
    await page.reload();
    await expect(page.getByRole("heading", { name: "We couldn't find order CH-1001" })).toBeVisible();

    await page.getByRole("link", { name: "Continue shopping" }).click();
    await page.getByRole("img", { name: "Black Alder Task Chair" }).click();
    await page.getByRole("button", { name: "Add to cart" }).click();
    await expect(page.getByRole("status")).toHaveText("Cart (1)");
    await page.goBack();
    await page.goBack();
    await expect(page).toHaveURL(`${storeOrigin}/orders/CH-1001`);
    await expect(page.getByRole("heading", { name: "We couldn't find order CH-1001" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Thank you for your order" })).toHaveCount(0);
    await page.getByRole("link", { name: "Cart (1)" }).click();
    await expect(page.getByRole("list", { name: "Cart items" }).locator(".cart-line-name")).toHaveText(["Black Alder Task Chair"]);
    await expect(page.getByRole("status")).toHaveText("Cart (1)");
  },
);

test("the shell sees each quantity change and the return to zero when an order is placed",
  /**
   * Name: verifyPurchaseReported
   * Purpose: Inside the shell, adding, changing the quantity menu and placing the order each publish one cart
   *   update, the purchase reporting zero, and the confirmation keeps the run hash the bridge relies on.
   * Inputs:
   *   - page: Playwright Page fixture for the shell.
   *
   * Output:
   *   - Promise<void> that resolves after every check passes.
   */
  async function verifyPurchaseReported({ page }) {
    await page.goto("/");
    const iframe = page.getByTitle("Shopping environment");
    const store = iframe.contentFrame();
    const updates = page.getByText(/^Cart updates/);
    await expect(store.getByRole("status")).toHaveText("Cart (0)");
    await expect(updates).toHaveText("Cart updates 0");
    await store.getByRole("img", { name: "Black Alder Task Chair" }).click();
    await store.getByRole("button", { name: "Add to cart" }).click();
    await expect(updates).toHaveText("Cart updates 1");
    await store.getByRole("link", { name: "Cart (1)" }).click();
    await store.getByRole("combobox", { name: "Quantity for Black Alder Task Chair" }).selectOption("2");
    await expect(store.getByRole("status")).toHaveText("Cart (2)");
    await expect(updates).toHaveText("Cart updates 2");
    await store.getByRole("link", { name: "Proceed to checkout" }).click();
    await store.getByRole("button", { name: "Place order" }).click();
    await expect(store.getByText("Order CH-1001 is confirmed.")).toBeVisible();
    await expect(store.getByRole("status")).toHaveText("Cart (0)");
    await expect(updates).toHaveText("Cart updates 3");
    const hash = new URL((await iframe.getAttribute("src"))!).hash;
    expect(hash).toMatch(/^#run=/);
    expect(await store.locator(":root").evaluate(
      /**
       * Name: readStoreLocation
       * Purpose: Read the embedded store's current URL from inside its frame.
       * Inputs:
       *   - None
       *
       * Output:
       *   - The store frame's location as a string.
       */
      function readStoreLocation() {
        return window.location.href;
      },
    )).toBe(`${storeOrigin}/orders/CH-1001${hash}`);
  },
);

test("the shell sees the cart return to zero when the last item is removed",
  /**
   * Name: verifyEmptiedCartReported
   * Purpose: Inside the shell, removing the only cart line publishes a cart update for quantity zero, so the
   *   shell's store stream never keeps a stale non-empty cart.
   * Inputs:
   *   - page: Playwright Page fixture for the shell.
   *
   * Output:
   *   - Promise<void> that resolves after every check passes.
   */
  async function verifyEmptiedCartReported({ page }) {
    await page.goto("/");
    const store = page.getByTitle("Shopping environment").contentFrame();
    await store.getByRole("img", { name: "Black Alder Task Chair" }).click();
    await store.getByRole("button", { name: "Add to cart" }).click();
    await expect(page.getByText(/^Cart updates/)).toHaveText("Cart updates 1");
    await store.getByRole("link", { name: "Cart (1)" }).click();
    await store.getByRole("button", { name: "Remove Black Alder Task Chair" }).click();
    await expect(store.getByRole("status")).toHaveText("Cart (0)");
    await expect(page.getByText(/^Cart updates/)).toHaveText("Cart updates 2");
    await expect(page.getByText(/^Store clicks/)).toHaveText("Store clicks 4");
  },
);
