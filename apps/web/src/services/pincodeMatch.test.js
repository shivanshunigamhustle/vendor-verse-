import { describe, expect, it } from 'vitest'
import { matchesPincode } from './pincodeMatch.js'

describe('location matching', () => {
  it('includes the selected pincode and other pincodes in the same city', () => {
    expect(matchesPincode({ pins: ['482002'] }, '482002', 'Jabalpur')).toBe(true)
    expect(matchesPincode({ city: 'Jabalpur', postalCode: '482003' }, '482002', 'Jabalpur')).toBe(true)
    expect(matchesPincode({ city: 'Bhopal', postalCode: '462001' }, '482002', 'Jabalpur')).toBe(false)
    expect(matchesPincode({ city: 'Bhopal' }, '482002', '')).toBe(false)
    expect(matchesPincode(null, '482002', 'Jabalpur')).toBe(false)
  })
  it('keeps unrestricted browsing when no pincode is selected', () => {
    expect(matchesPincode({}, '', '')).toBe(true)
    expect(matchesPincode({ city: 'Indore' }, '', 'Jabalpur')).toBe(false)
    expect(matchesPincode({ city: 'Jabalpur' }, '', 'Jabalpur')).toBe(true)
  })
})
