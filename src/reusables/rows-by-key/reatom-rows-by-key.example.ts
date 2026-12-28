import { atom } from '@reatom/core'
import { reatomRowsByKey } from './reatom-rows-by-key'

const stock = atom([{ sku: 'A1', available: 12 }], 'stock')
const rows = reatomRowsByKey(
  stock,
  (item) => item.sku,
  (sku, current) => ({
    sku,
    current,
    quantity: atom(0, `quantity.${sku}`),
  }),
)

const [row] = rows()
row.quantity.set(2)
stock.set([{ sku: 'A1', available: 9 }])
row.current()?.available // 9
rows()[0].quantity() // 2
