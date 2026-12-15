import jwt from 'jsonwebtoken';
import User from '../models/User.js';

export async function protect(req, res, next) {
  try {
    if (req.method === 'POST' && req.baseUrl === '/api/orders' && req.body?.paymentMethod === 'Stripe') {
      return res.status(403).json({ message: 'Stripe payment can only be started through Checkout.' });
    }
    const [scheme, token] = (req.headers.authorization || '').split(' ');
    if (scheme !== 'Bearer' || !token) return res.status(401).json({ message: 'Sign in to continue.' });
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('-password +tokenVersion').lean();
    if (!user || user.tokenVersion !== decoded.version) return res.status(401).json({ message: 'Session expired. Please sign in again.' });
    const { tokenVersion, ...safeUser } = user;
    req.user = safeUser;
    next();
  } catch { res.status(401).json({ message: 'Session expired. Please sign in again.' }); }
}

export function admin(req, res, next) {
  if (req.user?.isAdmin) return next();
  res.status(403).json({ message: 'Admin access only.' });
}
