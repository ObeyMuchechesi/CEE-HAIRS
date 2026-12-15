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

// Admin business overview: sales, profit, orders, units, top styles, and low stock.
router.get('/stats', protect, admin, async (req, res, next) => {
  try {
    const [products, orders] = await Promise.all([
      Product.find({}).select('name stock price costPrice category images').lean(),
      Order.find({}).sort({ createdAt: -1 }).lean(),
    ]);
    const productById = new Map(products.map(p => [String(p._id), p]));
    const ESTIMATED_COST_RATE = 0.6;
    let usingEstimatedCost = false;
    const costFor = item => {
      const product = productById.get(String(item.product));
      if (product && typeof product.costPrice === 'number' && Number.isFinite(product.costPrice)) return product.costPrice;
      usingEstimatedCost = true;
      return item.price * ESTIMATED_COST_RATE;
    };
    const round = value => Math.round((Number(value) + Number.EPSILON) * 100) / 100;
    const active = orders.filter(o => o.status !== 'Cancelled');
    const totals = {
      sales: 0, profit: 0, cost: 0, orders: orders.length, activeOrders: active.length,
      unitsSold: 0, averageOrderValue: 0, products: products.length,
      lowStock: products.filter(p => p.stock <= 5).length,
      outOfStock: products.filter(p => p.stock <= 0).length,
      pending: 0, processing: 0, shipped: 0, delivered: 0, cancelled: 0,
    };
    for (const order of orders) {
      const statusKey = String(order.status || 'Pending').toLowerCase();
      if (statusKey in totals) totals[statusKey] += 1;
    }
    const dailyMap = new Map();
    const today = new Date();
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() - i));
      const key = d.toISOString().slice(0, 10);
      dailyMap.set(key, { date: key, sales: 0, profit: 0, orders: 0 });
    }
    const topMap = new Map();
    for (const order of active) {
      const orderTotal = Number(order.totalPrice) || 0;
      totals.sales += orderTotal;
      const orderDate = order.createdAt ? new Date(order.createdAt) : null;
      const day = orderDate && !Number.isNaN(orderDate.getTime()) ? dailyMap.get(orderDate.toISOString().slice(0, 10)) : null;
      if (day) { day.sales += orderTotal; day.orders += 1; }
      for (const item of order.orderItems || []) {
        const qty = Number(item.qty) || 0;
        const itemSales = (Number(item.price) || 0) * qty;
        const cost = costFor(item) * qty;
        totals.unitsSold += qty;
        totals.profit += itemSales - cost;
        totals.cost += cost;
        if (day) day.profit += itemSales - cost;
        const key = String(item.product);
        const product = productById.get(key);
        const entry = topMap.get(key) || { _id: key, name: product?.name || item.name, units: 0, sales: 0, profit: 0 };
        entry.units += qty;
        entry.sales += itemSales;
        entry.profit += itemSales - cost;
        topMap.set(key, entry);
      }
    }
    totals.sales = round(totals.sales);
    totals.profit = round(totals.profit);
    totals.cost = round(totals.cost);
    totals.averageOrderValue = active.length ? round(totals.sales / active.length) : 0;
    const last7Days = [...dailyMap.values()].map(day => ({ ...day, sales: round(day.sales), profit: round(day.profit) }));
    const topProducts = [...topMap.values()].sort((a, b) => b.sales - a.sales).slice(0, 5).map(item => ({ ...item, sales: round(item.sales), profit: round(item.profit) }));
    const lowStock = products.filter(p => p.stock <= 5).sort((a, b) => a.stock - b.stock).slice(0, 6).map(p => ({ _id: p._id, name: p.name, stock: p.stock, price: p.price, images: p.images || [] }));
    res.set('Cache-Control', 'no-store');
    res.json({ totals, last7Days, topProducts, lowStock, usingEstimatedCost });
  } catch (err) { next(err); }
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
