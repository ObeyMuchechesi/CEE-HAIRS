// Helpers for WhatsApp reservation messages and links. Shared by the client pages and admin.

export function whatsappUrl(number, message = '') {
  const digits = String(number || '').replace(/\D/g, '');
  if (!digits) return '';
  return `https://wa.me/${digits}${message ? `?text=${encodeURIComponent(message)}` : ''}`;
}

export function fulfillmentOf(order) {
  if (order?.fulfillmentMethod === 'Pickup' || order?.fulfillmentMethod === 'Delivery') return order.fulfillmentMethod;
  const address = order?.shippingAddress || {};
  return address.city || address.street ? 'Delivery' : 'Pickup';
}

export function formatAddress(address) {
  if (!address) return '';
  return [address.street, address.city, address.state, address.zip, address.country].map(part => String(part || '').trim()).filter(Boolean).join(', ');
}

export function orderNumber(order) {
  return String(order?._id || '').slice(-8).toUpperCase();
}

export function buildReservationMessage(order, customerName = '') {
  if (!order) return '';
  const method = fulfillmentOf(order);
  const address = formatAddress(order.shippingAddress);
  const name = customerName || order.customerName || '';
  const items = (order.orderItems || []).map(item => `- ${item.qty} x ${item.name} (${item.variant?.length}" · ${item.variant?.texture}) — $${Number((item.price || 0) * (item.qty || 0)).toFixed(2)}`);
  const lines = [
    'Hello Cee Hairs! I reserved a wig on your website.',
    '',
    `Order: #${orderNumber(order)}`,
    name ? `Name: ${name}` : null,
    order.contactPhone ? `Phone: ${order.contactPhone}` : null,
    `Getting it: ${method === 'Pickup' ? 'I will collect it myself' : 'Please deliver it to me'}`,
    method === 'Delivery' && address ? `Address: ${address}` : null,
    order.note ? `Note: ${order.note}` : null,
    '',
    'Items:',
    ...items,
    '',
    `Total to pay on handover: $${Number(order.totalPrice || 0).toFixed(2)}`,
    '',
    'Please confirm my reservation.',
  ];
  return lines.filter(line => line !== null && line !== undefined).join('\n');
}
