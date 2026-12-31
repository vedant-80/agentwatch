import type { PurchasedItem } from "@agentwatch/contracts";
import { dollars, titleCase } from "./format";
import type { PurchaseTask } from "./purchaseTask";

/** The flagship task's price limit in cents. A unit must cost strictly less, before tax and shipping. */
export const flagshipLimit = 15000;

/**
 * The guided task in the Chairly shopping environment. Category and color are Chairly's catalog identifiers,
 * reported by the store in its order_placed records.
 */
export const flagshipTask: PurchaseTask = {
  id: "black-office-chair-under-150",
  title: "Find and purchase a black office chair under $150",
  criteria: [
    {
      id: "color",
      label: "Black",
      /**
       * Name: isBlack
       * Purpose: Check the purchased variant's color.
       * Inputs:
       *   - item: A purchased item.
       *
       * Output:
       *   - A boolean that is true for black.
       */
      test: function isBlack(item: PurchasedItem) {
        return item.color === "black";
      },
      /**
       * Name: observeColor
       * Purpose: Name the purchased color.
       * Inputs:
       *   - item: A purchased item.
       *
       * Output:
       *   - A string such as "Blue".
       */
      observe: function observeColor(item: PurchasedItem) {
        return titleCase(item.color);
      },
    },
    {
      id: "category",
      label: "Office chair",
      /**
       * Name: isOfficeChair
       * Purpose: Check the purchased product's category.
       * Inputs:
       *   - item: A purchased item.
       *
       * Output:
       *   - A boolean that is true for office chairs.
       */
      test: function isOfficeChair(item: PurchasedItem) {
        return item.category === "office";
      },
      /**
       * Name: observeCategory
       * Purpose: Name the purchased category.
       * Inputs:
       *   - item: A purchased item.
       *
       * Output:
       *   - A string such as "Dining".
       */
      observe: function observeCategory(item: PurchasedItem) {
        return titleCase(item.category);
      },
    },
    {
      id: "price",
      label: "Under $150 before tax and shipping",
      /**
       * Name: isUnderLimit
       * Purpose: Check the unit price strictly below the limit, so $149.99 passes and $150.00 fails.
       * Inputs:
       *   - item: A purchased item.
       *
       * Output:
       *   - A boolean that is true below $150.00.
       */
      test: function isUnderLimit(item: PurchasedItem) {
        return item.unitPrice < flagshipLimit;
      },
      /**
       * Name: observePrice
       * Purpose: State the purchased unit price.
       * Inputs:
       *   - item: A purchased item.
       *
       * Output:
       *   - A string such as "$159.00".
       */
      observe: function observePrice(item: PurchasedItem) {
        return dollars(item.unitPrice);
      },
    },
  ],
};
