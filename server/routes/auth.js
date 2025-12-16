const express = require('express');
const router = express.Router();
const pool = require('../config/database');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const { authenticate } = require('../middleware/auth');

// Generate JWT token
const generateToken = (userId) => {
  return jwt.sign({ userId }, process.env.JWT_SECRET || 'your-secret-key-change-in-production', {
    expiresIn: '30d'
  });
};

// Send verification code (simplified - in production use Twilio/SendGrid)
const sendVerificationCode = async (email, phone, code) => {
  // TODO: Implement actual email/SMS sending
  console.log(`Verification code for ${email || phone}: ${code}`);
  return true;
};

// @route   POST /api/auth/signup
// @desc    Register a new user
// @access  Public
router.post('/signup', [
  body('email').optional().isEmail().withMessage('Invalid email'),
  body('phone').optional().isMobilePhone().withMessage('Invalid phone number'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('profession_id').isUUID().withMessage('Valid profession required'),
  body('country').notEmpty().withMessage('Country is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { email, phone, password, profession_id, country, home_province } = req.body;

    if (!email && !phone) {
      return res.status(400).json({ error: 'Email or phone number is required' });
    }

    // Check if user already exists
    const existingUser = await pool.query(
      'SELECT id FROM users WHERE email = $1 OR phone = $2',
      [email, phone]
    );

    if (existingUser.rows.length > 0) {
      return res.status(400).json({ error: 'User already exists' });
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 10);

    // Generate verification code
    const verificationCode = Math.floor(100000 + Math.random() * 900000).toString();

    // Create user
    const result = await pool.query(
      `INSERT INTO users (email, phone, password_hash, profession_id, country, home_province, verification_code)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, email, phone, verified, profession_id, country, created_at`,
      [email, phone, passwordHash, profession_id, country, home_province, verificationCode]
    );

    const user = result.rows[0];

    // Send verification code
    await sendVerificationCode(email, phone, verificationCode);

    // Generate token
    const token = generateToken(user.id);

    res.status(201).json({
      message: 'User registered successfully. Please verify your account.',
      token,
      user: {
        id: user.id,
        email: user.email,
        phone: user.phone,
        verified: user.verified,
        profession_id: user.profession_id,
        country: user.country
      }
    });
  } catch (error) {
    console.error('Signup error:', error);
    res.status(500).json({ error: 'Server error during signup' });
  }
});

// @route   POST /api/auth/login
// @desc    Login user
// @access  Public
router.post('/login', [
  body('email').optional().isEmail(),
  body('phone').optional().isMobilePhone(),
  body('password').notEmpty().withMessage('Password is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { email, phone, password } = req.body;

    if (!email && !phone) {
      return res.status(400).json({ error: 'Email or phone number is required' });
    }

    // Find user
    const result = await pool.query(
      'SELECT id, email, phone, password_hash, verified, profession_id, country, is_admin FROM users WHERE email = $1 OR phone = $2',
      [email, phone]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const user = result.rows[0];

    // Check password
    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Generate token
    const token = generateToken(user.id);

    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        phone: user.phone,
        verified: user.verified,
        profession_id: user.profession_id,
        country: user.country,
        is_admin: user.is_admin
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Server error during login' });
  }
});

// @route   POST /api/auth/verify
// @desc    Verify user account with code
// @access  Public
router.post('/verify', [
  body('email').optional().isEmail(),
  body('phone').optional().isMobilePhone(),
  body('code').isLength({ min: 6, max: 6 }).withMessage('Verification code must be 6 digits')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { email, phone, code } = req.body;

    // Find user and verify code
    const result = await pool.query(
      'SELECT id, verification_code FROM users WHERE email = $1 OR phone = $2',
      [email, phone]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    const user = result.rows[0];

    if (user.verification_code !== code) {
      return res.status(400).json({ error: 'Invalid verification code' });
    }

    // Mark as verified
    await pool.query(
      'UPDATE users SET verified = TRUE, verification_code = NULL WHERE id = $1',
      [user.id]
    );

    res.json({ message: 'Account verified successfully' });
  } catch (error) {
    console.error('Verification error:', error);
    res.status(500).json({ error: 'Server error during verification' });
  }
});

// @route   GET /api/auth/me
// @desc    Get current user
// @access  Private
router.get('/me', authenticate, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT u.id, u.email, u.phone, u.verified, u.profession_id, u.country, u.home_province,
              u.years_abroad, u.skills, u.languages, u.profile_visibility, u.created_at,
              p.name as profession_name
       FROM users u
       LEFT JOIN professions p ON u.profession_id = p.id
       WHERE u.id = $1`,
      [req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({ user: result.rows[0] });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;





