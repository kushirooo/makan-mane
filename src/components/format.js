const PRICE_LABELS = {
  1: '$ • < RM10',
  2: '$$ • RM10 - RM20',
  3: '$$$ • RM20 - RM30',
  4: '$$$$ • > RM30',
}

/** Full price text for the detail screen. */
export function priceLabel(level) {
  return PRICE_LABELS[level] ?? ''
}

/** Only the dollar signs, for card metadata. */
export function priceSigns(level) {
  return PRICE_LABELS[level] ? '$'.repeat(level) : ''
}

/** Halal status followed by the dietary flags, joined with a dot. */
export function dietaryText(restaurant = {}) {
  const parts = []
  if (restaurant.halal_status === 'halal') parts.push('Halal')
  else if (restaurant.halal_status === 'non_halal') parts.push('Non-Halal')
  if (restaurant.is_vegetarian) parts.push('Vegetarian')
  if (restaurant.is_vegan) parts.push('Vegan')
  return parts.join(' • ')
}
