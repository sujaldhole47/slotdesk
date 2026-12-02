import express from 'express';
import BlockedDate from '../models/BlockedDate.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorize } from '../middleware/roleMiddleware.js';

const router = express.Router();

function normalizeToIsoDate(value) {
  const str = String(value || '').trim();

  // Already YYYY-MM-DD
  let m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str);
  if (m) {
    return `${m[1]}-${m[2]}-${m[3]}`;
  }

  // Fallback if DD-MM-YYYY or DD/MM/YYYY arrives
  m = /^(\d{2})[-/](\d{2})[-/](\d{4})$/.exec(str);
  if (m) {
    return `${m[3]}-${m[2]}-${m[1]}`;
  }

  return '';
}

// GET /api/blocked-dates
router.get('/', async (req, res) => {
  try {
    const blockedDates = await BlockedDate.find().sort({ date: 1 });
    return res.status(200).json({ blockedDates });
  } catch (error) {
    console.error('Fetch blocked dates error:', error);
    return res.status(500).json({ message: 'Failed to load blocked dates' });
  }
});

// POST /api/blocked-dates (admin only)
router.post('/', protect, authorize('admin'), async (req, res) => {
  try {
    console.log('Blocked date payload:', req.body);

    const normalized = normalizeToIsoDate(req.body?.date);
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(normalized);

    if (!match) {
      return res.status(400).json({ message: 'Valid date (YYYY-MM-DD) is required' });
    }

    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const parsed = new Date(Date.UTC(year, month - 1, day));

    const isRealCalendarDate =
      parsed.getUTCFullYear() === year &&
      parsed.getUTCMonth() === month - 1 &&
      parsed.getUTCDate() === day;

    if (!isRealCalendarDate) {
      return res.status(400).json({ message: 'Please select a valid calendar date' });
    }

    const existing = await BlockedDate.findOne({ date: normalized });
    if (existing) {
      return res.status(409).json({ message: 'This date is already blocked' });
    }

    const created = await BlockedDate.create({
      date: normalized,
      reason: req.body?.reason ? String(req.body.reason).trim() : 'Studio Closed',
    });

    return res.status(201).json({ blockedDate: created });
  } catch (error) {
    console.error('Create blocked date error:', error);
    return res.status(400).json({ message: error.message || 'Failed to block date' });
  }
});

// DELETE /api/blocked-dates/:id (admin only)
router.delete('/:id', protect, authorize('admin'), async (req, res) => {
  try {
    const deleted = await BlockedDate.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: 'Blocked date not found' });
    }
    return res.status(200).json({ message: 'Date unblocked' });
  } catch (error) {
    console.error('Delete blocked date error:', error);
    return res.status(500).json({ message: 'Failed to unblock date' });
  }
});

export default router;