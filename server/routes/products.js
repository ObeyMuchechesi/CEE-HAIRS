import { Router } from 'express';
import mongoose from 'mongoose';
import Product from '../models/Product.js';
import { protect, admin } from '../middleware/auth.js';
import { catalog } from '../catalog.js';
import { escapeRegex, money, safeId, cleanText } from '../pricing.js';

const router = Router();
const fields = ['name', 'slug', 'description', 'brand', 'category', 'audience', 'hairType', 'texture', 'length', 'color', 'density', 'capSize', 'price', 'comparePrice', 'costPrice', 'images', 'stock', 'tags', 'fromPrice', 'includesExtraDiscount', 'featured', 'bestSeller', 'newArrival'];
const pick = body => Object.fromEntries(fields.filter(key => body[key] !== undefined).map(key => [key, body[key]]));
const allowEdit = (req, res, next) => {
  if (!req.user.isAdmin) return res.status(403).json({ message: 'Admin access only.' });
  next();
};

function validateProduct(body, res, requireAll = false) {
  if (requireAll) {
    if (!cleanText(body.name, 160) || !cleanText(body.slug, 160) || !cleanText(body.description, 5000)) {
      return res.status(400).json({ message: 'Name, slug, and description are required.' });
    }
  }
  if (body.category !== undefined && !catalog.categories.includes(body.category) || body.texture !== undefined && !catalog.textures.includes(body.texture)) {
    return res.status(400).json({ message: 'Unsupported category or texture.' });
  }
  if (body.audience !== undefined && !['Women', 'Men', 'Unisex'].includes(body.audience)) {
    return res.status(400).json({ message: 'Unsupported audience.' });
  }
  if (body.tags !== undefined && (!Array.isArray(body.tags) || body.tags.length > 20 || body.tags.some(t => typeof t !== 'string' || t.trim().length > 60))) {
    return res.status(400).json({ message: 'Invalid tags.' });
  }
  for (const [key, min, max] of [['price', 0, 100000], ['comparePrice', 0, 100000], ['costPrice', 0, 100000], ['length', 4, 36], ['stock', 0, 10000]]) {
    if (body[key] === null && key === 'costPrice') continue;
    if (body[key] !== undefined && (typeof body[key] !== 'number' || !Number.isFinite(body[key]) || body[key] < min || body[key] > max)) {
      return res.status(400).json({ message: `Invalid ${key}.` });
    }
  }
  if (body.comparePrice !== undefined && Number.isFinite(body.comparePrice) && body.comparePrice < body.price) {
    return res.status(400).json({ message: 'Compare-at price cannot be below the regular price.' });
  }
  if (Array.isArray(body.images) && (body.images.length > 8 || body.images.some(src => typeof src !== 'string' || !/^(https?:\/\/|\/(?!\/))/.test(src.trim()) || src.length > 1500))) {
    return res.status(400).json({ message: 'Images must be up to 8 local or HTTPS URLs.' });
  }
  return true;
}

router.get('/', async (req, res, next) => {
  try {
    const { category, audience, tag, texture, search, sort, featured, bestSeller, newArrival } = req.query;
    const page = Math.min(500, Math.max(1, Number.parseInt(req.query.page, 10) || 1));
    const limit = Math.min(48, Math.max(1, Number.parseInt(req.query.limit, 10) || 12));
    const filter = {};
    if (category && catalog.categories.includes(category)) filter.category = category;
    else if (category) {
      // Accept friendly partial labels such as "Bob", "Curly" or "Lace" from nav links.
      const matches = catalog.categories.filter(name => name.toLowerCase().includes(cleanText(category, 40).toLowerCase()));
      if (!matches.length) return res.json({ products: [], count: 0, pages: 0, priceRange: { min: 0, max: 0 } });
      filter.category = { $in: matches };
    }
    if (audience && ['Women', 'Men', 'Unisex'].includes(audience)) filter.audience = audience;
    if (texture && catalog.textures.includes(texture)) filter.texture = texture;
    if (tag) filter.tags = cleanText(tag, 60);
    for (const flag of ['featured', 'bestSeller', 'newArrival']) if (req.query[flag] === 'true') filter[flag] = true;
    if (search) {
      const expression = new RegExp(escapeRegex(cleanText(search, 60)), 'i');
      filter.$or = ['name', 'description', 'texture', 'category'].map(key => ({ [key]: expression }));
    }
    // Shared catalogue price range, before the shopper's price filter.
    const statsFilter = { ...filter };
    delete statsFilter.price;
    const min = Math.max(0, Number(req.query.min) || 0);
    const max = Number(req.query.max);
    if (min || (Number.isFinite(max) && max > 0)) {
      filter.price = { $gte: min, $lte: Number.isFinite(max) && max > 0 ? max : 100000 };
      if (filter.price.$lte < min) filter.price.$lte = min;
    }
    const sortMap = { 'price-asc': { price: 1, _id: 1 }, 'price-desc': { price: -1, _id: -1 }, rating: { rating: -1, bestSeller: -1, _id: 1 }, newest: { createdAt: -1, _id: -1 } };
    const [products, count, priceStats] = await Promise.all([
      Product.find(filter).sort(sortMap[sort] || sortMap.newest).skip((page - 1) * limit).limit(limit).lean(),
      Product.countDocuments(filter),
      Product.aggregate([{ $match: statsFilter }, { $group: { _id: null, min: { $min: '$price' }, max: { $max: '$price' } } }]),
    ]);
    res.json({ products, count, pages: Math.ceil(count / limit), priceRange: { min: priceStats[0]?.min || 0, max: priceStats[0]?.max || 0 } });
  } catch (err) { next(err); }
});

router.get('/:slug', async (req, res, next) => {
  try {
    const product = await Product.findOne({ slug: req.params.slug }).lean();
    if (!product) return res.status(404).json({ message: 'This wig is no longer in our collection.' });
    res.json(product);
  } catch (err) { next(err); }
});

router.post('/', protect, allowEdit, async (req, res, next) => {
  try {
    const data = pick(req.body);
    if (validateProduct(data, res, true) !== true) return;
    data.slug = cleanText(data.slug, 160).toLowerCase();
    const product = await Product.create(data);
    res.status(201).json(product);
  } catch (err) { next(err); }
});

router.put('/:id', protect, allowEdit, async (req, res, next) => {
  try {
    if (!safeId(req.params.id)) return res.status(404).json({ message: 'Product not found.' });
    const data = pick(req.body);
    if (validateProduct(data, res) !== true) return;
    if (data.slug !== undefined) data.slug = cleanText(data.slug, 160).toLowerCase();
    const current = await Product.findById(req.params.id).lean();
    if (!current) return res.status(404).json({ message: 'Product not found.' });
    if (data.comparePrice !== undefined && data.comparePrice < (data.price ?? current.price)) {
      return res.status(400).json({ message: 'Compare-at price cannot be below the regular price.' });
    }
    let update = data;
    if (data.costPrice === null) {
      const { costPrice: _omit, ...rest } = data;
      update = { ...rest, $unset: { costPrice: 1 } };
    }
    const product = await Product.findByIdAndUpdate(req.params.id, update, { new: true, runValidators: true });
    res.json(product);
  } catch (err) { next(err); }
});

router.delete('/:id', protect, allowEdit, async (req, res, next) => {
  try {
    if (!safeId(req.params.id)) return res.status(404).json({ message: 'Product not found.' });
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found.' });
    res.json({ message: 'Deleted' });
  } catch (err) { next(err); }
});

router.post('/:id/reviews', protect, async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found.' });
    const rating = Number(req.body.rating);
    const comment = cleanText(req.body.comment, 1200);
    if (!Number.isInteger(rating) || rating < 1 || rating > 5 || comment.length < 3) return res.status(400).json({ message: 'Choose a rating and write a short review.' });
    if (product.reviews.some(review => String(review.user) === String(req.user._id))) return res.status(409).json({ message: 'You have already reviewed this style.' });
    product.reviews.push({ user: req.user._id, name: req.user.name, rating, comment });
    product.numReviews = product.reviews.length;
    product.rating = money(product.reviews.reduce((sum, review) => sum + review.rating, 0) / product.numReviews);
    await product.save();
    res.status(201).json(product);
  } catch (err) { next(err); }
});

export default router;
