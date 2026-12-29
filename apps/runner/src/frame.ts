export const viewport = { width: 1000, height: 700 } as const;

export type Frame = {
  image: string;
  capturedAt: number;
  cursor: { x: number; y: number } | null;
  clicks: number;
  moves: number;
  keys: number;
  focus: string;
  cart: number;
  stage: "results" | "product" | "added";
  rssBytes: number;
};
