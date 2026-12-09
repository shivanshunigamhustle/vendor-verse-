// Match an exact pincode or a vendor in the city resolved from it.
export function matchesPincode(record, pincode, city) {
  const wanted = String(pincode || '').replace(/\s+/g, '').toUpperCase()
  if (!wanted && !city) return true
  if (!record) return false
  const values = [record.pincode, record.postalCode, ...(Array.isArray(record.pins) ? record.pins : typeof record.pins === 'string' ? record.pins.split(',') : [])]
  if (wanted && values.some((value) => String(value || '').replace(/\s+/g, '').toUpperCase() === wanted)) return true
  const normalizedCity = String(city || '').trim().toLowerCase()
  return Boolean(normalizedCity && String(record.city || '').trim().toLowerCase() === normalizedCity)
}
