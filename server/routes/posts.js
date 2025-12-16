const express = require('express');
const router = express.Router();
const pool = require('../config/database');
const { authenticate, requireVerification } = require('../middleware/auth');
const { body, validationResult } = require('express-validator');

// Conditionally initialize OpenAI only if API key is provided
let openai = null;
if (process.env.OPENAI_API_KEY) {
  const OpenAI = require('openai');
  openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY
  });
}

// Content moderation check
const checkContent = async (content, images = []) => {
  if (!process.env.OPENAI_API_KEY || !openai) {
    // Fallback: basic keyword check
    const blockedWords = ['spam', 'scam']; // Add more as needed
    const hasBlockedWord = blockedWords.some(word => 
      content.toLowerCase().includes(word)
    );
    return { safe: !hasBlockedWord, flagged: hasBlockedWord };
  }

  try {
    const moderation = await openai.moderations.create({ input: content });
    const result = moderation.results[0];
    
    return {
      safe: !result.flagged,
      flagged: result.flagged,
      categories: result.categories
    };
  } catch (error) {
    console.error('Moderation error:', error);
    return { safe: true, flagged: false }; // Fail open
  }
};

// Extract hashtags and mentions from content
const extractHashtags = (content) => {
  const hashtags = content.match(/#\w+/g) || [];
  return hashtags.map(tag => tag.substring(1));
};

const extractMentions = (content) => {
  const mentions = content.match(/@[\w-]+/g) || [];
  return mentions.map(mention => mention.substring(1));
};

// @route   GET /api/posts
// @desc    Get all posts (feed)
// @access  Private
router.get('/', authenticate, async (req, res) => {
  try {
    const { page = 1, limit = 20, category } = req.query;
    const offset = (page - 1) * limit;

    let query = `
      SELECT p.id, p.user_id, p.content, p.images, p.category, p.hashtags, p.mentions,
             p.likes_count, p.comments_count, p.shares_count, p.created_at, p.updated_at,
             u.country, u.home_province,
             pr.name as profession_name,
             CASE WHEN l.id IS NOT NULL THEN TRUE ELSE FALSE END as is_liked
      FROM posts p
      LEFT JOIN users u ON p.user_id = u.id
      LEFT JOIN professions pr ON u.profession_id = pr.id
      LEFT JOIN likes l ON p.id = l.post_id AND l.user_id = $1
      WHERE p.is_flagged = FALSE
    `;
    const params = [req.user.id];
    let paramCount = 2;

    if (category) {
      query += ` AND p.category = $${paramCount++}`;
      params.push(category);
    }

    query += ` ORDER BY p.created_at DESC LIMIT $${paramCount++} OFFSET $${paramCount++}`;
    params.push(limit, offset);

    const result = await pool.query(query, params);

    res.json({
      posts: result.rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: result.rows.length
      }
    });
  } catch (error) {
    console.error('Get posts error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   POST /api/posts
// @desc    Create a new post
// @access  Private (verified users only)
router.post('/', authenticate, requireVerification, [
  body('content').trim().isLength({ min: 1, max: 5000 }).withMessage('Content is required (max 5000 chars)'),
  body('category').optional().isIn(['general', 'success', 'help', 'advice', 'news', 'celebration', 'opportunity', 'question', 'warning']),
  body('images').optional().isArray()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { content, category = 'general', images = [] } = req.body;

    // Content moderation
    const moderationResult = await checkContent(content, images);
    if (!moderationResult.safe) {
      // Add to moderation queue
      await pool.query(
        'INSERT INTO moderation_queue (content_type, content_id, reason, reported_by) VALUES ($1, $2, $3, $4)',
        ['post', null, 'Automated moderation flagged content', req.user.id]
      );
      return res.status(400).json({ 
        error: 'Content violates community guidelines',
        flagged: true
      });
    }

    // Extract hashtags and mentions
    const hashtags = extractHashtags(content);
    const mentions = extractMentions(content);

    // Create post
    const result = await pool.query(
      `INSERT INTO posts (user_id, content, images, category, hashtags, mentions)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, user_id, content, images, category, hashtags, mentions,
                 likes_count, comments_count, shares_count, created_at`,
      [req.user.id, content, images, category, hashtags, mentions]
    );

    res.status(201).json({ post: result.rows[0] });
  } catch (error) {
    console.error('Create post error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   GET /api/posts/:id
// @desc    Get single post
// @access  Private
router.get('/:id', authenticate, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT p.id, p.user_id, p.content, p.images, p.category, p.hashtags, p.mentions,
              p.likes_count, p.comments_count, p.shares_count, p.created_at, p.updated_at,
              u.country, u.home_province,
              pr.name as profession_name,
              CASE WHEN l.id IS NOT NULL THEN TRUE ELSE FALSE END as is_liked
       FROM posts p
       LEFT JOIN users u ON p.user_id = u.id
       LEFT JOIN professions pr ON u.profession_id = pr.id
       LEFT JOIN likes l ON p.id = l.post_id AND l.user_id = $1
       WHERE p.id = $2 AND p.is_flagged = FALSE`,
      [req.user.id, req.params.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Post not found' });
    }

    res.json({ post: result.rows[0] });
  } catch (error) {
    console.error('Get post error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   POST /api/posts/:id/like
// @desc    Like/unlike a post
// @access  Private
router.post('/:id/like', authenticate, async (req, res) => {
  try {
    const { id } = req.params;

    // Check if already liked
    const existing = await pool.query(
      'SELECT id FROM likes WHERE post_id = $1 AND user_id = $2',
      [id, req.user.id]
    );

    if (existing.rows.length > 0) {
      // Unlike
      await pool.query('DELETE FROM likes WHERE post_id = $1 AND user_id = $2', [id, req.user.id]);
      await pool.query('UPDATE posts SET likes_count = likes_count - 1 WHERE id = $1', [id]);
      res.json({ liked: false });
    } else {
      // Like
      await pool.query('INSERT INTO likes (post_id, user_id) VALUES ($1, $2)', [id, req.user.id]);
      await pool.query('UPDATE posts SET likes_count = likes_count + 1 WHERE id = $1', [id]);
      res.json({ liked: true });
    }
  } catch (error) {
    console.error('Like post error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   POST /api/posts/:id/comments
// @desc    Add comment to post
// @access  Private (verified users only)
router.post('/:id/comments', authenticate, requireVerification, [
  body('content').trim().isLength({ min: 1, max: 1000 }).withMessage('Comment is required (max 1000 chars)'),
  body('parent_comment_id').optional().isUUID()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { id } = req.params;
    const { content, parent_comment_id } = req.body;

    // Content moderation
    const moderationResult = await checkContent(content);
    if (!moderationResult.safe) {
      return res.status(400).json({ 
        error: 'Content violates community guidelines',
        flagged: true
      });
    }

    const result = await pool.query(
      `INSERT INTO comments (post_id, user_id, content, parent_comment_id)
       VALUES ($1, $2, $3, $4)
       RETURNING id, post_id, user_id, content, parent_comment_id, likes_count, created_at`,
      [id, req.user.id, content, parent_comment_id || null]
    );

    // Update comment count
    await pool.query('UPDATE posts SET comments_count = comments_count + 1 WHERE id = $1', [id]);

    res.status(201).json({ comment: result.rows[0] });
  } catch (error) {
    console.error('Create comment error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   GET /api/posts/:id/comments
// @desc    Get comments for a post
// @access  Private
router.get('/:id/comments', authenticate, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT c.id, c.post_id, c.user_id, c.content, c.parent_comment_id,
              c.likes_count, c.created_at, c.updated_at,
              u.country, u.home_province,
              pr.name as profession_name
       FROM comments c
       LEFT JOIN users u ON c.user_id = u.id
       LEFT JOIN professions pr ON u.profession_id = pr.id
       WHERE c.post_id = $1 AND c.is_flagged = FALSE
       ORDER BY c.created_at ASC`,
      [req.params.id]
    );

    res.json({ comments: result.rows });
  } catch (error) {
    console.error('Get comments error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   POST /api/posts/:id/report
// @desc    Report a post
// @access  Private
router.post('/:id/report', authenticate, [
  body('reason').notEmpty().withMessage('Reason is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { id } = req.params;
    const { reason } = req.body;

    await pool.query(
      'INSERT INTO moderation_queue (content_type, content_id, reason, reported_by) VALUES ($1, $2, $3, $4)',
      ['post', id, reason, req.user.id]
    );

    res.json({ message: 'Post reported successfully' });
  } catch (error) {
    console.error('Report post error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;

