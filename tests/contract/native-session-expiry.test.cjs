const { test } = require('node:test')
const assert = require('node:assert/strict')
const { createSessionFetch } = require('../../apps/native/session-expiry.cjs')

test('concurrent authenticated 401 responses expire the current session once', async () => {
  let token = 'old', expired = 0
  const fetch = createSessionFetch(async () => ({ status: 401 }), { api: 'http://api/v1', getToken: () => token, onExpired: () => { expired++; token = null } })
  await Promise.all([fetch('http://api/v1/me', { headers: { Authorization: 'Bearer old' } }), fetch('http://api/v1/agent/leads', { headers: { Authorization: 'Bearer old' } })])
  assert.equal(expired, 1)
})
test('ignores signed-out, auth, unrelated and stale requests', async () => {
  let token = 'current', expired = 0
  const fetch = createSessionFetch(async () => ({ status: 401 }), { api: 'http://api/v1', getToken: () => token, onExpired: () => expired++ })
  await fetch('http://api/v1/auth/otp/verify', { headers: { Authorization: 'Bearer current' } })
  await fetch('http://other/v1/me', { headers: { Authorization: 'Bearer current' } })
  await fetch('http://api/v1/me', { headers: { Authorization: 'Bearer old' } })
  await fetch('http://api/v1/me')
  assert.equal(expired, 0)
})
test('ignores a 401 from an earlier session arriving after sign-in', async () => {
  let token = 'old', expired = 0, finish
  const fetch = createSessionFetch(() => new Promise(resolve => { finish = resolve }), { api: 'http://api/v1', getToken: () => token, onExpired: () => expired++ })
  const pending = fetch('http://api/v1/me', { headers: { Authorization: 'Bearer old' } })
  token = 'new'; finish({ status: 401 }); await pending
  assert.equal(expired, 0)
})
