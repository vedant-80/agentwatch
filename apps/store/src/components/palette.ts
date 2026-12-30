import type { Color, Frame } from "../catalog/types";

/** Screen colors for each upholstery color, used by swatches and the procedural chair images. */
export const colorHex: Record<Color, string> = {
  black: "#23262a",
  gray: "#8d9196",
  white: "#ecebe6",
  blue: "#3d5f8f",
  green: "#4d6b4f",
  brown: "#7a5236",
  beige: "#d2c3a5",
  red: "#9c3b34",
};

/** Screen colors for each frame finish, used by the procedural chair images. */
export const frameHex: Record<Frame, string> = { metal: "#55595e", oak: "#c49a6c", walnut: "#6b4a33" };
