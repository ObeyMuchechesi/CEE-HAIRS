import { Router } from 'express';
import SiteContent from '../models/SiteContent.js';
import { protect, admin } from '../middleware/auth.js';
import { DEFAULT_CONTENT, CONTENT_KEYS } from '../../shared/content.js';

const router = Router();
const allowed = new Set(CONTENT_KEYS);

async function mergedValues() {
  const doc = await SiteContent.findOne({ key: 'site' }).lean();
  const values = { ...DEFAULT_CONTENT };
  if (doc?.values && typeof doc.values === 'object') {
    for (const key of CONTENT_KEYS) {
      if (typeof doc.values[key] === 'string') values[key] = doc.values[key];
    }
  }
  return { values, updatedAt: doc?.updatedAt || null };
}

// Public storefront reads the current site text. Never cache so admin changes show up live.
router.get('/', async (req, res, next) => {
  try {
    res.set('Cache-Control', 'no-store');
    res.json(await mergedValues());
  } catch (err) { next(err); }
});

router.put('/', protect, admin, async (req, res, next) => {
  try {
    const input = req.body?.values;
    if (!input || typeof input !== 'object' || Array.isArray(input)) {
      return res.status(400).json({ message: 'Send the site text as a list of key and value pairs.' });
    }
    const updates = {};
    for (const [key, value] of Object.entries(input)) {
      if (!allowed.has(key)) return res.status(400).json({ message: `Unknown site text field: ${key}` });
      if (typeof value !== 'string') return res.status(400).json({ message: 'Every site text value must be text.' });
      if (value.length > 6000) return res.status(400).json({ message: 'A site text field is too long. Keep each field under 6000 characters.' });
      updates[key] = value;
    }
    if (Object.keys(updates).length === 0) return res.status(400).json({ message: 'There are no site text changes to save.' });
    const current = await mergedValues();
    const values = { ...current.values, ...updates };
    const doc = await SiteContent.findOneAndUpdate(
      { key: 'site' },
      { $set: { values } },
      { new: true, upsert: true, runValidators: true },
    ).lean();
    res.set('Cache-Control', 'no-store');
    res.json({ values, updatedAt: doc.updatedAt });
  } catch (err) { next(err); }
});

export default router;
