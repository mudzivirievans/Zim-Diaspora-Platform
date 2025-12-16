const express = require('express');
const router = express.Router();
const pool = require('../config/database');
const { authenticate, requireVerification } = require('../middleware/auth');
const { body, validationResult } = require('express-validator');

// @route   GET /api/events
// @desc    Get all events
// @access  Private
router.get('/', authenticate, async (req, res) => {
  try {
    const { page = 1, limit = 20, country, upcoming } = req.query;
    const offset = (page - 1) * limit;

    let query = `
      SELECT e.id, e.creator_id, e.title, e.description, e.event_date, e.location,
             e.country, e.category, e.is_public, e.rsvp_count, e.created_at,
             u.country as creator_country,
             CASE WHEN er.id IS NOT NULL THEN TRUE ELSE FALSE END as is_rsvped
      FROM events e
      LEFT JOIN users u ON e.creator_id = u.id
      LEFT JOIN event_rsvps er ON e.id = er.event_id AND er.user_id = $1
      WHERE 1=1
    `;
    const params = [req.user.id];
    let paramCount = 2;

    if (country) {
      query += ` AND e.country = $${paramCount++}`;
      params.push(country);
    }

    if (upcoming === 'true') {
      query += ` AND e.event_date >= CURRENT_TIMESTAMP`;
    }

    query += ` ORDER BY e.event_date ASC LIMIT $${paramCount++} OFFSET $${paramCount++}`;
    params.push(limit, offset);

    const result = await pool.query(query, params);

    res.json({
      events: result.rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: result.rows.length
      }
    });
  } catch (error) {
    console.error('Get events error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   POST /api/events
// @desc    Create a new event
// @access  Private (verified users only)
router.post('/', authenticate, requireVerification, [
  body('title').trim().isLength({ min: 1, max: 255 }).withMessage('Title is required'),
  body('description').optional().trim().isLength({ max: 5000 }),
  body('event_date').isISO8601().withMessage('Valid event date required'),
  body('location').trim().isLength({ min: 1 }).withMessage('Location is required'),
  body('country').optional().isString(),
  body('category').optional().isIn(['social', 'professional', 'cultural', 'religious', 'sports', 'other']),
  body('is_public').optional().isBoolean()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { title, description, event_date, location, country, category = 'social', is_public = true } = req.body;

    // Use user's country if not provided
    const eventCountry = country || req.user.country;

    const result = await pool.query(
      `INSERT INTO events (creator_id, title, description, event_date, location, country, category, is_public)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id, creator_id, title, description, event_date, location, country,
                 category, is_public, rsvp_count, created_at`,
      [req.user.id, title, description, event_date, location, eventCountry, category, is_public]
    );

    res.status(201).json({ event: result.rows[0] });
  } catch (error) {
    console.error('Create event error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   GET /api/events/:id
// @desc    Get single event
// @access  Private
router.get('/:id', authenticate, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT e.id, e.creator_id, e.title, e.description, e.event_date, e.location,
              e.country, e.category, e.is_public, e.rsvp_count, e.created_at,
              u.country as creator_country,
              CASE WHEN er.id IS NOT NULL THEN TRUE ELSE FALSE END as is_rsvped
       FROM events e
       LEFT JOIN users u ON e.creator_id = u.id
       LEFT JOIN event_rsvps er ON e.id = er.event_id AND er.user_id = $1
       WHERE e.id = $2`,
      [req.user.id, req.params.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Event not found' });
    }

    // Get RSVPs
    const rsvpsResult = await pool.query(
      `SELECT er.id, er.user_id, er.status, er.created_at,
              u.country, u.home_province
       FROM event_rsvps er
       LEFT JOIN users u ON er.user_id = u.id
       WHERE er.event_id = $1
       ORDER BY er.created_at DESC`,
      [req.params.id]
    );

    res.json({
      event: result.rows[0],
      rsvps: rsvpsResult.rows
    });
  } catch (error) {
    console.error('Get event error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   POST /api/events/:id/rsvp
// @desc    RSVP to an event
// @access  Private
router.post('/:id/rsvp', authenticate, [
  body('status').isIn(['going', 'maybe', 'not_going']).withMessage('Valid RSVP status required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { id } = req.params;
    const { status } = req.body;

    // Check if already RSVPed
    const existing = await pool.query(
      'SELECT id FROM event_rsvps WHERE event_id = $1 AND user_id = $2',
      [id, req.user.id]
    );

    if (existing.rows.length > 0) {
      // Update existing RSVP
      await pool.query(
        'UPDATE event_rsvps SET status = $1 WHERE event_id = $2 AND user_id = $3',
        [status, id, req.user.id]
      );
    } else {
      // Create new RSVP
      await pool.query(
        'INSERT INTO event_rsvps (event_id, user_id, status) VALUES ($1, $2, $3)',
        [id, req.user.id, status]
      );

      // Update RSVP count (only for "going")
      if (status === 'going') {
        await pool.query('UPDATE events SET rsvp_count = rsvp_count + 1 WHERE id = $1', [id]);
      }
    }

    res.json({ message: 'RSVP updated', status });
  } catch (error) {
    console.error('RSVP error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;





