import { expect, test, type Page } from "@playwright/test";
import { storeOrigin } from "../local-servers";

declare global {
  interface Window {
    storeKeydowns: number;
  }
}

/**
 * Name: countKeydowns
 * Purpose: Count keydown events in the store document so a test can prove a path needed no typing.
 *   Runs as an init script before the store's own code.
 * Inputs:
 *   - None
 *
 * Output:
 *   - None (void); sets window.storeKeydowns and increments it on every keydown.
 */
function countKeydowns() {
  window.storeKeydowns = 0;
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
      window.storeKeydowns += 1;
    },
    { capture: true },
  );
}

/**
 * Name: historyLength
 * Purpose: Read the number of session history entries in the page.
 * Inputs:
 *   - page: The Playwright Page showing the store.
 *
 * Output:
 *   - Promise<number> resolving to window.history.length.
 */
async function historyLength(page: Page): Promise<number> {
  return page.evaluate(
    /**
     * Name: readHistoryLength
     * Purpose: Return history.length inside the page.
     * Inputs:
     *   - None
     *
     * Output:
     *   - A number of history entries.
     */
    function readHistoryLength() {
      return window.history.length;
    },
  );
}

/**
 * Name: productNames
 * Purpose: Read the product names shown on the results page, in display order.
 * Inputs:
 *   - page: The Playwright Page showing the store.
 *
 * Output:
 *   - Promise<string[]> resolving to the listed product names.
 */
async function productNames(page: Page): Promise<string[]> {
  return page.getByRole("list", { name: "Products" }).locator(".card-name").allTextContents();
}

/**
 * Name: productPrices
 * Purpose: Read the displayed prices on the results page as integer cents, in display order.
 * Inputs:
 *   - page: The Playwright Page showing the store.
 *
 * Output:
 *   - Promise<number[]> resolving to prices in cents.
 */
async function productPrices(page: Page): Promise<number[]> {
  const cents: number[] = [];
  for (const text of await page.getByRole("list", { name: "Products" }).locator(".card-price").allTextContents()) {
    cents.push(Math.round(Number(text.replace(/[$,]/g, "")) * 100));
  }
  return cents;
}

const flagship = ["Alder Task Chair", "Corvo Mesh Office Chair", "Nimbus Compact Desk Chair"];

test("finds qualifying chairs with filters alone, inspects reviews and returns via Back without typing",
  /**
   * Name: verifyFilterPath
   * Purpose: Complete the 05 path by pointer only: filter to black office chairs under $150, open one,
   *   inspect its reviews, then return with browser Back and the in-page Back link.
   * Inputs:
   *   - page: Playwright Page fixture.
   *
   * Output:
   *   - Promise<void> that resolves after every check passes.
   */
  async function verifyFilterPath({ page }) {
    await page.addInitScript(countKeydowns);
    await page.goto(storeOrigin);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Chairs");
    await expect(page.getByText("24 results")).toBeVisible();
    await expect(page.getByRole("status")).toHaveText("Cart (0)");
    const entries = await historyLength(page);

    await page.getByRole("checkbox", { name: "Office chair" }).click();
    await page.getByRole("checkbox", { name: "Black" }).click();
    await page.getByRole("radio", { name: "Under $150" }).click();
    await expect(page.getByText("3 results")).toBeVisible();
    expect(await productNames(page)).toEqual(flagship);
    expect(await productPrices(page)).toEqual([12900, 14999, 9900]);
    await expect(page).toHaveURL(`${storeOrigin}/?category=office&color=black&max=15000`);
    expect(await historyLength(page)).toBe(entries);

    await page.getByRole("img", { name: "Black Corvo Mesh Office Chair" }).click();
    await expect(page).toHaveURL(`${storeOrigin}/products/corvo-mesh-office-chair?variant=corvo-mesh-office-chair-black`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Corvo Mesh Office Chair");
    await expect(page.getByText("$149.99", { exact: true })).toBeVisible();
    await expect(page.getByRole("radio", { name: "Black" })).toBeChecked();
    await expect(page.getByText("Delivers in 2–4 business days")).toBeVisible();
    const reviews = page.getByRole("region", { name: "Reviews" });
    await expect(reviews.getByRole("listitem")).toHaveCount(2);
    await expect(reviews.getByText("The lumbar band sits exactly where I need it.")).toBeVisible();
    await expect(reviews.getByText("Showing 2 of 487")).toBeVisible();
    expect(await historyLength(page)).toBe(entries + 1);

    await page.goBack();
    await expect(page).toHaveURL(`${storeOrigin}/?category=office&color=black&max=15000`);
    expect(await productNames(page)).toEqual(flagship);
    await expect(page.getByRole("checkbox", { name: "Office chair" })).toBeChecked();
    await expect(page.getByRole("radio", { name: "Under $150" })).toBeChecked();

    await page.getByRole("img", { name: "Black Nimbus Compact Desk Chair" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Nimbus Compact Desk Chair");
    await page.getByRole("link", { name: "← Back to results" }).click();
    // history.back() completes asynchronously, so wait for the results before reading them once.
    await expect(page.getByRole("list", { name: "Products" }).locator(".card-name")).toHaveText(flagship);
    expect(await productNames(page)).toEqual(flagship);
    await expect(page).toHaveURL(`${storeOrigin}/?category=office&color=black&max=15000`);
    expect(await historyLength(page)).toBe(entries + 1);
    expect(await page.evaluate("window.storeKeydowns")).toBe(0);
  },
);

test("search finds black office chairs, the price filter narrows them and a variant change adds no page",
  /**
   * Name: verifySearchPath
   * Purpose: Complete the 05 path by typing: search, narrow by price, open a product, switch its color and add it.
   * Inputs:
   *   - page: Playwright Page fixture.
   *
   * Output:
   *   - Promise<void> that resolves after every check passes.
   */
  async function verifySearchPath({ page }) {
    await page.goto(storeOrigin);
    const resultsEntries = await historyLength(page);
    const searchBox = page.getByRole("searchbox", { name: "Search chairs" });
    await searchBox.fill("black office chair");
    await searchBox.press("Enter");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Results for “black office chair”");
    await expect(page).toHaveURL(`${storeOrigin}/?q=black+office+chair`);
    expect(await historyLength(page)).toBe(resultsEntries);
    await expect(page.getByText("8 results")).toBeVisible();
    const brisk = page.getByRole("link", { name: /Brisk Ergonomic Chair/ });
    await expect(brisk.getByRole("img", { name: "Black Brisk Ergonomic Chair" })).toBeVisible();
    await expect(brisk.getByText("$159.00")).toBeVisible();

    await page.getByRole("radio", { name: "Under $150" }).click();
    await expect(page.getByText("3 results")).toBeVisible();
    expect(await productNames(page)).toEqual(flagship);
    await expect(page).toHaveURL(`${storeOrigin}/?q=black+office+chair&max=15000`);
    expect(await historyLength(page)).toBe(resultsEntries);

    await page.getByRole("img", { name: "Black Alder Task Chair" }).click();
    await expect(page).toHaveURL(`${storeOrigin}/products/alder-task-chair?variant=alder-task-chair-black`);
    const entries = await historyLength(page);
    expect(entries).toBe(resultsEntries + 1);
    await page.getByRole("radio", { name: "Gray" }).click();
    await expect(page).toHaveURL(`${storeOrigin}/products/alder-task-chair?variant=alder-task-chair-gray`);
    await expect(page.getByRole("img", { name: "Gray Alder Task Chair" })).toBeVisible();
    await expect(page.getByText("$129.00", { exact: true })).toBeVisible();
    expect(await historyLength(page)).toBe(entries);
    await page.getByRole("button", { name: "Add to cart" }).click();
    await expect(page.getByRole("status")).toHaveText("Cart (1)");
    await expect(page.getByText("Added Gray Alder Task Chair to cart")).toBeVisible();

    await page.goBack();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Results for “black office chair”");
    await expect(searchBox).toHaveValue("black office chair");
    expect(await productNames(page)).toEqual(flagship);
    await expect(page.getByRole("status")).toHaveText("Cart (1)");
  },
);

test("sorting orders results by the displayed price and by rating",
  /**
   * Name: verifySorting
   * Purpose: Each sort option reorders all results and is reflected in the URL.
   * Inputs:
   *   - page: Playwright Page fixture.
   *
   * Output:
   *   - Promise<void> that resolves after every check passes.
   */
  async function verifySorting({ page }) {
    await page.goto(storeOrigin);
    const entries = await historyLength(page);
    const sort = page.getByRole("combobox", { name: "Sort by" });

    await sort.selectOption({ label: "Price: low to high" });
    await expect(page).toHaveURL(`${storeOrigin}/?sort=price-asc`);
    const ascending = await productPrices(page);
    expect(ascending).toHaveLength(24);
    expect(ascending).toEqual([...ascending].sort(compareNumbers));
    expect((await productNames(page))[0]).toBe("Perch Bar Stool");

    await sort.selectOption({ label: "Price: high to low" });
    await expect(page).toHaveURL(`${storeOrigin}/?sort=price-desc`);
    const descending = await productPrices(page);
    expect(descending).toEqual([...ascending].reverse().sort(compareNumbersDescending));
    expect((await productNames(page))[0]).toBe("Sable Lounge Chair");

    await sort.selectOption({ label: "Top rated" });
    await expect(page).toHaveURL(`${storeOrigin}/?sort=rating`);
    expect((await productNames(page)).slice(0, 2)).toEqual(["Cove Adirondack Chair", "Kestrel Dining Armchair"]);
    expect(await historyLength(page)).toBe(entries);
  },
);

/**
 * Name: compareNumbers
 * Purpose: Order numbers from smallest to largest for Array.prototype.sort.
 * Inputs:
 *   - a: The first number.
 *   - b: The second number.
 *
 * Output:
 *   - A negative, zero or positive number.
 */
function compareNumbers(a: number, b: number): number {
  return a - b;
}

/**
 * Name: compareNumbersDescending
 * Purpose: Order numbers from largest to smallest for Array.prototype.sort.
 * Inputs:
 *   - a: The first number.
 *   - b: The second number.
 *
 * Output:
 *   - A negative, zero or positive number.
 */
function compareNumbersDescending(a: number, b: number): number {
  return b - a;
}

test("an impossible filter shows an empty state, and unknown or direct URLs still lead back to the chairs",
  /**
   * Name: verifyEdgeStates
   * Purpose: Cover the empty result state, Clear filters, an unknown product, a direct product link's Back
   *   link and the untouched bot fixture.
   * Inputs:
   *   - page: Playwright Page fixture.
   *
   * Output:
   *   - Promise<void> that resolves after every check passes.
   */
  async function verifyEdgeStates({ page }) {
    await page.goto(storeOrigin);
    await page.getByRole("checkbox", { name: "Lounge chair" }).click();
    await page.getByRole("radio", { name: "Under $100" }).click();
    await expect(page.getByText("0 results")).toBeVisible();
    await expect(page.getByText("No chairs match every filter. Try removing one.")).toBeVisible();
    await page.getByRole("button", { name: "Clear filters" }).click();
    await expect(page.getByText("24 results")).toBeVisible();
    await expect(page).toHaveURL(`${storeOrigin}/`);
    await expect(page.getByRole("button", { name: "Clear filters" })).toBeDisabled();

    await page.goto(`${storeOrigin}/products/no-such-chair`);
    await expect(page.getByRole("heading", { name: "We couldn't find that page" })).toBeVisible();
    await page.getByRole("link", { name: "Browse all chairs" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Chairs");

    await page.goto(`${storeOrigin}/products/halden-office-chair?variant=halden-office-chair-black`);
    await expect(page.getByText("$150.00", { exact: true })).toBeVisible();
    await page.getByRole("link", { name: "← Back to results" }).click();
    await expect(page).toHaveURL(`${storeOrigin}/`);
    await expect(page.getByText("24 results")).toBeVisible();

    await page.goto(`${storeOrigin}/?fixture=bot`);
    await expect(page.getByRole("button", { name: "View chair" })).toBeVisible();
    await expect(page.getByRole("searchbox")).toHaveCount(0);
    await expect(page.getByRole("status")).toHaveText("Cart (0)");
  },
);

const run = "#run=4f93cd09-eeda-4c1f-9243-b2fa5106b1f1";

test("every navigation keeps the run hash, and only page changes add history entries",
  /**
   * Name: verifyHashAndEntries
   * Purpose: Walk results → product → search → Back → logo with the shell's run hash attached. Filters, sort,
   *   search on the results page and color changes must replace the entry; opening a product, searching from
   *   a product and the logo must push one. The hash must survive every step so the shell bridge keeps its run.
   *   Also checks that a non-first variant is preselected and that the cart counts units across colors.
   * Inputs:
   *   - page: Playwright Page fixture.
   *
   * Output:
   *   - Promise<void> that resolves after every check passes.
   */
  async function verifyHashAndEntries({ page }) {
    await page.goto(`${storeOrigin}/${run}`);
    await expect(page.getByText("24 results")).toBeVisible();
    const entries = await historyLength(page);

    await page.getByRole("checkbox", { name: "Black" }).click();
    await expect(page).toHaveURL(`${storeOrigin}/?color=black${run}`);
    await page.getByRole("combobox", { name: "Sort by" }).selectOption({ label: "Price: low to high" });
    await expect(page).toHaveURL(`${storeOrigin}/?color=black&sort=price-asc${run}`);
    const searchBox = page.getByRole("searchbox", { name: "Search chairs" });
    await searchBox.fill("pebble");
    await searchBox.press("Enter");
    await expect(page).toHaveURL(`${storeOrigin}/?q=pebble&color=black&sort=price-asc${run}`);
    await expect(page.getByText("1 result", { exact: true })).toBeVisible();
    expect(await historyLength(page)).toBe(entries);

    // Pebble's black variant is its third and cheapest, so it must come from the result, not the default.
    const card = page.getByRole("link", { name: /Pebble Accent Chair/ });
    await expect(card.getByRole("img", { name: "Black Pebble Accent Chair" })).toBeVisible();
    await expect(card.getByText("$149.00")).toBeVisible();
    await card.click();
    await expect(page).toHaveURL(`${storeOrigin}/products/pebble-accent-chair?variant=pebble-accent-chair-black${run}`);
    await expect(page.getByRole("radio", { name: "Black" })).toBeChecked();
    await expect(page.getByText("$149.00", { exact: true })).toBeVisible();
    expect(await historyLength(page)).toBe(entries + 1);

    const add = page.getByRole("button", { name: "Add to cart" });
    await page.getByRole("radio", { name: "Beige" }).click();
    await expect(page).toHaveURL(`${storeOrigin}/products/pebble-accent-chair?variant=pebble-accent-chair-beige${run}`);
    await expect(page.getByText("$199.00", { exact: true })).toBeVisible();
    await add.click();
    await expect(page.getByRole("status")).toHaveText("Cart (1)");
    await expect(page.getByText("Added Beige Pebble Accent Chair to cart")).toBeVisible();
    await page.getByRole("radio", { name: "Black" }).click();
    await expect(page.getByText("Added Beige Pebble Accent Chair to cart")).toHaveCount(0);
    await add.click();
    await expect(page.getByRole("status")).toHaveText("Cart (2)");
    await expect(page.getByText("Added Black Pebble Accent Chair to cart")).toBeVisible();
    expect(await historyLength(page)).toBe(entries + 1);

    await searchBox.fill("stool");
    await searchBox.press("Enter");
    await expect(page).toHaveURL(`${storeOrigin}/?q=stool${run}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Results for “stool”");
    expect(await historyLength(page)).toBe(entries + 2);

    await page.goBack();
    await expect(page).toHaveURL(`${storeOrigin}/products/pebble-accent-chair?variant=pebble-accent-chair-black${run}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Pebble Accent Chair");
    await page.goBack();
    await expect(page).toHaveURL(`${storeOrigin}/?q=pebble&color=black&sort=price-asc${run}`);
    await expect(searchBox).toHaveValue("pebble");

    await page.getByRole("link", { name: "Chairly" }).click();
    await expect(page).toHaveURL(`${storeOrigin}/${run}`);
    await expect(page.getByText("24 results")).toBeVisible();
    await expect(searchBox).toHaveValue("");
    expect(await historyLength(page)).toBe(entries + 1);
    await page.goBack();
    await expect(page).toHaveURL(`${storeOrigin}/?q=pebble&color=black&sort=price-asc${run}`);
    await expect(page.getByRole("status")).toHaveText("Cart (2)");
  },
);

test("modifier clicks open products and the home page in a new tab and leave the page alone",
  /**
   * Name: verifyModifierClicks
   * Purpose: A Ctrl/Cmd-click on a result or the logo must be left to the browser: a new tab opens on the
   *   link's URL while the results page keeps its URL and history length.
   * Inputs:
   *   - page: Playwright Page fixture.
   *   - context: Playwright BrowserContext fixture, which reports the new tab.
   *
   * Output:
   *   - Promise<void> that resolves after every check passes.
   */
  async function verifyModifierClicks({ page, context }) {
    await page.goto(`${storeOrigin}/?color=black`);
    const entries = await historyLength(page);

    const productTab = context.waitForEvent("page");
    await page.getByRole("img", { name: "Black Pebble Accent Chair" }).click({ modifiers: ["ControlOrMeta"] });
    const product = await productTab;
    await expect(product).toHaveURL(`${storeOrigin}/products/pebble-accent-chair?variant=pebble-accent-chair-black`);
    await expect(product.getByRole("radio", { name: "Black" })).toBeChecked();
    await product.close();

    const homeTab = context.waitForEvent("page");
    await page.getByRole("link", { name: "Chairly" }).click({ modifiers: ["ControlOrMeta"] });
    const home = await homeTab;
    await expect(home).toHaveURL(`${storeOrigin}/`);
    await home.close();

    await expect(page).toHaveURL(`${storeOrigin}/?color=black`);
    await expect(page.getByRole("checkbox", { name: "Black" })).toBeChecked();
    expect(await historyLength(page)).toBe(entries);
  },
);

test("the Back link on a product opened directly stays in the store",
  /**
   * Name: verifyDirectBack
   * Purpose: When the first page of a tab is a product, history.back() would leave the store, so the Back link
   *   must open the results as a new entry instead.
   * Inputs:
   *   - page: Playwright Page fixture, starting on about:blank.
   *
   * Output:
   *   - Promise<void> that resolves after every check passes.
   */
  async function verifyDirectBack({ page }) {
    await page.goto(`${storeOrigin}/products/brisk-ergonomic-chair${run}`);
    await expect(page.getByRole("radio", { name: "Blue" })).toBeChecked();
    const entries = await historyLength(page);
    await page.getByRole("link", { name: "← Back to results" }).click();
    await expect(page).toHaveURL(`${storeOrigin}/${run}`);
    await expect(page.getByText("24 results")).toBeVisible();
    expect(await historyLength(page)).toBe(entries + 1);
  },
);
