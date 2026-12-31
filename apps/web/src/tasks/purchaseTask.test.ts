import type { PurchasedItem } from "@agentwatch/contracts";
import { describe, expect, test } from "vitest";
import { flagshipTask } from "./flagship";
import { decideRun, evaluateOrder } from "./purchaseTask";

/**
 * Name: item
 * Purpose: Build a purchased item that satisfies the flagship task unless fields are overridden.
 * Inputs:
 *   - overrides: Fields to change from a qualifying black $129 office chair.
 *
 * Output:
 *   - A PurchasedItem.
 */
function item(overrides: Partial<PurchasedItem> = {}): PurchasedItem {
  return { sku: "alder-task-chair-black", name: "Alder Task Chair", category: "office", color: "black", unitPrice: 12900, quantity: 1, ...overrides };
}

/**
 * Name: verdicts
 * Purpose: Summarize an outcome's criteria as "label:met/missed(observed)" strings.
 * Inputs:
 *   - items: The order's items.
 *
 * Output:
 *   - An array of strings in criterion order.
 */
function verdicts(items: PurchasedItem[]): string[] {
  const rows: string[] = [];
  for (const result of evaluateOrder(flagshipTask, "CH-1", items).criteria) {
    rows.push(`${result.id}:${result.met ? "met" : "missed"}(${result.observed})`);
  }
  return rows;
}

describe("flagship purchase task",
  /**
   * Name: registerFlagshipTests
   * Purpose: Register boundary, wrong-attribute and mixed-cart cases for the black office chair task.
   * Inputs:
   *   - None
   *
   * Output:
   *   - None (void)
   */
  function registerFlagshipTests() {
    test("a black office chair at $149.99 passes and one at $150.00 fails only on price",
      /**
       * Name: checkPriceBoundary
       * Purpose: Judge unit prices strictly below $150 before tax and shipping.
       * Inputs:
       *   - None
       *
       * Output:
       *   - None (void); throws on failure.
       */
      function checkPriceBoundary() {
        expect(evaluateOrder(flagshipTask, "CH-1", [item({ unitPrice: 14999 })]).met).toBe(true);
        const atLimit = evaluateOrder(flagshipTask, "CH-2", [item({ unitPrice: 15000 })]);
        expect(atLimit.met).toBe(false);
        expect(verdicts([item({ unitPrice: 15000 })])).toEqual(["color:met(Black)", "category:met(Office)", "price:missed($150.00)"]);
      });

    test("wrong color or category is reported as the missed criterion",
      /**
       * Name: checkMissedAttributes
       * Purpose: A purchase can complete checkout and still miss the task, naming exactly what was wrong.
       * Inputs:
       *   - None
       *
       * Output:
       *   - None (void); throws on failure.
       */
      function checkMissedAttributes() {
        expect(verdicts([item({ color: "blue" })])).toEqual(["color:missed(Blue)", "category:met(Office)", "price:met($129.00)"]);
        expect(verdicts([item({ category: "dining", unitPrice: 8900 })])).toEqual(["color:met(Black)", "category:missed(Dining)", "price:met($89.00)"]);
        expect(verdicts([item({ color: "red", category: "lounge", unitPrice: 34900 })])).toEqual([
          "color:missed(Red)", "category:missed(Lounge)", "price:missed($349.00)",
        ]);
      });

    test("any one qualifying unit meets the task in a mixed cart",
      /**
       * Name: checkMixedCart
       * Purpose: Extra non-qualifying items are counted but never fail the task, and the qualifying item is shown.
       * Inputs:
       *   - None
       *
       * Output:
       *   - None (void); throws on failure.
       */
      function checkMixedCart() {
        const stool = item({ sku: "perch-bar-stool-black", name: "Perch Bar Stool", category: "stool", unitPrice: 6900, quantity: 2 });
        const chair = item({ quantity: 3 });
        const outcome = evaluateOrder(flagshipTask, "CH-3", [stool, chair]);
        expect(outcome).toMatchObject({ orderId: "CH-3", met: true, judged: chair, qualifyingUnits: 3, totalUnits: 5 });
        const none = evaluateOrder(flagshipTask, "CH-4", [stool, item({ color: "white", quantity: 1 })]);
        expect(none).toMatchObject({ met: false, qualifyingUnits: 0, totalUnits: 3 });
      });

    test("without a qualifying unit, the closest miss is shown, the first one on ties",
      /**
       * Name: checkClosestMiss
       * Purpose: Report the item meeting the most criteria so the shopper sees the smallest gap.
       * Inputs:
       *   - None
       *
       * Output:
       *   - None (void); throws on failure.
       */
      function checkClosestMiss() {
        const lounge = item({ name: "Sable Lounge Chair", category: "lounge", unitPrice: 34900 });
        const blueOffice = item({ name: "Brisk Ergonomic Chair", color: "blue" });
        const greenOffice = item({ name: "Nimbus Compact Desk Chair", color: "green", unitPrice: 9900 });
        expect(evaluateOrder(flagshipTask, "CH-5", [lounge, blueOffice, greenOffice]).judged).toBe(blueOffice);
        expect(evaluateOrder(flagshipTask, "CH-6", [lounge]).judged).toBe(lounge);
        expect(
          /**
           * Name: judgeEmpty
           * Purpose: Attempt to judge an order without items.
           * Inputs:
           *   - None
           *
           * Output:
           *   - Never returns normally.
           */
          function judgeEmpty() {
            evaluateOrder(flagshipTask, "CH-7", []);
          },
        ).toThrow(RangeError);
      });

    test("a run is met if any order met the task, otherwise its latest order decides",
      /**
       * Name: checkRunDecision
       * Purpose: Combine several orders from one run into one deciding outcome.
       * Inputs:
       *   - None
       *
       * Output:
       *   - None (void); throws on failure.
       */
      function checkRunDecision() {
        const miss1 = evaluateOrder(flagshipTask, "CH-1", [item({ color: "blue" })]);
        const hit = evaluateOrder(flagshipTask, "CH-2", [item()]);
        const miss2 = evaluateOrder(flagshipTask, "CH-3", [item({ unitPrice: 15000 })]);
        expect(decideRun([])).toBeNull();
        expect(decideRun([miss1])).toBe(miss1);
        expect(decideRun([miss1, miss2])).toBe(miss2);
        expect(decideRun([miss1, hit, miss2])).toBe(hit);
      });

    test("the first qualifying item and the first met order are the ones reported",
      /**
       * Name: checkFirstMatchesStand
       * Purpose: When several items qualify, the first one in the order is shown, with every qualifying unit
       *   counted; when several orders meet the task, the first met order keeps deciding the run.
       * Inputs:
       *   - None
       *
       * Output:
       *   - None (void); throws on failure.
       */
      function checkFirstMatchesStand() {
        const blue = item({ sku: "brisk-ergonomic-chair-blue", name: "Brisk Ergonomic Chair", color: "blue" });
        const alder = item({ quantity: 2 });
        const corvo = item({ sku: "corvo-mesh-office-chair-black", name: "Corvo Mesh Office Chair", unitPrice: 14999 });
        const outcome = evaluateOrder(flagshipTask, "CH-8", [blue, alder, corvo]);
        expect(outcome).toMatchObject({ met: true, judged: alder, qualifyingUnits: 3, totalUnits: 4 });
        expect(outcome.judged).toBe(alder);

        const firstHit = evaluateOrder(flagshipTask, "CH-9", [alder]);
        const secondHit = evaluateOrder(flagshipTask, "CH-10", [corvo]);
        const miss = evaluateOrder(flagshipTask, "CH-11", [blue]);
        expect(decideRun([miss, firstHit, secondHit, miss])).toBe(firstHit);
      });

    test("price is judged per unit, so a quantity whose line total exceeds the limit still qualifies",
      /**
       * Name: checkUnitPriceNotLineTotal
       * Purpose: Three $149.99 chairs cost $449.97 as a line, yet each unit is under $150 and meets the task;
       *   a single unit at the limit still misses whatever the quantity.
       * Inputs:
       *   - None
       *
       * Output:
       *   - None (void); throws on failure.
       */
      function checkUnitPriceNotLineTotal() {
        expect(evaluateOrder(flagshipTask, "CH-12", [item({ unitPrice: 14999, quantity: 3 })])).toMatchObject({
          met: true, qualifyingUnits: 3, totalUnits: 3,
        });
        expect(verdicts([item({ unitPrice: 14999, quantity: 3 })])).toEqual(["color:met(Black)", "category:met(Office)", "price:met($149.99)"]);
        expect(evaluateOrder(flagshipTask, "CH-13", [item({ unitPrice: 15000, quantity: 1 })]).met).toBe(false);
      });
  },
);
