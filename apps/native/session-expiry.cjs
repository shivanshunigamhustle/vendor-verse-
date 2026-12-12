function authorization(headers) {
  if (!headers) return ''
  if (typeof headers.get === 'function') return headers.get('authorization') || ''
  if (Array.isArray(headers)) return headers.find(([key]) => String(key).toLowerCase() === 'authorization')?.[1] || ''
  const key = Object.keys(headers).find(name => name.toLowerCase() === 'authorization')
  return key ? headers[key] : ''
}
function createSessionFetch(originalFetch, { api, getToken, onExpired }) {
  return async function sessionFetch(input, options) {
    const url = typeof input === 'string' ? input : input?.url || ''
    const token = getToken()
    const auth = authorization(options?.headers || input?.headers)
    const eligible = !!api && !!token && url.startsWith(api + '/') && !url.startsWith(api + '/auth/') && auth === `Bearer ${token}`
    const response = await originalFetch(input, options)
    if (eligible && response.status === 401 && getToken() === token) onExpired(token)
    return response
  }
}
module.exports = { createSessionFetch }
