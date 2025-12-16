const express = require('express');
const router = express.Router();
const pool = require('../config/database');
const { authenticate, requireVerification } = require('../middleware/auth');
const { body, validationResult } = require('express-validator');

// @route   GET /api/professions
// @desc    Get all professions
// @access  Public
router.get('/', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, name, description, created_at FROM professions ORDER BY name'
    );

    res.json({ professions: result.rows });
  } catch (error) {
    console.error('Get professions error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   GET /api/professions/:id/posts
// @desc    Get posts for a profession network
// @access  Private
router.get('/:id/posts', authenticate, async (req, res) => {
  try {
    const { id } = req.params;
    const { page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    // Get profession posts
    const result = await pool.query(
      `SELECT pp.id, pp.profession_id, pp.user_id, pp.title, pp.content, pp.post_type,
              pp.created_at, pp.updated_at,
              u.country, u.home_province,
              pr.name as profession_name
       FROM profession_posts pp
       LEFT JOIN users u ON pp.user_id = u.id
       LEFT JOIN professions pr ON pp.profession_id = pr.id
       WHERE pp.profession_id = $1
       ORDER BY pp.created_at DESC
       LIMIT $2 OFFSET $3`,
      [id, limit, offset]
    );

    res.json({
      posts: result.rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: result.rows.length
      }
    });
  } catch (error) {
    console.error('Get profession posts error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   POST /api/professions/:id/posts
// @desc    Create a post in profession network
// @access  Private (verified users only, must be in that profession)
router.post('/:id/posts', authenticate, requireVerification, [
  body('title').trim().isLength({ min: 1, max: 255 }).withMessage('Title is required'),
  body('content').trim().isLength({ min: 1, max: 5000 }).withMessage('Content is required'),
  body('post_type').optional().isIn(['discussion', 'job', 'question', 'advice'])
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    // Check if user belongs to this profession
    if (req.user.profession_id !== req.params.id) {
      return res.status(403).json({ error: 'You can only post in your own profession network' });
    }

    const { title, content, post_type = 'discussion' } = req.body;

    const result = await pool.query(
      `INSERT INTO profession_posts (profession_id, user_id, title, content, post_type)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, profession_id, user_id, title, content, post_type, created_at`,
      [req.params.id, req.user.id, title, content, post_type]
    );

    res.status(201).json({ post: result.rows[0] });
  } catch (error) {
    console.error('Create profession post error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;





