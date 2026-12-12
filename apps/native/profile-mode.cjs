function profileMode(context) {
  if (!context || !Array.isArray(context.availableModes)) return null
  if (context.currentMode === 'CUSTOMER' && context.availableModes.includes('CUSTOMER')) return 'CUSTOMER'
  if (context.currentMode === 'VENDOR' && context.availableModes.includes('VENDOR')) return 'VENDOR'
  return null
}
function isSalesAgent(roles) {
  return Array.isArray(roles) && roles.includes('SALES_AGENT')
}
module.exports = { profileMode, isSalesAgent }
