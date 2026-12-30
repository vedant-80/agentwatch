import type { MouseEvent } from "react";
import { describe, expect, test } from "vitest";
import { isPlainClick } from "./links";

type ClickFields = Pick<MouseEvent<HTMLAnchorElement>, "button" | "metaKey" | "ctrlKey" | "shiftKey" | "altKey">;

const plain: ClickFields = { button: 0, metaKey: false, ctrlKey: false, shiftKey: false, altKey: false };

/**
 * Name: click
 * Purpose: Build the fields of an anchor click that isPlainClick reads, starting from an unmodified primary click.
 * Inputs:
 *   - overrides: Fields to change, such as { ctrlKey: true } or { button: 1 }.
 *
 * Output:
 *   - A MouseEvent<HTMLAnchorElement> stand-in carrying only the button and modifier fields.
 */
function click(overrides: Partial<ClickFields>): MouseEvent<HTMLAnchorElement> {
  return { ...plain, ...overrides } as MouseEvent<HTMLAnchorElement>;
}

describe("store links",
  /**
   * Name: registerLinkTests
   * Purpose: Register the cases that decide whether a link click stays in the page or is left to the browser.
   * Inputs:
   *   - None
   *
   * Output:
   *   - None (void)
   */
  function registerLinkTests() {
    test("handles only an unmodified primary click in the page",
      /**
       * Name: checkPlainClick
       * Purpose: Every modifier key and every non-primary button must leave the click to the browser, so the
       *   shopper can still open a product or the home page in a new tab or window.
       * Inputs:
       *   - None
       *
       * Output:
       *   - None (void); throws on failure.
       */
      function checkPlainClick() {
        expect(isPlainClick(click({}))).toBe(true);
        for (const modifier of ["metaKey", "ctrlKey", "shiftKey", "altKey"] as const) {
          expect(isPlainClick(click({ [modifier]: true })), modifier).toBe(false);
        }
        for (const button of [1, 2, 3, 4]) expect(isPlainClick(click({ button })), `button ${button}`).toBe(false);
      });
  },
);
