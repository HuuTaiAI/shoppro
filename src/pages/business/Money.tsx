import { ChevronDown, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { DataTable } from '../../components/DataTable'
import { PAY_KINDS, PaymentForm } from '../../components/PaymentForm'
import { usePeriod } from '../../components/PeriodPicker'
import { Confirm, Modal, PageHeader, Tabs, toast } from '../../components/ui'
import { inRange } from '../../data/period'
import { api, fmtMoney, nextCode, useDB, type Row } from '../../data/store'
import { onHand, postStock } from '../../data/stock'

export const cashBalance = (until?: string) => api.list('payment').filter((p) => p.method === 'Tiền mặt' && (!until || p.date <= until)).reduce((a, p) => a + (p.kind === 'Thu' ? 1 : -1) * Number(p.amount), 0) + Number(api.list('openingDebt').find((x) => x.kind === 'cash')?.amount || 0)
export const bankBalance = () => api.list('payment').filter((p) => p.method !== 'Tiền mặt' && p.method !== 'Nội bộ').reduce((a, p) => a + (p.kind === 'Thu' ? 1 : -1) * Number(p.amount), 0) + Number(api.list('openingDebt').find((x) => x.kind === 'bank')?.amount || 0)

export function MoneyManagement() {
  const db = useDB()
  const [form, setForm] = useState<{ type: string; row?: Row } | null>(null)
  const [menu, setMenu] = useState(false)
  const [sel, setSel] = useState<string[]>([])
  const [del, setDel] = useState(false)
  const [kind, setKind] = useState('')
  const { range, el } = usePeriod('Tháng này')
  const rows = db.list('payment').filter((p) => inRange(p.date, range) && (!kind || p.kind === kind)).map((p): Row => ({ ...p, vt: p.voucherType || (p.kind === 'Thu' ? 'Phiếu thu' : 'Phiếu chi') })).reverse()
  const thu = rows.filter((r) => r.kind === 'Thu').reduce((a, r) => a + r.amount, 0), chi = rows.filter((r) => r.kind === 'Chi').reduce((a, r) => a + r.amount, 0)
  return (
    <div className="flex flex-col h-full">
      <PageHeader title="Thu chi">
        <div className="relative"><button className="btn btn-primary" onClick={() => setMenu(!menu)}><Plus size={16} />Thêm phiếu<ChevronDown size={14} /></button>
          {menu && <div className="absolute right-0 top-10 z-20 card shadow-lg border border-slate-200 w-52">{Object.keys(PAY_KINDS).map((k) => <button key={k} className="block w-full text-left px-3 py-2 hover:bg-slate-50" onClick={() => { setForm({ type: k }); setMenu(false) }}>{k}</button>)}</div>}</div>
      </PageHeader>
      <div className="grid grid-cols-4 gap-3 px-4 pt-3">
        {[['Tổng thu', thu, 'text-green-600'], ['Tổng chi', chi, 'text-red-600'], ['Tồn quỹ tiền mặt', cashBalance(), 'text-brand'], ['Tồn quỹ tiền gửi', bankBalance(), 'text-brand']].map(([l, v, c]) => <div key={l as string} className="card p-3"><div className="text-slate-500">{l}</div><div className={`text-lg font-semibold ${c}`}>{fmtMoney(v)}</div></div>)}
      </div>
      <DataTable rows={rows} selected={sel} onSelect={setSel} searchKeys={['code', 'partnerName', 'desc', 'ref']} leftTools={<>{el}<select className="input w-32" value={kind} onChange={(e) => setKind(e.target.value)}><option value="">Thu và chi</option><option>Thu</option><option>Chi</option></select>{sel.length > 0 && <button className="btn text-red-600" onClick={() => setDel(true)}><Trash2 size={16} />Xóa</button>}</>}
        onRowClick={(r) => setForm({ type: r.voucherType || (r.kind === 'Thu' ? 'Phiếu thu tiền mặt' : 'Phiếu chi tiền mặt'), row: r })}
        columns={[{ key: 'code', label: 'Số phiếu', type: 'code' }, { key: 'date', label: 'Thời gian', type: 'datetime' }, { key: 'ref', label: 'Tham chiếu' }, { key: 'partnerName', label: 'Đối tượng' }, { key: 'amount', label: 'Tổng tiền', type: 'money' }, { key: 'method', label: 'Hình thức' }, { key: 'vt', label: 'Loại phiếu' }, { key: 'desc', label: 'Diễn giải' }]} />
      {form && <PaymentForm type={form.type} row={form.row} onClose={() => setForm(null)} />}
      {del && <Confirm text={`Xóa ${sel.length} phiếu?`} onNo={() => setDel(false)} onYes={() => { api.remove('payment', sel); setSel([]); setDel(false); toast('Xóa thành công') }} />}
    </div>
  )
}

const DENOMS = [500000, 200000, 100000, 50000, 20000, 10000, 5000, 2000, 1000, 500]
export function CashAudit() {
  const db = useDB()
  const [form, setForm] = useState<Row | null | undefined>(undefined)
  const { range, el } = usePeriod('Tháng này')
  const rows = db.list('cashAudit').filter((r) => inRange(r.date, range)).reverse()
  return (
    <div className="flex flex-col h-full">
      <PageHeader title="Kiểm kê quỹ tiền mặt"><button className="btn btn-primary" onClick={() => setForm(null)}><Plus size={16} />Thêm kiểm kê</button></PageHeader>
      <DataTable rows={rows} leftTools={el} onRowClick={setForm}
        columns={[{ key: 'date', label: 'Thời gian', type: 'datetime' }, { key: 'code', label: 'Tham chiếu', type: 'code' }, { key: 'until', label: 'Kiểm kê đến ngày', type: 'date' }, { key: 'purpose', label: 'Mục đích' }, { key: 'counted', label: 'Số kiểm kê', type: 'money' }, { key: 'book', label: 'Số sổ sách', type: 'money' }, { key: 'diff', label: 'Chênh lệch', type: 'money' }, { key: 'status', label: 'Trạng thái' }]} />
      {form !== undefined && <CashAuditForm row={form} onClose={() => setForm(undefined)} />}
    </div>
  )
}
function CashAuditForm({ row, onClose }: { row: Row | null; onClose: () => void }) {
  const [v, setV] = useState<any>(row || { date: new Date().toISOString().slice(0, 16), until: new Date().toISOString().slice(0, 10), purpose: 'Kiểm kê định kỳ', counts: {}, status: 'Chưa xử lý' })
  const counted = DENOMS.reduce((a, d) => a + d * (Number(v.counts[d]) || 0), 0)
  const book = cashBalance(v.until + 'T23:59:59')
  const save = (process: boolean) => {
    const data = { ...v, counted, book, diff: counted - book, date: new Date(v.date).toISOString(), status: process ? 'Đã xử lý' : v.status }
    let s: Row; if (row) { api.update('cashAudit', row.id, data); s = api.get('cashAudit', row.id)! } else s = api.insert('cashAudit', data, 'Kiểm kê quỹ')
    if (process && counted !== book && !api.find('payment', (p) => p.refId === s.id)) api.insert('payment', { kind: counted > book ? 'Thu' : 'Chi', type: 'Xử lý chênh lệch kiểm kê quỹ', date: new Date().toISOString(), amount: Math.abs(counted - book), method: 'Tiền mặt', partnerType: 'Khác', partnerName: '', refId: s.id, ref: s.code, desc: `Xử lý chênh lệch ${s.code}` }, counted > book ? 'Phiếu thu tiền' : 'Phiếu chi tiền')
    toast('Lưu dữ liệu thành công'); onClose()
  }
  return (
    <Modal title="Kiểm kê quỹ tiền mặt" onClose={onClose} width={720} footer={<><button className="btn" onClick={onClose}>Hủy</button><button className="btn btn-outline-primary" onClick={() => save(false)}>Lưu</button><button className="btn btn-primary" onClick={() => save(true)}>Lưu và xử lý chênh lệch</button></>}>
      <div className="grid grid-cols-3 gap-3 mb-4">
        <div><div className="mb-1">Thời gian</div><input type="datetime-local" className="input" value={v.date.slice(0, 16)} onChange={(e) => setV({ ...v, date: e.target.value })} /></div>
        <div><div className="mb-1">Kiểm kê đến ngày</div><input type="date" className="input" value={v.until} onChange={(e) => setV({ ...v, until: e.target.value })} /></div>
        <div><div className="mb-1">Mục đích</div><input className="input" value={v.purpose} onChange={(e) => setV({ ...v, purpose: e.target.value })} /></div>
      </div>
      <table className="tbl w-full"><thead><tr><th>Mệnh giá</th><th className="w-32">Số tờ</th><th className="text-right!">Thành tiền</th></tr></thead>
        <tbody>{DENOMS.map((d) => <tr key={d}><td>{fmtMoney(d)}</td><td><input type="number" className="input h-8" value={v.counts[d] || ''} onChange={(e) => setV({ ...v, counts: { ...v.counts, [d]: Number(e.target.value) } })} /></td><td className="text-right">{fmtMoney(d * (v.counts[d] || 0))}</td></tr>)}</tbody></table>
      <div className="ml-auto w-72 mt-3 space-y-1"><div className="flex justify-between"><span>Số kiểm kê</span><b>{fmtMoney(counted)}</b></div><div className="flex justify-between"><span>Số sổ sách</span><b>{fmtMoney(book)}</b></div><div className="flex justify-between"><span>Chênh lệch</span><b className={counted - book < 0 ? 'text-red-600' : 'text-green-600'}>{fmtMoney(counted - book)}</b></div></div>
    </Modal>
  )
}

export function OpeningEntry() {
  const db = useDB()
  const TABS = ['Tồn kho hàng hóa', 'Quỹ tiền', 'Công nợ nhà cung cấp', 'Công nợ nhân viên (Đang phát triển)', 'Công nợ khách hàng', 'Công nợ đối tác vận chuyển']
  const [tab, setTab] = useState(TABS[0])
  const [edit, setEdit] = useState<{ table: string; row: Row } | null>(null)
  const debtOf = (kind: string, id: string) => db.list('openingDebt').find((x) => x.kind === kind && x.partnerId === id)
  return (
    <div className="flex flex-col h-full">
      <PageHeader title="Nhập số dư ban đầu" />
      <Tabs tabs={TABS} value={tab} onChange={setTab} />
      {tab === 'Tồn kho hàng hóa' && <OpeningStock />}
      {tab === 'Quỹ tiền' && <div className="card m-4 p-5 max-w-xl space-y-3">{[['cash', 'Tiền mặt'], ['bank', 'Tiền gửi ngân hàng']].map(([k, l]) => <div key={k} className="flex items-center justify-between">{l}<input type="number" className="input w-56 text-right" defaultValue={debtOf(k, '')?.amount || db.list('openingDebt').find((x) => x.kind === k)?.amount || 0} onBlur={(e) => { const ex = db.list('openingDebt').find((x) => x.kind === k); if (ex) api.update('openingDebt', ex.id, { amount: Number(e.target.value) }); else api.insert('openingDebt', { kind: k, amount: Number(e.target.value) }); toast('Đã lưu') }} /></div>)}</div>}
      {tab.startsWith('Công nợ nhân viên') && <div className="p-10 text-center text-slate-500">Tính năng đang phát triển.</div>}
      {['Công nợ nhà cung cấp', 'Công nợ khách hàng', 'Công nợ đối tác vận chuyển'].includes(tab) && (() => {
        const table = tab === 'Công nợ nhà cung cấp' ? 'vendor' : tab === 'Công nợ khách hàng' ? 'customer' : 'shippingPartner'
        const rows = db.list(table).map((r) => ({ ...r, debt: debtOf(table, r.id)?.amount || 0, debt2: debtOf(table, r.id)?.amount2 || 0 }))
        return <DataTable rows={rows} selectable={false} onRowClick={(r) => setEdit({ table, row: r })}
          toolbar={<button className="btn btn-primary" onClick={() => rows[0] && setEdit({ table, row: rows[0] })}>Nhập công nợ</button>}
          columns={table === 'shippingPartner' ? [{ key: 'code', label: 'Mã đối tác vận chuyển', type: 'code' }, { key: 'name', label: 'Tên đối tác vận chuyển' }, { key: 'debt', label: 'Cửa hàng nợ đối tác', type: 'money' }, { key: 'debt2', label: 'Đối tác nợ cửa hàng', type: 'money' }] : [{ key: 'code', label: table === 'vendor' ? 'Mã nhà cung cấp' : 'Mã khách hàng', type: 'code' }, { key: 'name', label: table === 'vendor' ? 'Tên nhà cung cấp' : 'Tên khách hàng' }, { key: 'debt', label: 'Số nợ ban đầu', type: 'money' }]} />
      })()}
      {edit && <DebtForm {...edit} onClose={() => setEdit(null)} />}
    </div>
  )
}
function DebtForm({ table, row, onClose }: { table: string; row: Row; onClose: () => void }) {
  const ex = api.list('openingDebt').find((x) => x.kind === table && x.partnerId === row.id)
  const [id, setId] = useState(row.id)
  const [a, setA] = useState(ex?.amount || 0)
  const [b, setB] = useState(ex?.amount2 || 0)
  return (
    <Modal title="Nhập công nợ ban đầu" width={480} onClose={onClose} footer={<><button className="btn" onClick={onClose}>Hủy</button><button className="btn btn-primary" onClick={() => { const e = api.list('openingDebt').find((x) => x.kind === table && x.partnerId === id); if (e) api.update('openingDebt', e.id, { amount: a, amount2: b }); else api.insert('openingDebt', { kind: table, partnerId: id, amount: a, amount2: b }); toast('Đã lưu'); onClose() }}>Lưu</button></>}>
      <div className="space-y-3"><select className="input" value={id} onChange={(e) => setId(e.target.value)}>{api.list(table).map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select>
        <div><div className="mb-1">{table === 'shippingPartner' ? 'Cửa hàng nợ đối tác' : 'Số nợ ban đầu'}</div><input type="number" className="input text-right" value={a} onChange={(e) => setA(Number(e.target.value))} /></div>
        {table === 'shippingPartner' && <div><div className="mb-1">Đối tác nợ cửa hàng</div><input type="number" className="input text-right" value={b} onChange={(e) => setB(Number(e.target.value))} /></div>}</div>
    </Modal>
  )
}
function OpeningStock() {
  const db = useDB()
  const rows = db.list('item').filter((i) => !i.system && i.type !== 'Hàng hóa dịch vụ').map((i) => { const m = db.list('stockMove').find((x) => x.refId === 'open_' + i.id || (x.kind === 'opening' && x.itemId === i.id)); return { ...i, oq: m?.qty || 0, oc: m?.cost || 0, ov: (m?.qty || 0) * (m?.cost || 0), now: onHand(i.id) } })
  const [edit, setEdit] = useState<Row | null>(null)
  const [q, setQ] = useState(0); const [c, setC] = useState(0)
  return <>
    <DataTable rows={rows} selectable={false} onRowClick={(r) => { setEdit(r); setQ(r.oq); setC(r.oc) }}
      columns={[{ key: 'code', label: 'Mã hàng hóa', type: 'code' }, { key: 'name', label: 'Tên hàng hóa' }, { key: 'oq', label: 'Số lượng tồn đầu', align: 'right' }, { key: 'oc', label: 'Đơn giá', type: 'money' }, { key: 'ov', label: 'Giá trị tồn', type: 'money' }, { key: 'now', label: 'Tồn hiện tại', align: 'right' }]} />
    {edit && <Modal title={`Tồn kho ban đầu - ${edit.name}`} width={460} onClose={() => setEdit(null)} footer={<><button className="btn" onClick={() => setEdit(null)}>Hủy</button><button className="btn btn-primary" onClick={() => { ;(api as any)._set('stockMove', api.list('stockMove').filter((m) => !(m.kind === 'opening' && m.itemId === edit.id))); postStock('open_' + edit.id, 'Tồn đầu kỳ', 'opening', '2000-01-01T00:00:00.000Z', [{ itemId: edit.id, qty: q, cost: c }], 1); toast('Đã lưu'); setEdit(null) }}>Lưu</button></>}>
      <div className="space-y-3"><div><div className="mb-1">Số lượng</div><input type="number" className="input text-right" value={q} onChange={(e) => setQ(Number(e.target.value))} /></div><div><div className="mb-1">Đơn giá</div><input type="number" className="input text-right" value={c} onChange={(e) => setC(Number(e.target.value))} /></div></div>
    </Modal>}
    <span className="hidden">{nextCode('x', true)}</span>
  </>
}
