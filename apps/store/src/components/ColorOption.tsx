import type { ReactNode } from "react";
import { colors, type Color } from "../catalog/types";
import { colorHex } from "./palette";

/**
 * Name: ColorOption
 * Purpose: Show a decorative color swatch followed by the color's name. The swatch is hidden from assistive
 *   technology, so a surrounding label or option is named by the color alone, e.g. "Black".
 * Inputs:
 *   - color: The upholstery color to show.
 *
 * Output:
 *   - A fragment containing the swatch span and the color name.
 */
export function ColorOption({ color }: { color: Color }): ReactNode {
  return (
    <>
      <span className="swatch" style={{ background: colorHex[color] }} aria-hidden="true" />
      {colors[color]}
    </>
  );
}
