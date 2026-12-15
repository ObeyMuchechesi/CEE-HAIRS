import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

process.env.MONGO_URI = 'placeholder';
process.env.JWT_SECRET = 'test-secret-that-is-long-enough-for-signing-tokens-1234';
process.env.CLIENT_URL = 'http://localhost:5173';
process.env.NODE_ENV = 'test';

const mongo = await MongoMemoryServer.create({ instance: { dbName: 'cee_hairs_test' } });
process.env.MONGO_URI = mongo.getUri('cee_hairs_test');

const { createApp } = await import('../server.js');
const { connectDB } = await import('../config/db.js');
const Product = (await import('../models/Product.js')).default;
const Order = (await import('../models/Order.js')).default;
const User = (await import('../models/User.js')).default;
const { catalog } = await import('../catalog.js');

await connectDB();
await Product.insertMany(catalog.products);
const app = createApp();
const server = app.listen(0);
await new Promise(resolve => server.once('listening', resolve));
const base = `http://127.0.0.1:${server.address().port}`;
let token = '';
const request = async (path, options = {}) => {
  const response = await fetch(`${base}${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(options.headers || {}) },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  const text = await response.text();
  let body; try { body = JSON.parse(text); } catch { body = text; }
  return { status: response.status, body };
};

test.after(async () => {
  await new Promise(resolve => server.close(resolve));
  await mongoose.connection.close();
  await mongo.stop();
});

test('health endpoint reports a connected database', async () => {
  const { status, body } = await request('/api/health');
  assert.equal(status, 200);
  assert.equal(body.ok, true);
});

test('catalogue lists products with pagination metadata', async () => {
  const { status, body } = await request('/api/products?limit=2');
  assert.equal(status, 200);
  assert.equal(body.products.length, 2);
  assert.equal(body.count, catalog.products.length);
  assert.ok(body.pages >= 3);
  assert.ok(body.priceRange.max > body.priceRange.min);
});

test('category, audience, and tag filters return only matching styles', async () => {
  const { body } = await request('/api/products?category=Bob%20Wigs');
  assert.equal(body.products.length, 1);
  assert.equal(body.products[0].category, 'Bob Wigs');
  const men = await request('/api/products?audience=Men');
  assert.equal(men.body.products.length, 5);
  assert.ok(men.body.products.every(p => p.audience === 'Men'));
  const trending = await request('/api/products?tag=trending-black-women');
  assert.equal(trending.body.products.length, 5);
});

test('search matches style names case-insensitively', async () => {
  const { body } = await request('/api/products?search=BODY%20wave');
  assert.ok(body.products.length >= 1);
  assert.match(body.products[0].name, /Body Wave/i);
});

test('a product can be fetched by slug and reports 404 for unknown slugs', async () => {
  const found = await request('/api/products/signature-luxe-lace-front');
  assert.equal(found.status, 200);
  assert.equal(found.body.slug, 'signature-luxe-lace-front');
  const missing = await request('/api/products/does-not-exist');
  assert.equal(missing.status, 404);
});

test('registration rejects weak passwords and duplicate emails', async () => {
  const weak = await request('/api/users/register', { method: 'POST', body: { name: 'Test User', email: 'test@example.com', password: 'short' } });
  assert.equal(weak.status, 400);
  const first = await request('/api/users/register', { method: 'POST', body: { name: 'Test User', email: 'test@example.com', password: 'a-good-password' } });
  assert.equal(first.status, 201);
  assert.ok(first.body.token);
  const duplicate = await request('/api/users/register', { method: 'POST', body: { name: 'Test User', email: 'test@example.com', password: 'a-good-password' } });
  assert.equal(duplicate.status, 409);
});

test('login rejects a wrong password and accepts the right one', async () => {
  const wrong = await request('/api/users/login', { method: 'POST', body: { email: 'test@example.com', password: 'not-the-password' } });
  assert.equal(wrong.status, 401);
  const right = await request('/api/users/login', { method: 'POST', body: { email: 'test@example.com', password: 'a-good-password' } });
  assert.equal(right.status, 200);
  token = right.body.token;
});

test('protected routes reject missing and invalid tokens', async () => {
  const saved = token;
  token = '';
  const anonymous = await request('/api/orders/mine');
  assert.equal(anonymous.status, 401);
  token = 'not-a-real-token';
  const invalid = await request('/api/orders/mine');
  assert.equal(invalid.status, 401);
  token = saved;
});

test('placing a reservation prices it on the server and reserves stock', async () => {
  const product = await Product.findOne({ slug: 'silk-straight-bob' });
  const stockBefore = product.stock;
  const { status, body } = await request('/api/orders', { method: 'POST', body: {
    orderItems: [{ product: product._id, qty: 2, variant: { length: 12, texture: '150% Straight' } }],
    fulfillmentMethod: 'Pickup', contactPhone: '+260 97 000 0000',
  } });
  assert.equal(status, 201);
  assert.equal(body.orderItems[0].price, product.price);
  assert.equal(body.itemsPrice, product.price * 2);
  assert.equal(body.shippingPrice, 0);
  assert.equal(body.taxPrice, 0);
  assert.equal(body.totalPrice, body.itemsPrice);
  assert.equal(body.paymentMethod, 'Reserve');
  assert.equal(body.fulfillmentMethod, 'Pickup');
  assert.equal(body.contactPhone, '+260 97 000 0000');
  assert.equal(body.isPaid, false);
  assert.equal(body.status, 'Pending');
  const after = await Product.findById(product._id);
  assert.equal(after.stock, stockBefore - 2);
});

test('a client-supplied price cannot be used to forge an order', async () => {
  const product = await Product.findOne({ slug: 'grab-go-headband-curly' });
  const { status, body } = await request('/api/orders', { method: 'POST', body: {
    orderItems: [{ product: product._id, qty: 1, price: 1, variant: { length: 16, texture: '180% Kinky Curly' } }],
    fulfillmentMethod: 'Pickup', contactPhone: '+260 970000000',
  } });
  assert.equal(status, 201);
  assert.equal(body.orderItems[0].price, product.price);
});

test('a delivery reservation needs a complete address', async () => {
  const product = await Product.findOne({ slug: 'u-part-straight-22' });
  const { status, body } = await request('/api/orders', { method: 'POST', body: {
    orderItems: [{ product: product._id, qty: 1, variant: { length: 22, texture: '180% Straight' } }],
    fulfillmentMethod: 'Delivery', contactPhone: '+260 97 000 0000',
    shippingAddress: { street: '', city: '', country: '' },
  } });
  assert.equal(status, 400);
  assert.match(body.message, /address/i);
});

test('a reservation needs pickup or delivery and a phone number', async () => {
  const product = await Product.findOne({ slug: 'u-part-straight-22' });
  const missingMethod = await request('/api/orders', { method: 'POST', body: {
    orderItems: [{ product: product._id, qty: 1, variant: { length: 22, texture: '180% Straight' } }],
    contactPhone: '+260 97 000 0000',
  } });
  assert.equal(missingMethod.status, 400);
  assert.match(missingMethod.body.message, /pickup or delivery/i);
  const badPhone = await request('/api/orders', { method: 'POST', body: {
    orderItems: [{ product: product._id, qty: 1, variant: { length: 22, texture: '180% Straight' } }],
    fulfillmentMethod: 'Pickup', contactPhone: '123',
  } });
  assert.equal(badPhone.status, 400);
  assert.match(badPhone.body.message, /phone/i);
});

test('stock is restored when an order cannot be placed', async () => {
  const product = await Product.findOne({ slug: 'couture-full-lace' });
  const stockBefore = product.stock;
  const { status } = await request('/api/orders', { method: 'POST', body: {
    orderItems: [{ product: product._id, qty: 99, variant: { length: 24, texture: '200% Yaki' } }],
    fulfillmentMethod: 'Pickup', contactPhone: '+260 97 000 0000',
  } });
  assert.equal(status, 400);
  const after = await Product.findById(product._id);
  assert.equal(after.stock, stockBefore);
});

test('a shopper cannot open another shopper\'s order', async () => {
  const mine = await request('/api/orders/mine');
  assert.equal(mine.status, 200);
  assert.ok(mine.body.length >= 1, 'the shopper should see the orders they placed');
  const stranger = await User.create({ name: 'Other Shopper', email: 'other@example.com', password: 'another-password' });
  const strangerSession = await request('/api/users/login', { method: 'POST', body: { email: 'other@example.com', password: 'another-password' } });
  assert.equal(strangerSession.status, 200);
  const shopperToken = token;
  token = strangerSession.body.token;
  const other = await request(`/api/orders/${mine.body[0]._id}`);
  assert.equal(other.status, 404, 'another shopper must not be able to read this order');
  const otherList = await request('/api/orders/mine');
  assert.equal(otherList.body.length, 0, 'the order list must be scoped to the signed-in shopper');
  token = shopperToken;
  await User.deleteOne({ _id: stranger._id });
});

test('admin-only routes are closed to regular shoppers', async () => {
  const all = await request('/api/orders');
  assert.equal(all.status, 403);
  const create = await request('/api/products', { method: 'POST', body: { name: 'Sneaky', slug: 'sneaky', description: 'x', category: 'Bob Wigs', price: 1 } });
  assert.equal(create.status, 403);
});

test('cancelling an order restores stock exactly once', async () => {
  const product = await Product.findOne({ slug: 'silk-straight-bob' });
  const mine = await request('/api/orders/mine');
  const order = mine.body.find(item => item.orderItems.some(line => String(line.product) === String(product._id)));
  assert.ok(order);
  const stockBefore = (await Product.findById(product._id)).stock;

  const adminUser = await User.create({ name: 'Cancellation Admin', email: 'cancel-admin@example.com', password: 'admin-good-password', isAdmin: true });
  const shopperToken = token;
  const adminSession = await request('/api/users/admin-login', { method: 'POST', body: { email: 'cancel-admin@example.com', password: 'admin-good-password' } });
  token = adminSession.body.token;

  const cancelled = await request(`/api/orders/${order._id}/status`, { method: 'PUT', body: { status: 'Cancelled' } });
  assert.equal(cancelled.status, 200);
  assert.equal(cancelled.body.stockRestored, true);
  assert.equal((await Product.findById(product._id)).stock, stockBefore + 2);

  const cancelledAgain = await request(`/api/orders/${order._id}/status`, { method: 'PUT', body: { status: 'Cancelled' } });
  assert.equal(cancelledAgain.status, 200);
  assert.equal((await Product.findById(product._id)).stock, stockBefore + 2);

  const reactivated = await request(`/api/orders/${order._id}/status`, { method: 'PUT', body: { status: 'Confirmed' } });
  assert.equal(reactivated.status, 400);

  token = shopperToken;
  await User.deleteOne({ _id: adminUser._id });
});

test('signing out invalidates the session token', async () => {
  const out = await request('/api/users/logout', { method: 'POST' });
  assert.equal(out.status, 200);
  const after = await request('/api/orders/mine');
  assert.equal(after.status, 401);
  // Sign back in for the remaining tests.
  const again = await request('/api/users/login', { method: 'POST', body: { email: 'test@example.com', password: 'a-good-password' } });
  assert.equal(again.status, 200);
  token = again.body.token;
});

test('card checkout reports clearly when Stripe is not configured', async () => {
  const product = await Product.findOne({ slug: 'deep-wave-360-lace' });
  const { status, body } = await request('/api/payments/checkout', { method: 'POST', body: {
    orderItems: [{ product: product._id, qty: 1, variant: { length: 18, texture: '200% Deep Wave' } }],
    shippingAddress: { street: '21 Rosewood Avenue', city: 'Harare', country: 'Zimbabwe' },
  } });
  assert.equal(status, 503);
  assert.match(body.message, /pickup or delivery/i);
  const stray = await Order.countDocuments({ paymentMethod: 'Stripe' });
  assert.equal(stray, 0);
});

test('reviews are validated and cannot be duplicated by the same shopper', async () => {
  const product = await Product.findOne({ slug: 'signature-luxe-lace-front' });
  const invalid = await request(`/api/products/${product._id}/reviews`, { method: 'POST', body: { rating: 9, comment: 'Great' } });
  assert.equal(invalid.status, 400);
  const first = await request(`/api/products/${product._id}/reviews`, { method: 'POST', body: { rating: 5, comment: 'Gorgeous waves, barely needed any styling.' } });
  assert.equal(first.status, 201);
  assert.equal(first.body.numReviews, 1);
  assert.equal(first.body.rating, 5);
  const duplicate = await request(`/api/products/${product._id}/reviews`, { method: 'POST', body: { rating: 4, comment: 'Trying to review twice.' } });
  assert.equal(duplicate.status, 409);
});

test('admin-login rejects shoppers and authenticates admin users', async () => {
  const denied = await request('/api/users/admin-login', { method: 'POST', body: { email: 'test@example.com', password: 'a-good-password' } });
  assert.equal(denied.status, 403);
  const adminUser = await User.create({ name: 'Store Admin', email: 'admin-test@example.com', password: 'admin-good-password', isAdmin: true });
  const ok = await request('/api/users/admin-login', { method: 'POST', body: { email: 'admin-test@example.com', password: 'admin-good-password' } });
  assert.equal(ok.status, 200);
  assert.equal(ok.body.isAdmin, true);
  assert.ok(ok.body.token);
  await User.deleteOne({ _id: adminUser._id });
});

test('signed-in users can change their password and old sessions are signed out', async () => {
  const created = await request('/api/users/register', { method: 'POST', body: { name: 'Password User', email: 'password-test@example.com', password: 'old-good-password' } });
  assert.equal(created.status, 201);
  const oldToken = created.body.token;
  const auth = { Authorization: `Bearer ${oldToken}` };
  const wrong = await request('/api/users/password', { method: 'PUT', body: { currentPassword: 'not-the-password', newPassword: 'new-good-password' }, headers: auth });
  assert.equal(wrong.status, 401);
  const short = await request('/api/users/password', { method: 'PUT', body: { currentPassword: 'old-good-password', newPassword: 'short' }, headers: auth });
  assert.equal(short.status, 400);
  const changed = await request('/api/users/password', { method: 'PUT', body: { currentPassword: 'old-good-password', newPassword: 'new-good-password' }, headers: auth });
  assert.equal(changed.status, 200);
  assert.ok(changed.body.token && changed.body.token !== oldToken);
  const oldSession = await request('/api/users/profile', { headers: auth });
  assert.equal(oldSession.status, 401);
  const newSession = await request('/api/users/profile', { headers: { Authorization: `Bearer ${changed.body.token}` } });
  assert.equal(newSession.status, 200);
  const oldLogin = await request('/api/users/login', { method: 'POST', body: { email: 'password-test@example.com', password: 'old-good-password' } });
  assert.equal(oldLogin.status, 401);
  const newLogin = await request('/api/users/login', { method: 'POST', body: { email: 'password-test@example.com', password: 'new-good-password' } });
  assert.equal(newLogin.status, 200);
  await User.deleteOne({ email: 'password-test@example.com' });
});

test('site text is public and only admins can edit it', async () => {
  const initial = await request('/api/content');
  assert.equal(initial.status, 200);
  assert.equal(initial.body.values['home.heroTitle'], 'Premium Wigs.');
  const denied = await request('/api/content', { method: 'PUT', body: { values: { 'home.heroTitle': 'Not allowed' } } });
  assert.equal(denied.status, 403);
  const adminUser = await User.create({ name: 'Content Admin', email: 'content-admin@example.com', password: 'admin-good-password', isAdmin: true });
  const shopperToken = token;
  const adminSession = await request('/api/users/admin-login', { method: 'POST', body: { email: 'content-admin@example.com', password: 'admin-good-password' } });
  token = adminSession.body.token;
  const unknown = await request('/api/content', { method: 'PUT', body: { values: { 'not.a.real.key': 'x' } } });
  assert.equal(unknown.status, 400);
  const saved = await request('/api/content', { method: 'PUT', body: { values: { 'home.heroTitle': 'Luxury Wigs.' } } });
  assert.equal(saved.status, 200);
  token = shopperToken;
  const after = await request('/api/content');
  assert.equal(after.body.values['home.heroTitle'], 'Luxury Wigs.');
  await User.deleteOne({ _id: adminUser._id });
});

test('admin dashboard stats summarise sales and profit', async () => {
  const denied = await request('/api/orders/stats');
  assert.equal(denied.status, 403);
  const adminUser = await User.create({ name: 'Stats Admin', email: 'stats-admin@example.com', password: 'admin-good-password', isAdmin: true });
  const shopperToken = token;
  const adminSession = await request('/api/users/admin-login', { method: 'POST', body: { email: 'stats-admin@example.com', password: 'admin-good-password' } });
  token = adminSession.body.token;
  const { status, body } = await request('/api/orders/stats');
  assert.equal(status, 200);
  assert.equal(body.last7Days.length, 7);
  assert.ok(body.totals.orders >= 1);
  assert.ok(body.totals.sales > 0);
  assert.ok(body.totals.profit > 0);
  assert.ok(body.totals.unitsSold >= 1);
  assert.ok(Array.isArray(body.topProducts));
  assert.equal(body.usingEstimatedCost, true);
  token = shopperToken;
  await User.deleteOne({ _id: adminUser._id });
});

test('unknown API routes return a helpful 404', async () => {
  const { status, body } = await request('/api/does-not-exist');
  assert.equal(status, 404);
  assert.ok(body.message);
});
