const $ = (q) => document.querySelector(q)

function recipe(d, fields, dialog, save) {
  dialog.querySelector('h2').textContent = d.name
  $('dialog p[role]').textContent = ''
  $('textarea').value = JSON.stringify(Object.fromEntries(fields.map((f) => [f, d[f]])), null, 2)
  $('dialog button').onclick = () => {
    try {
      save({
        kind: 'stock',
        id: d.id,
        patch: { ...JSON.parse($('textarea').value), version: d.version },
      })
    } catch {
      $('dialog p[role]').textContent = 'Check JSON syntax.'
    }
  }
  dialog.showModal()
}

// Keep the live counter separate from the editable value. A poll may arrive
// while the manager is typing or reviewing the recipe for another dish.
export function inventoryPanel({ add, save, dialog }) {
  $('#cancel').onclick = () => dialog.close()
  let dirty = false,
    version = ''
  function drawStock({ stock, fields }) {
    const body = $('tbody')
    body.replaceChildren()
    for (const d of stock) {
      const row = add(body, 'tr')
      row.dataset.id = d.id
      add(row, 'td', d.name + ' · ₹' + d.price)
      const patch = { version: d.version }
      for (const field of ['available', 'temporary', 'remainingPortions', 'estimatedPrepMinutes']) {
        if (field === 'remainingPortions') {
          const count = add(row, 'td', d.remainingPortions)
          count.dataset.portions = d.id
          count.setAttribute('aria-label', d.name + ' portions left')
        }
        const input = add(add(row, 'td'), 'input'),
          flag = typeof d[field] === 'boolean'
        input.type = flag ? 'checkbox' : 'number'
        input.setAttribute('aria-label', d.name + ' ' + field)
        if (flag) input.checked = d[field]
        else input.value = d[field]
        input.oninput = () => {
          dirty = true
          for (const other of body.rows) {
            if (other !== row)
              for (const control of other.querySelectorAll('input,button')) control.disabled = true
          }
          patch[field] = flag ? input.checked : input.valueAsNumber
        }
      }
      add(row, 'td', d.orderable ? d.minutes + ' min' : 'Off menu').dataset.estimate = ''
      add(add(row, 'td'), 'button', 'Save', () => save({ kind: 'stock', id: d.id, patch }))
      add(add(row, 'td'), 'button', 'Recipe', () => recipe(d, fields, dialog, save))
    }
  }

  function refresh(data) {
    const next = JSON.stringify(data.stock)
    if (!dirty && !dialog.open && version !== next) {
      drawStock(data)
      version = next
      return
    }
    if (!dirty && !dialog.open) return
    // Preserve the original edit version so stale saves fail on the server.
    for (const dish of data.stock) {
      const row = $('tbody').querySelector('[data-id="' + dish.id + '"]')
      if (!row) continue
      row.querySelector('[data-portions]').textContent = dish.remainingPortions
      row.querySelector('[data-estimate]').textContent = dish.orderable
        ? dish.minutes + ' min'
        : 'Off menu'
    }
  }
  function reset() {
    dirty = false
    version = ''
  }
  return { refresh, reset }
}
