import { describe, expect, it } from 'vitest'
import { validRadiusArea } from './serviceAreaForm.js'

describe('vendor radius coverage form', () => {
  const area = { radiusKm: '15', latitude: '26.9124', longitude: '75.7873' }

  it('accepts a complete radius and valid boundary coordinates', () => {
    expect(validRadiusArea(area)).toBe(true)
    expect(validRadiusArea({ radiusKm: '0.01', latitude: '-90', longitude: '180' })).toBe(true)
  })

  it('requires entered coordinates instead of converting blank fields to zero', () => {
    expect(validRadiusArea({ ...area, latitude: '' })).toBe(false)
    expect(validRadiusArea({ ...area, longitude: '  ' })).toBe(false)
  })

  it('rejects values outside the API radius and coordinate limits', () => {
    expect(validRadiusArea({ ...area, radiusKm: '0' })).toBe(false)
    expect(validRadiusArea({ ...area, radiusKm: '100000' })).toBe(false)
    expect(validRadiusArea({ ...area, radiusKm: '1.234' })).toBe(false)
    expect(validRadiusArea({ ...area, latitude: '91' })).toBe(false)
    expect(validRadiusArea({ ...area, longitude: '-181' })).toBe(false)
  })
})
