import test from 'node:test'
import assert from 'node:assert/strict'
import { Kitchen } from '../../server/domain/kitchen.js'

test('confirmation charges each dish once and serving retains the reservation', () => {
  const kitchen = new Kitchen()
  const session = kitchen.open('01')
  const naan = kitchen.dish('butter_naan')
  const dal = kitchen.dish('dal_makhani')
  const version = naan.version
  kitchen.review(session, [
    { type: 'ADD_ITEM', id: naan.id, quantity: 3 },
    { type: 'ADD_ITEM', id: dal.id, quantity: 1 },
  ])
  assert.equal(naan.remainingPortions, 12)
  kitchen.submitConfirmedOrder(session)
  kitchen.submitConfirmedOrder(session)
  assert.throws(
    () => kitchen.edit(naan.id, { version, remainingPortions: 12 }),
    /Refresh inventory/,
  )
  for (const status of ['Accepted', 'Preparing', 'Ready', 'Served']) {
    kitchen.progress(session.receipt.id, status)
    assert.equal(naan.remainingPortions, 9)
    assert.equal(dal.remainingPortions, 11)
  }
  assert.throws(() => kitchen.progress(session.receipt.id, 'Rejected'))
  assert.equal(naan.remainingPortions, 9)
})

test('rejecting a sold-out ticket restores only its own portions once', () => {
  const kitchen = new Kitchen()
  const dish = kitchen.dish('butter_naan')
  for (const table of ['01', '02']) {
    const session = kitchen.open(table)
    kitchen.review(session, [{ type: 'ADD_ITEM', id: dish.id, quantity: 6 }])
    kitchen.submitConfirmedOrder(session)
  }
  assert.equal(kitchen.checkDishAvailability(dish.id), false)
  const ticket = kitchen.latest('01')
  kitchen.progress(ticket.id, 'Rejected')
  assert.throws(() => kitchen.progress(ticket.id, 'Rejected'))
  assert.equal(dish.remainingPortions, 6)
  assert.equal(kitchen.checkDishAvailability(dish.id), true)
})
