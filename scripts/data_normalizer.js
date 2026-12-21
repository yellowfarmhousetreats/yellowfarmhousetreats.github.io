/**
 * Data Normalizer Module
 * Handles normalization of product data from product_data.json
 * Provides consistent key formatting and price lookups
 */

/**
 * Normalizes a string key for consistent lookups
 * Converts spaces to underscores, removes hyphens, lowercases
 * @param {string} str - The string to normalize
 * @returns {string} - Normalized key
 * @example
 * normalizeKey("3 Pack") // "3_pack"
 * normalizeKey("Half Dozen") // "half_dozen"
 * normalizeKey("Gift-Wrapped") // "gift_wrapped"
 */
function normalizeKey(str) {
  if (!str || typeof str !== "string") return "";

  return str
    .toLowerCase()
    .trim()
    .replaceAll("-", "_") // hyphens to underscores
    .replaceAll(/\s+/g, "_") // spaces to underscores
    .replaceAll(/_+/g, "_") // collapse multiple underscores
    .replaceAll(/(?:^_)|(?:_$)/g, ""); // trim leading/trailing underscores
}

/**
 * Normalizes product data from product_data.json
 * @param {Array} rawProducts - Array of products from product_data.json
 * @returns {Array} - Array of normalized products
 */
function normalizeProductData(rawProducts) {
  if (!Array.isArray(rawProducts)) {
    console.warn("normalizeProductData: expected array, got", typeof rawProducts);
    return [];
  }

  return rawProducts.map((product) => {
    const normalized = { ...product };

    // Preserve original sizes for display
    if (product.sizes && Array.isArray(product.sizes)) {
      normalized._originalSizes = [...product.sizes];
    }

    // Normalize sizePrice keys
    if (product.sizePrice && typeof product.sizePrice === "object") {
      const normalizedPrices = {};
      for (const [key, value] of Object.entries(product.sizePrice)) {
        const normalizedKey = normalizeKey(key);
        normalizedPrices[normalizedKey] = value;
      }
      normalized.sizePrice = normalizedPrices;
    }

    // Compute _hasCustomizations flag
    normalized._hasCustomizations =
      Array.isArray(product.customizations) && product.customizations.length > 0;

    // Compute _hasDietaryOptions flag
    normalized._hasDietaryOptions = Boolean(product.canGlutenfree || product.canSugarfree);

    // Compute _complexity based on product characteristics
    normalized._complexity = computeComplexity(product);

    return normalized;
  });
}

/**
 * Computes product complexity score
 * @param {Object} product - Raw product object
 * @returns {string} - "simple" | "moderate" | "complex"
 */
function computeComplexity(product) {
  let score = 0;

  // Size options add complexity
  const sizeCount = product.sizes?.length || 0;
  score += Math.max(0, sizeCount - 1);

  // Customizations add significant complexity
  const customizations = product.customizations || [];
  score += customizations.length * 2;
  score += customizations.filter((c) => c.required).length;
  score += customizations.filter((c) => c.options?.length > 3).length;

  // Dietary options add some complexity
  score += (product.canGlutenfree ? 1 : 0) + (product.canSugarfree ? 1 : 0);

  // Flavors add complexity
  const flavorCount = product.flavors?.length || 0;
  score += Math.max(0, flavorCount - 1);

  // Additional features add minor complexity
  score += (product.canGiftWrap ? 1 : 0) + (product.hasDeposit ? 1 : 0);

  // Classify based on score
  if (score <= 2) return "simple";
  if (score <= 6) return "moderate";
  return "complex";
}

/**
 * The one place a price is read: the price of `selectedSize` for `product`.
 * A size matches a price key when both read the same through normalizeKey, so "Half Dozen", "Half_Dozen" and
 * "half_dozen" are one size, whether the product was normalized or came straight from product_data.json.
 * @param {Object} product - A product, normalized or raw
 * @param {string} selectedSize - Size as shown, stored in a cart, or normalized
 * @returns {number} - Price for the size, or the first price (with a warning) when no size matches
 */
function getPrice(product, selectedSize) {
  // A product sold by the piece (a cookie) has no price per size: each size is worked out from its price per piece.
  if (typeof product?.pricePerCookie === "number") {
    return priceOfCookies(Array(piecesIn(product, selectedSize)).fill(product), selectedSize);
  }

  const prices = product?.sizePrice;
  const priceKeys = prices ? Object.keys(prices) : [];
  if (priceKeys.length === 0) {
    console.warn("getPrice: no prices defined for", product?.name);
    return 0;
  }

  const wanted = normalizeKey(String(selectedSize ?? ""));
  const key = priceKeys.find((k) => normalizeKey(k) === wanted);
  if (key !== undefined) return prices[key];

  console.warn(
    `getPrice: no match for "${selectedSize}" in ${product.name}, using fallback`,
    priceKeys
  );
  return prices[priceKeys[0]];
}

/**
 * How many pieces a size of this product holds, from its own "pieces" in product_data.json; 0 for a size it lacks.
 * @param {Object} product - A product sold by the piece
 * @param {string} size - Size as shown, stored in a cart, or normalized
 * @returns {number}
 */
function piecesIn(product, size) {
  const wanted = normalizeKey(String(size ?? ""));
  const key = Object.keys(product?.pieces || {}).find((k) => normalizeKey(k) === wanted);
  return key === undefined ? 0 : product.pieces[key];
}

/**
 * The price of a box of these cookies at this size: each cookie's own price per cookie, added up; where the size has
 * a discount in the data ("discounts", e.g. the dozen), that much off the sum, rounded to the nearest dollar.
 * @param {Object[]} cookies - The cookies in the box, one entry per cookie (a cookie twice is two entries)
 * @param {string} size - The box's size
 * @returns {number} - Dollars
 */
function priceOfCookies(cookies, size) {
  const sum = cookies.reduce((total, c) => total + (c?.pricePerCookie || 0), 0);
  const wanted = normalizeKey(String(size ?? ""));
  const discounts = cookies.find((c) => c?.discounts)?.discounts || {};
  const key = Object.keys(discounts).find((k) => normalizeKey(k) === wanted);
  if (key === undefined) return Math.round(sum * 100) / 100;
  return Math.round(sum * (1 - discounts[key]));
}

/**
 * Each size a product is sold in, as it is shown, with its price from getPrice.
 * @param {Object} product - A product, normalized or raw
 * @returns {Array<{size: string, price: number}>} - In the product's own order of sizes
 */
function getSizePrices(product) {
  const sizes = product?._originalSizes || product?.sizes || [];
  return sizes.map((size) => ({ size, price: getPrice(product, size) }));
}

const MONEY = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

/**
 * An amount as the site writes money: $1,234.50.
 * @param {number} amount - Dollars
 * @returns {string} - The amount in US dollars, with cents
 */
function formatMoney(amount) {
  return MONEY.format(amount || 0);
}

/**
 * Gets display name for a size (uses original if available)
 * @param {Object} product - Normalized product object
 * @param {string} sizeKey - Normalized size key
 * @returns {string} - Display-friendly size name
 */
function getSizeDisplayName(product, sizeKey) {
  // If we have original sizes, find the matching one
  if (product._originalSizes && Array.isArray(product._originalSizes)) {
    for (const originalSize of product._originalSizes) {
      if (normalizeKey(originalSize) === normalizeKey(sizeKey)) {
        return originalSize;
      }
    }
  }

  // Fallback: convert key to title case
  return sizeKey.replaceAll("_", " ").replaceAll(/\b\w/g, (char) => char.toUpperCase());
}

// Expose functions globally for non-module usage
globalThis.DataNormalizer = {
  normalizeKey,
  normalizeProductData,
  getPrice,
  getSizePrices,
  piecesIn,
  priceOfCookies,
  formatMoney,
  getSizeDisplayName,
};

// Also expose individual functions for convenience
globalThis.normalizeProductData = normalizeProductData;
globalThis.getPrice = getPrice;
globalThis.getSizePrices = getSizePrices;
globalThis.piecesIn = piecesIn;
globalThis.priceOfCookies = priceOfCookies;
globalThis.formatMoney = formatMoney;
globalThis.normalizeKey = normalizeKey;
globalThis.getSizeDisplayName = getSizeDisplayName;
