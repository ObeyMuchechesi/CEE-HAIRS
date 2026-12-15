export const money = (value) => Math.round((Number(value) + Number.EPSILON) * 100) / 100;
// No shipping or tax at checkout. A reservation holds the wig and the total is paid on pickup or delivery.
export function calculateTotals(itemsPrice) {
  const items = money(itemsPrice);
  return { itemsPrice: items, shippingPrice: 0, taxPrice: 0, totalPrice: items };
}
export const escapeRegex = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const cleanText = (value, max) => typeof value === 'string' ? value.trim().slice(0, max) : '';
export function cleanEmail(value) { return cleanText(value, 254).toLowerCase(); }
export const validEmail = value => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
export const safeId = value => /^[a-f\d]{24}$/i.test(value);
