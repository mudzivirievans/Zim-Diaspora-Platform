const express = require('express');
const router = express.Router();
const pool = require('../config/database');
const { authenticate } = require('../middleware/auth');

// Check if user is admin
const requireAdmin = async (req, res, next) => {
  try {
    const result = await pool.query('SELECT is_admin FROM users WHERE id = $1', [req.user.id]);
    if (result.rows.length === 0 || !result.rows[0].is_admin) {
      return res.status(403).json({ error: 'Admin access required' });
    }
    next();
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
};

// @route   GET /api/admin/dashboard
// @desc    Get admin dashboard stats
// @access  Private (admin only)
router.get('/dashboard', authenticate, requireAdmin, async (req, res) => {
  try {
    const stats = await pool.query(`
      SELECT 
        (SELECT COUNT(*) FROM users) as total_users,
        (SELECT COUNT(*) FROM users WHERE verified = TRUE) as verified_users,
        (SELECT COUNT(*) FROM posts) as total_posts,
        (SELECT COUNT(*) FROM events) as total_events,
        (SELECT COUNT(*) FROM emergency_alerts WHERE status = 'active') as active_emergencies,
        (SELECT COUNT(*) FROM moderation_queue WHERE status = 'pending') as pending_moderation
    `);

    res.json({ stats: stats.rows[0] });
  } catch (error) {
    console.error('Get dashboard error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   GET /api/admin/moderation-queue
// @desc    Get moderation queue
// @access  Private (admin only)
router.get('/moderation-queue', authenticate, requireAdmin, async (req, res) => {
  try {
    const { status = 'pending' } = req.query;

    const result = await pool.query(
      `SELECT mq.id, mq.content_type, mq.content_id, mq.reason, mq.status,
              mq.created_at, mq.reviewed_at, mq.action_taken,
              u.email as reported_by_email
       FROM moderation_queue mq
       LEFT JOIN users u ON mq.reported_by = u.id
       WHERE mq.status = $1
       ORDER BY mq.created_at DESC
       LIMIT 50`,
      [status]
    );

    res.json({ queue: result.rows });
  } catch (error) {
    console.error('Get moderation queue error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   POST /api/admin/moderation-queue/:id/review
// @desc    Review moderation item
// @access  Private (admin only)
router.post('/moderation-queue/:id/review', authenticate, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { action, action_taken } = req.body; // action: 'approve', 'reject', 'ban'

    // Update moderation queue
    await pool.query(
      `UPDATE moderation_queue 
       SET status = $1, reviewed_by = $2, reviewed_at = CURRENT_TIMESTAMP, action_taken = $3
       WHERE id = $4`,
      ['reviewed', req.user.id, action_taken || action, id]
    );

    // Get the content item
    const queueItem = await pool.query('SELECT content_type, content_id FROM moderation_queue WHERE id = $1', [id]);
    
    if (queueItem.rows.length > 0) {
      const { content_type, content_id } = queueItem.rows[0];

      if (action === 'ban' && content_type === 'post') {
        // Flag the post
        await pool.query('UPDATE posts SET is_flagged = TRUE WHERE id = $1', [content_id]);
      }
    }

    res.json({ message: 'Review completed' });
  } catch (error) {
    console.error('Review moderation error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   GET /api/admin/verification-requests
// @desc    Get verification requests
// @access  Private (admin only)
router.get('/verification-requests', authenticate, requireAdmin, async (req, res) => {
  try {
    const { status = 'pending' } = req.query;

    const result = await pool.query(
      `SELECT vr.id, vr.user_id, vr.document_url, vr.status, vr.created_at,
              vr.reviewed_at, u.email, u.phone, u.country,
              p.name as profession_name
       FROM verification_requests vr
       LEFT JOIN users u ON vr.user_id = u.id
       LEFT JOIN professions p ON u.profession_id = p.id
       WHERE vr.status = $1
       ORDER BY vr.created_at DESC`,
      [status]
    );

    res.json({ requests: result.rows });
  } catch (error) {
    console.error('Get verification requests error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   POST /api/admin/verification-requests/:id/review
// @desc    Review verification request
// @access  Private (admin only)
router.post('/verification-requests/:id/review', authenticate, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { action } = req.body; // 'approve' or 'reject'

    // Get the request
    const request = await pool.query('SELECT user_id FROM verification_requests WHERE id = $1', [id]);
    
    if (request.rows.length === 0) {
      return res.status(404).json({ error: 'Request not found' });
    }

    const userId = request.rows[0].user_id;

    if (action === 'approve') {
      // Approve user
      await pool.query(
        `UPDATE verification_requests 
         SET status = 'approved', reviewed_by = $1, reviewed_at = CURRENT_TIMESTAMP
         WHERE id = $2`,
        [req.user.id, id]
      );
      await pool.query('UPDATE users SET verified = TRUE WHERE id = $1', [userId]);
    } else {
      // Reject
      await pool.query(
        `UPDATE verification_requests 
         SET status = 'rejected', reviewed_by = $1, reviewed_at = CURRENT_TIMESTAMP
         WHERE id = $2`,
        [req.user.id, id]
      );
    }

    res.json({ message: `Verification request ${action}d` });
  } catch (error) {
    console.error('Review verification error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   POST /api/admin/guides
// @desc    Create or update survival guide
// @access  Private (admin only)
router.post('/guides', authenticate, requireAdmin, async (req, res) => {
  try {
    const { country_id, category, title, content } = req.body;

    // Check if guide exists
    const existing = await pool.query(
      'SELECT id FROM survival_guides WHERE country_id = $1 AND category = $2 AND title = $3',
      [country_id, category, title]
    );

    if (existing.rows.length > 0) {
      // Update
      const result = await pool.query(
        `UPDATE survival_guides 
         SET content = $1, updated_by = $2, updated_at = CURRENT_TIMESTAMP
         WHERE id = $3
         RETURNING id, country_id, category, title, content, created_at, updated_at`,
        [content, req.user.id, existing.rows[0].id]
      );
      res.json({ guide: result.rows[0] });
    } else {
      // Create
      const result = await pool.query(
        `INSERT INTO survival_guides (country_id, category, title, content, created_by, updated_by)
         VALUES ($1, $2, $3, $4, $5, $5)
         RETURNING id, country_id, category, title, content, created_at, updated_at`,
        [country_id, category, title, content, req.user.id]
      );
      res.status(201).json({ guide: result.rows[0] });
    }
  } catch (error) {
    console.error('Create guide error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;





