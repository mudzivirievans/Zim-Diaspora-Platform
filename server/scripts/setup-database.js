const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const pool = require('../config/database');
const fs = require('fs');

async function setupDatabase() {
  try {
    console.log('Setting up database schema...');

    // Read and execute schema file
    const schemaPath = path.join(__dirname, '../schema.sql');
    const schema = fs.readFileSync(schemaPath, 'utf8');
    
    await pool.query(schema);
    console.log('Database schema created successfully');

    // Seed initial data
    await seedInitialData();
    console.log('Initial data seeded successfully');

    // Seed survival guides
    console.log('Seeding survival guides...');
    require('./seed-guides');

    console.log('Database setup complete!');
    process.exit(0);
  } catch (error) {
    console.error('Error setting up database:', error);
    process.exit(1);
  }
}

async function seedInitialData() {
  // Seed professions
  const professions = [
    'Healthcare (Nurses, Doctors, Caregivers)',
    'Education (Teachers, Lecturers, Tutors)',
    'Engineering & Technical',
    'IT & Technology',
    'Trucking & Logistics',
    'Hospitality & Catering',
    'Security & Law Enforcement'
  ];

  for (const name of professions) {
    await pool.query(
      'INSERT INTO professions (name) VALUES ($1) ON CONFLICT (name) DO NOTHING',
      [name]
    );
  }

  // Seed countries for survival guides
  const countries = [
    'South Africa',
    'United Kingdom',
    'United States',
    'Canada',
    'Australia',
    'Botswana',
    'Namibia'
  ];

  for (const country of countries) {
    await pool.query(
      'INSERT INTO countries (name) VALUES ($1) ON CONFLICT (name) DO NOTHING',
      [country]
    );
  }

  // Create admin user (password: admin123 - change in production!)
  const bcrypt = require('bcryptjs');
  const hashedPassword = await bcrypt.hash('admin123', 10);
  
  await pool.query(
    `INSERT INTO users (email, password_hash, verified, is_admin, profession_id)
     VALUES ($1, $2, $3, $4, (SELECT id FROM professions LIMIT 1))
     ON CONFLICT (email) DO NOTHING`,
    ['admin@zimbabweandiaspora.com', hashedPassword, true, true]
  );
}

setupDatabase();

