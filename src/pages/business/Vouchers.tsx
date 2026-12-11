import { Plus, Printer, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { DataTable } from '../../components/DataTable'
import { usePeriod } from '../../components/PeriodPicker'
import { Confirm, Modal, PageHeader, toast } from '../../components/ui'
import { inRange } from '../../data/period'
import { api, fmtMoney, nextCode, useDB, type Row } from '../../data/store'
import { avgCost, onHand, postStock, unpostStock } from '../../data/stock'

const F = ({ l, children }: any) => <div><div className="mb-1 text-slate-600">{l}</div>{children}</div>

type Kind = 'inward' | 'outward' | 'transfer' | 'audit'
const CFG: Record<Kind, { title: string; codeKind: string; types: string[] }> = {
  inward: { title: 'Nhập kho', codeKind: 'Nhập kho', types: ['Nhập kho mua hàng', 'Nhập kho hàng trả lại', 'Nhập kho khác'] },
  outward: { title: 'Xuất kho', codeKind: 'Xuất kho', types: ['Xuất kho bán hàng', 'Xuất trả nhà cung cấp', 'Xuất hủy', 'Xuất kho khác'] },
  transfer: { title: 'Chuyển kho', codeKind: 'Chuyển kho', types: ['Chuyển kho nội bộ'] },
  audit: { title: 'Kiểm kê kho', codeKind: 'Kiểm kê kho', types: ['Kiểm kê toàn bộ', 'Kiểm kê theo nhóm hàng', 'Kiểm kê một số hàng hóa'] },
}

const COLS: Record<Kind, any[]> = {
  inward: [{ key: 'code', label: 'Số phiếu', type: 'code' }, { key: 'invoiceNo', label: 'Số hóa đơn' }, { key: 'date', label: 'Thời gian', type: 'datetime' }, { key: 'partner', label: 'Đối tượng' }, { key: 'total', label: 'Tổng thanh toán', type: 'money' }, { key: 'value', label: 'Giá trị nhập kho', type: 'money' }, { key: 'payMethod', label: 'Hình thức TT' }, { key: 'type', label: 'Loại phiếu' }, { key: 'creator', label: 'Người lập' }, { key: 'desc', label: 'Diễn giải' }],
  outward: [{ key: 'code', label: 'Số phiếu', type: 'code' }, { key: 'date', label: 'Thời gian', type: 'datetime' }, { key: 'partner', label: 'Đối tượng' }, { key: 'value', label: 'Tổng tiền hàng', type: 'money' }, { key: 'tax', label: 'Tiền thuế', type: 'money' }, { key: 'total', label: 'Tổng thanh toán', type: 'money' }, { key: 'payMethod', label: 'Hình thức TT' }, { key: 'type', label: 'Loại phiếu' }, { key: 'creator', label: 'Người lập' }, { key: 'desc', label: 'Diễn giải' }],
  transfer: [{ key: 'code', label: 'Số phiếu', type: 'code' }, { key: 'date', label: 'Thời gian', type: 'datetime' }, { key: 'partner', label: 'Đối tượng' }, { key: 'value', label: 'Tổng tiền', type: 'money' }, { key: 'fromWh', label: 'Kho xuất' }, { key: 'toWh', label: 'Kho nhập' }, { key: 'desc', label: 'Diễn giải' }],
  audit: [{ key: 'date', label: 'Ngày giờ kiểm kê', type: 'datetime' }, { key: 'code', label: 'Số phiếu kiểm kê', type: 'code' }, { key: 'wh', label: 'Kho kiểm kê' }, { key: 'type', label: 'Loại kiểm kê' }, { key: 'over', label: 'Thừa', align: 'right' }, { key: 'short', label: 'Thiếu', align: 'right' }, { key: 'desc', label: 'Diễn giải' }, { key: 'status', label: 'Trạng thái' }],
}

export function VoucherList({ kind }: { kind: Kind }) {
  const db = useDB()
  const c = CFG[kind]
  const [form, setForm] = useState<Row | null | undefined>(undefined)
  const [del, setDel] = useState<string[] | null>(null)
  const [sel, setSel] = useState<string[]>([])
  const { range, el } = usePeriod('Tháng này')
  const rows = db.list(kind).filter((r) => inRange(r.date, range)).map((r) => ({
    ...r, partner: r.partnerName, creator: api.get('employee', r.employeeId)?.name || 'Quản trị', wh: api.get('warehouse', r.warehouseId)?.name,
    fromWh: api.get('warehouse', r.fromWarehouseId)?.name, toWh: api.get('warehouse', r.toWarehouseId)?.name,
  })).reverse()
  return (
    <div className="flex flex-col h-full">
      <PageHeader title={c.title}>{kind === 'inward' && <button className="btn btn-outline-primary" onClick={() => toast('Chọn phiếu rồi bấm In tem mã trong màn hình Hàng hóa')}><Printer size={16} />In tem mã</button>}<button className="btn btn-primary" onClick={() => setForm(null)}><Plus size={16} />Thêm mới</button></PageHeader>
      <DataTable rows={rows} columns={COLS[kind]} selected={sel} onSelect={setSel} searchKeys={['code', 'partner', 'desc', 'invoiceNo']} leftTools={<>{el}{sel.length > 0 && <button className="btn text-red-600" onClick={() => setDel(sel)}><Trash2 size={16} />Xóa</button>}</>} onRowClick={setForm} />
      {form !== undefined && <VoucherForm kind={kind} row={form} onClose={() => setForm(undefined)} />}
      {del && <Confirm text={`Xóa ${del.length} phiếu đã chọn?`} onNo={() => setDel(null)} onYes={() => { del.forEach((id) => { unpostStock(id); unpostStock(id + '_to') }); api.remove(kind, del); setSel([]); setDel(null); toast('Xóa thành công') }} />}
    </div>
  )
}

function VoucherForm({ kind, row, onClose }: { kind: Kind; row: Row | null; onClose: () => void }) {
  const c = CFG[kind]
  const [v, setV] = useState<any>(row || { date: new Date().toISOString().slice(0, 16), type: c.types[0], warehouseId: 'w1', fromWarehouseId: 'w1', toWarehouseId: '', lines: [], payMethod: 'Chưa thanh toán', code: nextCode(c.codeKind, true), status: 'Chưa hoàn thành', employeeId: 'e1' })
  const set = (k: string, x: any) => setV({ ...v, [k]: x })
  const [q, setQ] = useState('')
  const res = q ? api.list('item').filter((i) => !i.system && i.type !== 'Hàng hóa dịch vụ' && [i.name, i.code, i.barcode].some((x) => String(x || '').toLowerCase().includes(q.toLowerCase()))).slice(0, 8) : []
  const wh = kind === 'transfer' ? v.fromWarehouseId : v.warehouseId
  const addItem = (i: Row) => { set('lines', [...v.lines, { itemId: i.id, name: i.name, code: i.code, unit: api.get('unit', i.unitId)?.name, qty: kind === 'audit' ? onHand(i.id, wh) : 1, sys: onHand(i.id, wh), price: kind === 'inward' ? (i.cost || 0) : kind === 'outward' ? i.price : avgCost(i.id), vat: 0 }]); setQ('') }
  const loadAll = () => setV({ ...v, lines: api.list('item').filter((i) => !i.system && i.type !== 'Hàng hóa dịch vụ' && (v.type !== 'Kiểm kê theo nhóm hàng' || i.categoryId === v.categoryId)).map((i) => ({ itemId: i.id, name: i.name, code: i.code, unit: api.get('unit', i.unitId)?.name, sys: onHand(i.id, wh), qty: onHand(i.id, wh), price: avgCost(i.id) })) })
  const value = v.lines.reduce((a: number, l: any) => a + l.qty * l.price, 0)
  const tax = v.lines.reduce((a: number, l: any) => a + (l.qty * l.price * (l.vat || 0)) / 100, 0)
  const partnerTable = kind === 'inward' || v.type === 'Xuất trả nhà cung cấp' ? 'vendor' : 'customer'
  const save = (complete = false) => {
    if (!v.lines.length) return toast('Vui lòng chọn hàng hóa')
    if (kind === 'transfer' && (!v.toWarehouseId || v.toWarehouseId === v.fromWarehouseId)) return toast('Kho nhập phải khác kho xuất')
    const data: any = { ...v, date: new Date(v.date).toISOString(), value, tax, total: value + tax, partnerName: api.get(partnerTable, v.partnerId)?.name || v.partnerName || '' }
    if (kind === 'audit') { data.over = v.lines.filter((l: any) => l.qty > l.sys).reduce((a: number, l: any) => a + l.qty - l.sys, 0); data.short = v.lines.filter((l: any) => l.qty < l.sys).reduce((a: number, l: any) => a + l.sys - l.qty, 0); if (complete) data.status = 'Đã hoàn thành' }
    let saved: Row
    if (row) { api.update(kind, row.id, data); saved = api.get(kind, row.id)! } else { data.code = nextCode(c.codeKind); saved = api.insert(kind, data) }
    const lines = v.lines.map((l: any) => ({ itemId: l.itemId, qty: l.qty, cost: l.price }))
    if (kind === 'inward') postStock(saved.id, saved.code, 'inward', saved.date, lines, 1, v.warehouseId)
    if (kind === 'outward') postStock(saved.id, saved.code, 'outward', saved.date, lines.map((l: any) => ({ ...l, cost: avgCost(l.itemId) })), -1, v.warehouseId)
    if (kind === 'transfer') { postStock(saved.id, saved.code, 'transfer', saved.date, lines, -1, v.fromWarehouseId); postStock(saved.id + '_to', saved.code, 'transfer', saved.date, lines, 1, v.toWarehouseId) }
    if (kind === 'audit' && data.status === 'Đã hoàn thành') postStock(saved.id, saved.code, 'audit', saved.date, v.lines.map((l: any) => ({ itemId: l.itemId, qty: l.qty - l.sys, cost: l.price })).filter((l: any) => l.qty !== 0), 1, v.warehouseId)
    if ((kind === 'inward' || kind === 'outward') && v.payMethod !== 'Chưa thanh toán' && !api.find('payment', (p) => p.refId === saved.id)) {
      const isIn = kind === 'inward' && v.type === 'Nhập kho mua hàng'
      const isOut = kind === 'outward' && v.type === 'Xuất kho bán hàng'
      if (isIn || isOut) api.insert('payment', { kind: isIn ? 'Chi' : 'Thu', type: isIn ? 'Chi trả nhà cung cấp' : 'Thu tiền bán hàng', budgetItemId: isIn ? 'bi3' : 'bi1', date: saved.date, amount: value + tax, method: v.payMethod, partnerType: isIn ? 'Nhà cung cấp' : 'Khách hàng', partnerId: v.partnerId, partnerName: data.partnerName, refId: saved.id, ref: saved.code, desc: `${isIn ? 'Chi' : 'Thu'} tiền ${saved.code}` }, isIn ? 'Phiếu chi tiền' : 'Phiếu thu tiền')
    }
    toast('Lưu dữ liệu thành công'); onClose()
  }
  const up = (i: number, p: any) => set('lines', v.lines.map((x: any, j: number) => (j === i ? { ...x, ...p } : x)))
  const whSel = (k: string) => <select className="input" value={v[k] || ''} onChange={(e) => set(k, e.target.value)}><option value="" />{api.list('warehouse').map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}</select>
  return (
    <Modal title={`${row ? '' : 'Thêm '}${c.title}${row ? ' ' + row.code : ''}`} onClose={onClose} width={1100}
      footer={<><button className="btn" onClick={onClose}>Hủy</button>{kind === 'audit' && <button className="btn btn-outline-primary" onClick={() => save(false)}>Lưu tạm</button>}<button className="btn btn-primary" onClick={() => save(true)}>{kind === 'audit' ? 'Hoàn thành kiểm kê' : 'Lưu'}</button></>}>
      <div className="grid grid-cols-4 gap-3 mb-4">
        <F l="Loại phiếu"><select className="input" value={v.type} onChange={(e) => set('type', e.target.value)}>{c.types.map((t) => <option key={t}>{t}</option>)}</select></F>
        <F l="Số phiếu"><input className="input" value={v.code} onChange={(e) => set('code', e.target.value)} /></F>
        <F l="Thời gian"><input type="datetime-local" className="input" value={(v.date || '').slice(0, 16)} onChange={(e) => set('date', e.target.value)} /></F>
        {kind === 'transfer' ? <><F l="Kho xuất">{whSel('fromWarehouseId')}</F><F l="Kho nhập">{whSel('toWarehouseId')}</F></> : <F l={kind === 'audit' ? 'Kho kiểm kê' : 'Kho'}>{whSel('warehouseId')}</F>}
        {(kind === 'inward' || kind === 'outward') && <F l={partnerTable === 'vendor' ? 'Nhà cung cấp' : 'Khách hàng'}><select className="input" value={v.partnerId || ''} onChange={(e) => set('partnerId', e.target.value)}><option value="" />{api.list(partnerTable).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></F>}
        {kind === 'inward' && <F l="Số hóa đơn"><input className="input" value={v.invoiceNo || ''} onChange={(e) => set('invoiceNo', e.target.value)} /></F>}
        {(kind === 'inward' || kind === 'outward') && <F l="Hình thức thanh toán"><select className="input" value={v.payMethod} onChange={(e) => set('payMethod', e.target.value)}>{['Chưa thanh toán', 'Tiền mặt', 'Chuyển khoản'].map((x) => <option key={x}>{x}</option>)}</select></F>}
        {kind === 'audit' && v.type === 'Kiểm kê theo nhóm hàng' && <F l="Nhóm hàng"><select className="input" value={v.categoryId || ''} onChange={(e) => set('categoryId', e.target.value)}><option value="" />{api.list('itemCategory').map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></F>}
        <div className="col-span-2"><F l="Diễn giải"><input className="input" value={v.desc || ''} onChange={(e) => set('desc', e.target.value)} /></F></div>
      </div>
      <div className="flex gap-2 mb-2"><div className="relative flex-1"><input className="input" placeholder="Tìm hàng hóa theo mã, tên, mã vạch để thêm" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && res[0] && addItem(res[0])} />
        {res.length > 0 && <div className="absolute z-20 top-10 left-0 right-0 card shadow-lg border border-slate-200">{res.map((i) => <div key={i.id} className="px-3 py-2 hover:bg-brand-50 cursor-pointer flex justify-between" onClick={() => addItem(i)}><span>{i.code} - {i.name}</span><span className="text-xs text-slate-500">Tồn {onHand(i.id, wh)}</span></div>)}</div>}</div>
        {kind === 'audit' && <button className="btn" onClick={loadAll}>Lấy tất cả hàng hóa</button>}
      </div>
      <table className="tbl w-full"><thead><tr><th>#</th><th>Mã hàng</th><th>Tên hàng</th><th>ĐVT</th>
        {kind === 'audit' ? <><th className="text-right!">Tồn sổ sách</th><th className="w-28">Tồn thực tế</th><th className="text-right!">Chênh lệch</th><th>Xử lý</th></> : <><th className="w-24">Số lượng</th><th className="w-32">{kind === 'inward' ? 'Đơn giá nhập' : kind === 'outward' ? 'Đơn giá' : 'Giá vốn'}</th>{kind === 'outward' && <th className="w-20">% Thuế</th>}<th className="text-right!">Thành tiền</th></>}<th /></tr></thead>
        <tbody>{v.lines.map((l: any, i: number) => <tr key={i}><td>{i + 1}</td><td>{l.code}</td><td>{l.name}</td><td>{l.unit}</td>
          {kind === 'audit' ? <><td className="text-right">{l.sys}</td><td><input type="number" className="input h-8" value={l.qty} onChange={(e) => up(i, { qty: Number(e.target.value) })} /></td><td className={`text-right ${l.qty - l.sys < 0 ? 'text-red-500' : l.qty - l.sys > 0 ? 'text-green-600' : ''}`}>{l.qty - l.sys}</td><td>{l.qty > l.sys ? 'Nhập kho' : l.qty < l.sys ? 'Xuất kho' : ''}</td></>
            : <><td><input type="number" className="input h-8" value={l.qty} onChange={(e) => up(i, { qty: Number(e.target.value) })} /></td><td><input type="number" className="input h-8" value={l.price} onChange={(e) => up(i, { price: Number(e.target.value) })} /></td>{kind === 'outward' && <td><input type="number" className="input h-8" value={l.vat || 0} onChange={(e) => up(i, { vat: Number(e.target.value) })} /></td>}<td className="text-right">{fmtMoney(l.qty * l.price)}</td></>}
          <td><button className="text-red-500" onClick={() => set('lines', v.lines.filter((_: any, j: number) => j !== i))}><Trash2 size={14} /></button></td></tr>)}</tbody></table>
      {kind !== 'audit' && <div className="ml-auto w-72 mt-3 space-y-1"><div className="flex justify-between"><span>Tổng tiền hàng</span><b>{fmtMoney(value)}</b></div>{kind === 'outward' && <div className="flex justify-between"><span>Tiền thuế</span><b>{fmtMoney(tax)}</b></div>}<div className="flex justify-between text-base"><span>Tổng thanh toán</span><b>{fmtMoney(value + tax)}</b></div></div>}
    </Modal>
  )
}

export function CalculatePrice() {
  const db = useDB()
  const [from, setFrom] = useState(new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().slice(0, 10))
  const [to, setTo] = useState(new Date().toISOString().slice(0, 10))
  const [done, setDone] = useState<Row[] | null>(null)
  const run = () => {
    const items = db.list('item').filter((i) => !i.system && i.type !== 'Hàng hóa dịch vụ')
    const res = items.map((i) => { const c = avgCost(i.id); api.update('item', i.id, { cost: c }); return { id: i.id, code: i.code, name: i.name, cost: c } })
    ;(api as any)._set('stockMove', api.list('stockMove').map((m) => (m.qty < 0 && m.date.slice(0, 10) >= from && m.date.slice(0, 10) <= to ? { ...m, cost: avgCost(m.itemId) } : m)))
    api.insert('notifications', { time: new Date().toISOString(), text: `Hoàn thành việc tính giá xuất kho từ ngày ${from} đến ngày ${to}` })
    setDone(res); toast('Tính giá xuất kho thành công')
  }
  return (
    <div className="flex flex-col h-full">
      <PageHeader title="Tính giá xuất kho" />
      <div className="card m-4 p-5 max-w-3xl">
        <div className="mb-3 text-slate-600">Phương pháp: <b>{db.settings().costMethod === 'max' ? 'Giá nhập hàng cao nhất' : 'Bình quân mỗi lần nhập'}</b> (đổi trong Thiết lập → Bán hàng)</div>
        <div className="flex items-center gap-3">Từ ngày<input type="date" className="input w-40" value={from} onChange={(e) => setFrom(e.target.value)} />Đến ngày<input type="date" className="input w-40" value={to} onChange={(e) => setTo(e.target.value)} /><button className="btn btn-primary" onClick={run}>Thực hiện</button></div>
      </div>
      {done && <DataTable rows={done} selectable={false} columns={[{ key: 'code', label: 'Mã hàng', type: 'code' }, { key: 'name', label: 'Tên hàng' }, { key: 'cost', label: 'Giá xuất kho', type: 'money' }]} />}
    </div>
  )
}
