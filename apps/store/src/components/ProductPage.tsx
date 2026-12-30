import { useState, type ReactElement } from "react";
import { formatDelivery, formatPrice, variantName } from "../catalog/format";
import { categories, colors, type Product, type Variant } from "../catalog/types";
import { productRoute, resultsRoute } from "../routing/route";
import type { Navigate } from "../routing/useRoute";
import { ChairImage } from "./ChairImage";
import { ColorOption } from "./ColorOption";
import { BackLink, RouteLink } from "./RouteLink";
import { Stars } from "./Stars";

/**
 * Name: VariantOptions
 * Purpose: Let a shopper pick one of a product's color variants with a radio group named by the selected color.
 * Inputs:
 *   - product: The product whose variants to offer.
 *   - selected: The variant currently shown.
 *   - onSelect: Called with the variant the shopper picks.
 *
 * Output:
 *   - A fieldset element containing one labeled radio button per variant.
 */
function VariantOptions({ product, selected, onSelect }: {
  product: Product;
  selected: Variant;
  onSelect: (variant: Variant) => void;
}) {
  const options: ReactElement[] = [];
  for (const option of product.variants) {
    options.push(
      <label key={option.id} className="swatch-option">
        <input
          type="radio"
          name="color"
          checked={option.id === selected.id}
          onChange={
            /**
             * Name: chooseVariant
             * Purpose: Report that this variant was picked.
             * Inputs:
             *   - None
             *
             * Output:
             *   - None (void)
             */
            function chooseVariant() {
              onSelect(option);
            }
          }
        />
        <ColorOption color={option.color} />
      </label>,
    );
  }
  return (
    <fieldset className="variants">
      <legend>Color: {colors[selected.color]}</legend>
      {options}
    </fieldset>
  );
}

/**
 * Name: DetailList
 * Purpose: Show a headed bullet list of product details such as materials or features.
 * Inputs:
 *   - title: The list heading.
 *   - items: The detail strings, each distinct.
 *
 * Output:
 *   - A div element containing an h2 heading and an unordered list.
 */
function DetailList({ title, items }: { title: string; items: readonly string[] }) {
  const entries: ReactElement[] = [];
  for (const item of items) entries.push(<li key={item}>{item}</li>);
  return <div><h2>{title}</h2><ul>{entries}</ul></div>;
}

/**
 * Name: Reviews
 * Purpose: Show a product's average rating and its sample of written reviews.
 * Inputs:
 *   - product: The product whose reviews to list.
 *
 * Output:
 *   - A section element headed "Reviews", exposed as a region of that name.
 */
function Reviews({ product }: { product: Product }) {
  const items: ReactElement[] = [];
  for (const review of product.reviews) {
    items.push(
      <li key={review.author}>
        <Stars rating={review.rating} />
        <h3>{review.title}</h3>
        <p>{review.body}</p>
        <small>{review.author}</small>
      </li>,
    );
  }
  return (
    <section className="reviews" aria-labelledby="reviews-heading">
      <h2 id="reviews-heading">Reviews</h2>
      <p><Stars rating={product.rating} count={product.reviewCount} /> · Showing {product.reviews.length} of {product.reviewCount}</p>
      <ul>{items}</ul>
    </section>
  );
}

/**
 * Name: ProductPage
 * Purpose: Show a product with its variants, delivery estimate, details and reviews, and add the selected
 *   variant to the cart. Changing the color rewrites the current history entry. Render it with a key per
 *   product so the "added" confirmation does not carry over to another product.
 * Inputs:
 *   - product: The product to show.
 *   - variant: The selected variant, which belongs to the product.
 *   - navigate: Function that changes the route.
 *   - onAdd: Called with the selected variant when the shopper adds it to the cart.
 *
 * Output:
 *   - An article element for the product.
 */
export function ProductPage({ product, variant, navigate, onAdd }: {
  product: Product;
  variant: Variant;
  navigate: Navigate;
  onAdd: (variant: Variant) => void;
}) {
  const [added, setAdded] = useState<Variant | null>(null);

  /**
   * Name: showVariant
   * Purpose: Show another variant in place of the current history entry and clear the previous confirmation.
   * Inputs:
   *   - next: The variant the shopper picked.
   *
   * Output:
   *   - None (void)
   */
  function showVariant(next: Variant) {
    setAdded(null);
    navigate(productRoute(product.slug, next.id), "replace");
  }

  /**
   * Name: addSelected
   * Purpose: Add the selected variant to the cart and confirm it on the page.
   * Inputs:
   *   - None
   *
   * Output:
   *   - None (void)
   */
  function addSelected() {
    onAdd(variant);
    setAdded(variant);
  }

  return (
    <article className="product-page">
      <BackLink className="back" fallback={resultsRoute()} navigate={navigate}>← Back to results</BackLink>
      <div className="product-main">
        <ChairImage className="product-image" product={product} color={variant.color} />
        <div className="product-info">
          <small className="card-kind">{categories[product.category]}</small>
          <h1>{product.name}</h1>
          <Stars rating={product.rating} count={product.reviewCount} />
          <p className="price">{formatPrice(variant.price)}</p>
          <VariantOptions product={product} selected={variant} onSelect={showVariant} />
          <p className="delivery">{formatDelivery(product.delivery)}</p>
          <button type="button" onClick={addSelected}>Add to cart</button>
          <p className="added" aria-live="polite">
            {added && `Added ${variantName(product, added.color)} to cart`}
            {added && <> · <RouteLink to={{ page: "cart" }} navigate={navigate}>View cart</RouteLink></>}
          </p>
          <p>{product.description}</p>
          <div className="details">
            <DetailList title="Materials" items={product.materials} />
            <DetailList title="Features" items={product.features} />
          </div>
        </div>
      </div>
      <Reviews product={product} />
    </article>
  );
}
