import type { ReactElement } from "react";
import { colors, type Color, type Product, type Shape } from "../catalog/types";

const frames = { metal: "#55595e", oak: "#c49a6c", walnut: "#6b4a33" } as const;

/** Colors used to draw one chair: upholstery, its shadow side, and the frame. */
type Paint = { fabric: string; shade: string; frame: string };

/**
 * Name: darken
 * Purpose: Darken a hex color to draw the shaded faces of a chair.
 * Inputs:
 *   - hex: A "#rrggbb" color.
 *   - amount: Fraction of brightness to remove, between 0 and 1.
 *
 * Output:
 *   - A "#rrggbb" string for the darker color.
 */
function darken(hex: string, amount: number): string {
  const value = parseInt(hex.slice(1), 16);
  let result = 0;
  for (const shift of [16, 8, 0]) result |= Math.round(((value >> shift) & 255) * (1 - amount)) << shift;
  return `#${result.toString(16).padStart(6, "0")}`;
}

/**
 * Name: StarBase
 * Purpose: Draw a five-star swivel base with casters and a gas cylinder.
 * Inputs:
 *   - paint: The chair's colors; the base uses the frame color.
 *   - top: Y coordinate where the cylinder meets the seat.
 *
 * Output:
 *   - An SVG group element.
 */
function StarBase({ paint, top }: { paint: Paint; top: number }) {
  const parts: ReactElement[] = [];
  for (const [x, y] of [[42, 178], [158, 178], [70, 186], [130, 186], [100, 170]]) {
    parts.push(<line key={`leg${x}`} x1={100} y1={166} x2={x} y2={y} strokeWidth={7} />);
    parts.push(<circle key={`wheel${x}`} cx={x} cy={y + 5} r={5} fill="#222" stroke="none" />);
  }
  return (
    <g stroke={paint.frame} strokeLinecap="round">
      <line x1={100} y1={top} x2={100} y2={164} strokeWidth={8} />
      {parts}
    </g>
  );
}

/**
 * Name: OfficeChair
 * Purpose: Draw a swivel office chair: plain task, mesh, or tall executive.
 * Inputs:
 *   - paint: The chair's colors.
 *   - style: Which office silhouette to draw.
 *
 * Output:
 *   - An SVG group element.
 */
function OfficeChair({ paint, style }: { paint: Paint; style: "task" | "mesh" | "executive" }) {
  const backTop = style === "executive" ? 18 : style === "mesh" ? 30 : 42;
  const details: ReactElement[] = [];
  if (style === "mesh") {
    for (let i = 0; i < 7; i++) {
      details.push(<line key={i} x1={72 + i * 9} y1={backTop + 8} x2={72 + i * 9} y2={96} stroke={paint.shade} strokeWidth={1.5} />);
    }
    details.push(<rect key="lumbar" x={66} y={78} width={68} height={9} rx={4} fill={paint.shade} />);
  }
  if (style === "executive") {
    for (const y of [44, 64, 84]) details.push(<line key={y} x1={68} y1={y} x2={132} y2={y} stroke={paint.shade} strokeWidth={2} />);
  }
  return (
    <g>
      <StarBase paint={paint} top={128} />
      <rect x={64} y={backTop} width={72} height={104 - backTop} rx={style === "task" ? 30 : 16} fill={paint.fabric} />
      {details}
      <rect x={54} y={104} width={92} height={24} rx={11} fill={paint.shade} />
      <rect x={54} y={100} width={92} height={18} rx={9} fill={paint.fabric} />
      {style !== "task" && (
        <g fill={paint.frame}>
          <rect x={44} y={86} width={14} height={6} rx={3} />
          <rect x={142} y={86} width={14} height={6} rx={3} />
          <rect x={49} y={90} width={5} height={18} />
          <rect x={146} y={90} width={5} height={18} />
        </g>
      )}
    </g>
  );
}

/**
 * Name: DiningChair
 * Purpose: Draw a four-legged dining chair with a spindle back.
 * Inputs:
 *   - paint: The chair's colors.
 *
 * Output:
 *   - An SVG group element.
 */
function DiningChair({ paint }: { paint: Paint }) {
  const spindles: ReactElement[] = [];
  for (const x of [80, 93, 107, 120]) spindles.push(<line key={x} x1={x} y1={44} x2={x} y2={108} stroke={paint.frame} strokeWidth={4} />);
  return (
    <g>
      <g stroke={paint.frame} strokeWidth={7} strokeLinecap="round">
        <line x1={66} y1={30} x2={64} y2={184} />
        <line x1={134} y1={30} x2={136} y2={184} />
        <line x1={78} y1={118} x2={76} y2={176} />
        <line x1={122} y1={118} x2={124} y2={176} />
      </g>
      <rect x={62} y={26} width={76} height={18} rx={8} fill={paint.fabric} />
      {spindles}
      <rect x={56} y={106} width={88} height={18} rx={6} fill={paint.fabric} />
      <rect x={56} y={118} width={88} height={6} rx={3} fill={paint.shade} />
    </g>
  );
}

/**
 * Name: LoungeChair
 * Purpose: Draw a low, wide upholstered lounge chair with arms.
 * Inputs:
 *   - paint: The chair's colors.
 *
 * Output:
 *   - An SVG group element.
 */
function LoungeChair({ paint }: { paint: Paint }) {
  return (
    <g>
      <g stroke={paint.frame} strokeWidth={6} strokeLinecap="round">
        <line x1={50} y1={150} x2={44} y2={182} />
        <line x1={150} y1={150} x2={156} y2={182} />
      </g>
      <path d="M48 60 Q100 30 152 60 L150 120 L50 120 Z" fill={paint.shade} />
      <rect x={30} y={88} width={32} height={66} rx={14} fill={paint.fabric} />
      <rect x={138} y={88} width={32} height={66} rx={14} fill={paint.fabric} />
      <rect x={52} y={112} width={96} height={40} rx={12} fill={paint.fabric} />
      <rect x={52} y={140} width={96} height={12} rx={6} fill={paint.shade} />
    </g>
  );
}

/**
 * Name: BarStool
 * Purpose: Draw a tall stool with a round seat and a footrest ring.
 * Inputs:
 *   - paint: The chair's colors.
 *
 * Output:
 *   - An SVG group element.
 */
function BarStool({ paint }: { paint: Paint }) {
  return (
    <g>
      <g stroke={paint.frame} strokeWidth={6} strokeLinecap="round">
        <line x1={78} y1={70} x2={60} y2={186} />
        <line x1={122} y1={70} x2={140} y2={186} />
        <line x1={92} y1={70} x2={88} y2={186} />
        <line x1={108} y1={70} x2={112} y2={186} />
      </g>
      <ellipse cx={100} cy={140} rx={36} ry={7} fill="none" stroke={paint.frame} strokeWidth={4} />
      <ellipse cx={100} cy={64} rx={44} ry={13} fill={paint.shade} />
      <ellipse cx={100} cy={58} rx={44} ry={12} fill={paint.fabric} />
    </g>
  );
}

/**
 * Name: OutdoorChair
 * Purpose: Draw a slatted outdoor chair with wide arms.
 * Inputs:
 *   - paint: The chair's colors.
 *
 * Output:
 *   - An SVG group element.
 */
function OutdoorChair({ paint }: { paint: Paint }) {
  const slats: ReactElement[] = [];
  for (const [i, x] of [66, 82, 98, 114, 130].entries()) {
    slats.push(<rect key={x} x={x - 6} y={i === 2 ? 22 : i % 2 ? 28 : 36} width={13} height={90} rx={5} fill={paint.fabric} />);
  }
  for (const y of [112, 126, 140]) slats.push(<rect key={`seat${y}`} x={50} y={y} width={100} height={10} rx={4} fill={paint.fabric} />);
  return (
    <g>
      <g stroke={paint.shade} strokeWidth={7} strokeLinecap="round">
        <line x1={58} y1={96} x2={52} y2={184} />
        <line x1={142} y1={96} x2={148} y2={184} />
      </g>
      {slats}
      <rect x={34} y={92} width={40} height={10} rx={4} fill={paint.shade} />
      <rect x={126} y={92} width={40} height={10} rx={4} fill={paint.shade} />
    </g>
  );
}

/**
 * Name: drawShape
 * Purpose: Pick the drawing for a product's silhouette.
 * Inputs:
 *   - shape: The product's silhouette.
 *   - paint: The chair's colors.
 *
 * Output:
 *   - An SVG element drawing the chair.
 */
function drawShape(shape: Shape, paint: Paint): ReactElement {
  switch (shape) {
    case "task":
    case "mesh":
    case "executive":
      return <OfficeChair paint={paint} style={shape} />;
    case "dining": return <DiningChair paint={paint} />;
    case "lounge": return <LoungeChair paint={paint} />;
    case "stool": return <BarStool paint={paint} />;
    case "outdoor": return <OutdoorChair paint={paint} />;
  }
}

/**
 * Name: ChairImage
 * Purpose: Render a procedural product image of a chair in the chosen upholstery color.
 * Inputs:
 *   - product: The product to draw; its shape and frame finish select the drawing.
 *   - color: The variant color to upholster it in.
 *   - className: Optional CSS class for sizing.
 *
 * Output:
 *   - An accessible SVG element labeled with the color and product name, e.g. "Black Alder Task Chair".
 */
export function ChairImage({ product, color, className }: { product: Product; color: Color; className?: string }) {
  const fabric = colors[color].hex;
  const paint = { fabric, shade: darken(fabric, 0.28), frame: frames[product.frame] };
  return (
    <svg className={className} viewBox="0 0 200 200" role="img" aria-label={`${colors[color].label} ${product.name}`}>
      <rect width={200} height={200} fill="#efede6" />
      <ellipse cx={100} cy={190} rx={70} ry={6} fill="#dcd9cf" />
      {drawShape(product.shape, paint)}
    </svg>
  );
}
