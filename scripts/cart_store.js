/**
 * The one cart every page shares, kept in the browser's localStorage under "cart".
 *
 * A cart line's price is its whole line: its unit price times its quantity, as the shop, the matcher and the box
 * builder each write it. So the cart's total is the sum of its lines' prices, never price times quantity again.
 * Loaded before cart.js, treat_matcher.js and the pages' own scripts.
 */

const CART_KEY = "cart";

/** The saved cart: every line with a name and a numeric price; none when nothing readable is saved. */
function readCart() {
  try {
    const saved = JSON.parse(localStorage.getItem(CART_KEY) || "[]");
    return Array.isArray(saved)
      ? saved.filter((item) => item?.name && typeof item.price === "number")
      : [];
  } catch (error) {
    console.warn("The saved cart could not be read", error);
    return [];
  }
}

/** The cart saved as it stands. */
function writeCart(items) {
  try {
    localStorage.setItem(CART_KEY, JSON.stringify(items));
  } catch (error) {
    console.error("The cart could not be saved", error);
  }
}

/** What the cart comes to: each line's price, which is already its unit price times its quantity. */
function cartSum(items) {
  return items.reduce((sum, item) => sum + (item.price || 0), 0);
}

/** How many treats are in the cart, counting each line's quantity. */
function cartCount(items) {
  return items.reduce((sum, item) => sum + (item.quantity || 1), 0);
}

globalThis.readCart = readCart;
globalThis.writeCart = writeCart;
globalThis.cartSum = cartSum;
globalThis.cartCount = cartCount;
