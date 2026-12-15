import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 70 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254 },
  password: { type: String, required: true, select: false },
  isAdmin: { type: Boolean, default: false },
  tokenVersion: { type: Number, default: 0, select: false },
  phone: { type: String, maxlength: 32 },
  address: {
    street: { type: String, maxlength: 150 },
    city: { type: String, maxlength: 80 },
    state: { type: String, maxlength: 80 },
    zip: { type: String, maxlength: 20 },
    country: { type: String, default: 'US', maxlength: 80 },
  },
}, { timestamps: true });

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});
userSchema.methods.matchPassword = function (password) { return bcrypt.compare(password, this.password); };
export default mongoose.model('User', userSchema);
