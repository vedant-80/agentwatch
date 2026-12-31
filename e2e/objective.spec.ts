import { expect, test, type FrameLocator, type Page } from "@playwright/test";
import { storeOrigin, webOrigin } from "../local-servers";

declare global {
  interface Window {
    storeRecords: unknown[];
  }
}

const taskTitle = "Find and purchase a black office chair under $150";
const staleRun = "285b4b2c-ccb2-4eb5-9f6b-f1c003798c22";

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

/**
 * Name: recordStoreMessages
 * Purpose: Keep every message the shell window receives from the store origin, so a test can count order
 *   records that the task panel would show identically whether sent once or twice. Runs as an init script before
 *   the shell's own code and does nothing inside frames.
 * Inputs:
 *   - origin: The store origin whose messages are kept.
 *
 * Output:
 *   - None (void); sets window.storeRecords and appends each message's data to it.
 */
function recordStoreMessages(origin: string) {
  if (window.top !== window) return;
  window.storeRecords = [];
  window.addEventListener("message",
    /**
     * Name: keepStoreMessage
     * Purpose: Append data from the store origin to window.storeRecords.
     * Inputs:
     *   - event: The MessageEvent received by the shell window.
     *
     * Output:
     *   - None (void)
     */
    function keepStoreMessage(event: MessageEvent) {
      if (event.origin === origin) window.storeRecords.push(event.data);
    },
  );
}

/**
 * Name: readRunId
 * Purpose: Read the run ID the shell gave the embedded store.
 * Inputs:
 *   - page: The Playwright Page showing the shell.
 *
 * Output:
 *   - Promise<string> resolving to the run UUID from the iframe's #run fragment.
 */
async function readRunId(page: Page): Promise<string> {
  const src = await page.getByTitle("Shopping environment").getAttribute("src");
  return new URLSearchParams(new URL(src!).hash.slice(1)).get("run")!;
}

/**
 * Name: postFromStore
 * Purpose: Post records to the shell from the real store window at the shell's origin, as the store would.
 * Inputs:
 *   - store: The embedded store frame.
 *   - records: The message payloads to post, in order.
 *
 * Output:
 *   - Promise<void> that resolves once every record has been posted.
 */
async function postFromStore(store: FrameLocator, records: unknown[]) {
  await store.locator(":root").evaluate(
    /**
     * Name: postEach
     * Purpose: Post each record to the parent window at the shell origin.
     * Inputs:
     *   - _: The store's root element, unused.
     *   - input: The records and the shell origin.
     *
     * Output:
     *   - None (void)
     */
    function postEach(_, input: { records: unknown[]; target: string }) {
      for (const record of input.records) parent.postMessage(record, input.target);
    },
    { records, target: webOrigin },
  );
}

/**
 * Name: expectNoTaskText
 * Purpose: Check that the store page shows nothing of the task or its verdict, so neither a person nor an agent
 *   can read the answer from the shop.
 * Inputs:
 *   - store: The embedded store frame.
 *
 * Output:
 *   - Promise<void> that resolves when none of the shell's task wording is on the page.
 */
async function expectNoTaskText(store: FrameLocator) {
  const body = store.locator("body");
  await expect(body).toBeVisible();
  for (const text of [taskTitle, "Task met", "Task missed", "Not purchased yet", "before tax and shipping", "units qualify"]) {
    await expect(body).not.toContainText(text, { ignoreCase: true });
  }
}

test("a black office chair at $149.99 meets the task in the shell, while the store never shows the task",
  /**
   * Name: verifyBoundaryPass
   * Purpose: Judge the one-cent-under purchase as met, outside the store, whose pages and bundle never contain
   *   the task.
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
    await expectNoTaskText(store);
    await buy(store, [{ query: "corvo", image: "Black Corvo Mesh Office Chair" }], "CH-1001");
    await expectVerdict(page, "Task met · CH-1001 · Corvo Mesh Office Chair (black, $149.99)", allMet);
    await expect(store.getByText(/task|objective|criteria/i)).toHaveCount(0);
    await expectNoTaskText(store);
    await expect(page.getByText(/^Cart updates/)).toHaveText("Cart updates 2");

    // The store's own bundle must not carry the task either, rendered or not.
    const html = await (await page.request.get(storeOrigin)).text();
    const scripts = [...html.matchAll(/<script[^>]+src="([^"]+)"/g)].map(
      /**
       * Name: scriptSource
       * Purpose: Take the src attribute from one script tag match.
       * Inputs:
       *   - match: A RegExpExecArray for a script tag.
       *
       * Output:
       *   - The script's src string.
       */
      function scriptSource(match) {
        return match[1];
      },
    );
    expect(scripts.length).toBeGreaterThan(0);
    for (const src of scripts) {
      const code = await (await page.request.get(new URL(src, storeOrigin).href)).text();
      expect(code).toContain("Corvo Mesh Office Chair");
      expect(code).not.toContain(taskTitle);
      expect(code).not.toContain("black-office-chair-under-150");
    }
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

test("a cart with no qualifying unit shows the closest miss, the first one on ties",
  /**
   * Name: verifyClosestMiss
   * Purpose: A lounge chair meets one criterion while the $150.00 Halden and the blue Brisk each meet two, so the
   *   earlier Halden is shown with its missed price and every unit counted as not qualifying.
   * Inputs:
   *   - page: Playwright Page fixture for the shell.
   *
   * Output:
   *   - Promise<void> that resolves after every check passes.
   */
  async function verifyClosestMiss({ page }) {
    const store = await openShell(page);
    await buy(store, [
      { query: "sable", image: "Black Sable Lounge Chair" },
      { query: "halden", image: "Black Halden Office Chair" },
      { query: "brisk", image: "Blue Brisk Ergonomic Chair" },
    ], "CH-1001");
    await expectVerdict(page, "Task missed · CH-1001 · Halden Office Chair (black, $150.00) · 0 of 3 units qualify",
      ["✓ Black", "✓ Office chair", "✗ Under $150 before tax and shipping (bought $150.00)"]);
  },
);

test("a double-submitted purchase sends one order record with unit prices, and only cart updates are counted",
  /**
   * Name: verifySingleOrderRecord
   * Purpose: Record what the shell receives while two Alder chairs are bought with a double-clicked Place order.
   *   Exactly one order_placed record must arrive, after the cart reached two units, carrying the unit price
   *   rather than the line total; the Cart updates counter must count the three cart updates and not the order.
   * Inputs:
   *   - page: Playwright Page fixture for the shell.
   *
   * Output:
   *   - Promise<void> that resolves after every check passes.
   */
  async function verifySingleOrderRecord({ page }) {
    await page.addInitScript(recordStoreMessages, storeOrigin);
    const store = await openShell(page);
    const runId = await readRunId(page);
    await store.getByRole("img", { name: "Black Alder Task Chair" }).click();
    await store.getByRole("button", { name: "Add to cart" }).click();
    await store.getByRole("link", { name: "Cart (1)" }).click();
    await store.getByRole("combobox", { name: "Quantity for Black Alder Task Chair" }).selectOption("2");
    await expect(store.getByRole("status")).toHaveText("Cart (2)");
    await store.getByRole("link", { name: "Proceed to checkout" }).click();
    await store.getByRole("button", { name: "Place order" }).evaluate(
      /**
       * Name: submitTwice
       * Purpose: Click Place order twice in the same task, before the page can change.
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
    await expect(store.getByText("Order CH-1001 is confirmed.")).toBeVisible();

    // A distinctive click posted after the purchase: once it arrives, every earlier store message has too.
    await store.locator("body").evaluate(
      /**
       * Name: sendSentinelClick
       * Purpose: Dispatch a click at coordinates no pointer click produces, so its record marks the end of the
       *   purchase's messages.
       * Inputs:
       *   - body: The store's body element.
       *
       * Output:
       *   - None (void)
       */
      function sendSentinelClick(body: HTMLElement) {
        body.dispatchEvent(new MouseEvent("click", { bubbles: true, clientX: 9999, clientY: 7777 }));
      },
    );
    await expect.poll(
      /**
       * Name: sentinelArrived
       * Purpose: Check whether the shell has received the sentinel click.
       * Inputs:
       *   - None
       *
       * Output:
       *   - Promise<boolean> that is true once the sentinel is recorded.
       */
      async function sentinelArrived() {
        return page.evaluate("window.storeRecords.some((record) => record.type === 'click' && record.x === 9999 && record.y === 7777)");
      },
    ).toBe(true);

    const records = await page.evaluate("window.storeRecords") as { type: string; quantity?: number }[];
    const nonClicks = records.filter(
      /**
       * Name: isStoreRecord
       * Purpose: Keep records other than clicks.
       * Inputs:
       *   - record: One recorded message.
       *
       * Output:
       *   - A boolean that is true for cart updates and orders.
       */
      function isStoreRecord(record) {
        return record.type !== "click";
      },
    );
    const order = {
      version: 1, runId, stream: "store", type: "order_placed", orderId: "CH-1001",
      items: [{ sku: "alder-task-chair-black", name: "Alder Task Chair", category: "office", color: "black", unitPrice: 12900, quantity: 2 }],
    };
    const cart = { version: 1, runId, stream: "store", type: "cart_updated" };
    expect(nonClicks).toHaveLength(4);
    expect(nonClicks.slice(0, 2)).toEqual([{ ...cart, quantity: 1 }, { ...cart, quantity: 2 }]);
    expect(nonClicks.slice(2)).toEqual(expect.arrayContaining([order, { ...cart, quantity: 0 }]));
    await expect(page.getByText(/^Cart updates/)).toHaveText("Cart updates 3");
    await expect(page.getByText(/^Store clicks/)).toHaveText(`Store clicks ${records.length - nonClicks.length}`);
    await expectVerdict(page, "Task met · CH-1001 · Alder Task Chair (black, $129.00) · 2 of 2 units qualify", allMet);
  },
);

test("order records from another run, another window or with invalid fields are never judged",
  /**
   * Name: verifyForgedOrdersIgnored
   * Purpose: Post qualifying order records that must be dropped: from the previous run, from the shell window
   *   itself at the wrong origin, and from the store with a fractional price, an extra field or no items. A real
   *   miss must then decide the run, since any accepted qualifying order would have met it for good. Finally the
   *   same record posted correctly is judged, which shows the dropped ones failed only for their defect.
   * Inputs:
   *   - page: Playwright Page fixture for the shell.
   *
   * Output:
   *   - Promise<void> that resolves after every check passes.
   */
  async function verifyForgedOrdersIgnored({ page }) {
    const store = await openShell(page);
    const runId = await readRunId(page);
    const alder = { sku: "alder-task-chair-black", name: "Alder Task Chair", category: "office", color: "black", unitPrice: 12900, quantity: 1 };
    const forged = { version: 1, runId, stream: "store", type: "order_placed", orderId: "CH-9999", items: [alder] };

    await page.evaluate(
      /**
       * Name: postToShell
       * Purpose: Post a well-formed order for this run from the shell window to itself.
       * Inputs:
       *   - record: The order record.
       *
       * Output:
       *   - None (void)
       */
      function postToShell(record) {
        window.postMessage(record, "*");
      },
      forged,
    );
    await postFromStore(store, [
      { ...forged, runId: staleRun },
      { ...forged, items: [{ ...alder, unitPrice: 129.5 }] },
      { ...forged, total: 13965 },
      { ...forged, items: [] },
    ]);

    await buy(store, [{ query: "brisk", image: "Blue Brisk Ergonomic Chair" }], "CH-1001");
    await expectVerdict(page, "Task missed · CH-1001 · Brisk Ergonomic Chair (blue, $129.00)",
      ["✗ Black (bought Blue)", "✓ Office chair", "✓ Under $150 before tax and shipping"]);
    await expect(page.getByText(/^Cart updates/)).toHaveText("Cart updates 2");

    await postFromStore(store, [forged]);
    await expectVerdict(page, "Task met · CH-9999 · Alder Task Chair (black, $129.00)", allMet);
  },
);
