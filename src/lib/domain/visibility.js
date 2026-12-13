/**
 * Modular per branch and role (brief §6): a module is shown only if the branch has it on AND the role allows it.
 * Hidden modules simply aren't rendered (nav, tabs, links); their pages and open orders keep working,
 * so no flow breaks. Pure function (unit-tested).
 *
 * branch.modules: { [moduleKey]: boolean }  — missing key = on.
 * role.modules: '*' | string[]               — allowed module keys.
 */
export const ALWAYS_ON = ['dashboard', 'notifications', 'help']

export const MODULE_KEYS = [
  'dashboard', 'assistant', 'marketplace', 'rfq', 'compare', 'purchase-orders', 'receiving',
  'listings', 'sales-orders', 'stock', 'invoices', 'reports', 'providers', 'notifications', 'settings', 'help',
]

export function isModuleVisible(module, { branch, role } = {}) {
  if (ALWAYS_ON.includes(module)) return true
  if (branch?.modules && branch.modules[module] === false) return false
  if (role && role.modules !== '*' && Array.isArray(role.modules) && !role.modules.includes(module)) return false
  return true
}

export function hiddenModulesFor(ctx) {
  return MODULE_KEYS.filter((m) => !isModuleVisible(m, ctx))
}
