import { sensory } from '../waiter/taste.js'
const norm = (x) => x.trim().toLowerCase()
export function recommend(k, p, exclude = '', quantity = 1, category = null) {
  const options = [],
    has = (a, b) => a.some((x) => norm(x) === norm(b))
  const eligible = (d) =>
    (category === 'food' ? d.category !== 'BEVERAGES' : !category || category === d.category) &&
    d.id !== exclude &&
    k.checkDishAvailability(d.id) &&
    k.compatible(d, p) &&
    (!p.minutes || k.getPreparationTime(d.id) <= p.minutes) &&
    (!p.mild || sensory(d).tags.has('mild')) &&
    !p.dislikes.some((x) => has([...sensory(d).tags, ...d.flavour, ...d.ingredients, d.name], x))
  const pool = k.food.filter(eligible)
  const spicy = p.meal && p.flavours.some((f) => norm(f) === 'spicy')
  const add = (foods) => {
    // A spicy side cannot turn a mild main into a spicy meal.
    if (spicy && !sensory(foods[0]).tags.has('spicy')) return
    const items = foods.map((d) => ({
      name: d.name,
      quantity: Math.max(quantity, Math.ceil(p.people / (d.servingSize || 1))),
      id: d.id,
    }))
    if (items.some((i) => !k.checkQuantityAvailability(i.id, i.quantity))) return
    const total = items.reduce((a, i) => a + i.quantity * k.dish(i.id).price, 0)
    if (p.budget != null && total > p.budget) return
    const reasons = []
    for (const d of foods) {
      for (const x of [...p.flavours, ...p.tags, ...p.likes])
        if (
          has(
            [
              ...sensory(d).tags,
              ...d.flavour,
              ...d.tags,
              ...d.ingredients,
              ...d.pairings,
              d.name,
              d.category,
            ],
            x,
          )
        )
          reasons.push(x)
      if (p.mild) reasons.push('mild')
      if (exclude && d.category === k.dish(exclude)?.category)
        reasons.push(d.category.toLowerCase())
    }
    if (p.flavours.length && !p.flavours.some((f) => has(reasons, f))) return
    if (
      (p.flavours.length || p.likes.length || p.tags.length) &&
      !reasons.some((x) => [...p.flavours, ...p.likes, ...p.tags].includes(x))
    )
      return
    if (p.meal && foods.length === 1 && !has(foods[0].tags, 'full meal')) return
    const verified = foods.every((d) => d.servingSize)
    options.push({
      items,
      total,
      reasons,
      verified,
      score: reasons.length * 10 + (verified ? 2 : 0) + (p.meal && foods.length > 1 ? 3 : 0),
    })
  }
  for (const d of pool) {
    add([d])
    if (!exclude && d.category === 'MAIN COURSE' && (p.meal || p.people > 1))
      for (const side of pool.filter((x) => ['INDIAN BREADS', 'RICE'].includes(x.category)))
        add([d, side])
  }
  const ranked = options.sort((a, b) =>
    p.cheapest ? a.total - b.total : b.score - a.score || a.total - b.total,
  )
  return ranked
    .filter((o, i) => ranked.findIndex((v) => v.items[0].id === o.items[0].id) === i)
    .slice(0, 3)
}
