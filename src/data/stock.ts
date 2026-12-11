import { api, uid, type Row } from './store'

export function onHand(itemId: string, warehouseId?: string, until?: string) {
  return api.list('stockMove').filter((m) => m.itemId === itemId && (!warehouseId || m.warehouseId === warehouseId) && (!until || m.date <= until)).reduce((a, m) => a + Number(m.qty), 0)
}
export function avgCost(itemId: string) {
  const ins = api.list('stockMove').filter((m) => m.itemId === itemId && m.qty > 0)
  const q = ins.reduce((a, m) => a + Number(m.qty), 0)
  if (!q) return Number(api.get('item', itemId)?.cost) || 0
  return Math.round(ins.reduce((a, m) => a + Number(m.qty) * Number(m.cost || 0), 0) / q)
}
/** Ghi nhận biến động kho cho 1 chứng từ (xóa biến động cũ của chứng từ trước) */
export function postStock(refId: string, refNo: string, kind: string, date: string, lines: { itemId: string; qty: number; cost?: number; warehouseId?: string }[], sign: 1 | -1, warehouseId?: string) {
  if (!refId) throw new Error('postStock: thiếu refId')
  const db = api.list('stockMove').filter((m) => m.refId !== refId)
  const add: Row[] = lines.filter((l) => l.itemId && api.get('item', l.itemId)?.type !== 'Hàng hóa dịch vụ').map((l) => ({
    id: uid(), refId, ref: refNo, kind, date, itemId: l.itemId, warehouseId: l.warehouseId || warehouseId || 'w1', qty: sign * Number(l.qty || 0), cost: l.cost ?? avgCost(l.itemId),
  }))
  ;(api as any)._set('stockMove', [...db, ...add])
}
export function unpostStock(refId: string) {
  if (!refId) return
  ;(api as any)._set('stockMove', api.list('stockMove').filter((m) => m.refId !== refId))
}
