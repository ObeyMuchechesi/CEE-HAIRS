import { Router } from 'express';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { protect } from '../middleware/auth.js';
import { cleanEmail, cleanText, validEmail } from '../pricing.js';

const router = Router();
const signToken = user => jwt.sign({ id: String(user._id), version: user.tokenVersion || 0 }, process.env.JWT_SECRET, { expiresIn: '30d', algorithm: 'HS256' });
const session = (user, token) => {
  const { _id, name, email, isAdmin, phone, address } = user;
  return { _id, name, email, isAdmin, phone, address, token };
};

router.post('/register', async (req, res, next) => {
  try {
    const name = cleanText(req.body.name, 70);
    const email = cleanEmail(req.body.email);
    const password = req.body.password;
    if (name.length < 2 || !validEmail(email)) return res.status(400).json({ message: 'Enter your name and a valid email address.' });
    if (typeof password !== 'string' || password.length < 8 || Buffer.byteLength(password, 'utf8') > 72) return res.status(400).json({ message: 'Use a password with at least 8 characters.' });
    if (await User.exists({ email })) return res.status(409).json({ message: 'An account with this email already exists.' });
    const user = await User.create({ name, email, password });
    res.status(201).json(session(user, signToken(user)));
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ message: 'An account with this email already exists.' });
    next(err);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const user = await User.findOne({ email: cleanEmail(req.body.email) }).select('+password +tokenVersion');
    if (!user || typeof req.body.password !== 'string' || !(await user.matchPassword(req.body.password))) {
      return res.status(401).json({ message: 'Email or password is incorrect.' });
    }
    res.json(session(user, signToken(user)));
  } catch (err) { next(err); }
});

router.post('/admin-login', async (req, res, next) => {
  try {
    const user = await User.findOne({ email: cleanEmail(req.body.email) }).select('+password +tokenVersion');
    if (!user || typeof req.body.password !== 'string' || !(await user.matchPassword(req.body.password))) {
      return res.status(401).json({ message: 'Email or password is incorrect.' });
    }
    if (!user.isAdmin) {
      return res.status(403).json({ message: 'Admin access only. This account is not an administrator.' });
    }
    res.json(session(user, signToken(user)));
  } catch (err) { next(err); }
});

router.get('/profile', protect, (req, res) => res.json(req.user));

router.put('/profile', protect, async (req, res, next) => {
  try {
    const update = {};
    if (req.body.name !== undefined) {
      const name = cleanText(req.body.name, 70);
      if (name.length < 2) return res.status(400).json({ message: 'Enter your full name.' });
      update.name = name;
    }
    if (req.body.phone !== undefined) update.phone = cleanText(req.body.phone, 32);
    if (req.body.address !== undefined && typeof req.body.address === 'object' && req.body.address !== null) {
      for (const [key, max] of [['street', 150], ['city', 80], ['state', 80], ['zip', 20], ['country', 80]]) {
        update[`address.${key}`] = cleanText(req.body.address[key], max);
      }
    }
    const user = await User.findByIdAndUpdate(req.user._id, { $set: update }, { new: true, runValidators: true }).lean();
    res.json({ _id: user._id, name: user.name, email: user.email, isAdmin: user.isAdmin, phone: user.phone, address: user.address });
  } catch (err) { next(err); }
});

router.put('/password', protect, async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body || {};
    if (typeof currentPassword !== 'string' || typeof newPassword !== 'string') {
      return res.status(400).json({ message: 'Enter your current password and your new password.' });
    }
    if (newPassword.length < 8 || Buffer.byteLength(newPassword, 'utf8') > 72) {
      return res.status(400).json({ message: 'Use a new password with 8 to 72 characters.' });
    }
    if (newPassword === currentPassword) {
      return res.status(400).json({ message: 'Choose a new password that is different from your current password.' });
    }
    const user = await User.findById(req.user._id).select('+password +tokenVersion');
    if (!user) return res.status(404).json({ message: 'Account not found.' });
    if (!(await user.matchPassword(currentPassword))) {
      return res.status(401).json({ message: 'Your current password is incorrect.' });
    }
    user.password = newPassword;
    user.tokenVersion = (user.tokenVersion || 0) + 1;
    await user.save();
    res.json(session(user, signToken(user)));
  } catch (err) { next(err); }
});

router.post('/logout', async (req, res, next) => {
  try {
    const [, token] = (req.headers.authorization || '').split(' ');
    if (token) {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      await User.updateOne({ _id: decoded.id, tokenVersion: decoded.version }, { $inc: { tokenVersion: 1 } });
    }
  } catch { /* An expired or invalid token is already signed out. */ }
  res.json({ message: 'Signed out securely.' });
});

export default router;
