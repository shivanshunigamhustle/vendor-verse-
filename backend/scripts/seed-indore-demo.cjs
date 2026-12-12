// Isolated, fictional Indore search fixtures. Do not run against production.
// Usage: node --env-file=.env scripts/seed-indore-demo.cjs
const { createHash } = require('node:crypto')
const { createPgClient } = require('./pg-client.cjs')

function id(value) {
  const bytes = createHash('sha1').update(`vendorverse-indore-demo:${value}`).digest().subarray(0, 16)
  bytes[6] = (bytes[6] & 15) | 0x50
  bytes[8] = (bytes[8] & 63) | 0x80
  const h = bytes.toString('hex')
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`
}

const entries = [
  { key: 'hardware', industry: '6b2521cd-7457-5dec-adc4-6d2589711044', category: 'Hardware and building materials', vendor: 'Demo - Indore Hardware Supply', role: 'SUPPLIER', title: 'Hardware and building supplies', type: 'product', about: 'A sample supplier offering everyday hardware and building materials for home repairs and small projects in Indore. Demo profile.', description: 'Explore a sample range of fasteners, fittings and other building essentials. Ask for availability and a quotation. Demo listing.' },
  { key: 'plumbing', industry: '16af86dd-926e-5ad0-a610-8645a78fd165', category: 'Plumbing', vendor: 'Demo - Indore Plumbing Services', role: 'SERVICE_PROVIDER', title: 'Plumbing repairs and installations', type: 'service', about: 'A sample plumbing service for household repairs and installations in Indore. Demo profile.', description: 'Enquire about leaking taps, pipe repairs and fixture installation. Share the details of the job for a quotation. Demo listing.' },
  { key: 'catering', industry: '45bfd247-b012-58dc-a970-ac651c9c8272', category: 'Event catering', vendor: 'Demo - Indore Event Catering', role: 'SERVICE_PROVIDER', title: 'Catering for gatherings and events', type: 'service', about: 'A sample catering service for family gatherings and small events in Indore. Demo profile.', description: 'Discuss your guest count, menu preferences and event date to request a catering quotation. Demo listing.' },
  { key: 'accounting', industry: '8245c0a0-6cfb-5011-b5a0-5b22e6e8ec30', category: 'Accounting and tax', vendor: 'Demo - Indore Accounting Services', role: 'SERVICE_PROVIDER', title: 'Bookkeeping and tax assistance', type: 'service', about: 'A sample accounting service for individuals and small businesses in Indore. Demo profile.', description: 'Enquire about bookkeeping, tax preparation and the records needed for your requirements. Demo listing.' },
]

async function main() {
  if (process.env.NODE_ENV === 'production') throw new Error('Demo data must not be added to production')
  const client = createPgClient()
  await client.connect()
  try {
    await client.query('BEGIN')
    const geo = await client.query(`SELECT c.id AS country_id, r.id AS region_id FROM countries c JOIN regions r ON r.country_id = c.id WHERE c.iso_code = 'IN' AND r.name = 'Madhya Pradesh'`)
    if (!geo.rows.length) throw new Error('India and Madhya Pradesh reference data are required')
    const { country_id: country, region_id: region } = geo.rows[0]
    await client.query(`INSERT INTO cities (id, country_id, region_id, name, time_zone)
      SELECT $1, $2, $3, 'Indore', 'Asia/Kolkata' WHERE NOT EXISTS
      (SELECT 1 FROM cities WHERE country_id = $2 AND region_id = $3 AND name = 'Indore')`, [id('city'), country, region])
    const city = (await client.query(`SELECT id FROM cities WHERE country_id = $1 AND region_id = $2 AND name = 'Indore'`, [country, region])).rows[0].id
    const reviewer = id('reviewer')
    await client.query(`INSERT INTO users (id, account_status, current_mode) VALUES ($1, 'active', 'customer') ON CONFLICT (id) DO NOTHING`, [reviewer])
    for (const e of entries) {
      const owner = id(`owner:${e.key}`), vendor = id(`vendor:${e.key}`), category = id(`category:${e.key}`)
      await client.query(`INSERT INTO users (id, account_status, current_mode) VALUES ($1, 'active', 'vendor') ON CONFLICT (id) DO NOTHING`, [owner])
      await client.query(`INSERT INTO categories (id, industry_id, current_version, lifecycle, sort_order, always_show) VALUES ($1, $2, 1, 'ACTIVE', 900, true) ON CONFLICT (id) DO NOTHING`, [category, e.industry])
      await client.query(`INSERT INTO category_config_versions (id, category_id, version_number, name, configuration, created_by_user_id) VALUES ($1, $2, 1, $3, $4::jsonb, $5) ON CONFLICT (category_id, version_number) DO NOTHING`, [id(`config:${e.key}`), category, e.category, JSON.stringify({ marketRules: [{ countryCode: 'IN', enabled: true }], attributeSchema: { required: [] } }), reviewer])
      await client.query(`INSERT INTO vendors (id, owner_user_id, business_type, legal_name, registration_country) VALUES ($1, $2, $3, $4, 'IN') ON CONFLICT (id) DO NOTHING`, [vendor, owner, e.role, e.vendor])
      await client.query(`INSERT INTO vendor_profiles (vendor_id, trading_name, description) VALUES ($1, $2, $3) ON CONFLICT (vendor_id) DO UPDATE SET trading_name = EXCLUDED.trading_name, description = EXCLUDED.description`, [vendor, e.vendor, e.about])
      await client.query(`INSERT INTO vendor_roles (vendor_id, role_code, status, reviewer_user_id, reason, decided_at) VALUES ($1, $2, 'verified', $3, 'Fictional demo data for testing', CURRENT_TIMESTAMP) ON CONFLICT (vendor_id, role_code) DO NOTHING`, [vendor, e.role, reviewer])
      await client.query(`INSERT INTO vendor_categories (vendor_id, category_id, config_version_number) VALUES ($1, $2, 1) ON CONFLICT DO NOTHING`, [vendor, category])
      await client.query(`INSERT INTO service_areas (id, vendor_id, coverage_type, country_id, region_id, city_id) VALUES ($1, $2, 'city', $3, $4, $5) ON CONFLICT (id) DO NOTHING`, [id(`area:${e.key}`), vendor, country, region, city])
      await client.query(`INSERT INTO listings (id, vendor_id, category_id, config_version_number, listing_type, title, description, content_state, price_on_request, time_zone) VALUES ($1, $2, $3, 1, $4, $5, $6, 'approved', true, $7) ON CONFLICT (id) DO UPDATE SET title = EXCLUDED.title, description = EXCLUDED.description`, [id(`listing:${e.key}`), vendor, category, e.type, e.title, e.description, e.type === 'service' ? 'Asia/Kolkata' : null])
    }
    await client.query('COMMIT')
    console.log(`Added ${entries.length} fictional Indore vendors and listings. City ID: ${city}`)
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {})
    throw error
  } finally { await client.end() }
}
main().catch((error) => { console.error(error.message); process.exitCode = 1 })
