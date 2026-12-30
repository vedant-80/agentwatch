import type { Cents, Color, Product, Variant } from "./types";

/**
 * Name: variants
 * Purpose: Build a product's variant list with stable IDs derived from its slug and color.
 * Inputs:
 *   - slug: The product's URL slug, used as the ID prefix.
 *   - options: Ordered [color, price in cents] pairs, one per variant.
 *
 * Output:
 *   - An array of Variant objects in the given order, with IDs of the form `${slug}-${color}`.
 */
function variants(slug: string, options: [Color, Cents][]): Variant[] {
  return options.map(
    /**
     * Name: toVariant
     * Purpose: Convert one [color, price] pair into a Variant.
     * Inputs:
     *   - option: A [color, price in cents] pair.
     *
     * Output:
     *   - A Variant with an ID derived from the slug and color.
     */
    function toVariant([color, price]) {
      return { id: `${slug}-${color}`, color, price };
    },
  );
}

/**
 * The fictional Chairly catalog. Order is the "Featured" sort.
 * Flagship-task cases: Alder, Corvo ($149.99) and Nimbus have black office variants under $150.
 * Halden is exactly $150, Brisk is only under $150 in blue, and Fenn, Pebble and Mesa are black and
 * under $150 but are not office chairs.
 */
export const catalog: readonly Product[] = [
  {
    id: "p01", slug: "alder-task-chair", name: "Alder Task Chair", category: "office", shape: "task", frame: "oak",
    description: "A curved back, a solid oak frame and soft upholstery on a smooth five-star base.",
    materials: ["Oak", "Polyester weave", "Steel base"], features: ["Adjustable height", "Tilt lock", "Swivel"],
    rating: 4.5, reviewCount: 212, delivery: { minDays: 3, maxDays: 5 },
    variants: variants("alder-task-chair", [["black", 12900], ["gray", 12900]]),
    reviews: [
      { author: "Priya N.", rating: 5, title: "Looks like real furniture", body: "Finally a desk chair that doesn't look like it belongs in a call center. Comfortable for a full workday." },
      { author: "Marcus T.", rating: 4, title: "Good value", body: "Assembly took twenty minutes. The seat is a little firm for the first week." },
      { author: "Hana K.", rating: 5, title: "Quiet casters", body: "Rolls smoothly on hardwood and doesn't squeak." },
    ],
  },
  {
    id: "p02", slug: "corvo-mesh-office-chair", name: "Corvo Mesh Office Chair", category: "office", shape: "mesh", frame: "metal",
    description: "A breathable mesh back with a flexible lumbar band and padded armrests.",
    materials: ["Nylon mesh", "Aluminum base", "Foam seat"], features: ["Adjustable height", "Lumbar support", "Adjustable armrests", "Swivel"],
    rating: 4.3, reviewCount: 487, delivery: { minDays: 2, maxDays: 4 },
    variants: variants("corvo-mesh-office-chair", [["black", 14999], ["white", 14999]]),
    reviews: [
      { author: "Devon R.", rating: 4, title: "Cool in summer", body: "The mesh keeps my back from getting sweaty. The armrests wobble slightly at the highest setting." },
      { author: "Lena B.", rating: 5, title: "My back thanks me", body: "The lumbar band sits exactly where I need it." },
    ],
  },
  {
    id: "p03", slug: "halden-office-chair", name: "Halden Office Chair", category: "office", shape: "task", frame: "metal",
    description: "A cushioned seat with a waterfall edge and a clean steel base.",
    materials: ["Bonded leather", "Steel base", "Foam seat"], features: ["Adjustable height", "Swivel", "Tilt tension"],
    rating: 4.1, reviewCount: 96, delivery: { minDays: 4, maxDays: 7 },
    variants: variants("halden-office-chair", [["black", 15000], ["gray", 15000]]),
    reviews: [
      { author: "Owen S.", rating: 4, title: "Plush seat", body: "Very soft cushion. The leather picks up fingerprints." },
      { author: "Aiko M.", rating: 4, title: "Solid build", body: "Heavier than expected, which I like. Delivery came a day late." },
    ],
  },
  {
    id: "p04", slug: "brisk-ergonomic-chair", name: "Brisk Ergonomic Chair", category: "office", shape: "mesh", frame: "metal",
    description: "A full mesh chair with a headrest, adjustable lumbar and sliding seat depth.",
    materials: ["Nylon mesh", "Aluminum base"], features: ["Adjustable height", "Lumbar support", "Headrest", "Seat depth", "Swivel"],
    rating: 4.6, reviewCount: 1032, delivery: { minDays: 2, maxDays: 3 },
    variants: variants("brisk-ergonomic-chair", [["blue", 12900], ["black", 15900]]),
    reviews: [
      { author: "Sam W.", rating: 5, title: "Best chair I've owned", body: "Every part adjusts. The headrest alone is worth it." },
      { author: "Julia F.", rating: 4, title: "Black costs more", body: "I wanted black but it was thirty dollars more than the blue one. Went with blue and I'm happy." },
      { author: "Ravi P.", rating: 5, title: "Seat depth matters", body: "As a tall person the sliding seat makes a big difference." },
    ],
  },
  {
    id: "p05", slug: "nimbus-compact-desk-chair", name: "Nimbus Compact Desk Chair", category: "office", shape: "task", frame: "metal",
    description: "An armless chair that tucks fully under a desk, sized for small rooms.",
    materials: ["Polyester weave", "Steel base"], features: ["Adjustable height", "Swivel", "Armless"],
    rating: 4.0, reviewCount: 341, delivery: { minDays: 3, maxDays: 6 },
    variants: variants("nimbus-compact-desk-chair", [["black", 9900], ["white", 9900], ["green", 9900]]),
    reviews: [
      { author: "Chloe D.", rating: 4, title: "Perfect for a bedroom desk", body: "Small footprint and it slides right under. Not built for eight-hour days." },
      { author: "Ben A.", rating: 4, title: "Fine for the price", body: "Does what it says. The green is more muted than the photo." },
    ],
  },
  {
    id: "p06", slug: "lumen-executive-chair", name: "Lumen Executive Chair", category: "office", shape: "executive", frame: "metal",
    description: "A tall, stitched leather back with thick padding and a polished base.",
    materials: ["Top-grain leather", "Polished aluminum", "Foam"], features: ["Adjustable height", "Tilt lock", "Padded armrests", "Swivel"],
    rating: 4.7, reviewCount: 158, delivery: { minDays: 5, maxDays: 9 },
    variants: variants("lumen-executive-chair", [["black", 28900], ["brown", 29900]]),
    reviews: [
      { author: "Grace L.", rating: 5, title: "Feels expensive", body: "Because it is. The leather is beautiful." },
      { author: "Tom H.", rating: 4, title: "Very large", body: "Measure your desk first. It barely fits under mine." },
    ],
  },
  {
    id: "p07", slug: "strata-mesh-chair", name: "Strata Mesh Chair", category: "office", shape: "mesh", frame: "metal",
    description: "A mid-back mesh chair with a synchronized tilt and flip-up arms.",
    materials: ["Nylon mesh", "Steel base"], features: ["Adjustable height", "Flip-up armrests", "Synchro tilt", "Swivel"],
    rating: 4.2, reviewCount: 274, delivery: { minDays: 3, maxDays: 5 },
    variants: variants("strata-mesh-chair", [["gray", 17900], ["black", 18900]]),
    reviews: [
      { author: "Nina V.", rating: 4, title: "Arms flip out of the way", body: "Great for playing guitar at my desk." },
      { author: "Leo G.", rating: 4, title: "Good tilt", body: "Rocks back smoothly without feeling unstable." },
    ],
  },
  {
    id: "p08", slug: "arbor-conference-chair", name: "Arbor Conference Chair", category: "office", shape: "executive", frame: "walnut",
    description: "A walnut-armed meeting chair with a fixed height and a gentle recline.",
    materials: ["Walnut", "Wool blend", "Steel base"], features: ["Swivel", "Fixed height"],
    rating: 4.4, reviewCount: 61, delivery: { minDays: 6, maxDays: 10 },
    variants: variants("arbor-conference-chair", [["brown", 21900], ["beige", 21900]]),
    reviews: [
      { author: "Isabel C.", rating: 5, title: "Gorgeous wood", body: "The walnut arms are the highlight of our meeting room." },
      { author: "Kenji O.", rating: 4, title: "No height adjustment", body: "Read the details. It's a fixed height, which was fine for us." },
    ],
  },
  {
    id: "p09", slug: "fenn-dining-chair", name: "Fenn Dining Chair", category: "dining", shape: "dining", frame: "oak",
    description: "A spindle-back oak dining chair with a sculpted seat.",
    materials: ["Solid oak", "Lacquer finish"], features: ["Stackable", "Wipe-clean finish"],
    rating: 4.6, reviewCount: 389, delivery: { minDays: 3, maxDays: 5 },
    variants: variants("fenn-dining-chair", [["black", 8900], ["white", 8900], ["green", 9400]]),
    reviews: [
      { author: "Maya E.", rating: 5, title: "Bought six", body: "Sturdy, easy to clean and they stack when we need floor space." },
      { author: "Chris J.", rating: 4, title: "Hard seat", body: "Beautiful but you'll want a cushion for long dinners." },
    ],
  },
  {
    id: "p10", slug: "marlo-upholstered-dining-chair", name: "Marlo Upholstered Dining Chair", category: "dining", shape: "dining", frame: "walnut",
    description: "A padded dining chair with a rounded back and walnut legs.",
    materials: ["Walnut legs", "Performance fabric", "Foam"], features: ["Stain-resistant fabric"],
    rating: 4.3, reviewCount: 143, delivery: { minDays: 4, maxDays: 8 },
    variants: variants("marlo-upholstered-dining-chair", [["beige", 13900], ["blue", 13900], ["gray", 13900]]),
    reviews: [
      { author: "Ella W.", rating: 4, title: "Survived the kids", body: "Spilled juice wiped right off." },
      { author: "Noah B.", rating: 4, title: "Comfortable", body: "The back curves nicely. The blue is darker in person." },
    ],
  },
  {
    id: "p11", slug: "tove-side-chair", name: "Tove Side Chair", category: "dining", shape: "dining", frame: "oak",
    description: "A light, minimal side chair with a painted beech seat.",
    materials: ["Beech", "Oak legs"], features: ["Lightweight", "Stackable"],
    rating: 3.9, reviewCount: 88, delivery: { minDays: 2, maxDays: 4 },
    variants: variants("tove-side-chair", [["white", 7900], ["red", 7900]]),
    reviews: [
      { author: "Ivy T.", rating: 4, title: "Cheerful red", body: "Brightens the kitchen. Very light to move around." },
      { author: "Paul K.", rating: 3, title: "A bit wobbly", body: "One leg needed tightening after a month." },
    ],
  },
  {
    id: "p12", slug: "kestrel-dining-armchair", name: "Kestrel Dining Armchair", category: "dining", shape: "dining", frame: "walnut",
    description: "A dining armchair with a woven back and wide walnut arms.",
    materials: ["Walnut", "Paper cord weave"], features: ["Armrests", "Handwoven back"],
    rating: 4.8, reviewCount: 52, delivery: { minDays: 7, maxDays: 12 },
    variants: variants("kestrel-dining-armchair", [["brown", 16900], ["black", 16900]]),
    reviews: [
      { author: "Sofia R.", rating: 5, title: "Heirloom quality", body: "The weave is tight and even. Worth the wait." },
      { author: "Eli M.", rating: 5, title: "Head of the table", body: "We put two at the ends of our table. They look fantastic." },
    ],
  },
  {
    id: "p13", slug: "sable-lounge-chair", name: "Sable Lounge Chair", category: "lounge", shape: "lounge", frame: "walnut",
    description: "A low, deep lounge chair with a reclined back and channel-stitched cushions.",
    materials: ["Walnut", "Leather", "Down blend"], features: ["Removable cushions", "Reclined back"],
    rating: 4.7, reviewCount: 119, delivery: { minDays: 6, maxDays: 10 },
    variants: variants("sable-lounge-chair", [["black", 34900], ["beige", 34900]]),
    reviews: [
      { author: "Adam F.", rating: 5, title: "Reading nook", body: "I fall asleep in it most evenings." },
      { author: "Zoe P.", rating: 4, title: "Low to the ground", body: "Comfortable, but hard to get out of for my parents." },
    ],
  },
  {
    id: "p14", slug: "calder-reading-chair", name: "Calder Reading Chair", category: "lounge", shape: "lounge", frame: "oak",
    description: "A wingback reading chair with a high back and tapered oak legs.",
    materials: ["Oak legs", "Velvet", "Foam"], features: ["High back", "Wingback"],
    rating: 4.5, reviewCount: 203, delivery: { minDays: 5, maxDays: 8 },
    variants: variants("calder-reading-chair", [["green", 27900], ["gray", 27900]]),
    reviews: [
      { author: "Ruth A.", rating: 5, title: "The green is stunning", body: "Rich color and the velvet is soft without being shiny." },
      { author: "Mateo L.", rating: 4, title: "Supportive", body: "Great head support for reading." },
    ],
  },
  {
    id: "p15", slug: "pebble-accent-chair", name: "Pebble Accent Chair", category: "lounge", shape: "lounge", frame: "oak",
    description: "A rounded bouclé accent chair that fits in small corners.",
    materials: ["Bouclé", "Oak legs", "Foam"], features: ["Compact"],
    rating: 4.2, reviewCount: 312, delivery: { minDays: 3, maxDays: 6 },
    variants: variants("pebble-accent-chair", [["beige", 19900], ["blue", 19900], ["black", 14900]]),
    reviews: [
      { author: "Lily H.", rating: 4, title: "Cozy", body: "Exactly the right size for a bedroom corner." },
      { author: "Jack N.", rating: 4, title: "Black is a deal", body: "The black was on sale. Looks great with our rug." },
    ],
  },
  {
    id: "p16", slug: "harbor-swivel-lounge-chair", name: "Harbor Swivel Lounge Chair", category: "lounge", shape: "lounge", frame: "metal",
    description: "A tub-shaped lounge chair on a weighted swivel base.",
    materials: ["Linen blend", "Steel base", "Foam"], features: ["Swivel", "Weighted base"],
    rating: 4.4, reviewCount: 77, delivery: { minDays: 4, maxDays: 7 },
    variants: variants("harbor-swivel-lounge-chair", [["gray", 31900]]),
    reviews: [
      { author: "Mila S.", rating: 5, title: "Smooth swivel", body: "Turns between the TV and the window without a sound." },
      { author: "Dan V.", rating: 4, title: "Heavy", body: "The base is heavy, which makes it stable but hard to move." },
    ],
  },
  {
    id: "p17", slug: "perch-bar-stool", name: "Perch Bar Stool", category: "stool", shape: "stool", frame: "metal",
    description: "A bar-height stool with a molded seat and a footrest ring.",
    materials: ["Powder-coated steel", "Polypropylene seat"], features: ["Footrest", "Bar height"],
    rating: 4.1, reviewCount: 266, delivery: { minDays: 2, maxDays: 4 },
    variants: variants("perch-bar-stool", [["black", 6900], ["white", 6900]]),
    reviews: [
      { author: "Omar Y.", rating: 4, title: "Simple and sturdy", body: "Exactly what we needed for the kitchen island." },
      { author: "Tess G.", rating: 4, title: "Check the height", body: "This is bar height, not counter height. Ours worked out." },
    ],
  },
  {
    id: "p18", slug: "ridge-counter-stool", name: "Ridge Counter Stool", category: "stool", shape: "stool", frame: "oak",
    description: "A counter-height oak stool with a low back and a padded seat.",
    materials: ["Oak", "Faux leather"], features: ["Low back", "Counter height", "Footrest"],
    rating: 4.4, reviewCount: 134, delivery: { minDays: 4, maxDays: 6 },
    variants: variants("ridge-counter-stool", [["brown", 8900], ["black", 9900]]),
    reviews: [
      { author: "Ana Q.", rating: 5, title: "Back support helps", body: "The small backrest makes breakfast at the counter much nicer." },
      { author: "Will D.", rating: 4, title: "Nice wood", body: "Good grain on the oak." },
    ],
  },
  {
    id: "p19", slug: "quill-saddle-stool", name: "Quill Saddle Stool", category: "stool", shape: "stool", frame: "walnut",
    description: "A saddle-shaped walnut stool carved from a single block.",
    materials: ["Solid walnut"], features: ["Backless", "Counter height"],
    rating: 4.6, reviewCount: 41, delivery: { minDays: 8, maxDays: 14 },
    variants: variants("quill-saddle-stool", [["brown", 12900]]),
    reviews: [
      { author: "Henry B.", rating: 5, title: "Sculptural", body: "Looks like art and is surprisingly comfortable." },
      { author: "Rosa C.", rating: 4, title: "Long delivery", body: "Took two weeks to arrive but worth it." },
    ],
  },
  {
    id: "p20", slug: "drift-patio-chair", name: "Drift Patio Chair", category: "outdoor", shape: "outdoor", frame: "metal",
    description: "A powder-coated steel patio chair with quick-drying slats.",
    materials: ["Powder-coated steel"], features: ["Weather-resistant", "Stackable"],
    rating: 4.2, reviewCount: 178, delivery: { minDays: 3, maxDays: 5 },
    variants: variants("drift-patio-chair", [["green", 11900], ["white", 11900]]),
    reviews: [
      { author: "Ike F.", rating: 4, title: "Rain-proof", body: "Left out all season and no rust so far." },
      { author: "June L.", rating: 4, title: "Gets hot", body: "Metal heats up in direct sun. Add a cushion." },
    ],
  },
  {
    id: "p21", slug: "cove-adirondack-chair", name: "Cove Adirondack Chair", category: "outdoor", shape: "outdoor", frame: "oak",
    description: "A classic slatted Adirondack chair in weatherproof recycled resin.",
    materials: ["Recycled HDPE resin"], features: ["Weather-resistant", "Wide armrests"],
    rating: 4.8, reviewCount: 402, delivery: { minDays: 5, maxDays: 9 },
    variants: variants("cove-adirondack-chair", [["white", 17900], ["blue", 17900], ["red", 17900]]),
    reviews: [
      { author: "Wes K.", rating: 5, title: "Lake house essential", body: "Heavy enough that wind doesn't move it." },
      { author: "Amara O.", rating: 5, title: "No maintenance", body: "Hose it down and it looks new." },
    ],
  },
  {
    id: "p22", slug: "mesa-sling-chair", name: "Mesa Sling Chair", category: "outdoor", shape: "outdoor", frame: "metal",
    description: "A folding sling chair with a textilene seat on an aluminum frame.",
    materials: ["Aluminum", "Textilene"], features: ["Folding", "Weather-resistant"],
    rating: 3.8, reviewCount: 95, delivery: { minDays: 2, maxDays: 4 },
    variants: variants("mesa-sling-chair", [["black", 9900], ["gray", 9900]]),
    reviews: [
      { author: "Cole R.", rating: 4, title: "Folds flat", body: "Easy to store in the garage over winter." },
      { author: "Faye N.", rating: 3, title: "Sling sags", body: "Comfortable, but the fabric loosened after a summer." },
    ],
  },
  {
    id: "p23", slug: "vector-gaming-chair", name: "Vector Gaming Chair", category: "office", shape: "executive", frame: "metal",
    description: "A high-back racing-style chair with neck and lumbar pillows.",
    materials: ["PU leather", "Steel frame", "Foam"], features: ["Adjustable height", "Recline", "Lumbar support", "Headrest", "Swivel"],
    rating: 4.0, reviewCount: 621, delivery: { minDays: 3, maxDays: 5 },
    variants: variants("vector-gaming-chair", [["black", 24900], ["red", 24900]]),
    reviews: [
      { author: "Max Z.", rating: 4, title: "Reclines far", body: "Great for long sessions. The pillows slide around." },
      { author: "Kira J.", rating: 4, title: "Bold look", body: "The red stitching is a bit much, but I like it." },
    ],
  },
  {
    id: "p24", slug: "linden-kneeling-chair", name: "Linden Kneeling Chair", category: "office", shape: "task", frame: "oak",
    description: "An ergonomic kneeling chair with a rocking oak base.",
    materials: ["Oak", "Wool felt", "Foam"], features: ["Rocking base", "Posture support"],
    rating: 3.7, reviewCount: 58, delivery: { minDays: 4, maxDays: 7 },
    variants: variants("linden-kneeling-chair", [["gray", 13900], ["blue", 13900]]),
    reviews: [
      { author: "Vera S.", rating: 4, title: "Forces good posture", body: "Takes some getting used to. I switch between this and a regular chair." },
      { author: "Hugo P.", rating: 3, title: "Knees get sore", body: "Fine for an hour at a time." },
    ],
  },
];
