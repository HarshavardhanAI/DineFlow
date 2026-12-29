import { inventoryPanel } from './inventory.js'

const $ = (q) => document.querySelector(q),
  notice = $('#notice'),
  dialog = $('dialog')
let password = '',
  previous = '',
  pending = false
function add(parent, tag, text, click) {
  const el = document.createElement(tag)
  el.textContent = text ?? ''
  parent.append(el)
  if (click) el.onclick = click
  return el
}
async function request(data) {
  const r = await fetch('/api/staff', {
    method: data ? 'POST' : 'GET',
    headers: { Authorization: 'Bearer ' + password, 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  if (!r.ok) throw Error(r.status === 401 ? 'Staff password required.' : (await r.json()).error)
  return data ? null : r.json()
}
async function save(data) {
  try {
    await request(data)
    if (data.kind === 'stock') {
      inventory.reset()
      dialog.close()
    }
    await load()
    notice.textContent = 'Saved.'
  } catch (e) {
    ;(dialog.open ? $('dialog p[role]') : notice).textContent =
      e.message + ' Reload for latest stock.'
  }
}
const inventory = inventoryPanel({ add, save, dialog })
$('#discard').onclick = () => {
  inventory.reset()
  load()
}

// Serialize polls so a slow response cannot overtake a newer snapshot.
async function load() {
  if (pending) return
  pending = true
  try {
    const data = await request()
    $('#desk').hidden = $('#logout').hidden = false
    $('#login').hidden = true
    $('#work').textContent = data.workload + ' active in the kitchen'
    const key = JSON.stringify([data.orders, data.tickets])
    if (previous !== key) {
      previous = key
      $('#tickets').textContent = data.tickets.length ? '' : 'No open requests.'
      for (const t of data.tickets) {
        const card = add($('#tickets'), 'article')
        add(card, 'strong', 'Table ' + t.tableId + (t.safety ? ' · Allergy review required' : ''))
        add(card, 'div', t.text)
        add(card, 'button', 'Handled in person', () => save({ kind: 'ticket', id: t.id }))
      }
      $('#orders').textContent = data.orders.length ? '' : 'Waiting for confirmed orders.'
      for (const o of data.orders) {
        const card = add($('#orders'), 'article')
        add(card, 'strong', 'Table ' + o.tableId + ' · ' + o.status)
        for (const i of o.items)
          add(
            card,
            'div',
            i.quantity + ' × ' + i.name + (i.customization ? ' · ' + i.customization : ''),
          )
        add(card, 'b', '₹' + o.total + ' · ' + o.minutes + ' min')
        add(card, 'br')
        const choices = {
          'Order received': ['Accepted', 'Rejected'],
          Accepted: ['Preparing', 'Rejected'],
          Preparing: ['Ready', 'Rejected'],
          Ready: ['Served'],
        }
        for (const status of choices[o.status] || [])
          add(card, 'button', { Accepted: 'Accept', Rejected: 'Reject' }[status] || status, () =>
            save({ kind: 'order', id: o.id, status }),
          )
      }
    }
    inventory.refresh(data)
  } catch (e) {
    notice.textContent = e.message
  } finally {
    pending = false
  }
}
$('#logout').onclick = () => location.reload()
$('#login').onsubmit = (e) => {
  e.preventDefault()
  password = $('#login input').value
  $('#login input').value = ''
  notice.textContent = ''
  load()
}
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && !$('#desk').hidden) load()
})
setInterval(() => {
  if (!$('#desk').hidden && !document.hidden) load()
}, 2000)
