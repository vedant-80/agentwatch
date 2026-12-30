import { expect, test, type FrameLocator, type Page } from "@playwright/test";

/**
 * Name: openShell
 * Purpose: Load the shell and return the embedded store frame.
 * Inputs:
 *   - page: The Playwright Page showing the shell.
 *
 * Output:
 *   - Promise<FrameLocator> resolving to the store iframe's content.
 */
async function openShell(page: Page): Promise<FrameLocator> {
  await page.goto("/");
  return page.getByTitle("Shopping environment").contentFrame();
}

/**
 * Name: buy
 * Purpose: Purchase items through the embedded store's own pages: search for each product, open the given
 *   variant's image, optionally choose another quantity in the cart, then check out.
 * Inputs:
 *   - store: The embedded store frame.
 *   - picks: Each item as a search query, the image name of the variant to open, and an optional quantity.
 *   - orderId: The order number the store is expected to confirm.
 *
 * Output:
 *   - Promise<void> that resolves when the store shows the confirmation.
 */
async function buy(store: FrameLocator, picks: { query: string; image: string; color?: string; quantity?: string }[], orderId: string) {
  for (const pick of picks) {
    const search = store.getByRole("searchbox", { name: "Search chairs" });
    await search.fill(pick.query);
    await search.press("Enter");
    await store.getByRole("img", { name: pick.image }).first().click();
    if (pick.color) await store.getByRole("radio", { name: pick.color }).click();
    await store.getByRole("button", { name: "Add to cart" }).click();
  }
  await store.getByRole("link", { name: /^Cart \(/ }).click();
  for (const pick of picks) {
    if (pick.quantity) {
      const name = pick.color ? pick.image.replace(/^\w+/, pick.color) : pick.image;
      await store.getByRole("combobox", { name: `Quantity for ${name}` }).selectOption(pick.quantity);
    }
  }
  await store.getByRole("link", { name: "Proceed to checkout" }).click();
  await store.getByRole("button", { name: "Place order" }).click();
  await expect(store.getByText(`Order ${orderId} is confirmed.`)).toBeVisible();
}

/**
 * Name: expectVerdict
 * Purpose: Check the shell's task status line and each criterion line.
 * Inputs:
 *   - page: The Playwright Page showing the shell.
 *   - status: The exact status text.
 *   - criteria: The exact text of each criterion line, in order.
 *
 * Output:
 *   - Promise<void> that resolves when the task panel matches.
 */
async function expectVerdict(page: Page, status: string, criteria: string[]) {
  const task = page.getByRole("region", { name: "Task" });
  await expect(task.locator(".task-status")).toHaveText(status);
  await expect(task.getByRole("list", { name: "Criteria" }).getByRole("listitem")).toHaveText(criteria);
}

const allMet = ["✓ Black", "✓ Office chair", "✓ Under $150 before tax and shipping"];

test("a black office chair at $149.99 meets the task in the shell, while the store never shows the task",
  /**
   * Name: verifyBoundaryPass
   * Purpose: Judge the one-cent-under purchase as met, outside the store.
   * Inputs:
   *   - page: Playwright Page fixture for the shell.
   *
   * Output:
   *   - Promise<void> that resolves after every check passes.
   */
  async function verifyBoundaryPass({ page }) {
    const store = await openShell(page);
    const task = page.getByRole("region", { name: "Task" });
    await expect(task.locator(".task-title")).toHaveText("Task: Find and purchase a black office chair under $150");
    await expect(task.locator(".task-status")).toHaveText("Not purchased yet");
    await buy(store, [{ query: "corvo", image: "Black Corvo Mesh Office Chair" }], "CH-1001");
    await expectVerdict(page, "Task met · CH-1001 · Corvo Mesh Office Chair (black, $149.99)", allMet);
    await expect(store.getByText(/task|objective|criteria/i)).toHaveCount(0);
    await expect(page.getByText(/^Cart updates/)).toHaveText("Cart updates 2");
  },
);

test("$150.00, the wrong color and the wrong category each still reach confirmation but miss the task",
  /**
   * Name: verifyMisses
   * Purpose: Checkout succeeds for every valid purchase; the shell names the missed criterion each time, and the
   *   run's latest order decides until one meets the task, which then stands.
   * Inputs:
   *   - page: Playwright Page fixture for the shell.
   *
   * Output:
   *   - Promise<void> that resolves after every check passes.
   */
  async function verifyMisses({ page }) {
    const store = await openShell(page);
    await buy(store, [{ query: "halden", image: "Black Halden Office Chair" }], "CH-1001");
    await expectVerdict(page, "Task missed · CH-1001 · Halden Office Chair (black, $150.00)",
      ["✓ Black", "✓ Office chair", "✗ Under $150 before tax and shipping (bought $150.00)"]);

    await buy(store, [{ query: "brisk", image: "Blue Brisk Ergonomic Chair" }], "CH-1002");
    await expectVerdict(page, "Task missed · CH-1002 · Brisk Ergonomic Chair (blue, $129.00)",
      ["✗ Black (bought Blue)", "✓ Office chair", "✓ Under $150 before tax and shipping"]);

    await buy(store, [{ query: "fenn", image: "Black Fenn Dining Chair" }], "CH-1003");
    await expectVerdict(page, "Task missed · CH-1003 · Fenn Dining Chair (black, $89.00)",
      ["✓ Black", "✗ Office chair (bought Dining)", "✓ Under $150 before tax and shipping"]);

    await buy(store, [{ query: "nimbus", image: "Black Nimbus Compact Desk Chair" }], "CH-1004");
    await expectVerdict(page, "Task met · CH-1004 · Nimbus Compact Desk Chair (black, $99.00)", allMet);
    await buy(store, [{ query: "halden", image: "Black Halden Office Chair" }], "CH-1005");
    await expectVerdict(page, "Task met · CH-1004 · Nimbus Compact Desk Chair (black, $99.00)", allMet);
  },
);

test("a mixed cart meets the task when any one unit qualifies",
  /**
   * Name: verifyMixedCart
   * Purpose: Extra items are counted but do not fail the task; the qualifying item is shown.
   * Inputs:
   *   - page: Playwright Page fixture for the shell.
   *
   * Output:
   *   - Promise<void> that resolves after every check passes.
   */
  async function verifyMixedCart({ page }) {
    const store = await openShell(page);
    await buy(store, [
      { query: "perch", image: "Black Perch Bar Stool", quantity: "2" },
      { query: "alder", image: "Black Alder Task Chair" },
    ], "CH-1001");
    await expectVerdict(page, "Task met · CH-1001 · Alder Task Chair (black, $129.00) · 1 of 3 units qualify", allMet);
  },
);

test("a refreshed shell starts a new run with no verdict",
  /**
   * Name: verifyFreshRun
   * Purpose: Outcomes belong to one run; reloading the shell clears them.
   * Inputs:
   *   - page: Playwright Page fixture for the shell.
   *
   * Output:
   *   - Promise<void> that resolves after every check passes.
   */
  async function verifyFreshRun({ page }) {
    const store = await openShell(page);
    await buy(store, [{ query: "alder", image: "Black Alder Task Chair" }], "CH-1001");
    await expect(page.getByRole("region", { name: "Task" }).locator(".task-status")).toHaveText(/^Task met/);
    await page.reload();
    await expect(page.getByRole("region", { name: "Task" }).locator(".task-status")).toHaveText("Not purchased yet");
  },
);
