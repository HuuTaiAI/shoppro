import { api, nextCode, type Row } from './store'
import { postStock, unpostStock } from './stock'

export type Line = { itemId: string; name: string; unit?: string; qty: number; price: number; discount?: number; amount?: number; note?: string }
export const lineAmount = (l: Line) => Math.max(0, l.qty * l.price - (l.discount || 0))
export const PAY = ['Tiền mặt', 'Chuyển khoản', 'Thẻ', 'Ví điện tử']

export function calc(o: any) {
  const subtotal = (o.lines || []).reduce((a: number, l: Line) => a + lineAmount(l), 0)
  const total = Math.max(0, subtotal - (Number(o.discount) || 0) - (Number(o.pointValue) || 0) + (Number(o.shippingFee) || 0))
  const due = Math.max(0, total - (Number(o.deposit) || 0))
  return { subtotal, total, due }
}

/** Lưu đơn hàng. mode: draft | complete | new (đơn giao hàng chờ xử lý) */
export function saveOrder(o: any, mode: 'draft' | 'complete' | 'new'): Row {
  const { subtotal, total, due } = calc(o)
  const paid = mode === 'complete' ? Math.min(Number(o.given ?? due) || 0, due) : Number(o.paid || 0)
  const row: any = {
    ...o, subtotal, total, revenue: total - (Number(o.shippingFee) || 0), paid,
    debt: mode === 'complete' && o.toDebt ? due - paid : 0,
    status: mode === 'draft' ? 'Đơn nháp' : mode === 'complete' ? 'Đã hoàn thành' : (o.status && o.status !== 'Đơn nháp' ? o.status : 'Đơn mới'),
    date: o.date || new Date().toISOString(),
  }
  if (mode === 'complete') row.completedAt = new Date().toISOString()
  delete row.given
  let saved: Row
  if (o.id && api.get('order', o.id)) {
    if (o.status === 'Đơn nháp' && mode !== 'draft') row.code = nextCode('Đơn hàng')
    api.update('order', o.id, row); saved = api.get('order', o.id)!
  } else {
    saved = api.insert('order', { ...row, code: nextCode(mode === 'draft' ? 'Đơn nháp' : 'Đơn hàng') })
  }
  if (mode !== 'draft') {
    postStock(saved.id, saved.code, 'sale', saved.date, saved.lines, -1, saved.warehouseId)
    if (paid > 0 && !api.find('payment', (p) => p.refId === saved.id)) {
      api.insert('payment', { kind: 'Thu', type: 'Thu tiền bán hàng', budgetItemId: 'bi1', date: new Date().toISOString(), amount: paid, method: o.payMethod || 'Tiền mặt', partnerType: 'Khách hàng', partnerId: saved.customerId, partnerName: api.get('customer', saved.customerId)?.name || 'Khách lẻ', refId: saved.id, ref: saved.code, desc: `Thu tiền đơn hàng ${saved.code}` }, 'Phiếu thu tiền')
    }
  }
  return saved
}

export function cancelOrder(id: string, reason = '') {
  const o = api.get('order', id); if (!o) return
  api.update('order', id, { status: 'Đơn hủy', cancelReason: reason, cancelledAt: new Date().toISOString() })
  unpostStock(id)
  const p = api.find('payment', (x) => x.refId === id)
  if (p) api.insert('payment', { kind: 'Chi', type: 'Chi trả lại tiền khách', budgetItemId: 'bi6', date: new Date().toISOString(), amount: p.amount, method: p.method, partnerType: 'Khách hàng', partnerId: o.customerId, partnerName: p.partnerName, refId: id + '_c', ref: o.code, desc: `Hoàn tiền hủy đơn ${o.code}` }, 'Phiếu chi tiền')
}

export function returnOrder(orderId: string, lines: Line[], refund: number, method: string, note: string) {
  const o = api.get('order', orderId)!
  const r = api.insert('returns', { orderId, orderCode: o.code, customerId: o.customerId, date: new Date().toISOString(), lines, total: lines.reduce((a, l) => a + l.qty * l.price, 0), refund, method, note, employeeId: o.employeeId, status: 'Đã trả hàng' })
  const code = nextCode('Nhập kho trả hàng/hoàn hàng')
  api.update('returns', r.id, { code })
  postStock(r.id, code, 'return', r.date, lines, 1, o.warehouseId)
  if (refund > 0) api.insert('payment', { kind: 'Chi', type: 'Chi trả lại tiền khách', budgetItemId: 'bi6', date: r.date, amount: refund, method, partnerType: 'Khách hàng', partnerId: o.customerId, partnerName: api.get('customer', o.customerId)?.name || 'Khách lẻ', refId: r.id, ref: code, desc: `Trả tiền khách đổi trả đơn ${o.code}` }, 'Phiếu chi tiền')
  const returned = (o.returnedQty || 0) + lines.reduce((a, l) => a + l.qty, 0)
  api.update('order', orderId, { returnedQty: returned, returnStatus: 'Có đổi trả' })
  return r
}
