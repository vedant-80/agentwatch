/** Every price in the store is an integer number of US cents, so $149.99 and $150 never round together. */
export type Cents = number;

export const colors = {
  black: { label: "Black", hex: "#23262a" },
  gray: { label: "Gray", hex: "#8d9196" },
  white: { label: "White", hex: "#ecebe6" },
  blue: { label: "Blue", hex: "#3d5f8f" },
  green: { label: "Green", hex: "#4d6b4f" },
  brown: { label: "Brown", hex: "#7a5236" },
  beige: { label: "Beige", hex: "#d2c3a5" },
  red: { label: "Red", hex: "#9c3b34" },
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
  /** Wood or metal finish of legs and base, drawn independently of the variant's upholstery color. */
  frame: "metal" | "oak" | "walnut";
  description: string;
  materials: string[];
  features: string[];
  rating: number;
  reviewCount: number;
  delivery: { minDays: number; maxDays: number };
  variants: Variant[];
  reviews: Review[];
};
