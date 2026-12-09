import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parsePaymentAmount } from '../../packages/shared/payment-amount.js'

test('converts ordinary amounts into exact minor units', () => {
  for (const [input, expected] of [['0', 0], ['1', 100], [' 12.3 ', 1230], ['0.29', 29], ['90071992547409.91', Number.MAX_SAFE_INTEGER]]) {
    assert.equal(parsePaymentAmount(input), expected)
  }
})

test('rejects invalid, negative, over-precision and unsafe amounts', () => {
  for (const input of ['', '-1', '1.234', '1.', '.5', '1e2', 'abc', '90071992547409.92']) {
    assert.equal(parsePaymentAmount(input), null, input)
  }
})
