import { Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { DataTable } from '../../components/DataTable'
import { Modal, PageHeader, Tabs, toast } from '../../components/ui'
import { api, fmtMoney, nextCode, useDB, type Row } from '../../data/store'

type Cfg = { table: string; title: string; codeKind: string; statuses: string[]; partner: 'vendor' | 'branch' }
const CFGS: Record<string, Cfg> = {
  puOrder: { table: 'puOrder', title: 'Đặt hàng', codeKind: 'Đặt hàng', statuses: ['Chưa thực hiện', 'Đang thực hiện', 'Hoàn thành', 'Hủy'], partner: 'vendor' },
  puRequest: { table: 'puRequest', title: 'Báo hàng', codeKind: 'Báo hàng', statuses: ['Chờ xác nhận', 'Đã xác nhận', 'Đã chuyển hàng', 'Từ chối'], partner: 'branch' },
}

export function PurchaseList({ k }: { k: 'puOrder' | 'puRequest' }) {
  const db = useDB()
  const c = CFGS[k]
  const [tab, setTab] = useState('Báo hàng gửi đi')
  const [form, setForm] = useState<Row | null | undefined>(undefined)
  const rows = db.list(c.table).filter((r) => k === 'puOrder' || (tab === 'Báo hàng gửi đi' ? r.direction !== 'in' : r.direction === 'in')).map((r) => ({ ...r, vendor: api.get('vendor', r.vendorId)?.name, emp: api.get('employee', r.employeeId)?.name, from: api.get('branch', r.fromBranchId)?.name, to: api.get('branch', r.toBranchId)?.name })).reverse()
  return (
    <div className="flex flex-col h-full">
      <PageHeader title={c.title}><button className="btn btn-primary" onClick={() => setForm(null)}><Plus size={16} />Thêm mới</button></PageHeader>
      {k === 'puRequest' && <Tabs tabs={['Báo hàng gửi đi', 'Báo hàng nhận về']} value={tab} onChange={setTab} />}
      <DataTable rows={rows} onRowClick={setForm}
        columns={k === 'puOrder' ? [{ key: 'code', label: 'Số chứng từ', type: 'code' }, { key: 'date', label: 'Ngày chứng từ', type: 'date' }, { key: 'vendor', label: 'Nhà cung cấp' }, { key: 'emp', label: 'Nhân viên' }, { key: 'total', label: 'Tổng tiền', type: 'money' }, { key: 'status', label: 'Trạng thái' }, { key: 'desc', label: 'Diễn giải' }]
          : [{ key: 'code', label: 'Số chứng từ', type: 'code' }, { key: 'date', label: 'Ngày chứng từ', type: 'date' }, { key: 'from', label: 'Chi nhánh gửi' }, { key: 'to', label: 'Chi nhánh nhận' }, { key: 'emp', label: 'Nhân viên' }, { key: 'status', label: 'Trạng thái' }, { key: 'desc', label: 'Diễn giải' }]} />
      {form !== undefined && <PurchaseForm c={c} row={form} onClose={() => setForm(undefined)} />}
    </div>
  )
}

function PurchaseForm({ c, row, onClose }: { c: Cfg; row: Row | null; onClose: () => void }) {
  const [v, setV] = useState<any>(row || { date: new Date().toISOString().slice(0, 10), status: c.statuses[0], lines: [], employeeId: 'e1', code: nextCode(c.codeKind, true), fromBranchId: 'br1' })
  const set = (k: string, x: any) => setV({ ...v, [k]: x })
  const [q, setQ] = useState('')
  const res = q ? api.list('item').filter((i) => !i.system && i.name.toLowerCase().includes(q.toLowerCase())).slice(0, 8) : []
  const total = v.lines.reduce((a: number, l: any) => a + l.qty * l.price, 0)
  const save = () => { if (!v.lines.length) return toast('Vui lòng chọn hàng hóa'); const d = { ...v, total }; if (row) api.update(c.table, row.id, d); else { d.code = nextCode(c.codeKind); api.insert(c.table, d) } toast('Lưu dữ liệu thành công'); onClose() }
  const sel = (k: string, t: string, l: string) => <div><div className="mb-1">{l}</div><select className="input" value={v[k] || ''} onChange={(e) => set(k, e.target.value)}><option value="" />{api.list(t).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></div>
  return (
    <Modal title={`${row ? '' : 'Thêm '}${c.title}`} onClose={onClose} width={960} footer={<><button className="btn" onClick={onClose}>Hủy</button><button className="btn btn-primary" onClick={save}>Lưu</button></>}>
      <div className="grid grid-cols-4 gap-3 mb-4">
        <div><div className="mb-1">Số chứng từ</div><input className="input" value={v.code} onChange={(e) => set('code', e.target.value)} /></div>
        <div><div className="mb-1">Ngày chứng từ</div><input type="date" className="input" value={v.date} onChange={(e) => set('date', e.target.value)} /></div>
        {c.partner === 'vendor' ? sel('vendorId', 'vendor', 'Nhà cung cấp') : <>{sel('fromBranchId', 'branch', 'Chi nhánh gửi')}{sel('toBranchId', 'branch', 'Chi nhánh nhận')}</>}
        {sel('employeeId', 'employee', 'Nhân viên')}
        <div><div className="mb-1">Trạng thái</div><select className="input" value={v.status} onChange={(e) => set('status', e.target.value)}>{c.statuses.map((s) => <option key={s}>{s}</option>)}</select></div>
        {c.partner === 'vendor' && <div><div className="mb-1">Ngày giao dự kiến</div><input type="date" className="input" value={v.deliveryDate || ''} onChange={(e) => set('deliveryDate', e.target.value)} /></div>}
        <div className="col-span-2"><div className="mb-1">Diễn giải</div><input className="input" value={v.desc || ''} onChange={(e) => set('desc', e.target.value)} /></div>
      </div>
      <div className="relative mb-2"><input className="input" placeholder="Tìm hàng hóa để thêm" value={q} onChange={(e) => setQ(e.target.value)} />
        {res.length > 0 && <div className="absolute z-20 top-10 left-0 right-0 card shadow-lg border border-slate-200">{res.map((i) => <div key={i.id} className="px-3 py-2 hover:bg-brand-50 cursor-pointer" onClick={() => { set('lines', [...v.lines, { itemId: i.id, name: i.name, code: i.code, unit: api.get('unit', i.unitId)?.name, qty: 1, price: i.cost || 0 }]); setQ('') }}>{i.code} - {i.name}</div>)}</div>}</div>
      <table className="tbl w-full"><thead><tr><th>Mã hàng</th><th>Tên hàng</th><th>ĐVT</th><th className="w-24">Số lượng</th><th className="w-32">Đơn giá</th><th className="text-right!">Thành tiền</th><th /></tr></thead>
        <tbody>{v.lines.map((l: any, i: number) => { const u = (p: any) => set('lines', v.lines.map((x: any, j: number) => (j === i ? { ...x, ...p } : x))); return <tr key={i}><td>{l.code}</td><td>{l.name}</td><td>{l.unit}</td><td><input type="number" className="input h-8" value={l.qty} onChange={(e) => u({ qty: Number(e.target.value) })} /></td><td><input type="number" className="input h-8" value={l.price} onChange={(e) => u({ price: Number(e.target.value) })} /></td><td className="text-right">{fmtMoney(l.qty * l.price)}</td><td><button className="text-red-500" onClick={() => set('lines', v.lines.filter((_: any, j: number) => j !== i))}><Trash2 size={14} /></button></td></tr> })}</tbody></table>
      <div className="text-right mt-3 text-base">Tổng tiền: <b>{fmtMoney(total)}</b></div>
    </Modal>
  )
}

export function ShipReconcile() {
  const db = useDB()
  const [form, setForm] = useState<Row | null | undefined>(undefined)
  const rows = db.list('shipReconcile').map((r) => ({ ...r, sp: api.get('shippingPartner', r.shippingPartnerId)?.name, count: r.orderIds?.length || 0, diff: (r.partnerTotal || 0) - (r.systemTotal || 0), by: api.get('employee', r.employeeId)?.name })).reverse()
  return (
    <div className="flex flex-col h-full">
      <PageHeader title="Đối soát vận chuyển"><button className="btn btn-primary" onClick={() => setForm(null)}><Plus size={16} />Thêm mới</button></PageHeader>
      <DataTable rows={rows} onRowClick={setForm}
        columns={[{ key: 'code', label: 'Số phiếu', type: 'code' }, { key: 'sp', label: 'Đối tác vận chuyển' }, { key: 'createdAt', label: 'Ngày tạo', type: 'date' }, { key: 'count', label: 'Số lượng vận đơn', align: 'right' }, { key: 'systemTotal', label: 'Tổng đối soát hệ thống', type: 'money' }, { key: 'partnerTotal', label: 'Tổng đối soát đối tác', type: 'money' }, { key: 'diff', label: 'Chênh lệch', type: 'money' }, { key: 'status', label: 'Trạng thái' }, { key: 'reconcileDate', label: 'Ngày đối soát', type: 'date' }, { key: 'by', label: 'Người đối soát' }, { key: 'note', label: 'Ghi chú' }]} />
      {form !== undefined && <ReconcileForm row={form} onClose={() => setForm(undefined)} />}
    </div>
  )
}
function ReconcileForm({ row, onClose }: { row: Row | null; onClose: () => void }) {
  const [v, setV] = useState<any>(row || { shippingPartnerId: 'sp1', orderIds: [], partnerTotal: 0, status: 'Chưa đối soát', employeeId: 'e1' })
  const orders = api.list('order').filter((o) => o.shippingPartnerId === v.shippingPartnerId && o.status !== 'Đơn nháp' && o.status !== 'Đơn hủy' && (!o.reconciled || v.orderIds.includes(o.id)))
  const sys = orders.filter((o) => v.orderIds.includes(o.id)).reduce((a, o) => a + Math.max(0, o.total - (o.paid || 0) - (o.deposit || 0)) - (o.shipCost || 0), 0)
  const save = (done: boolean) => {
    const d = { ...v, systemTotal: sys, status: done ? 'Đã đối soát' : v.status, reconcileDate: done ? new Date().toISOString() : v.reconcileDate }
    if (row) api.update('shipReconcile', row.id, d); else api.insert('shipReconcile', d, 'Đối soát vận chuyển')
    if (done) v.orderIds.forEach((id: string) => api.update('order', id, { reconciled: true, codCollected: true }))
    toast('Lưu dữ liệu thành công'); onClose()
  }
  return (
    <Modal title="Phiếu đối soát vận chuyển" width={960} onClose={onClose} footer={<><button className="btn" onClick={onClose}>Hủy</button><button className="btn btn-outline-primary" onClick={() => save(false)}>Lưu</button><button className="btn btn-primary" onClick={() => save(true)}>Hoàn thành đối soát</button></>}>
      <div className="grid grid-cols-3 gap-3 mb-3">
        <div><div className="mb-1">Đối tác vận chuyển</div><select className="input" value={v.shippingPartnerId} onChange={(e) => setV({ ...v, shippingPartnerId: e.target.value, orderIds: [] })}>{api.list('shippingPartner').map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></div>
        <div><div className="mb-1">Tổng đối soát đối tác</div><input type="number" className="input text-right" value={v.partnerTotal} onChange={(e) => setV({ ...v, partnerTotal: Number(e.target.value) })} /></div>
        <div><div className="mb-1">Ghi chú</div><input className="input" value={v.note || ''} onChange={(e) => setV({ ...v, note: e.target.value })} /></div>
      </div>
      <table className="tbl w-full"><thead><tr><th /><th>Mã đơn</th><th>Mã vận đơn</th><th className="text-right!">COD</th><th className="text-right!">Phí trả ĐVVC</th><th>Trạng thái</th></tr></thead>
        <tbody>{orders.map((o) => <tr key={o.id}><td><input type="checkbox" checked={v.orderIds.includes(o.id)} onChange={(e) => setV({ ...v, orderIds: e.target.checked ? [...v.orderIds, o.id] : v.orderIds.filter((x: string) => x !== o.id) })} /></td><td>{o.code}</td><td>{o.trackingCode}</td><td className="text-right">{fmtMoney(Math.max(0, o.total - (o.paid || 0) - (o.deposit || 0)))}</td><td className="text-right">{fmtMoney(o.shipCost)}</td><td>{o.status}</td></tr>)}</tbody></table>
      {!orders.length && <div className="text-center text-slate-400 py-6">Không có vận đơn cần đối soát</div>}
      <div className="flex justify-end gap-8 mt-3"><span>Tổng hệ thống: <b>{fmtMoney(sys)}</b></span><span>Chênh lệch: <b>{fmtMoney(v.partnerTotal - sys)}</b></span></div>
    </Modal>
  )
}
