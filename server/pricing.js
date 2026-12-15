export const money = (value) => Math.round((Number(value) + Number.EPSILON) * 100) / 100;
export const FREE_SHIPPING_AT = 150;
export function calculateTotals(itemsPrice) {
  const items = money(itemsPrice);
  const shippingPrice = items === 0 || items >= FREE_SHIPPING_AT ? 0 : 12.99;
  const taxPrice = money(items * 0.08);
  return { itemsPrice: items, shippingPrice, taxPrice, totalPrice: money(items + shippingPrice + taxPrice) };
}
export const escapeRegex = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const cleanText = (value, max) => typeof value === 'string' ? value.trim().slice(0, max) : '';
export function cleanEmail(value) { return cleanText(value, 254).toLowerCase(); }
export const validEmail = value => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
export const safeId = value => /^[a-f\d]{24}$/i.test(value);
