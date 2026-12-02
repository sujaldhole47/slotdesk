import express from 'express';
import Service from '../models/Service.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorize } from '../middleware/roleMiddleware.js';

const router = express.Router();

// GET /api/services (public: active services; admins can pass ?includeInactive=true)
router.get('/', async (req, res) => {
  try {
    const includeInactive = req.query.includeInactive === 'true';
    const filter = includeInactive ? {} : { isActive: true };

    const services = await Service.find(filter).sort({ createdAt: -1 });
    return res.status(200).json({ services });
  } catch (error) {
    console.error('Fetch services error:', error);
    return res.status(500).json({ message: 'Failed to load services' });
  }
});

// POST /api/services (admin only)
router.post('/', protect, authorize('admin'), async (req, res) => {
  try {
    const { title, description, durationMinutes, price, isActive } = req.body || {};

    if (!title || durationMinutes === undefined || price === undefined) {
      return res.status(400).json({
        message: 'title, durationMinutes, and price are required',
      });
    }

    const service = await Service.create({
      title: String(title).trim(),
      description: description ? String(description).trim() : '',
      durationMinutes: Number(durationMinutes),
      price: Number(price),
      isActive: isActive !== undefined ? Boolean(isActive) : true,
    });

    return res.status(201).json({ service });
  } catch (error) {
    console.error('Create service error:', error);
    return res.status(400).json({ message: error.message || 'Failed to create service' });
  }
});

// PATCH /api/services/:id (admin only)
router.patch('/:id', protect, authorize('admin'), async (req, res) => {
  try {
    const { title, description, durationMinutes, price, isActive } = req.body || {};
    const updates = {};

    if (title !== undefined) updates.title = String(title).trim();
    if (description !== undefined) updates.description = String(description).trim();
    if (durationMinutes !== undefined) updates.durationMinutes = Number(durationMinutes);
    if (price !== undefined) updates.price = Number(price);
    if (isActive !== undefined) updates.isActive = Boolean(isActive);

    const updated = await Service.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });

    if (!updated) {
      return res.status(404).json({ message: 'Service not found' });
    }

    return res.status(200).json({ service: updated });
  } catch (error) {
    console.error('Update service error:', error);
    return res.status(400).json({ message: error.message || 'Failed to update service' });
  }
});

export default router;