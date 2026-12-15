import mongoose from 'mongoose';

const orderSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  orderItems: [{
    name: { type: String, required: true },
    qty: { type: Number, min: 1, max: 10, required: true },
    image: String,
    price: { type: Number, min: 0, required: true },
    variant: { length: { type: Number, required: true }, texture: { type: String, required: true } },
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  }],
  shippingAddress: {
    street: { type: String, required: true, maxlength: 150 },
    city: { type: String, required: true, maxlength: 80 },
    state: { type: String, maxlength: 80, default: '' },
    zip: { type: String, maxlength: 20 },
    country: { type: String, required: true, maxlength: 80 },
  },
  paymentMethod: { type: String, enum: ['Stripe', 'Cash on delivery'], default: 'Cash on delivery' },
  itemsPrice: { type: Number, required: true },
  taxPrice: { type: Number, required: true },
  shippingPrice: { type: Number, required: true },
  totalPrice: { type: Number, required: true },
  isPaid: { type: Boolean, default: false },
  paidAt: Date,
  stockRestored: { type: Boolean, default: false },
  isDelivered: { type: Boolean, default: false },
  deliveredAt: Date,
  status: { type: String, enum: ['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'], default: 'Pending' },
  stripeSessionId: { type: String, unique: true, sparse: true, select: false },
}, { timestamps: true });

export default mongoose.model('Order', orderSchema);
