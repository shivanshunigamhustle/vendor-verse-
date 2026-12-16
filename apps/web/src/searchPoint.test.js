import { describe, expect, it } from 'vitest'
import { appendSearchPoint, parseSearchPoint, pointForLocation } from '../../../packages/shared/search-point.js'

describe('exact search location', () => {
  it('accepts a complete coordinate pair, including zero, and rejects invalid input', () => {
    expect(parseSearchPoint('0', '-180')).toEqual({ latitude:0, longitude:-180 })
    for (const pair of [['', '0'], ['91', '0'], ['0', '181'], ['1e2', '0'], ['NaN', '0']]) expect(parseSearchPoint(...pair)).toBeNull()
  })
  it('includes the same point on any search page and omits incomplete points', () => {
    const first = appendSearchPoint(new URLSearchParams({ countryCode:'IN' }), { latitude:0, longitude:75.8 })
    const next = appendSearchPoint(new URLSearchParams({ countryCode:'IN', cursor:'next' }), { latitude:0, longitude:75.8 })
    expect(first.get('latitude')).toBe('0')
    expect(next.get('longitude')).toBe(first.get('longitude'))
    expect(appendSearchPoint(new URLSearchParams(), { latitude:0 }).has('latitude')).toBe(false)
  })
  it('does not reuse a point after the selected place changes', () => {
    const saved = { locationKey:'IN:Jaipur', point:{ latitude:26.9, longitude:75.8 } }
    expect(pointForLocation(saved, 'IN:Jaipur')).toEqual(saved.point)
    expect(pointForLocation(saved, 'IN:Ajmer')).toBeNull()
  })
})
