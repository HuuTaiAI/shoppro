import { Download, Plus, Printer } from 'lucide-react'
import { useState } from 'react'
import { DataTable } from '../../components/DataTable'
import { OrderDetail, ReturnDialog, StatusPill } from '../../components/OrderDetail'
import { PaymentForm } from '../../components/PaymentForm'
import { Tabs, Toggle, toast } from '../../components/ui'
import { usePeriod } from '../../components/PeriodPicker'
import { inRange } from '../../data/period'
import { api, fmtMoney, useDB, type Row } from '../../data/store'
import { PosHeader } from './PosLayout'
import { APP_NAME } from '../../config/app'

function EmpFilter({ v, set }: { v: string; set: (x: string) => void }) {
  return <select className="input w-48" value={v} onChange={(e) => set(e.target.value)}><option value="">Tất cả nhân viên</option>{api.list('employee').map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}</select>
}

export function PosOrders() {
  const db = useDB()
  const [tab, setTab] = useState('Tất cả')
  const [emp, setEmp] = useState('')
  const [open, setOpen] = useState<string | null>(null)
  const { range, el } = usePeriod('Hôm nay')
  const rows = db.list('order').filter((o) => o.status !== 'Đơn nháp' && inRange(o.date, range) && (!emp || o.employeeId === emp) && (tab === 'Tất cả' || (tab === 'Tại cửa hàng' ? o.channel === 'Bán tại cửa hàng' : o.channel !== 'Bán tại cửa hàng')))
    .map((o) => ({ ...o, customerName: api.get('customer', o.customerId)?.name || 'Khách lẻ', remain: Math.max(0, o.total - (o.paid || 0) - (o.deposit || 0)), st: <StatusPill s={o.status} /> })).reverse()
  return (
    <>
      <PosHeader><span className="font-semibold text-lg">{APP_NAME}</span></PosHeader>
      <Tabs tabs={['Tất cả', 'Tại cửa hàng', 'Giao hàng']} value={tab} onChange={setTab} />
      <DataTable rows={rows} selectable={false} searchKeys={['code', 'customerName']} searchPlaceholder="Tìm kiếm mã đơn hàng, tên khách hàng" leftTools={<>{el}<EmpFilter v={emp} set={setEmp} /></>} onRowClick={(r) => setOpen(r.id)}
        columns={[{ key: 'code', label: 'Mã đơn hàng', type: 'code' }, { key: 'date', label: 'Thời gian tạo đơn', type: 'datetime' }, { key: 'channel', label: 'Nguồn đơn' }, { key: 'customerName', label: 'Khách hàng' }, { key: 'total', label: 'Tổng thanh toán', type: 'money' }, { key: 'payMethod', label: 'Hình thức' }, { key: 'deposit', label: 'Đặt cọc/Trả trước', type: 'money' }, { key: 'remain', label: 'Còn phải thu', type: 'money' }, { key: 'st', label: 'Trạng thái' }]} />
      {open && <OrderDetail id={open} onClose={() => setOpen(null)} />}
    </>
  )
}

export function PosReturns() {
  const db = useDB()
  const [tab, setTab] = useState('Đổi trả')
  const [ret, setRet] = useState<Row | null>(null)
  const orders = db.list('order').filter((o) => o.status === 'Đã hoàn thành' || o.status === 'Đã giao').map((o) => ({ ...o, customerName: api.get('customer', o.customerId)?.name || 'Khách lẻ', emp: api.get('employee', o.employeeId)?.name, st: o.returnStatus || 'Chưa đổi trả' })).reverse()
  const hist = db.list('returns').map((r) => ({ ...r, customerName: api.get('customer', r.customerId)?.name || 'Khách lẻ' })).reverse()
  return (
    <>
      <PosHeader><span className="font-semibold text-lg">Đổi trả hàng</span></PosHeader>
      <Tabs tabs={['Đổi trả', 'Lịch sử đổi trả hàng']} value={tab} onChange={setTab} />
      {tab === 'Đổi trả' ? (
        <DataTable rows={orders} selectable={false} searchKeys={['code', 'customerName']} searchPlaceholder="Tìm kiếm mã đơn hàng, tên KH, SĐT" onRowClick={setRet}
          columns={[{ key: 'code', label: 'Mã đơn hàng', type: 'code' }, { key: 'customerName', label: 'Khách hàng' }, { key: 'date', label: 'Thời gian tạo đơn', type: 'datetime' }, { key: 'total', label: 'Tổng thanh toán', type: 'money' }, { key: 'payMethod', label: 'Hình thức' }, { key: 'emp', label: 'NVBH' }, { key: 'note', label: 'Ghi chú' }, { key: 'st', label: 'Trạng thái' }]} />
      ) : (
        <DataTable rows={hist} selectable={false}
          columns={[{ key: 'code', label: 'Số phiếu', type: 'code' }, { key: 'orderCode', label: 'Mã đơn hàng' }, { key: 'customerName', label: 'Khách hàng' }, { key: 'date', label: 'Thời gian', type: 'datetime' }, { key: 'total', label: 'Giá trị hàng trả', type: 'money' }, { key: 'refund', label: 'Tiền trả khách', type: 'money' }, { key: 'method', label: 'Hình thức' }, { key: 'note', label: 'Ghi chú' }]} />
      )}
      {ret && <ReturnDialog o={ret} onClose={() => setRet(null)} />}
    </>
  )
}

export function PosMoney() {
  const db = useDB()
  const [tab, setTab] = useState('Phiếu thu')
  const [emp, setEmp] = useState('')
  const [form, setForm] = useState<{ type: string; row?: Row } | null>(null)
  const { range, el } = usePeriod('Hôm nay')
  const kind = tab === 'Phiếu thu' ? 'Thu' : 'Chi'
  const rows = db.list('payment').filter((p) => p.kind === kind && inRange(p.date, range) && (!emp || p.employeeId === emp)).reverse()
  return (
    <>
      <PosHeader><span className="font-semibold text-lg">Thu chi</span></PosHeader>
      <Tabs tabs={['Phiếu thu', 'Phiếu chi']} value={tab} onChange={setTab} />
      <DataTable rows={rows} selectable={false} searchKeys={['code', 'partnerName']} searchPlaceholder="Số chứng từ, tên người nộp" leftTools={<>{el}<EmpFilter v={emp} set={setEmp} /></>}
        toolbar={<button className="btn btn-primary" onClick={() => setForm({ type: kind === 'Thu' ? 'Phiếu thu tiền mặt' : 'Phiếu chi tiền mặt' })}><Plus size={16} />Thêm {tab.toLowerCase()}</button>}
        onRowClick={(r) => setForm({ type: r.voucherType, row: r })}
        columns={[{ key: 'date', label: `Thời gian ${kind.toLowerCase()}`, type: 'datetime' }, { key: 'code', label: 'Số chứng từ', type: 'code' }, { key: 'method', label: 'Hình thức' }, { key: 'type', label: `Loại ${kind.toLowerCase()}` }, { key: 'partnerName', label: kind === 'Thu' ? 'Thu từ' : 'Chi cho' }, { key: 'amount', label: `Số tiền ${kind.toLowerCase()}`, type: 'money' }, { key: 'desc', label: 'Diễn giải' }]} />
      {form && <PaymentForm type={form.type} row={form.row} onClose={() => setForm(null)} />}
    </>
  )
}

export function PosReport() {
  const db = useDB()
  const [tab, setTab] = useState('Báo cáo')
  const today = new Date().toISOString().slice(0, 10)
  const [from, setFrom] = useState(today + 'T00:00')
  const [to, setTo] = useState(today + 'T23:59')
  const [emp, setEmp] = useState('')
  const [hand, setHand] = useState<any>({ open: 0, counted: 0 })
  const inR = (d: string) => d >= new Date(from).toISOString() && d <= new Date(to).toISOString()
  const orders = db.list('order').filter((o) => o.status === 'Đã hoàn thành' && inR(o.date) && (!emp || o.employeeId === emp))
  const rets = db.list('returns').filter((r) => inR(r.date))
  const pays = db.list('payment').filter((p) => inR(p.date))
  const sum = (a: Row[], k: string) => a.reduce((s, x) => s + (Number(x[k]) || 0), 0)
  const by = (kind: string, m: string) => sum(pays.filter((p) => p.kind === kind && p.method === m), 'amount')
  const thu = sum(pays.filter((p) => p.kind === 'Thu'), 'amount'), chi = sum(pays.filter((p) => p.kind === 'Chi'), 'amount')
  const cashIn = by('Thu', 'Tiền mặt') - by('Chi', 'Tiền mặt')
  const endCash = Number(hand.open) + cashIn
  const qtySold = orders.reduce((a, o) => a + o.lines.reduce((b: number, l: any) => b + l.qty, 0), 0)
  const qtyRet = rets.reduce((a, r) => a + r.lines.reduce((b: number, l: any) => b + l.qty, 0), 0)
  const byItem: Record<string, { name: string; qty: number; amount: number }> = {}
  orders.forEach((o) => o.lines.forEach((l: any) => { byItem[l.itemId] = byItem[l.itemId] || { name: l.name, qty: 0, amount: 0 }; byItem[l.itemId].qty += l.qty; byItem[l.itemId].amount += l.qty * l.price - (l.discount || 0) }))
  const R = ({ l, a, b, bold }: any) => <div className={`flex justify-between py-1.5 ${bold ? 'font-semibold' : 'pl-3'}`}><span>{l}</span><span className="flex gap-10"><span>{a}</span>{b !== undefined && <span className="text-brand w-20 text-right">{fmtMoney(b)}</span>}</span></div>
  return (
    <>
      <PosHeader><span className="font-semibold text-lg">Báo cáo</span></PosHeader>
      <Tabs tabs={['Báo cáo', 'Doanh thu theo mặt hàng']} value={tab} onChange={setTab} />
      <div className="flex items-center gap-2 p-3">
        <input type="datetime-local" className="input w-52" value={from} onChange={(e) => setFrom(e.target.value)} />-<input type="datetime-local" className="input w-52" value={to} onChange={(e) => setTo(e.target.value)} />
        <EmpFilter v={emp} set={setEmp} /><button className="btn btn-outline-primary" onClick={() => api.touch()}>Lấy lại dữ liệu</button><div className="flex-1" />
        <button className="btn btn-outline-primary" onClick={() => toast('Đã xuất khẩu')}><Download size={16} />Xuất khẩu</button><button className="btn btn-primary w-24 justify-center" onClick={() => window.print()}><Printer size={16} />In</button>
      </div>
      {tab === 'Báo cáo' ? (
        <div className="grid grid-cols-3 gap-3 px-3 pb-3 flex-1 overflow-auto">
          <div className="card p-4"><div className="font-semibold text-base mb-3">🛍 Bán hàng</div>
            <R l="Đơn hàng" a={orders.length + rets.length} b={sum(orders, 'total')} bold /><R l="Đơn bán hàng" a={orders.length} b={sum(orders, 'total')} /><R l="Đơn đổi trả" a={rets.length} b={sum(rets, 'total')} />
            <div className="border-t border-slate-200 my-2" /><R l="Hàng hóa" a="" b={sum(orders, 'subtotal')} bold /><R l="Số lượng đã bán" a={qtySold} b={sum(orders, 'subtotal')} /><R l="Số lượng đổi trả" a={qtyRet} b={sum(rets, 'total')} />
          </div>
          <div className="card p-4"><div className="font-semibold text-base mb-3">💳 Thu chi</div>
            <R l="Thu" a="" b={thu} bold />{['Tiền mặt', 'Chuyển khoản', 'Ví điện tử', 'Thẻ'].map((m) => <R key={m} l={m} a="" b={by('Thu', m)} />)}
            <R l="Chi" a="" b={chi} bold /><R l="Công nợ" a="" b={sum(orders, 'debt')} bold />
          </div>
          <div className="card p-4 space-y-2"><div className="font-semibold text-base mb-3">💵 Bàn giao tiền</div>
            <div className="flex justify-between items-center">Tiền mặt nhận bàn giao<input type="number" className="input w-40 text-right" value={hand.open} onChange={(e) => setHand({ ...hand, open: Number(e.target.value) })} /></div>
            <div className="flex justify-between items-center">Người bàn giao<select className="input w-40" value={hand.from || ''} onChange={(e) => setHand({ ...hand, from: e.target.value })}><option value="">Chọn người bàn giao</option>{api.list('employee').map((e) => <option key={e.id}>{e.name}</option>)}</select></div>
            <div className="flex justify-between">Tổng tiền trong ca:<span>{fmtMoney(cashIn)}</span></div>
            <div className="flex justify-between">Tổng tiền cuối ca:<span>{fmtMoney(endCash)}</span></div>
            <div className="flex justify-between items-center">Kiểm đếm<input type="number" className="input w-40 text-right" value={hand.counted} onChange={(e) => setHand({ ...hand, counted: Number(e.target.value) })} /></div>
            <div className="flex justify-between">Chênh lệch:<span>{fmtMoney(Number(hand.counted) - endCash)}</span></div>
            <div className="flex justify-between items-center">Ghi chú<input className="input w-40" placeholder="Nhập ghi chú" value={hand.note || ''} onChange={(e) => setHand({ ...hand, note: e.target.value })} /></div>
            <div className="flex justify-between items-center">Người nhận bàn giao<select className="input w-40" value={hand.to || ''} onChange={(e) => setHand({ ...hand, to: e.target.value })}><option value="">Chọn người nhận</option>{api.list('employee').map((e) => <option key={e.id}>{e.name}</option>)}</select></div>
          </div>
        </div>
      ) : (
        <DataTable selectable={false} rows={Object.entries(byItem).map(([id, x]) => ({ id, ...x, code: api.get('item', id)?.code }))}
          columns={[{ key: 'code', label: 'Mã hàng', type: 'code' }, { key: 'name', label: 'Tên hàng' }, { key: 'qty', label: 'Số lượng bán', align: 'right' }, { key: 'amount', label: 'Doanh thu', type: 'money' }]} />
      )}
    </>
  )
}

export function PosSetting() {
  const db = useDB()
  const [sec, setSec] = useState('Cân điện tử')
  const s = db.settings()
  const map: Record<string, [string, string, string]> = {
    'Cân điện tử': ['scale', 'Thiết lập cân điện tử', 'Bật để sử dụng cân điện tử in tem/ không in tem'],
    'Cây hiển thị giá': ['priceDisplay', 'Thiết lập cây hiển thị giá', 'Hiển thị giá cho khách hàng qua cây hiển thị giá'],
    'Màn hình phụ': ['secondScreen', 'Thiết lập màn hình phụ', 'Hiển thị thông tin đơn hàng cho khách qua màn hình phụ'],
  }
  const [k, t, d] = map[sec]
  return (
    <>
      <PosHeader><span className="font-semibold text-lg">Thiết lập</span></PosHeader>
      <div className="flex gap-3 p-3 flex-1">
        <div className="card w-72 p-3"><div className="font-semibold mb-2">Kết nối thiết bị</div>{Object.keys(map).map((x) => <button key={x} className={`block w-full text-left px-3 py-2 rounded ${x === sec ? 'text-brand bg-brand-50' : ''}`} onClick={() => setSec(x)}>{x}</button>)}</div>
        <div className="card flex-1 max-w-3xl p-4"><div className="text-lg font-semibold border-b border-slate-200 pb-3 mb-3">{sec}</div><Toggle checked={!!s[k]} onChange={(x) => api.setSetting(k, x)} label={<span><b>{t}</b><br /><span className="text-xs text-slate-500">{d}</span></span>} /></div>
      </div>
    </>
  )
}
