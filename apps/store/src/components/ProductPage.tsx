import { useState, type MouseEvent, type ReactElement } from "react";
import { formatDelivery, formatPrice } from "../catalog/format";
import { catalog } from "../catalog/products";
import { defaultQuery, findProduct } from "../catalog/query";
import { categories, colors, type Product, type Variant } from "../catalog/types";
import { canGoBack, type Navigate } from "../routing/useRoute";
import { ChairImage } from "./ChairImage";
import { Stars } from "./Stars";

/**
 * Name: BackLink
 * Purpose: Return to the previous store page with history.back(), so in-page Back and browser Back behave the
 *   same. When the product was opened directly there is no store page behind it, so open the results instead.
 * Inputs:
 *   - navigate: Function that changes the route.
 *
 * Output:
 *   - An anchor element labeled "Back to results".
 */
function BackLink({ navigate }: { navigate: Navigate }) {
  /**
   * Name: goBack
   * Purpose: Leave the product page through history when possible.
   * Inputs:
   *   - event: The click on the link.
   *
   * Output:
   *   - None (void)
   */
  function goBack(event: MouseEvent<HTMLAnchorElement>) {
    event.preventDefault();
    if (canGoBack()) window.history.back();
    else navigate({ page: "results", query: defaultQuery }, "push");
  }
  return <a className="back" href="/" onClick={goBack}>← Back to results</a>;
}

/**
 * Name: Reviews
 * Purpose: Show a product's average rating and its sample of written reviews.
 * Inputs:
 *   - product: The product whose reviews to list.
 *
 * Output:
 *   - A section element headed "Reviews".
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
 *   variant to the cart. Changing the color rewrites the current history entry.
 * Inputs:
 *   - slug: The product's URL slug.
 *   - variantId: The variant named in the URL, or null to select the first variant.
 *   - navigate: Function that changes the route.
 *   - onAdd: Called with the selected variant when the shopper adds it to the cart.
 *
 * Output:
 *   - An article element for the product, or the not-found page for an unknown slug.
 */
export function ProductPage({ slug, variantId, navigate, onAdd }: {
  slug: string;
  variantId: string | null;
  navigate: Navigate;
  onAdd: (variant: Variant) => void;
}) {
  const product = findProduct(catalog, slug);
  const [added, setAdded] = useState<Variant | null>(null);
  if (!product) return <NotFound navigate={navigate} />;

  const variant = product.variants.find(
    /**
     * Name: isRequested
     * Purpose: Find the variant named in the URL.
     * Inputs:
     *   - candidate: One of the product's variants.
     *
     * Output:
     *   - A boolean that is true for the requested variant.
     */
    function isRequested(candidate) {
      return candidate.id === variantId;
    },
  ) ?? product.variants[0];

  const swatches: ReactElement[] = [];
  for (const option of product.variants) {
    swatches.push(
      <label key={option.id} className="swatch-option">
        <input
          type="radio"
          name="color"
          checked={option.id === variant.id}
          onChange={
            /**
             * Name: chooseVariant
             * Purpose: Select this variant in place of the current history entry.
             * Inputs:
             *   - None
             *
             * Output:
             *   - None (void)
             */
            function chooseVariant() {
              setAdded(null);
              navigate({ page: "product", slug: product.slug, variantId: option.id }, "replace");
            }
          }
        />
        <span className="swatch" style={{ background: colors[option.color].hex }} aria-hidden="true" />
        {colors[option.color].label}
      </label>,
    );
  }

  const materials: ReactElement[] = [];
  for (const material of product.materials) materials.push(<li key={material}>{material}</li>);
  const features: ReactElement[] = [];
  for (const feature of product.features) features.push(<li key={feature}>{feature}</li>);

  return (
    <article className="product-page">
      <BackLink navigate={navigate} />
      <div className="product-main">
        <ChairImage className="product-image" product={product} color={variant.color} />
        <div className="product-info">
          <small className="card-kind">{categories[product.category]}</small>
          <h1>{product.name}</h1>
          <Stars rating={product.rating} count={product.reviewCount} />
          <p className="price">{formatPrice(variant.price)}</p>
          <fieldset className="variants">
            <legend>Color: {colors[variant.color].label}</legend>
            {swatches}
          </fieldset>
          <p className="delivery">{formatDelivery(product.delivery)}</p>
          <button
            type="button"
            onClick={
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
            }
          >
            Add to cart
          </button>
          <p className="added" aria-live="polite">{added && `Added ${colors[added.color].label} ${product.name} to cart`}</p>
          <p>{product.description}</p>
          <div className="details">
            <div><h2>Materials</h2><ul>{materials}</ul></div>
            <div><h2>Features</h2><ul>{features}</ul></div>
          </div>
        </div>
      </div>
      <Reviews product={product} />
    </article>
  );
}

/**
 * Name: NotFound
 * Purpose: Explain that a page or product does not exist and offer a way back to the chairs.
 * Inputs:
 *   - navigate: Function that changes the route.
 *
 * Output:
 *   - A section element with a link to the results.
 */
export function NotFound({ navigate }: { navigate: Navigate }) {
  /**
   * Name: showChairs
   * Purpose: Open the unfiltered results as a new page.
   * Inputs:
   *   - event: The click on the link.
   *
   * Output:
   *   - None (void)
   */
  function showChairs(event: MouseEvent<HTMLAnchorElement>) {
    event.preventDefault();
    navigate({ page: "results", query: defaultQuery }, "push");
  }
  return (
    <section className="not-found">
      <h1>We couldn't find that page</h1>
      <a href="/" onClick={showChairs}>Browse all chairs</a>
    </section>
  );
}
