const pool = require('../config/database');

async function seedGuides() {
  try {
    console.log('Seeding survival guides...');

    // Get country IDs
    const countries = await pool.query('SELECT id, name FROM countries');
    const countryMap = {};
    countries.rows.forEach(c => {
      countryMap[c.name] = c.id;
    });

    const guides = [
      {
        country: 'South Africa',
        category: 'Banking',
        title: 'Opening a Bank Account',
        content: `To open a bank account in South Africa, you'll need:
- Valid passport
- Proof of residence (utility bill or lease agreement)
- Proof of income or employment
- Valid work permit or visa

Major banks that accept foreign nationals:
- Standard Bank
- FNB (First National Bank)
- ABSA
- Nedbank

Most banks require a minimum deposit to open an account.`
      },
      {
        country: 'South Africa',
        category: 'Healthcare',
        title: 'Healthcare System Overview',
        content: `South Africa has both public and private healthcare systems.

Public Healthcare:
- Available to all residents
- Lower cost but longer wait times
- Requires registration at local clinic

Private Healthcare:
- Medical aid schemes available
- Better facilities and shorter wait times
- More expensive

Emergency Number: 10177 (ambulance) or 10111 (police)`
      },
      {
        country: 'United Kingdom',
        category: 'Banking',
        title: 'Opening a Bank Account',
        content: `To open a UK bank account, you typically need:
- Valid passport
- Proof of UK address (utility bill, council tax, bank statement)
- Proof of employment or income
- Valid visa or residence permit

Major banks:
- Barclays
- HSBC
- Lloyds
- NatWest
- Santander

Some banks offer accounts specifically for newcomers.`
      },
      {
        country: 'United Kingdom',
        category: 'Healthcare',
        title: 'NHS Registration',
        content: `The National Health Service (NHS) provides free healthcare to UK residents.

To register:
1. Find a local GP (General Practitioner) practice
2. Complete registration form
3. Provide proof of address and ID
4. You'll receive an NHS number

Emergency Number: 999

For non-emergencies: 111`
      },
      {
        country: 'United States',
        category: 'Banking',
        title: 'Opening a Bank Account',
        content: `To open a US bank account, you'll need:
- Valid passport
- Social Security Number (SSN) or ITIN
- Proof of address
- Valid visa

Major banks:
- Bank of America
- Chase
- Wells Fargo
- Citibank

Some banks accept ITIN (Individual Taxpayer Identification Number) if you don't have an SSN yet.`
      },
      {
        country: 'United States',
        category: 'Healthcare',
        title: 'Healthcare System',
        content: `The US healthcare system is primarily private.

Health Insurance:
- Employer-sponsored insurance (most common)
- Marketplace plans (Healthcare.gov)
- Medicaid (for low-income residents)
- Medicare (for seniors)

Emergency Number: 911

Healthcare can be expensive without insurance.`
      },
      {
        country: 'Canada',
        category: 'Banking',
        title: 'Opening a Bank Account',
        content: `To open a Canadian bank account, you need:
- Valid passport
- Proof of address
- Social Insurance Number (SIN)
- Valid work permit or PR card

Major banks:
- RBC (Royal Bank of Canada)
- TD Canada Trust
- Scotiabank
- BMO (Bank of Montreal)
- CIBC

Emergency Number: 911`
      },
      {
        country: 'Canada',
        category: 'Healthcare',
        title: 'Provincial Health Insurance',
        content: `Canada has a public healthcare system administered by provinces.

To get coverage:
1. Apply for provincial health insurance card
2. Processing time varies by province (usually 3 months)
3. Coverage starts after waiting period

Each province has its own health insurance plan:
- Ontario: OHIP
- British Columbia: MSP
- Alberta: AHCIP
- etc.

Emergency Number: 911`
      },
    ];

    for (const guide of guides) {
      const countryId = countryMap[guide.country];
      if (!countryId) {
        console.log(`Country ${guide.country} not found, skipping...`);
        continue;
      }

      // Check if guide exists
      const existing = await pool.query(
        'SELECT id FROM survival_guides WHERE country_id = $1 AND category = $2 AND title = $3',
        [countryId, guide.category, guide.title]
      );

      if (existing.rows.length === 0) {
        await pool.query(
          `INSERT INTO survival_guides (country_id, category, title, content, created_by, updated_by)
           VALUES ($1, $2, $3, $4, NULL, NULL)`,
          [countryId, guide.category, guide.title, guide.content]
        );
        console.log(`Added guide: ${guide.country} - ${guide.category} - ${guide.title}`);
      }
    }

    console.log('Survival guides seeded successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Error seeding guides:', error);
    process.exit(1);
  }
}

seedGuides();





