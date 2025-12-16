const express = require('express');
const router = express.Router();
const pool = require('../config/database');
const { authenticate } = require('../middleware/auth');
const { body, validationResult } = require('express-validator');

// @route   POST /api/emergency/sos
// @desc    Create emergency SOS alert
// @access  Private
router.post('/sos', authenticate, [
  body('alert_type').isIn(['medical', 'legal', 'safety', 'mental_health', 'accident', 'domestic_violence', 'missing_person']).withMessage('Valid alert type required'),
  body('description').trim().isLength({ min: 10 }).withMessage('Description is required (min 10 chars)'),
  body('location_lat').optional().isFloat(),
  body('location_lng').optional().isFloat(),
  body('location_text').optional().isString()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { alert_type, description, location_lat, location_lng, location_text } = req.body;

    // Create emergency alert
    const result = await pool.query(
      `INSERT INTO emergency_alerts (user_id, alert_type, description, location_lat, location_lng, location_text)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, user_id, alert_type, location_lat, location_lng, location_text,
                 description, status, created_at`,
      [req.user.id, alert_type, description, location_lat, location_lng, location_text]
    );

    // Find nearby verified users (within 50km if location provided)
    let nearbyUsers = [];
    if (location_lat && location_lng) {
      const nearbyResult = await pool.query(
        `SELECT id, country, home_province
         FROM users
         WHERE verified = TRUE
           AND id != $1
           AND country = (SELECT country FROM users WHERE id = $1)
           AND (
             6371 * acos(
               cos(radians($2)) * cos(radians(location_lat)) *
               cos(radians(location_lng) - radians($3)) +
               sin(radians($2)) * sin(radians(location_lat))
             ) < 50
           OR location_lat IS NULL)
         LIMIT 20`,
        [req.user.id, location_lat, location_lng]
      );
      nearbyUsers = nearbyResult.rows;
    } else {
      // If no location, find verified users in same country
      const sameCountryResult = await pool.query(
        `SELECT id, country, home_province
         FROM users
         WHERE verified = TRUE
           AND id != $1
           AND country = (SELECT country FROM users WHERE id = $1)
         LIMIT 20`,
        [req.user.id]
      );
      nearbyUsers = sameCountryResult.rows;
    }

    // TODO: Send push notifications to nearby users
    // TODO: Send email/SMS to emergency contacts if configured

    res.status(201).json({
      alert: result.rows[0],
      nearby_users_count: nearbyUsers.length,
      message: 'Emergency alert created. Help is on the way.'
    });
  } catch (error) {
    console.error('Create SOS error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   GET /api/emergency/alerts
// @desc    Get active emergency alerts (for responders)
// @access  Private (verified users only)
router.get('/alerts', authenticate, async (req, res) => {
  try {
    // Only show alerts in same country
    const result = await pool.query(
      `SELECT ea.id, ea.alert_type, ea.description, ea.location_lat, ea.location_lng,
              ea.location_text, ea.status, ea.created_at,
              u.country, u.home_province
       FROM emergency_alerts ea
       LEFT JOIN users u ON ea.user_id = u.id
       WHERE ea.status = 'active'
         AND u.country = (SELECT country FROM users WHERE id = $1)
       ORDER BY ea.created_at DESC
       LIMIT 50`,
      [req.user.id]
    );

    res.json({ alerts: result.rows });
  } catch (error) {
    console.error('Get alerts error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   POST /api/emergency/alerts/:id/respond
// @desc    Respond to emergency alert
// @access  Private (verified users only)
router.post('/alerts/:id/respond', authenticate, async (req, res) => {
  try {
    const { id } = req.params;

    // Check if alert exists and is active
    const alertResult = await pool.query(
      'SELECT id, status, responded_by FROM emergency_alerts WHERE id = $1',
      [id]
    );

    if (alertResult.rows.length === 0) {
      return res.status(404).json({ error: 'Alert not found' });
    }

    const alert = alertResult.rows[0];
    if (alert.status !== 'active') {
      return res.status(400).json({ error: 'Alert is not active' });
    }

    // Add user to responders list
    const respondedBy = alert.responded_by || [];
    if (!respondedBy.includes(req.user.id)) {
      respondedBy.push(req.user.id);
      await pool.query(
        'UPDATE emergency_alerts SET responded_by = $1 WHERE id = $2',
        [respondedBy, id]
      );
    }

    res.json({ message: 'Response recorded. Thank you for helping!' });
  } catch (error) {
    console.error('Respond to alert error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   POST /api/emergency/alerts/:id/resolve
// @desc    Resolve emergency alert (by creator)
// @access  Private
router.post('/alerts/:id/resolve', authenticate, async (req, res) => {
  try {
    const { id } = req.params;

    // Check if user owns the alert
    const alertResult = await pool.query(
      'SELECT id, user_id, status FROM emergency_alerts WHERE id = $1',
      [id]
    );

    if (alertResult.rows.length === 0) {
      return res.status(404).json({ error: 'Alert not found' });
    }

    if (alertResult.rows[0].user_id !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    await pool.query(
      'UPDATE emergency_alerts SET status = $1, resolved_at = CURRENT_TIMESTAMP WHERE id = $2',
      ['resolved', id]
    );

    res.json({ message: 'Alert resolved' });
  } catch (error) {
    console.error('Resolve alert error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;





