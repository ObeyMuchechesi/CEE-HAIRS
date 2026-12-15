import { Router } from 'express';
import mongoose from 'mongoose';
import Stripe from 'stripe';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import { protect } from '../middleware/auth.js';
import { calculateTotals, cleanText, safeId } from '../pricing.js';
import { protect as requireUser } from '../middleware/auth.js';
import { isValidVariant } from './orders.js';

const router = Router();
const client = () => process.env.STRIPE_SECRET_KEY ? new Stripe(process.env.STRIPE_SECRET_KEY) : null;
const baseUrl = () => (process.env.CLIENT_URL || process.env.RENDER_EXTERNAL_URL || 'http://localhost:5173').replace(/\/$/, '');
const publicOrder = order => {
  const { stripeSessionId, __v, ...safe } = order.toObject ? order.toObject() : order;
  return safe;
};

router.post('/checkout', protect, async (req, res, next) => {
  const stripe = client();
  if (!stripe) return res.status(503).json({ message: 'Card payments are not enabled on this store yet. You can still order with cash on delivery.' });
  const session = await mongoose.startSession();
  let order, url;
  try {
    const input = req.body.orderItems;
    if (!Array.isArray(input) || input.length === 0 || input.length > 30) return res.status(400).json({ message: 'Your bag needs at least one item.' });
    const grouped = new Map();
    for (const item of input) {
      const qty = Number(item.qty);
      if (!safeId(item.product) || !Number.isInteger(qty) || qty < 1 || qty > 10) return res.status(400).json({ message: 'Check your bag and try again.' });
      const key = `${item.product}:${item.variant?.length}:${item.variant?.texture}`;
      grouped.set(key, { id: item.product, variant: { length: item.variant?.length, texture: item.variant?.texture }, qty: (grouped.get(key)?.qty || 0) + qty });
    }
    const address = req.body.shippingAddress || {};
    const shippingAddress = Object.fromEntries([['street', 150], ['city', 80], ['state', 80], ['zip', 20], ['country', 80]].map(([key, max]) => [key, cleanText(address[key], max)]));
    if (shippingAddress.street.length < 5 || shippingAddress.city.length < 2 || shippingAddress.country.length < 2) return res.status(400).json({ message: 'Please add your complete delivery address before paying.' });
    let itemsPrice = 0;
    let orderItems = [];
    // Reserve stock and create the order inside a transaction when the deployment supports one.
    try {
      await session.withTransaction(async () => {
        orderItems = [];
        itemsPrice = 0;
        for (const { id, variant, qty } of grouped.values()) {
          const product = await Product.findOneAndUpdate({ _id: id, $expr: { $gte: ['$stock', qty] } }, { $inc: { stock: -qty } }, { new: true, session }).lean();
          if (!product) { const error = new Error('One of your styles is no longer available in that quantity. Refresh your bag and try again.'); error.status = 409; throw error; }
          if (!isValidVariant(variant)) { const error = new Error('Select a valid hair length, density, and texture.'); error.status = 400; throw error; }
          orderItems.push({ name: product.name, qty, image: product.images[0], price: product.price, product: product._id, variant });
          itemsPrice += product.price * qty;
        }
        [order] = await Order.create([{ user: req.user._id, orderItems, shippingAddress, paymentMethod: 'Stripe', ...calculateTotals(itemsPrice), status: 'Pending' }], { session });
      });
    } catch (txError) {
      if (!txError?.message?.includes('Transaction numbers are only allowed on a replica set')) throw txError;
      orderItems = [];
      itemsPrice = 0;
      const reserved = [];
      try {
        for (const { id, variant, qty } of grouped.values()) {
          const product = await Product.findOneAndUpdate({ _id: id, $expr: { $gte: ['$stock', qty] } }, { $inc: { stock: -qty } }, { new: true }).lean();
          if (!product) { const error = new Error('One of your styles is no longer available in that quantity. Refresh your bag and try again.'); error.status = 409; throw error; }
          reserved.push({ id: product._id, qty });
          if (!isValidVariant(variant)) { const error = new Error('Select a valid hair length, density, and texture.'); error.status = 400; throw error; }
          orderItems.push({ name: product.name, qty, image: product.images[0], price: product.price, product: product._id, variant });
          itemsPrice += product.price * qty;
        }
        order = await Order.create({ user: req.user._id, orderItems, shippingAddress, paymentMethod: 'Stripe', ...calculateTotals(itemsPrice), status: 'Pending' });
        order.__reserved = reserved;
      } catch (err) {
        if (reserved.length) await Product.bulkWrite(reserved.map(item => ({ updateOne: { filter: { _id: item.id }, update: { $inc: { stock: item.qty } } } })));
        throw err;
      }
    }
    const lines = [...orderItems.map(item => ({
      quantity: item.qty,
      price_data: { currency: 'usd', unit_amount: Math.round(item.price * 100), product_data: {
        name: item.name, description: `${item.variant.length}" · ${item.variant.texture} · ${item.variant.texture.match(/^\d+%/)?.[0] || 'Selected density'}`, metadata: { product: String(item.product) },
      } },
    }))];
    const totals = calculateTotals(itemsPrice);
    if (totals.taxPrice) lines.push({ quantity: 1, price_data: { currency: 'usd', unit_amount: Math.round(totals.taxPrice * 100), product_data: { name: 'Estimated tax' } } });
    if (totals.shippingPrice) {
      if (process.env.SHIPPING_RATE_ID?.startsWith('shr_')) lines.push({ quantity: 1, price: process.env.SHIPPING_RATE_ID });
      else lines.push({ quantity: 1, price_data: { currency: 'usd', unit_amount: Math.round(totals.shippingPrice * 100), product_data: { name: 'Standard shipping' } } });
    }
    const checkout = await stripe.checkout.sessions.create({
      mode: 'payment', customer_email: req.user.email, line_items: lines,
      client_reference_id: String(order._id), metadata: { orderId: String(order._id) },
      payment_intent_data: { metadata: { orderId: String(order._id) } },
      success_url: `${baseUrl()}/orders?paid=1&session_id={CHECKOUT_SESSION_ID}`, cancel_url: `${baseUrl()}/cart?payment=cancelled`,
      expires_at: Math.floor(Date.now() / 1000) + 30 * 60,
    }, { idempotencyKey: `${order._id}-checkout` });
    order.stripeSessionId = checkout.id;
    await order.save();
    url = checkout.url;
    res.status(201).json({ url, orderId: order._id });
  } catch (err) {
    if (order && !url) {
      await Order.deleteOne({ _id: order._id, isPaid: false });
      const restore = order.__reserved?.length
        ? order.__reserved.map(item => ({ updateOne: { filter: { _id: item.id }, update: { $inc: { stock: item.qty } } } }))
        : order.orderItems.map(item => ({ updateOne: { filter: { _id: item.product }, update: { $inc: { stock: item.qty } } } }));
      await Product.bulkWrite(restore);
    }
    next(err);
  } finally { await session.endSession(); }
});

// Stripe needs the raw body to verify the signature. This route is mounted before express.json().
export async function paymentWebhook(req, res) {
  const stripe = client();
  if (!stripe || !process.env.STRIPE_WEBHOOK_SECRET) return res.status(503).send('Webhook is not configured');
  let event;
  try {
    event = stripe.webhooks.constructEvent(req.body, req.get('stripe-signature'), process.env.STRIPE_WEBHOOK_SECRET);
  } catch { return res.status(400).send('Invalid signature'); }
  try {
    if (['checkout.session.completed', 'checkout.session.async_payment_succeeded'].includes(event.type)) {
      const session = event.data.object;
      if (session.payment_status === 'paid') {
        const order = await Order.findOne({ stripeSessionId: session.id, paymentMethod: 'Stripe' });
        if (!order) return res.status(404).send('Order not found');
        if (session.amount_total !== Math.round(order.totalPrice * 100) || session.currency !== 'usd' || session.client_reference_id !== String(order._id)) return res.status(400).send('Order amount mismatch');
        if (!order.isPaid) {
          order.set({ isPaid: true, paidAt: new Date(), status: 'Processing' });
          await order.save();
        }
      }
    }
    if (['checkout.session.expired', 'checkout.session.async_payment_failed'].includes(event.type)) {
      const order = await Order.findOneAndUpdate(
        { stripeSessionId: event.data.object.id, paymentMethod: 'Stripe', isPaid: false, status: 'Pending', stockRestored: false },
        { $set: { status: 'Cancelled', stockRestored: true } },
        { new: true },
      );
      if (order) await Product.bulkWrite(order.orderItems.map(item => ({ updateOne: { filter: { _id: item.product }, update: { $inc: { stock: item.qty } } } })));
    }
    res.json({ received: true });
  } catch (err) { res.status(500).json({ message: 'Webhook processing failed' }); }
}

router.get('/session/:id', requireUser, async (req, res, next) => {
  try {
    const order = await Order.findOne({ stripeSessionId: req.params.id, user: req.user._id }).lean();
    if (!order) return res.status(404).json({ message: 'Order not found.' });
    res.json(publicOrder(order));
  } catch (err) { next(err); }
});

export default router;
