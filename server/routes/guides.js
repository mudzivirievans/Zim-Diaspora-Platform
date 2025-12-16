const express = require('express');
const router = express.Router();
const pool = require('../config/database');
const { authenticate } = require('../middleware/auth');

// @route   GET /api/guides
// @desc    Get survival guides by country
// @access  Private
router.get('/', authenticate, async (req, res) => {
  try {
    const { country } = req.query;

    let query = `
      SELECT sg.id, sg.country_id, sg.category, sg.title, sg.content,
             sg.created_at, sg.updated_at,
             c.name as country_name
      FROM survival_guides sg
      LEFT JOIN countries c ON sg.country_id = c.id
      WHERE 1=1
    `;
    const params = [];

    if (country) {
      query += ` AND c.name = $1`;
      params.push(country);
    }

    query += ` ORDER BY c.name, sg.category, sg.title`;

    const result = await pool.query(query, params);

    // Group by country and category
    const guidesByCountry = {};
    result.rows.forEach(guide => {
      const countryName = guide.country_name || 'General';
      if (!guidesByCountry[countryName]) {
        guidesByCountry[countryName] = {};
      }
      if (!guidesByCountry[countryName][guide.category]) {
        guidesByCountry[countryName][guide.category] = [];
      }
      guidesByCountry[countryName][guide.category].push(guide);
    });

    res.json({ guides: guidesByCountry });
  } catch (error) {
    console.error('Get guides error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   GET /api/guides/countries
// @desc    Get list of countries with guides
// @access  Private
router.get('/countries', authenticate, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT DISTINCT c.id, c.name, COUNT(sg.id) as guide_count
       FROM countries c
       LEFT JOIN survival_guides sg ON c.id = sg.country_id
       GROUP BY c.id, c.name
       ORDER BY c.name`
    );

    res.json({ countries: result.rows });
  } catch (error) {
    console.error('Get countries error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   GET /api/guides/:id
// @desc    Get single guide
// @access  Private
router.get('/:id', authenticate, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT sg.id, sg.country_id, sg.category, sg.title, sg.content,
              sg.created_at, sg.updated_at,
              c.name as country_name
       FROM survival_guides sg
       LEFT JOIN countries c ON sg.country_id = c.id
       WHERE sg.id = $1`,
      [req.params.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Guide not found' });
    }

    res.json({ guide: result.rows[0] });
  } catch (error) {
    console.error('Get guide error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;





