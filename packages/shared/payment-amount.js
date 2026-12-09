// The existing payment form expresses amounts in hundredths of a currency unit.
export function parsePaymentAmount(value) {
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(String(value ?? '').trim())
  if (!match) return null
  const minor = BigInt(match[1]) * 100n + BigInt((match[2] || '').padEnd(2, '0') || '0')
  return minor <= BigInt(Number.MAX_SAFE_INTEGER) ? Number(minor) : null
}
