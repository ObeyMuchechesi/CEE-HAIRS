import mongoose from 'mongoose';
import { catalog } from '../catalog.js';

const reviewSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  name: { type: String, required: true },
  rating: { type: Number, required: true, min: 1, max: 5 },
  comment: { type: String, required: true, maxlength: 1200 },
}, { timestamps: true });

const productSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 160 },
  slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
  description: { type: String, required: true, maxlength: 5000 },
  brand: { type: String, default: 'Cee Hairs' },
  category: { type: String, required: true, enum: catalog.categories },
  audience: { type: String, enum: ['Women', 'Men', 'Unisex'], default: 'Women' },
  hairType: { type: String, enum: ['Human Hair', 'Synthetic Blend', 'Virgin Hair'], default: 'Virgin Hair' },
  texture: { type: String, enum: catalog.textures, default: 'Straight' },
  length: { type: Number, default: 14, min: 4, max: 36 },
  color: { type: String, default: '1B' },
  density: { type: String, default: '180%' },
  capSize: { type: String, default: 'Medium 22.5"' },
  price: { type: Number, required: true, min: 0 },
  comparePrice: { type: Number, min: 0 },
  // What one unit costs the store. Used by the admin profit dashboard; blank means estimate at 60% of sale price.
  costPrice: { type: Number, min: 0 },
  images: [String],
  stock: { type: Number, default: 10, min: 0, max: 10000 },
  // Wig Warehouse-style merchandising
  tags: [{ type: String }],
  fromPrice: { type: Boolean, default: false },
  includesExtraDiscount: { type: Boolean, default: true },
  featured: { type: Boolean, default: false },
  bestSeller: { type: Boolean, default: false },
  newArrival: { type: Boolean, default: true },
  reviews: [reviewSchema],
  rating: { type: Number, default: 0, min: 0, max: 5, set: (v) => Math.round(v * 10) / 10 },
  numReviews: { type: Number, default: 0 },
}, { timestamps: true });

productSchema.virtual('warehousePrice').get(function () {
  return Number((this.price * 0.85).toFixed(2));
});
productSchema.set('toJSON', { virtuals: true });
productSchema.set('toObject', { virtuals: true });

productSchema.index({ category: 1, price: 1 });
productSchema.index({ tags: 1 });
productSchema.index({ audience: 1 });
productSchema.index({ createdAt: -1 });
export default mongoose.model('Product', productSchema);
