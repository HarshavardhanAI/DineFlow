// The kitchen validates the whole draft synchronously before reserving.
// Updating the version prevents a stale staff edit from undoing an order.
function adjustPortions(kitchen, order, direction) {
  for (const { id, quantity } of order.items) {
    const dish = kitchen.dish(id)
    dish.remainingPortions += direction * quantity
    dish.version++
  }
}

// Charge once at confirmation. Preparation and service never deduct again.
export function reservePortions(kitchen, order) {
  adjustPortions(kitchen, order, -1)
}

// Only a valid transition to Rejected can release an existing reservation.
export function releasePortions(kitchen, order) {
  adjustPortions(kitchen, order, 1)
}
