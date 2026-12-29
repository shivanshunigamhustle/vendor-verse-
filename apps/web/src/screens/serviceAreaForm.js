const finiteCoordinate = (value, minimum, maximum) => {
  if (String(value ?? '').trim() === '') return false
  const number = Number(value)
  return Number.isFinite(number) && number >= minimum && number <= maximum
}

export function validRadiusArea({ radiusKm, latitude, longitude }) {
  const radiusText = String(radiusKm ?? '').trim()
  if (!/^\d+(?:\.\d{1,2})?$/.test(radiusText)) return false
  const radius = Number(radiusText)
  return radius >= 0.01 && radius <= 99999
    && finiteCoordinate(latitude, -90, 90)
    && finiteCoordinate(longitude, -180, 180)
}
