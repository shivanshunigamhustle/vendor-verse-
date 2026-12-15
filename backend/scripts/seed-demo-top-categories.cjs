// Local demo taxonomy only. Requires the demo seed; never run against production.
const { createHash } = require('node:crypto')
const { createPgClient } = require('./pg-client.cjs')
const categories = require('./demo-top-categories.json')
const groups = {home:'16af86dd-926e-5ad0-a610-8645a78fd165',construction:'cffd1073-f6d3-5a68-bd3c-096bb5f9de93',events:'45bfd247-b012-58dc-a970-ac651c9c8272',professional:'8245c0a0-6cfb-5011-b5a0-5b22e6e8ec30',it:'f2ad290a-2cdf-5ac0-b13c-f298a2bd7200',wholesale:'6b2521cd-7457-5dec-adc4-6d2589711044',logistics:'555f64e6-55df-5e53-ab89-565d043d21e6',auto:'059adda2-eff0-52f6-bc38-048a619f14bb',health:'89e7f540-a554-52d6-a38c-cc1d3e04fe66',agri:'1d93cf7d-1905-5492-bc66-66371e66c7db'}
function id(value) { const b=createHash('sha1').update(`vendorverse-demo-top-category:${value}`).digest().subarray(0,16); b[6]=(b[6]&15)|80; b[8]=(b[8]&63)|128; const h=b.toString('hex'); return `${h.slice(0,8)}-${h.slice(8,12)}-${h.slice(12,16)}-${h.slice(16,20)}-${h.slice(20)}` }
async function main() {
  const url = new URL(process.env.DATABASE_URL || '')
  if (process.env.NODE_ENV === 'production' || !['localhost','127.0.0.1','[::1]'].includes(url.hostname)) throw new Error('This demo seed only runs against a local non-production database')
  const client=createPgClient(); await client.connect()
  try {
    await client.query('BEGIN')
    const reviewer=await client.query("SELECT user_id FROM user_identifiers WHERE channel='phone' AND normalized_value=$1",['+919000000001'])
    if (!reviewer.rowCount) throw new Error('Run the local demo seed first')
    for (const [index, category] of categories.entries()) {
      const cid=id(category.key)
      await client.query("INSERT INTO categories (id,industry_id,current_version,lifecycle,sort_order,always_show) VALUES ($1,$2,1,'ACTIVE',$3,true) ON CONFLICT (id) DO NOTHING",[cid,groups[category.group],1000+index])
      await client.query("INSERT INTO category_config_versions (id,category_id,version_number,name,configuration,created_by_user_id) VALUES ($1,$2,1,$3,$4::jsonb,$5) ON CONFLICT (category_id,version_number) DO NOTHING",[id(`version:${category.key}`),cid,category.name,JSON.stringify({marketRules:[{countryCode:'IN',enabled:true}],attributeSchema:{required:[]}}),reviewer.rows[0].user_id])
    }
    await client.query('COMMIT'); console.log(`Added ${categories.length} local demo categories`)
  } catch(e) { await client.query('ROLLBACK'); throw e } finally { await client.end() }
}
main().catch(e=>{console.error(e.message);process.exitCode=1})
