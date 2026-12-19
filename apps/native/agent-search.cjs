function matchesAgentSearch(item, query, followUps = false) {
  const terms = String(query || '').trim().toLowerCase().split(/\s+/).filter(Boolean)
  const fields = [item.prospectName, item.businessName, item.status]
  if (followUps) fields.push(item.activityType, item.notes)
  const text = fields.filter(Boolean).join(' ').replace(/_/g, ' ').toLowerCase()
  return terms.every(term => text.includes(term))
}
module.exports = { matchesAgentSearch }
