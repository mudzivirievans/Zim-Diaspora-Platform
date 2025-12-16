const express = require('express');
const router = express.Router();
const pool = require('../config/database');
const { authenticate } = require('../middleware/auth');
const { body, validationResult } = require('express-validator');

// @route   GET /api/users/:id
// @desc    Get user profile
// @access  Private
router.get('/:id', authenticate, async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `SELECT u.id, u.email, u.phone, u.verified, u.profession_id, u.country, u.home_province,
              u.years_abroad, u.skills, u.languages, u.profile_visibility, u.created_at,
              p.name as profession_name
       FROM users u
       LEFT JOIN professions p ON u.profession_id = p.id
       WHERE u.id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    const user = result.rows[0];

    // Check privacy settings
    if (user.profile_visibility === 'private' && user.id !== req.user.id) {
      return res.status(403).json({ error: 'Profile is private' });
    }

    // Hide sensitive info if not own profile
    if (user.id !== req.user.id) {
      delete user.email;
      delete user.phone;
    }

    res.json({ user });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   PUT /api/users/:id
// @desc    Update user profile
// @access  Private
router.put('/:id', authenticate, [
  body('home_province').optional().isString(),
  body('years_abroad').optional().isInt({ min: 0 }),
  body('skills').optional().isArray(),
  body('languages').optional().isArray(),
  body('profile_visibility').optional().isIn(['public', 'private', 'friends'])
], async (req, res) => {
  try {
    if (req.params.id !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { home_province, years_abroad, skills, languages, profile_visibility } = req.body;

    const updates = [];
    const values = [];
    let paramCount = 1;

    if (home_province !== undefined) {
      updates.push(`home_province = $${paramCount++}`);
      values.push(home_province);
    }
    if (years_abroad !== undefined) {
      updates.push(`years_abroad = $${paramCount++}`);
      values.push(years_abroad);
    }
    if (skills !== undefined) {
      updates.push(`skills = $${paramCount++}`);
      values.push(skills);
    }
    if (languages !== undefined) {
      updates.push(`languages = $${paramCount++}`);
      values.push(languages);
    }
    if (profile_visibility !== undefined) {
      updates.push(`profile_visibility = $${paramCount++}`);
      values.push(profile_visibility);
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }

    updates.push(`updated_at = CURRENT_TIMESTAMP`);
    values.push(req.user.id);

    const result = await pool.query(
      `UPDATE users SET ${updates.join(', ')} WHERE id = $${paramCount}
       RETURNING id, email, phone, verified, profession_id, country, home_province,
                 years_abroad, skills, languages, profile_visibility`,
      values
    );

    res.json({ user: result.rows[0] });
  } catch (error) {
    console.error('Update user error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   POST /api/users/:id/verification-request
// @desc    Submit verification request
// @access  Private
router.post('/:id/verification-request', authenticate, [
  body('document_url').isURL().withMessage('Valid document URL required')
], async (req, res) => {
  try {
    if (req.params.id !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { document_url } = req.body;

    // Check for existing pending request
    const existing = await pool.query(
      'SELECT id FROM verification_requests WHERE user_id = $1 AND status = $2',
      [req.user.id, 'pending']
    );

    if (existing.rows.length > 0) {
      return res.status(400).json({ error: 'Verification request already pending' });
    }

    const result = await pool.query(
      'INSERT INTO verification_requests (user_id, document_url) VALUES ($1, $2) RETURNING id, status, created_at',
      [req.user.id, document_url]
    );

    res.status(201).json({
      message: 'Verification request submitted',
      request: result.rows[0]
    });
  } catch (error) {
    console.error('Verification request error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;





