import { expect, test, type Page } from "@playwright/test";
import { storeOrigin, webOrigin } from "../local-servers";

/**
 * Name: expectCounts
 * Purpose: Wait for the shell to display both expected event totals.
 * Inputs:
 *   - page: Playwright Page displaying the shell.
 *   - clicks: Number of accepted browser clicks.
 *   - updates: Number of accepted cart updates.
 *
 * Output:
 *   - Promise<void> that resolves when both counters match.
 */
async function expectCounts(page: Page, clicks: number, updates: number) {
  await expect(page.getByText(/^Store clicks/)).toHaveText(`Store clicks ${clicks}`);
  await expect(page.getByText(/^Cart updates/)).toHaveText(`Cart updates ${updates}`);
}

test("counts embedded clicks and cart updates independently and isolates the standalone cart",
  /**
   * Name: verifyShoppingFlow
   * Purpose: Exercise the documented shopping sequence in the iframe and a new tab.
   * Inputs:
   *   - page: Playwright Page fixture for the shell.
   *
   * Output:
   *   - Promise<void> that resolves after verifying both carts and the shell counters.
   */
  async function verifyShoppingFlow({ page }) {
    await page.goto("/");
    const store = page.getByTitle("Shopping environment").contentFrame();
    const cart = store.getByRole("status");
    await expect(cart).toHaveText("Cart (0)");
    await page.getByText("AgentWatch", { exact: true }).click();
    await expectCounts(page, 0, 0);

    // Opening a product from the results is one browser click and no store update.
    const src = await page.getByTitle("Shopping environment").getAttribute("src");
    expect(src).toContain("#run=");
    await store.getByRole("img", { name: "Black Alder Task Chair" }).click();
    await expectCounts(page, 1, 0);
    // The in-store navigation must keep the run hash the shell bridge relies on.
    await expect.poll(
      /**
       * Name: readStoreFrameURL
       * Purpose: Read the current URL of the embedded store frame.
       * Inputs:
       *   - None
       *
       * Output:
       *   - The store frame's URL string, or undefined while no frame is on the store origin.
       */
      function readStoreFrameURL() {
        return page.frames().find(
          /**
           * Name: isStoreFrame
           * Purpose: Select the frame served from the store origin.
           * Inputs:
           *   - frame: One frame of the shell page.
           *
           * Output:
           *   - A boolean that is true for the embedded store.
           */
          function isStoreFrame(frame) {
            return frame.url().startsWith(storeOrigin);
          },
        )?.url();
      },
    ).toBe(`${storeOrigin}/products/alder-task-chair?variant=alder-task-chair-black${new URL(src!).hash}`);
    const add = store.getByRole("button", { name: "Add to cart" });
    await add.click();
    await expectCounts(page, 2, 1);
    await add.click();
    await expectCounts(page, 3, 2);
    await expect(cart).toHaveText("Cart (2)");

    const popup = page.waitForEvent("popup");
    await page.getByRole("link", { name: /Open store/ }).click();
    const standalone = await popup;
    await expect(standalone).toHaveURL(`${storeOrigin}/`);
    await expect(standalone.getByRole("status")).toHaveText("Cart (0)");
    await standalone.getByRole("img", { name: "Black Alder Task Chair" }).click();
    await standalone.getByRole("button", { name: "Add to cart" }).click();
    await expect(standalone.getByRole("status")).toHaveText("Cart (1)");
    await expect(cart).toHaveText("Cart (2)");
    await expectCounts(page, 3, 2);
  },
);

test("refresh starts a new run and rejects stale and malformed iframe messages",
  /**
   * Name: verifyRunIsolation
   * Purpose: Replay a previous run's records and invalid current records before a real addition.
   * Inputs:
   *   - page: Playwright Page fixture for the shell.
   *
   * Output:
   *   - Promise<void> that resolves when only the new addition has been counted.
   */
  async function verifyRunIsolation({ page }) {
    await page.goto("/");
    const iframe = page.getByTitle("Shopping environment");
    const store = iframe.contentFrame();
    const product = store.getByRole("img", { name: "Black Alder Task Chair" });
    const add = store.getByRole("button", { name: "Add to cart" });
    await product.click();
    await expectCounts(page, 1, 0);
    await add.click();
    await expectCounts(page, 2, 1);
    const previousURL = await iframe.getAttribute("src");
    expect(previousURL).toContain("#run=");
    const previousRun = new URL(previousURL!).hash.slice("#run=".length);

    await page.reload();
    await expect(store.getByRole("status")).toHaveText("Cart (0)");
    await expectCounts(page, 0, 0);
    await expect(iframe).not.toHaveAttribute("src", previousURL!);
    await product.click();
    await expectCounts(page, 1, 0);

    await add.evaluate(
      /**
       * Name: sendInvalidMessages
       * Purpose: Post invalid records from the actual store window at the correct origin.
       * Inputs:
       *   - _: HTML or SVG element used to run the callback in the store frame.
       *   - previousRun: UUID string from the shell before refresh.
       *   - webOrigin: String containing the shell's target origin.
       *
       * Output:
       *   - None (void)
       */
      function sendInvalidMessages(_, { previousRun, webOrigin }) {
        const runId = new URLSearchParams(location.hash.slice(1)).get("run");
        const click = { version: 1, stream: "browser", type: "click", x: 4, y: 8, button: 0 };
        const cart = { version: 1, stream: "store", type: "cart_updated", quantity: 1 };
        parent.postMessage({ ...click, runId: previousRun }, webOrigin);
        parent.postMessage({ ...cart, runId: previousRun }, webOrigin);
        parent.postMessage({ ...click, runId, x: null }, webOrigin);
        parent.postMessage({ ...cart, runId, quantity: -1 }, webOrigin);
      },
      { previousRun, webOrigin },
    );
    await expectCounts(page, 1, 0);
    // A real click exercises both streams after the queued invalid messages.
    await add.click();
    await expectCounts(page, 2, 1);
    await expect(store.getByRole("status")).toHaveText("Cart (1)");
  },
);
