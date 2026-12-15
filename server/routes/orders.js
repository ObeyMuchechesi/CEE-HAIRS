import { Router } from 'express';
import mongoose from 'mongoose';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import { protect, admin } from '../middleware/auth.js';
import { calculateTotals, cleanText, money, safeId } from '../pricing.js';

const router = Router();
const statuses = ['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];

// A variant must name a real hair length and a texture of the form "<density>% <Texture>".
export function isValidVariant(variant) {
  if (!variant || !Number.isInteger(variant.length) || variant.length < 4 || variant.length > 36) return false;
  return /^\d{2,3}%\s+[A-Za-z][A-Za-z ]{2,20}$/.test(String(variant.texture || '').trim());
}

// Fallback path for single-node deployments where multi-document transactions are unavailable.
async function reserveWithoutTransaction(res, req, grouped, shippingAddress) {
  const reserved = [];
  try {
    const orderItems = [];
    let itemsPrice = 0;
    for (const { product: id, variant, qty } of grouped.values()) {
      if (!isValidVariant(variant)) {
        const error = new Error('Select a valid hair length, density, and texture.'); error.status = 400; throw error;
      }
      const product = await Product.findOneAndUpdate(
        { _id: id, $expr: { $gte: ['$stock', qty] } }, { $inc: { stock: -qty } }, { new: true },
      ).lean();
      if (!product) {
        const error = new Error('One of your styles is no longer available in that quantity. Refresh your bag and try again.');
        error.status = 409; throw error;
      }
      reserved.push({ id: product._id, qty });
      orderItems.push({ name: product.name, qty, image: product.images[0], price: product.price, product: product._id, variant });
      itemsPrice += product.price * qty;
    }
    const order = await Order.create({
      user: req.user._id, orderItems, shippingAddress,
      paymentMethod: 'Cash on delivery', ...calculateTotals(itemsPrice), status: 'Pending', isPaid: false,
    });
    return res.status(201).json(order);
  } catch (err) {
    if (reserved.length) await Product.bulkWrite(reserved.map(item => ({ updateOne: { filter: { _id: item.id }, update: { $inc: { stock: item.qty } } } })));
    if (err.status) return res.status(err.status).json({ message: err.message });
    throw err;
  }
}

router.post('/', protect, async (req, res, next) => {
  const session = await mongoose.startSession();
  let order;
  try {
    const inputItems = req.body.orderItems;
    if (!Array.isArray(inputItems) || inputItems.length === 0 || inputItems.length > 30) return res.status(400).json({ message: 'Your bag needs at least one item.' });
    const grouped = new Map();
    for (const item of inputItems) {
      if (!safeId(item.product)) return res.status(400).json({ message: 'Check your bag and select the wigs again.' });
      const qty = Number(item.qty);
      if (!Number.isInteger(qty) || qty < 1 || qty > 10) return res.status(400).json({ message: 'Each style has a limit of 10 per order.' });
      const key = `${item.product}:${item.variant?.length}:${item.variant?.texture}`;
      const existing = grouped.get(key);
      grouped.set(key, { product: item.product, variant: { length: item.variant?.length, texture: item.variant?.texture }, qty: (existing?.qty || 0) + qty });
    }
    const address = req.body.shippingAddress || {};
    const shippingAddress = Object.fromEntries([['street', 150], ['city', 80], ['state', 80], ['zip', 20], ['country', 80]].map(([key, max]) => [key, cleanText(address[key], max)]));
    if (!shippingAddress.street || !shippingAddress.city || !shippingAddress.country) return res.status(400).json({ message: 'Please add your street address, city, and country.' });
    if (shippingAddress.street.length < 5 || shippingAddress.city.length < 2 || shippingAddress.country.length < 2) return res.status(400).json({ message: 'Please check your delivery address.' });
    let itemsPrice = 0;
    let orderItems = [];
    // Reserve stock and create the order inside a transaction when the deployment supports one.
    const supportsTransactions = mongoose.connection.getClient().topology?.description?.type === 'ReplicaSetWithPrimary' || mongoose.connection.getClient().topology?.description?.type === 'ReplicaSetNoPrimary' || mongoose.connection.getClient().topology?.description?.type === 'Sharded';
    if (supportsTransactions) {
      try {
        await session.withTransaction(async () => {
          orderItems = [];
          itemsPrice = 0;
          for (const { product: id, variant, qty } of grouped.values()) {
            if (!isValidVariant(variant)) {
              const error = new Error('Select a valid hair length, density, and texture.'); error.status = 400; throw error;
            }
            const product = await Product.findOneAndUpdate(
              { _id: id, price: { $exists: true }, $expr: { $gte: ['$stock', qty] } },
              { $inc: { stock: -qty } }, { new: true, session },
            ).lean();
            if (!product) {
              const error = new Error('One of your styles is no longer available in that quantity. Refresh your bag and try again.');
              error.status = 409;
              throw error;
            }
            orderItems.push({ name: product.name, qty, image: product.images[0], price: product.price, product: product._id, variant });
            itemsPrice += product.price * qty;
          }
          [order] = await Order.create([{
            user: req.user._id, orderItems, shippingAddress,
            paymentMethod: 'Cash on delivery', ...calculateTotals(itemsPrice), status: 'Pending', isPaid: false,
          }], { session });
        });
      } catch (err) {
        if (!err?.message?.includes('Transaction numbers are only allowed on a replica set')) throw err;
        return reserveWithoutTransaction(res, req, grouped, shippingAddress);
      }
    } else {
      return reserveWithoutTransaction(res, req, grouped, shippingAddress);
    }
    res.status(201).json(order);
  } catch (err) { next(err); }
  finally { await session.endSession(); }
});

router.get('/mine', protect, async (req, res, next) => {
  try { res.json(await Order.find({ user: req.user._id }).sort({ createdAt: -1 }).lean()); } catch (err) { next(err); }
});

router.get('/:id', protect, async (req, res, next) => {
  try {
    if (!safeId(req.params.id)) return res.status(404).json({ message: 'Order not found.' });
    const order = await Order.findById(req.params.id).lean();
    if (!order || !req.user.isAdmin && String(order.user) !== String(req.user._id)) return res.status(404).json({ message: 'Order not found.' });
    res.json(order);
  } catch (err) { next(err); }
});

router.get('/', protect, admin, async (req, res, next) => {
  try { res.json(await Order.find().populate('user', 'name email').sort({ createdAt: -1 }).lean()); } catch (err) { next(err); }
});

router.put('/:id/status', protect, admin, async (req, res, next) => {
  try {
    if (!safeId(req.params.id) || !statuses.includes(req.body.status)) return res.status(400).json({ message: 'Choose a valid order status.' });
    const current = await Order.findById(req.params.id).lean();
    if (!current) return res.status(404).json({ message: 'Order not found.' });
    if (current.status === 'Cancelled' && req.body.status !== 'Cancelled') {
      return res.status(400).json({ message: 'A cancelled order cannot be moved back to active status.' });
    }
    const updates = { status: req.body.status };
    if (req.body.status === 'Delivered') updates.$set = { isDelivered: true, deliveredAt: new Date() };
    else updates.$unset = { isDelivered: '', deliveredAt: '' };
    if (req.body.status === 'Cancelled' && current.status !== 'Cancelled' && !current.stockRestored) {
      updates.$set = { ...(updates.$set || {}), stockRestored: true };
      await Product.bulkWrite(current.orderItems.map(item => ({ updateOne: { filter: { _id: item.product }, update: { $inc: { stock: item.qty } } } })));
    }
    const order = await Order.findByIdAndUpdate(req.params.id, updates, { new: true });
    res.json(order);
  } catch (err) { next(err); }
});

export default router;
