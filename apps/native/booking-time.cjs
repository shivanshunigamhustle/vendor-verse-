function parseLocalTime(value) {
  const m = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})$/.exec(value.trim())
  if (!m) return null
  const [, y, mo, d, h, mi] = m.map(Number)
  const result = new Date(y, mo - 1, d, h, mi)
  return result.getFullYear() === y && result.getMonth() === mo - 1 && result.getDate() === d && result.getHours() === h && result.getMinutes() === mi ? result : null
}
module.exports = { parseLocalTime }
