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
  fulfillmentMethod: { type: String, enum: ['Pickup', 'Delivery'], default: 'Pickup' },
  contactPhone: { type: String, maxlength: 30, default: '' },
  note: { type: String, maxlength: 500, default: '' },
  shippingAddress: {
    street: { type: String, maxlength: 150, default: '' },
    city: { type: String, maxlength: 80, default: '' },
    state: { type: String, maxlength: 80, default: '' },
    zip: { type: String, maxlength: 20, default: '' },
    country: { type: String, maxlength: 80, default: '' },
  },
  paymentMethod: { type: String, enum: ['Reserve', 'Stripe', 'Cash on delivery'], default: 'Reserve' },
  itemsPrice: { type: Number, required: true },
  taxPrice: { type: Number, required: true },
  shippingPrice: { type: Number, required: true },
  totalPrice: { type: Number, required: true },
  isPaid: { type: Boolean, default: false },
  paidAt: Date,
  stockRestored: { type: Boolean, default: false },
  isDelivered: { type: Boolean, default: false },
  deliveredAt: Date,
  status: { type: String, enum: ['Pending', 'Confirmed', 'Ready', 'Completed', 'Cancelled'], default: 'Pending' },
  stripeSessionId: { type: String, unique: true, sparse: true, select: false },
}, { timestamps: true });

export default mongoose.model('Order', orderSchema);
