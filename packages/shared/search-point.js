const decimal = value => {
  const text = String(value ?? '').trim()
  return /^-?\d+(?:\.\d+)?$/.test(text) ? Number(text) : NaN
}

export function parseSearchPoint(latitude, longitude) {
  const lat = decimal(latitude), lon = decimal(longitude)
  if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lon) || lon < -180 || lon > 180) return null
  return { latitude:lat, longitude:lon }
}

export function appendSearchPoint(params, point) {
  if (point && parseSearchPoint(point.latitude, point.longitude)) {
    params.set('latitude', String(point.latitude))
    params.set('longitude', String(point.longitude))
  }
  return params
}

export function pointForLocation(savedPoint, locationKey) {
  return savedPoint && savedPoint.locationKey === locationKey ? savedPoint.point : null
}
