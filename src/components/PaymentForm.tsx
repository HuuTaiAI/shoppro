import { useState } from 'react'
import { api, nextCode } from '../data/store'
import { Modal, toast } from './ui'

export const PAY_KINDS: Record<string, { kind: 'Thu' | 'Chi'; codeKind: string; method: string }> = {
  'Phiếu thu tiền mặt': { kind: 'Thu', codeKind: 'Phiếu thu tiền', method: 'Tiền mặt' },
  'Phiếu chi tiền mặt': { kind: 'Chi', codeKind: 'Phiếu chi tiền', method: 'Tiền mặt' },
  'Phiếu thu tiền gửi': { kind: 'Thu', codeKind: 'Phiếu thu tiền', method: 'Chuyển khoản' },
  'Phiếu chi tiền gửi': { kind: 'Chi', codeKind: 'Phiếu chi tiền', method: 'Chuyển khoản' },
  'Chuyển quỹ nội bộ': { kind: 'Chi', codeKind: 'Chuyển quỹ nội bộ', method: 'Nội bộ' },
}
const PARTNER: Record<string, string> = { 'Khách hàng': 'customer', 'Nhà cung cấp': 'vendor', 'Nhân viên': 'employee', 'Đối tác vận chuyển': 'shippingPartner' }

export function PaymentForm({ type, row, onClose }: { type: string; row?: any; onClose: () => void }) {
  const cfg = PAY_KINDS[type] || PAY_KINDS[row?.voucherType] || PAY_KINDS['Phiếu thu tiền mặt']
  const [v, setV] = useState<any>(row || { date: new Date().toISOString().slice(0, 16), partnerType: 'Khách hàng', method: cfg.method, amount: 0, kind: cfg.kind, voucherType: type, code: nextCode(cfg.codeKind, true) })
  const set = (k: string, x: any) => setV({ ...v, [k]: x })
  const save = () => {
    if (!v.amount) return toast('Số tiền phải lớn hơn 0')
    const partnerName = PARTNER[v.partnerType] ? api.get(PARTNER[v.partnerType], v.partnerId)?.name : v.partnerName
    const data = { ...v, partnerName: partnerName || v.partnerName, type: api.get('budgetItem', v.budgetItemId)?.name || type, date: new Date(v.date).toISOString() }
    if (row) api.update('payment', row.id, data)
    else { data.code = nextCode(cfg.codeKind); api.insert('payment', data) }
    toast('Lưu dữ liệu thành công'); onClose()
  }
  const budget = api.list('budgetItem').filter((b) => b.type === cfg.kind)
  return (
    <Modal title={`${row ? 'Sửa' : 'Thêm'} ${(row?.voucherType || type).toLowerCase()}`} onClose={onClose} width={760}
      footer={<><button className="btn" onClick={onClose}>Hủy</button><button className="btn btn-primary" onClick={save}>Lưu</button></>}>
      <div className="grid grid-cols-2 gap-x-6 gap-y-3">
        <div><div className="mb-1">Số phiếu</div><input className="input" value={v.code || ''} onChange={(e) => set('code', e.target.value)} /></div>
        <div><div className="mb-1">Thời gian</div><input type="datetime-local" className="input" value={(v.date || '').slice(0, 16)} onChange={(e) => set('date', e.target.value)} /></div>
        {type !== 'Chuyển quỹ nội bộ' && <>
          <div><div className="mb-1">Đối tượng</div><select className="input" value={v.partnerType} onChange={(e) => setV({ ...v, partnerType: e.target.value, partnerId: '' })}>{[...Object.keys(PARTNER), 'Khác'].map((x) => <option key={x}>{x}</option>)}</select></div>
          <div><div className="mb-1">{cfg.kind === 'Thu' ? 'Người nộp' : 'Người nhận'}</div>{PARTNER[v.partnerType] ? <select className="input" value={v.partnerId || ''} onChange={(e) => set('partnerId', e.target.value)}><option value="" />{api.list(PARTNER[v.partnerType]).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select> : <input className="input" value={v.partnerName || ''} onChange={(e) => set('partnerName', e.target.value)} />}</div>
          <div><div className="mb-1">Mục {cfg.kind.toLowerCase()}</div><select className="input" value={v.budgetItemId || ''} onChange={(e) => set('budgetItemId', e.target.value)}><option value="" />{budget.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></div>
        </>}
        <div><div className="mb-1">Hình thức</div><select className="input" value={v.method} onChange={(e) => set('method', e.target.value)}>{['Tiền mặt', 'Chuyển khoản', 'Thẻ', 'Ví điện tử', 'Nội bộ'].map((x) => <option key={x}>{x}</option>)}</select></div>
        {type === 'Chuyển quỹ nội bộ' && <><div><div className="mb-1">Từ quỹ</div><select className="input" value={v.fromFund || 'Tiền mặt'} onChange={(e) => set('fromFund', e.target.value)}><option>Tiền mặt</option><option>Tiền gửi</option></select></div><div><div className="mb-1">Đến quỹ</div><select className="input" value={v.toFund || 'Tiền gửi'} onChange={(e) => set('toFund', e.target.value)}><option>Tiền gửi</option><option>Tiền mặt</option></select></div></>}
        <div><div className="mb-1">Số tiền</div><input type="number" className="input text-right" value={v.amount} onChange={(e) => set('amount', Number(e.target.value))} /></div>
        <div className="col-span-2"><div className="mb-1">Diễn giải</div><textarea className="input h-16 py-2" value={v.desc || ''} onChange={(e) => set('desc', e.target.value)} /></div>
      </div>
    </Modal>
  )
}
