import { Plus, Upload, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { DataTable } from '../components/DataTable'
import { OrderDetail, StatusPill } from '../components/OrderDetail'
import { Modal, PageHeader, Tabs, toast } from '../components/ui'
import { usePeriod } from '../components/PeriodPicker'
import { inRange } from '../data/period'
import { calc, lineAmount, saveOrder, type Line } from '../data/orders'
import { api, fmtMoney, useDB, type Row } from '../data/store'
import { onHand } from '../data/stock'

const itemsText = (o: Row) => o.lines.map((l: Line) => `${l.name} x${l.qty}`).join(', ')

export function GeneralOrders() {
  const db = useDB()
  const nav = useNavigate()
  const [tab, setTab] = useState('Tất cả')
  const [open, setOpen] = useState<string | null>(null)
  const [imp, setImp] = useState(false)
  const { range, el } = usePeriod('Tháng này')
  const map: Record<string, (o: Row) => boolean> = {
    'Tất cả': () => true, 'Đơn mới': (o) => o.status === 'Đơn mới', 'Chờ xử lý': (o) => o.status === 'Chờ xử lý',
    'Chờ lấy hàng': (o) => o.status === 'Chờ lấy hàng', 'Đang giao hàng': (o) => ['Đang giao hàng', 'Đã bàn giao cho ĐVVC'].includes(o.status),
    'Đã giao hàng - Đã hoàn thành': (o) => ['Đã giao', 'Đã hoàn thành'].includes(o.status), 'Đơn hủy': (o) => o.status === 'Đơn hủy',
  }
  const all = db.list('order').filter((o) => o.status !== 'Đơn nháp' && inRange(o.date, range))
  const rows = all.filter(map[tab]).map((o) => ({ ...o, items: itemsText(o), st: <StatusPill s={o.status} />, paySt: o.paid >= o.total ? 'Đã thanh toán' : 'Chưa thanh toán', rec: o.reconciled ? 'Đã đối soát' : 'Chưa đối soát', sp: api.get('shippingPartner', o.shippingPartnerId)?.name })).reverse()
  return (
    <div className="flex flex-col h-full">
      <PageHeader title="Đơn hàng"><button className="btn" onClick={() => setImp(true)}><Upload size={16} />Nhập khẩu đơn hàng</button><button className="btn btn-primary" onClick={() => nav('/sale/pos')}><Plus size={16} />Tạo đơn</button></PageHeader>
      <Tabs tabs={Object.keys(map).map((k) => k)} value={tab} onChange={setTab} />
      <DataTable rows={rows} searchKeys={['code', 'items', 'trackingCode']} searchPlaceholder="Tìm kiếm thông minh" leftTools={el} onRowClick={(r) => setOpen(r.id)}
        columns={[{ key: 'code', label: 'Mã đơn hàng', type: 'code' }, { key: 'items', label: 'Hàng hóa' }, { key: 'st', label: 'Trạng thái đơn hàng' }, { key: 'paySt', label: 'Trạng thái sàn thanh toán' }, { key: 'channel', label: 'Nguồn đơn' }, { key: 'rec', label: 'Trạng thái đối soát' }, { key: 'ref', label: 'Tham chiếu' }, { key: 'revenue', label: 'Doanh thu', type: 'money' }, { key: 'total', label: 'Tổng thanh toán', type: 'money' }, { key: 'sp', label: 'Đơn vị vận chuyển' }, { key: 'trackingCode', label: 'Mã vận đơn' }, { key: 'date', label: 'Thời gian tạo đơn', type: 'datetime' }, { key: 't_Đã bàn giao cho ĐVVC', label: 'Thời gian bàn giao ĐVVC', type: 'datetime' }, { key: 't_Đã giao', label: 'Thời gian Đã giao - Chờ xác nhận', type: 'datetime' }, { key: 'completedAt', label: 'Thời gian hoàn thành', type: 'datetime' }, { key: 'payMethod', label: 'Phương thức thanh toán' }, { key: 'tags', label: 'Nhãn' }]} />
      {open && <OrderDetail id={open} onClose={() => setOpen(null)} />}
      {imp && <ImportDialog onClose={() => setImp(false)} />}
    </div>
  )
}

function ImportDialog({ onClose }: { onClose: () => void }) {
  const [txt, setTxt] = useState('')
  const run = () => {
    let n = 0
    txt.split('\n').map((l) => l.split(/[,;\t]/).map((x) => x.trim())).filter((r) => r.length >= 2).forEach(([code, qty, phone]) => {
      const it = api.find('item', (i) => i.code === code || i.barcode === code)
      if (!it) return
      const cus = phone ? api.find('customer', (c) => c.phone === phone) : undefined
      saveOrder({ lines: [{ itemId: it.id, name: it.name, qty: Number(qty) || 1, price: it.price }], customerId: cus?.id, channel: 'Nguồn khác', source: 'Nhập khẩu', payMethod: 'Tiền mặt', delivery: true }, 'new'); n++
    })
    toast(`Đã nhập khẩu ${n} đơn hàng`); onClose()
  }
  return (
    <Modal title="Nhập khẩu đơn hàng" onClose={onClose} footer={<><button className="btn" onClick={onClose}>Hủy</button><button className="btn btn-primary" onClick={run}>Nhập khẩu</button></>}>
      <div className="mb-2 text-slate-600">Dán dữ liệu từ Excel, mỗi dòng 1 đơn: <b>Mã hàng, Số lượng, SĐT khách</b></div>
      <textarea className="input h-48 py-2 font-mono" value={txt} onChange={(e) => setTxt(e.target.value)} placeholder={'HH000001, 2, 0912000001\nHH000003, 5'} />
    </Modal>
  )
}

export const OTHER_TABS = ['Đơn nháp', 'Đơn mới', 'Chờ lấy hàng', 'Đã bàn giao cho ĐVVC', 'Đang giao hàng', 'Đã giao', 'Giao hàng không thành công', 'Trả hàng', 'Đơn hủy']

export function OtherOrders() {
  const db = useDB()
  const [tab, setTab] = useState('Đơn mới')
  const [open, setOpen] = useState<string | null>(null)
  const [form, setForm] = useState<Row | null | undefined>(undefined)
  const rows = db.list('order').filter((o) => o.channel === 'Nguồn khác' && (tab === 'Trả hàng' ? o.returnStatus : o.status === tab))
    .map((o) => ({ ...o, items: itemsText(o), cod: Math.max(0, o.total - (o.paid || 0) - (o.deposit || 0)), creator: api.get('employee', o.employeeId)?.name, wh: api.get('warehouse', o.warehouseId || 'w1')?.name, codSt: o.codCollected ? 'Đã thu COD' : 'Chưa thu COD', rec: o.reconciled ? 'Đã đối soát' : 'Chưa đối soát' })).reverse()
  const count = (t: string) => db.list('order').filter((o) => o.channel === 'Nguồn khác' && (t === 'Trả hàng' ? o.returnStatus : o.status === t)).length
  return (
    <div className="flex flex-col h-full">
      <PageHeader title="Đơn hàng Nguồn khác"><button className="btn btn-primary" onClick={() => setForm(null)}><Plus size={16} />Thêm mới</button></PageHeader>
      <Tabs tabs={OTHER_TABS.map((t) => t)} value={tab} onChange={setTab} />
      <div className="px-4 pt-2 text-xs text-slate-500">{OTHER_TABS.map((t) => `${t}: ${count(t)}`).join(' · ')}</div>
      <DataTable rows={rows} searchKeys={['code', 'items', 'receiverPhone']} onRowClick={(r) => (r.status === 'Đơn nháp' ? setForm(r) : setOpen(r.id))}
        columns={[{ key: 'code', label: 'Mã đơn', type: 'code' }, { key: 'items', label: 'Hàng hóa' }, { key: 'deposit', label: 'Đặt cọc', type: 'money' }, { key: 'total', label: 'Tổng thanh toán', type: 'money' }, { key: 'cod', label: 'Còn phải thu COD', type: 'money' }, { key: 'date', label: 'Thời gian tạo đơn', type: 'datetime' }, { key: 'source', label: 'Nguồn đơn' }, { key: 'internalNote', label: 'Lời nhắn nội bộ' }, { key: 'creator', label: 'Người tạo đơn' }, { key: 'wh', label: 'Kho xuất' }, { key: 'codSt', label: 'Trạng thái thu COD' }, { key: 'rec', label: 'Trạng thái đối soát' }, { key: 'tags', label: 'Nhãn' }]} />
      {open && <OrderDetail id={open} onClose={() => setOpen(null)} />}
      {form !== undefined && <DeliveryOrderForm row={form} onClose={() => setForm(undefined)} />}
    </div>
  )
}

export function DeliveryOrderForm({ row, onClose }: { row: Row | null; onClose: () => void }) {
  const [v, setV] = useState<any>(row || { lines: [], channel: 'Nguồn khác', delivery: true, payMethod: 'COD', employeeId: 'e1', warehouseId: 'w1', shippingFee: 0, deposit: 0, discount: 0, shippingPartnerId: 'sp1', source: '' })
  const set = (k: string, x: any) => setV({ ...v, [k]: x })
  const [q, setQ] = useState('')
  const res = q ? api.list('item').filter((i) => !i.system && i.name.toLowerCase().includes(q.toLowerCase())).slice(0, 8) : []
  const { subtotal, total, due } = calc(v)
  const save = (mode: 'draft' | 'new') => {
    if (!v.lines.length) return toast('Vui lòng chọn hàng hóa')
    if (mode === 'new' && (!v.receiverName || !v.receiverPhone)) return toast('Vui lòng nhập người nhận và SĐT')
    saveOrder(v, mode); toast('Lưu đơn hàng thành công'); onClose()
  }
  const inp = (k: string, l: string, type = 'text') => <div><div className="mb-1 text-slate-600">{l}</div><input type={type} className={`input ${type === 'number' ? 'text-right' : ''}`} value={v[k] ?? ''} onChange={(e) => set(k, type === 'number' ? Number(e.target.value) : e.target.value)} /></div>
  return (
    <Modal title={row ? `Đơn hàng ${row.code}` : 'Thêm đơn hàng'} onClose={onClose} width={1100}
      footer={<><button className="btn" onClick={onClose}>Hủy</button><button className="btn btn-outline-primary" onClick={() => save('draft')}>Lưu nháp</button><button className="btn btn-primary" onClick={() => save('new')}>Tạo đơn</button></>}>
      <div className="grid grid-cols-[1fr_340px] gap-5">
        <div>
          <div className="relative mb-3"><input className="input" placeholder="Tìm hàng hóa theo tên" value={q} onChange={(e) => setQ(e.target.value)} />
            {res.length > 0 && <div className="absolute z-20 top-10 left-0 right-0 card shadow-lg border border-slate-200">{res.map((i) => <div key={i.id} className="px-3 py-2 hover:bg-brand-50 cursor-pointer flex justify-between" onClick={() => { set('lines', [...v.lines, { itemId: i.id, name: i.name, unit: api.get('unit', i.unitId)?.name, qty: 1, price: i.price }]); setQ('') }}><span>{i.name} <span className="text-xs text-slate-400">Tồn {onHand(i.id)}</span></span><span>{fmtMoney(i.price)}</span></div>)}</div>}</div>
          <table className="tbl w-full"><thead><tr><th>Hàng hóa</th><th className="w-24">SL</th><th className="w-32">Đơn giá</th><th className="w-28">CK</th><th className="text-right!">Thành tiền</th><th /></tr></thead>
            <tbody>{v.lines.map((l: Line, i: number) => { const u = (p: any) => set('lines', v.lines.map((x: Line, j: number) => (j === i ? { ...x, ...p } : x))); return <tr key={i}><td>{l.name}</td><td><input type="number" className="input h-8" value={l.qty} onChange={(e) => u({ qty: Number(e.target.value) })} /></td><td><input type="number" className="input h-8" value={l.price} onChange={(e) => u({ price: Number(e.target.value) })} /></td><td><input type="number" className="input h-8" value={l.discount || 0} onChange={(e) => u({ discount: Number(e.target.value) })} /></td><td className="text-right">{fmtMoney(lineAmount(l))}</td><td><button className="text-red-500" onClick={() => set('lines', v.lines.filter((_: any, j: number) => j !== i))}><Trash2 size={14} /></button></td></tr> })}</tbody></table>
          <div className="grid grid-cols-3 gap-3 mt-4">
            {inp('receiverName', 'Tên người nhận *')}{inp('receiverPhone', 'SĐT người nhận *')}
            <div><div className="mb-1 text-slate-600">Khách hàng</div><select className="input" value={v.customerId || ''} onChange={(e) => { const c = api.get('customer', e.target.value); setV({ ...v, customerId: e.target.value, receiverName: v.receiverName || c?.name, receiverPhone: v.receiverPhone || c?.phone, receiverAddress: v.receiverAddress || c?.address }) }}><option value="">Khách lẻ</option>{api.list('customer').map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
            <div className="col-span-3">{inp('receiverAddress', 'Địa chỉ nhận hàng')}</div>
            <div><div className="mb-1 text-slate-600">Nguồn đơn</div><select className="input" value={v.source} onChange={(e) => set('source', e.target.value)}><option value="" />{api.list('orderSource').map((s) => <option key={s.id}>{s.name}</option>)}</select></div>
            <div><div className="mb-1 text-slate-600">Kho xuất</div><select className="input" value={v.warehouseId} onChange={(e) => set('warehouseId', e.target.value)}>{api.list('warehouse').map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}</select></div>
            <div><div className="mb-1 text-slate-600">Nhân viên</div><select className="input" value={v.employeeId} onChange={(e) => set('employeeId', e.target.value)}>{api.list('employee').map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}</select></div>
            {inp('internalNote', 'Lời nhắn nội bộ')}{inp('note', 'Ghi chú cho ĐVVC')}{inp('tags', 'Nhãn')}
          </div>
        </div>
        <div className="space-y-3 bg-slate-50 p-4 rounded-lg">
          <div className="font-semibold">Vận chuyển</div>
          <div><div className="mb-1 text-slate-600">Đơn vị vận chuyển</div><select className="input" value={v.shippingPartnerId} onChange={(e) => set('shippingPartnerId', e.target.value)}>{api.list('shippingPartner').map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></div>
          {inp('trackingCode', 'Mã vận đơn')}{inp('weight', 'Khối lượng (gr)', 'number')}
          <div className="font-semibold pt-2">Thanh toán</div>
          <div className="flex justify-between"><span>Tổng tiền hàng</span><span>{fmtMoney(subtotal)}</span></div>
          {inp('discount', 'Chiết khấu', 'number')}{inp('shippingFee', 'Phí giao hàng thu khách', 'number')}{inp('shipCost', 'Phí giao hàng trả ĐVVC', 'number')}{inp('deposit', 'Đặt cọc', 'number')}
          <div className="flex justify-between font-bold"><span>Tổng thanh toán</span><span>{fmtMoney(total)}</span></div>
          <div className="flex justify-between font-bold text-brand"><span>Còn phải thu (COD)</span><span>{fmtMoney(due)}</span></div>
        </div>
      </div>
    </Modal>
  )
}

export function DeliveryFailed({ otherOnly }: { otherOnly?: boolean }) {
  const db = useDB()
  const [tab, setTab] = useState('Tất cả')
  const [open, setOpen] = useState<string | null>(null)
  const TABS = ['Tất cả', 'Đang trả cho người bán', 'Đã trả cho người bán', 'Trả hàng không thành công', 'Khác (Thất lạc, hư hỏng)']
  const rows = db.list('order').filter((o) => o.status === 'Giao hàng không thành công' && (!otherOnly || o.channel === 'Nguồn khác') && (tab === 'Tất cả' || o.failStatus === tab))
    .map((o) => ({ ...o, items: itemsText(o), sp: api.get('shippingPartner', o.shippingPartnerId)?.name, codSt: o.codCollected ? 'Đã thu COD' : 'Chưa thu COD', rec: o.reconciled ? 'Đã đối soát' : 'Chưa đối soát' }))
  return (
    <div className="flex flex-col h-full">
      <PageHeader title="Giao hàng không thành công" />
      <Tabs tabs={TABS} value={tab} onChange={setTab} />
      <DataTable rows={rows} onRowClick={(r) => setOpen(r.id)}
        actions={(r) => <select className="input h-8 w-44" value={r.failStatus || ''} onChange={(e) => { api.update('order', r.id, { failStatus: e.target.value }); if (e.target.value === 'Đã trả cho người bán') { const { postStock } = require_stock(); postStock(r.id + '_back', r.code, 'return', new Date().toISOString(), r.lines, 1, r.warehouseId) } }}>{TABS.slice(1).map((t) => <option key={t}>{t}</option>)}</select>}
        columns={[{ key: 'code', label: 'Mã đơn', type: 'code' }, { key: 'items', label: 'Hàng hóa' }, { key: 'sp', label: 'Đơn vị vận chuyển' }, { key: 'failReason', label: 'Lý do giao hàng không thành công' }, { key: 'failStatus', label: 'Trạng thái hàng hoàn' }, { key: 'carrierStatus', label: 'Trạng thái của ĐVVC' }, { key: 'total', label: 'Tổng thanh toán', type: 'money' }, ...(otherOnly ? [{ key: 'source', label: 'Nguồn đơn' }, { key: 'codSt', label: 'Trạng thái thu COD' }] : []), { key: 'rec', label: 'Trạng thái đối soát' }, { key: 'tags', label: 'Nhãn' }]} />
      {open && <OrderDetail id={open} onClose={() => setOpen(null)} />}
    </div>
  )
}
import * as stockMod from '../data/stock'
const require_stock = () => stockMod
