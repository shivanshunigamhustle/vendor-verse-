const { test } = require('node:test')
const assert = require('node:assert/strict')
const { radiusCoverage, areaLabel } = require('../../apps/native/service-area.cjs')

test('radius coverage submits numeric coordinates and accepts valid boundaries', () => {
  assert.deepEqual(radiusCoverage(' 12.50 ', '-90', '180'), { body:{ coverageType:'radius', radiusKm:12.5, latitude:-90, longitude:180 } })
  assert.equal(radiusCoverage('0.01', '0', '0').body.radiusKm, 0.01)
})
test('radius coverage rejects empty, malformed, out of range and over-precise inputs', () => {
  for (const radius of ['', '0', '100000', '1.234', '1e2', '-1']) assert.ok(radiusCoverage(radius, '0', '0').error, radius)
  for (const latitude of ['', '91', '-91', 'NaN']) assert.ok(radiusCoverage('5', latitude, '0').error, latitude)
  for (const longitude of ['', '181', '-181', 'Infinity']) assert.ok(radiusCoverage('5', '0', longitude).error, longitude)
})
test('coverage labels identify radius, remote and postal declarations', () => {
  assert.equal(areaLabel({ coverageType:'radius', radiusKm:5, latitude:26.9, longitude:75.8 }), '5 km around 26.9, 75.8')
  assert.equal(areaLabel({ coverageType:'remote' }), 'Remote')
  assert.equal(areaLabel({ coverageType:'pincode', postalCode:'302001', countryCode:'IN' }), '302001, IN')
})
