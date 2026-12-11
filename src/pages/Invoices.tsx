import { CheckCircle2, Link2, Plus } from 'lucide-react'
import { useState } from 'react'
import { DataTable } from '../components/DataTable'
import { Modal, PageHeader, Tabs, toast } from '../components/ui'
import { VAT_GROUPS } from './Inventory'
import { api, fmtMoney, nextCode, useDB, type Row } from '../data/store'
import { postStock } from '../data/stock'

function Process({ steps }: { steps: [string, string][] }) {
  return <div className="card m-4 p-6"><div className="grid gap-4" style={{ gridTemplateColumns: `repeat(${steps.length}, 1fr)` }}>{steps.map(([t, d], i) => <div key={i} className="rounded-xl bg-brand-50 p-4"><div className="w-8 h-8 rounded-full bg-brand text-white flex items-center justify-center font-bold mb-2">{i + 1}</div><div className="font-semibold mb-1">{t}</div><div className="text-slate-600 text-xs">{d}</div></div>)}</div></div>
}

function ConnectDialog({ title, onClose }: { title: string; onClose: () => void }) {
  return <Modal title={title} width={520} onClose={onClose} footer={<button className="btn btn-primary" onClick={onClose}>Đóng</button>}>
    <div className="space-y-3"><div className="text-slate-600">Để phát hành hóa đơn điện tử thật cần tài khoản của nhà cung cấp hóa đơn điện tử (được Cơ quan thuế cấp phép) và chữ ký số.</div>
      {['Mã số thuế', 'Tên đăng nhập', 'Mật khẩu'].map((l) => <div key={l}><div className="mb-1">{l}</div><input className="input" type={l === 'Mật khẩu' ? 'password' : 'text'} disabled placeholder="Cần tích hợp với nhà cung cấp" /></div>)}
      <div className="text-xs text-orange-600">Tính năng kết nối sẽ hoạt động sau khi tích hợp API của nhà cung cấp hóa đơn anh chọn.</div></div>
  </Modal>
}

export function SalesInvoice() {
  const db = useDB()
  const [tab, setTab] = useState('Hóa đơn chưa phát hành')
  const [conn, setConn] = useState('')
  const [sel, setSel] = useState<string[]>([])
  const ordersNoInv = db.list('order').filter((o) => o.status === 'Đã hoàn thành' && !db.find('invoice', (i) => i.orderId === o.id))
  const pending = [...db.list('invoice').filter((i) => i.status !== 'Đã phát hành'), ...ordersNoInv.map((o) => ({ id: 'o_' + o.id, orderId: o.id, orderCode: o.code, date: o.date, customerName: api.get('customer', o.customerId)?.name || 'Khách lẻ', total: o.total, status: 'Chưa phát hành' }))]
  const issued = db.list('invoice').filter((i) => i.status === 'Đã phát hành').reverse()
  const issue = (ids: string[]) => {
    ids.forEach((id) => {
      const p = pending.find((x) => x.id === id); if (!p) return
      const no = String(db.list('invoice').filter((i) => i.status === 'Đã phát hành').length + 1).padStart(8, '0')
      const data = { status: 'Đã phát hành', invoiceNo: no, symbol: '1C' + String(new Date().getFullYear()).slice(2) + 'MTT', issuedAt: new Date().toISOString(), taxStatus: 'Chưa gửi CQT' }
      if (id.startsWith('o_')) api.insert('invoice', { ...p, id: undefined, ...data }); else api.update('invoice', id, data)
    })
    setSel([]); toast(`Đã phát hành ${ids.length} hóa đơn (mô phỏng – chưa kết nối CQT)`)
  }
  return (
    <div className="flex flex-col h-full">
      <PageHeader title="Hóa đơn bán hàng"><button className="btn btn-outline-primary" onClick={() => setConn('Kết nối phần mềm hóa đơn điện tử')}><Link2 size={16} />Kết nối phần mềm hóa đơn</button><button className="btn" onClick={() => setConn('Kết nối phần mềm khác')}>Kết nối phần mềm khác</button></PageHeader>
      <Tabs tabs={['Quy trình', 'Tổng quan', 'Hóa đơn chưa phát hành', 'Hóa đơn đã phát hành']} value={tab} onChange={setTab} />
      {tab === 'Quy trình' && <Process steps={[['Kết nối phần mềm hóa đơn', 'Kết nối tài khoản hóa đơn điện tử và chữ ký số'], ['Bán hàng', 'Lên đơn tại cửa hàng hoặc các kênh bán'], ['Phát hành hóa đơn', 'Phát hành hóa đơn từ máy tính tiền ngay khi bán hoặc cuối ngày'], ['Gửi Cơ quan thuế', 'Hóa đơn được gửi tự động lên Cơ quan thuế']]} />}
      {tab === 'Tổng quan' && <div className="grid grid-cols-4 gap-4 p-4">{[['Đơn chưa xuất hóa đơn', pending.length], ['Hóa đơn đã phát hành', issued.length], ['Tổng tiền đã xuất', fmtMoney(issued.reduce((a, i) => a + i.total, 0))], ['Chưa gửi CQT', issued.filter((i) => i.taxStatus !== 'Đã gửi CQT').length]].map(([l, v]) => <div key={l as string} className="card p-4"><div className="text-slate-500">{l}</div><div className="text-2xl font-bold text-brand">{v}</div></div>)}</div>}
      {tab === 'Hóa đơn chưa phát hành' && <DataTable rows={pending} selected={sel} onSelect={setSel} toolbar={<button className="btn btn-primary" disabled={!sel.length} onClick={() => issue(sel)}><CheckCircle2 size={16} />Phát hành ({sel.length})</button>}
        columns={[{ key: 'orderCode', label: 'Mã đơn hàng', type: 'code' }, { key: 'date', label: 'Ngày bán', type: 'datetime' }, { key: 'customerName', label: 'Người mua' }, { key: 'taxCode', label: 'Mã số thuế' }, { key: 'total', label: 'Tổng tiền', type: 'money' }, { key: 'status', label: 'Trạng thái' }]} />}
      {tab === 'Hóa đơn đã phát hành' && <DataTable rows={issued} actions={(r) => r.taxStatus !== 'Đã gửi CQT' ? <button className="btn h-7 text-xs" onClick={() => api.update('invoice', r.id, { taxStatus: 'Đã gửi CQT' })}>Gửi CQT</button> : null}
        columns={[{ key: 'issuedAt', label: 'Ngày hóa đơn', type: 'date' }, { key: 'symbol', label: 'Ký hiệu' }, { key: 'invoiceNo', label: 'Số hóa đơn', type: 'code' }, { key: 'orderCode', label: 'Mã đơn hàng' }, { key: 'customerName', label: 'Người mua' }, { key: 'total', label: 'Tổng tiền', type: 'money' }, { key: 'taxStatus', label: 'Trạng thái gửi CQT' }]} />}
      {conn && <ConnectDialog title={conn} onClose={() => setConn('')} />}
    </div>
  )
}

export function PurchaseInvoice() {
  const db = useDB()
  const [tab, setTab] = useState('Hóa đơn chưa xử lý')
  const [form, setForm] = useState<Row | null | undefined>(undefined)
  const rows = db.list('purchaseInvoice').filter((r) => (tab === 'Hóa đơn chưa xử lý' ? r.status !== 'Đã xử lý' : r.status === 'Đã xử lý')).map((r) => ({ ...r, vendor: r.vendorName })).reverse()
  const process = (r: Row) => {
    const vendor = api.find('vendor', (v) => v.taxCode === r.vendorTax && !!r.vendorTax) || api.find('vendor', (v) => v.name === r.vendorName)
    const inw = api.insert('inward', { type: 'Nhập kho mua hàng', date: new Date().toISOString(), warehouseId: 'w1', partnerId: vendor?.id, partnerName: r.vendorName, invoiceNo: r.no, lines: r.lines, value: r.goods, tax: r.vat, total: r.total, payMethod: 'Chưa thanh toán', desc: `Nhập kho từ hóa đơn ${r.symbol}-${r.no}` }, 'Nhập kho')
    postStock(inw.id, inw.code, 'inward', inw.date, r.lines.filter((l: any) => l.itemId).map((l: any) => ({ itemId: l.itemId, qty: l.qty, cost: l.price })), 1, 'w1')
    api.update('purchaseInvoice', r.id, { status: 'Đã xử lý', inwardCode: inw.code }); toast('Đã tạo phiếu nhập kho ' + inw.code)
  }
  const links = db.list('purchaseInvoice').flatMap((r) => r.lines.map((l: any, i: number) => ({ id: r.id + i, vendor: r.vendorName, name: l.name, item: api.get('item', l.itemId)?.name || '(chưa liên kết)' })))
  return (
    <div className="flex flex-col h-full">
      <PageHeader title="Hóa đơn mua hàng"><button className="btn btn-primary" onClick={() => setForm(null)}><Plus size={16} />Thêm hóa đơn</button></PageHeader>
      <Tabs tabs={['Quy trình', 'Hóa đơn chưa xử lý', 'Hóa đơn đã xử lý', 'Hàng hóa liên kết']} value={tab} onChange={setTab} />
      {tab === 'Quy trình' && <Process steps={[['Kết nối', 'Kết nối tài khoản hóa đơn để tự động lấy hóa đơn đầu vào'], ['Nhận hóa đơn', 'Hóa đơn mua hàng được đồng bộ hoặc nhập tay'], ['Liên kết hàng hóa', 'Liên kết hàng hóa trên hóa đơn với danh mục'], ['Nhập kho', 'Xử lý hóa đơn để sinh phiếu nhập kho']]} />}
      {(tab === 'Hóa đơn chưa xử lý' || tab === 'Hóa đơn đã xử lý') && <DataTable rows={rows} searchKeys={['vendor', 'vendorTax', 'no']} searchPlaceholder="Tìm kiếm theo tên, MST NCC, số hóa đơn" onRowClick={setForm}
        actions={tab === 'Hóa đơn chưa xử lý' ? (r) => <button className="btn h-7 text-xs" onClick={() => process(r)}>Nhập kho</button> : undefined}
        columns={[{ key: 'date', label: 'Ngày hóa đơn', type: 'date' }, { key: 'symbol', label: 'Ký hiệu' }, { key: 'no', label: 'Số hóa đơn' }, { key: 'vendor', label: 'Nhà cung cấp' }, { key: 'vendorTax', label: 'Mã số thuế NCC' }, { key: 'goods', label: 'Tổng tiền hàng', type: 'money' }, { key: 'discount', label: 'Tổng tiền chiết khấu', type: 'money' }, { key: 'vat', label: 'Tiền thuế GTGT', type: 'money' }, { key: 'total', label: 'Tổng thanh toán', type: 'money' }, { key: 'status', label: 'Trạng thái hóa đơn' }]} />}
      {tab === 'Hàng hóa liên kết' && <DataTable rows={links} selectable={false} columns={[{ key: 'vendor', label: 'Nhà cung cấp' }, { key: 'name', label: 'Tên hàng trên hóa đơn' }, { key: 'item', label: 'Hàng hóa liên kết' }]} />}
      {form !== undefined && <PIForm row={form} onClose={() => setForm(undefined)} />}
    </div>
  )
}
function PIForm({ row, onClose }: { row: Row | null; onClose: () => void }) {
  const [v, setV] = useState<any>(row || { date: new Date().toISOString().slice(0, 10), symbol: '', no: '', vendorName: '', vendorTax: '', lines: [], status: 'Chưa xử lý', discount: 0 })
  const goods = v.lines.reduce((a: number, l: any) => a + l.qty * l.price, 0)
  const vat = v.lines.reduce((a: number, l: any) => a + (l.qty * l.price * (l.vatRate || 0)) / 100, 0)
  const save = () => { const d = { ...v, goods, vat, total: goods - (v.discount || 0) + vat }; if (row) api.update('purchaseInvoice', row.id, d); else api.insert('purchaseInvoice', d); toast('Lưu dữ liệu thành công'); onClose() }
  const f = (k: string, l: string, t = 'text') => <div><div className="mb-1">{l}</div><input type={t} className="input" value={v[k] ?? ''} onChange={(e) => setV({ ...v, [k]: t === 'number' ? Number(e.target.value) : e.target.value })} /></div>
  return (
    <Modal title="Hóa đơn mua hàng" width={960} onClose={onClose} footer={<><button className="btn" onClick={onClose}>Hủy</button><button className="btn btn-primary" onClick={save}>Lưu</button></>}>
      <div className="grid grid-cols-4 gap-3 mb-3">{f('date', 'Ngày hóa đơn', 'date')}{f('symbol', 'Ký hiệu')}{f('no', 'Số hóa đơn')}{f('discount', 'Chiết khấu', 'number')}<div className="col-span-2">{f('vendorName', 'Nhà cung cấp')}</div>{f('vendorTax', 'Mã số thuế NCC')}</div>
      <table className="tbl w-full"><thead><tr><th>Tên hàng trên hóa đơn</th><th>Liên kết hàng hóa</th><th className="w-20">SL</th><th className="w-28">Đơn giá</th><th className="w-20">% GTGT</th><th className="text-right!">Thành tiền</th></tr></thead>
        <tbody>{v.lines.map((l: any, i: number) => { const u = (p: any) => setV({ ...v, lines: v.lines.map((x: any, j: number) => (j === i ? { ...x, ...p } : x)) }); return <tr key={i}><td><input className="input h-8" value={l.name} onChange={(e) => u({ name: e.target.value })} /></td><td><select className="input h-8" value={l.itemId || ''} onChange={(e) => u({ itemId: e.target.value })}><option value="" />{api.list('item').filter((x) => !x.system).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></td><td><input type="number" className="input h-8" value={l.qty} onChange={(e) => u({ qty: Number(e.target.value) })} /></td><td><input type="number" className="input h-8" value={l.price} onChange={(e) => u({ price: Number(e.target.value) })} /></td><td><input type="number" className="input h-8" value={l.vatRate || 0} onChange={(e) => u({ vatRate: Number(e.target.value) })} /></td><td className="text-right">{fmtMoney(l.qty * l.price)}</td></tr> })}</tbody></table>
      <button className="text-brand mt-2" onClick={() => setV({ ...v, lines: [...v.lines, { name: '', qty: 1, price: 0 }] })}>+ Thêm dòng</button>
      <div className="text-right mt-2">Tiền hàng: <b>{fmtMoney(goods)}</b> · Thuế: <b>{fmtMoney(vat)}</b> · Tổng: <b>{fmtMoney(goods - (v.discount || 0) + vat)}</b></div>
    </Modal>
  )
}

export function TaxDeclaration() {
  const db = useDB()
  const [tab, setTab] = useState(new URLSearchParams(location.search).get('new') ? 'Danh sách tờ khai' : 'Quy trình')
  const [form, setForm] = useState<Row | null | undefined>(new URLSearchParams(location.search).get('new') ? null : undefined)
  return (
    <div className="flex flex-col h-full">
      <PageHeader title="Kê khai thuế"><button className="btn btn-primary" onClick={() => setForm(null)}><Plus size={16} />Tạo tờ khai</button></PageHeader>
      <Tabs tabs={['Quy trình', 'Danh sách tờ khai']} value={tab} onChange={setTab} />
      {tab === 'Quy trình' ? <Process steps={[['Khai báo thông tin', 'Khai báo MST, ngành nghề và tỷ lệ thuế cho hàng hóa'], ['Bán hàng', 'Doanh thu được ghi nhận tự động theo từng nhóm ngành'], ['Lập tờ khai', 'Lập tờ khai 01/CNKD theo quý hoặc tháng'], ['Nộp tờ khai', 'Ký số và gửi tờ khai lên Cơ quan thuế']]} />
        : <DataTable rows={db.list('taxDeclaration').slice().reverse()} onRowClick={setForm}
          actions={(r) => r.status !== 'Đã nộp' ? <button className="btn h-7 text-xs" onClick={() => api.update('taxDeclaration', r.id, { status: 'Đã nộp', submittedAt: new Date().toISOString() })}>Đánh dấu đã nộp</button> : null}
          columns={[{ key: 'code', label: 'Số tờ khai', type: 'code' }, { key: 'form', label: 'Mẫu tờ khai' }, { key: 'period', label: 'Kỳ tính thuế' }, { key: 'revenue', label: 'Doanh thu', type: 'money' }, { key: 'vat', label: 'Thuế GTGT', type: 'money' }, { key: 'pit', label: 'Thuế TNCN', type: 'money' }, { key: 'totalTax', label: 'Tổng thuế', type: 'money' }, { key: 'status', label: 'Trạng thái' }, { key: 'createdAt', label: 'Ngày lập', type: 'date' }]} />}
      {form !== undefined && <TaxForm row={form} onClose={() => { setForm(undefined); setTab('Danh sách tờ khai') }} />}
    </div>
  )
}
function TaxForm({ row, onClose }: { row: Row | null; onClose: () => void }) {
  const y = new Date().getFullYear()
  const [kind, setKind] = useState(row?.kind || 'Quý')
  const [q, setQ] = useState(row?.q || Math.floor(new Date().getMonth() / 3) + 1)
  const [year, setYear] = useState(row?.year || y)
  const from = kind === 'Quý' ? new Date(year, (q - 1) * 3, 1) : new Date(year, q - 1, 1)
  const to = kind === 'Quý' ? new Date(year, q * 3, 0, 23, 59) : new Date(year, q, 0, 23, 59)
  const orders = api.list('order').filter((o) => o.status === 'Đã hoàn thành' && new Date(o.date) >= from && new Date(o.date) <= to)
  const groups = VAT_GROUPS.map((g) => { let rev = 0; orders.forEach((o) => o.lines.forEach((l: any) => { const it = api.get('item', l.itemId); if ((it?.vatGroup || VAT_GROUPS[0].label) === g.label) rev += l.qty * l.price - (l.discount || 0) })); return { ...g, rev, vatAmt: Math.round((rev * g.vat) / 100), pitAmt: Math.round((rev * g.pit) / 100) } })
  const revenue = groups.reduce((a, g) => a + g.rev, 0), vat = groups.reduce((a, g) => a + g.vatAmt, 0), pit = groups.reduce((a, g) => a + g.pitAmt, 0)
  const save = () => { const d = { kind, q, year, form: '01/CNKD', period: `${kind} ${q}/${year}`, revenue, vat, pit, totalTax: vat + pit, groups, status: row?.status || 'Chưa nộp' }; if (row) api.update('taxDeclaration', row.id, d); else api.insert('taxDeclaration', { ...d, code: nextCode('Tờ khai thuế') }); toast('Lưu tờ khai thành công'); onClose() }
  return (
    <Modal title="Tờ khai thuế đối với hộ kinh doanh, cá nhân kinh doanh (Mẫu 01/CNKD)" width={900} onClose={onClose} footer={<><button className="btn" onClick={onClose}>Hủy</button><button className="btn btn-primary" onClick={save}>Lưu tờ khai</button></>}>
      <div className="flex gap-3 items-center mb-4">Kỳ tính thuế<select className="input w-28" value={kind} onChange={(e) => setKind(e.target.value)}><option>Quý</option><option>Tháng</option></select><select className="input w-24" value={q} onChange={(e) => setQ(Number(e.target.value))}>{[...Array(kind === 'Quý' ? 4 : 12)].map((_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}</select><input type="number" className="input w-28" value={year} onChange={(e) => setYear(Number(e.target.value))} /></div>
      <div className="mb-3 text-slate-600">Người nộp thuế: <b>{api.settings().shopName}</b> · MST: <b>{api.settings().taxCode || '(chưa khai báo)'}</b></div>
      <table className="tbl w-full"><thead><tr><th>Nhóm ngành nghề</th><th className="text-right!">Doanh thu</th><th className="text-right!">Tỷ lệ GTGT</th><th className="text-right!">Thuế GTGT</th><th className="text-right!">Tỷ lệ TNCN</th><th className="text-right!">Thuế TNCN</th></tr></thead>
        <tbody>{groups.map((g) => <tr key={g.label}><td className="whitespace-normal!">{g.label}</td><td className="text-right">{fmtMoney(g.rev)}</td><td className="text-right">{g.vat}%</td><td className="text-right">{fmtMoney(g.vatAmt)}</td><td className="text-right">{g.pit}%</td><td className="text-right">{fmtMoney(g.pitAmt)}</td></tr>)}</tbody>
        <tfoot><tr className="font-bold"><td className="px-3 py-2">Tổng cộng</td><td className="text-right px-3">{fmtMoney(revenue)}</td><td /><td className="text-right px-3">{fmtMoney(vat)}</td><td /><td className="text-right px-3">{fmtMoney(pit)}</td></tr></tfoot></table>
      <div className="mt-3 text-xs text-slate-500">Lưu ý: nộp tờ khai lên Cơ quan thuế cần chữ ký số và kết nối hệ thống thuế điện tử.</div>
    </Modal>
  )
}
