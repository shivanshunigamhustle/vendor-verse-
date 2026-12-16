const decimal = value => /^-?\d+(?:\.\d+)?$/.test(value.trim()) ? Number(value) : NaN
function radiusCoverage(radius, latitude, longitude) {
  const km = decimal(radius), lat = decimal(latitude), lon = decimal(longitude)
  if (!/^\d+(?:\.\d{1,2})?$/.test(radius.trim()) || km < 0.01 || km > 99999) return { error:'Enter a radius from 0.01 to 99999 km, with up to two decimal places.' }
  if (!Number.isFinite(lat) || lat < -90 || lat > 90) return { error:'Enter a latitude from -90 to 90.' }
  if (!Number.isFinite(lon) || lon < -180 || lon > 180) return { error:'Enter a longitude from -180 to 180.' }
  return { body:{ coverageType:'radius', radiusKm:km, latitude:lat, longitude:lon } }
}
function areaLabel(area) {
  switch (area.coverageType) {
    case 'radius': return `${area.radiusKm} km around ${area.latitude}, ${area.longitude}`
    case 'remote': return 'Remote'
    case 'pincode': return `${area.postalCode || 'Postal area'}${area.countryCode ? `, ${area.countryCode}` : ''}`
    default: return area.cityName || area.regionName || area.countryCode || area.coverageType
  }
}
module.exports = { radiusCoverage, areaLabel }
