/** Select at most three distinct vendors; selecting an existing vendor removes it. */
export function toggleComparedVendor(selected, id) {
  if (selected.includes(id)) return selected.filter(value => value !== id)
  return selected.length < 3 ? [...selected, id] : selected
}
