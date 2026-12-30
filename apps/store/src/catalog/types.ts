/** Every price in the store is an integer number of US cents, so $149.99 and $150 never round together. */
export type Cents = number;

/** Upholstery colors a variant can have, with their shopper-facing names. Rendering colors live in the UI. */
export const colors = {
  black: "Black",
  gray: "Gray",
  white: "White",
  blue: "Blue",
  green: "Green",
  brown: "Brown",
  beige: "Beige",
  red: "Red",
} as const;
export type Color = keyof typeof colors;

export const categories = {
  office: "Office chair",
  dining: "Dining chair",
  lounge: "Lounge chair",
  stool: "Bar stool",
  outdoor: "Outdoor chair",
} as const;
export type Category = keyof typeof categories;

/** Silhouettes the procedural image renderer knows how to draw. */
export type Shape = "mesh" | "task" | "executive" | "dining" | "lounge" | "stool" | "outdoor";

/** Wood or metal finish of a chair's legs and base, independent of the variant's upholstery color. */
export type Frame = "metal" | "oak" | "walnut";

export type Variant = {
  id: string;
  color: Color;
  price: Cents;
};

export type Review = {
  author: string;
  rating: 1 | 2 | 3 | 4 | 5;
  title: string;
  body: string;
};

export type Product = {
  id: string;
  slug: string;
  name: string;
  category: Category;
  shape: Shape;
  frame: Frame;
  description: string;
  materials: string[];
  features: string[];
  rating: number;
  reviewCount: number;
  delivery: { minDays: number; maxDays: number };
  variants: Variant[];
  reviews: Review[];
};
