import { Download, Pencil, Plus, Upload } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { NavLink, useParams } from 'react-router-dom'
import { CrudPage } from '../components/CrudPage'
import { DataTable } from '../components/DataTable'
import { Modal, Toggle, toast } from '../components/ui'
import { entities } from '../config/entities'
import { api, fmtDateTime, useDB } from '../data/store'
import { VAT_GROUPS } from './Inventory'

const NAV: [string, string][] = [
  ['general-setting', 'Thiết lập chung'], ['print-template', 'Thiết lập mẫu in'], ['role-system', 'Quản lý vai trò'], ['tax-and-invoice', 'Thuế và hóa đơn'],
  ['sign-digital', 'Hình thức ký số'], ['sale-channel', 'Kênh bán hàng'], ['payment-partner', 'Đối tác thanh toán'], ['shipping-partner', 'Đối tác vận chuyển'],
]
const OTHER: [string, string][] = [['seller-other', 'Nguồn đơn'], ['setting-shipping-fee', 'Thiết lập giao vận'], ['auditting-log', 'Nhật ký truy cập'], ['delete-ecom-order-history', 'Lịch sử xóa đơn hàng'], ['license-info', 'Dịch vụ phần mềm'], ['data-conversion', 'Chuyển đổi dữ liệu']]
const GENERAL_SECTIONS = ['Thông tin cửa hàng', 'Kho', 'Hàng hóa', 'Bán hàng', 'Đối soát', 'Tiền tệ', 'Định dạng số', 'Quy tắc đánh số chứng từ']

export function Settings() {
  const { section = 'general-setting' } = useParams()
  const lk = (to: string, l: string) => <NavLink key={to} to={'/ecom/general/' + to} className={({ isActive }) => `block px-4 py-2 rounded ${isActive ? 'bg-brand-50 text-brand font-medium' : 'hover:bg-slate-50'}`}>{l}</NavLink>
  return (
    <div className="flex h-full">
      <div className="w-60 bg-white border-r border-slate-200 p-2 overflow-auto shrink-0">
        <div className="text-lg font-semibold px-4 py-2">Thiết lập</div>
        {lk('general-setting', 'Thiết lập chung')}
        {section === 'general-setting' && GENERAL_SECTIONS.map((s) => <a key={s} href={'#' + s} className="block pl-8 py-1.5 text-slate-600 hover:text-brand">{s}</a>)}
        {NAV.slice(1).map(([k, l]) => lk(k, l))}
        <div className="px-4 pt-3 pb-1 text-xs text-slate-400 uppercase">Thiết lập khác</div>
        {OTHER.map(([k, l]) => lk(k, l))}
      </div>
      <div className="flex-1 min-w-0 overflow-auto flex flex-col">
        {section === 'general-setting' && <General />}
        {section === 'print-template' && <PrintTemplates />}
        {section === 'role-system' && <Roles />}
        {section === 'tax-and-invoice' && <TaxSettings />}
        {section === 'sign-digital' && <Box title="Hình thức ký số"><Partner name="Chữ ký số từ xa" desc="Ký số hóa đơn, tờ khai mọi lúc mọi nơi không cần USB token" /><Partner name="USB Token" desc="Ký số bằng thiết bị USB Token cắm trên máy tính" /></Box>}
        {section === 'sale-channel' && <Channels />}
        {section === 'payment-partner' && <Box title="Đối tác thanh toán"><div className="mb-3 text-slate-600">Kết nối tài khoản ngân hàng để tự động xác nhận tiền về và đọc số tiền bằng giọng nói khi khách thanh toán thành công.</div>{['Vietcombank', 'VietinBank', 'BIDV', 'MB Bank', 'Techcombank', 'ACB', 'VPBank', 'TPBank'].map((b) => <Partner key={b} name={b} desc="Thanh toán QR, xác nhận tiền về tự động" />)}</Box>}
        {section === 'shipping-partner' && <CrudPage entity={entities.shippingPartner} />}
        {section === 'seller-other' && <CrudPage entity={entities.orderSource} />}
        {section === 'setting-shipping-fee' && <ShipFee />}
        {section === 'auditting-log' && <AuditLog />}
        {section === 'delete-ecom-order-history' && <DeletedOrders />}
        {section === 'license-info' && <Box title="Dịch vụ phần mềm"><div className="grid grid-cols-3 gap-4">{[['Gói dịch vụ', 'Tiêu chuẩn'], ['Ngày hết hạn', 'Không giới hạn'], ['Số cửa hàng', String(api.list('branch').length)]].map(([l, v]) => <div key={l} className="rounded-lg bg-brand-50 p-4"><div className="text-slate-500">{l}</div><div className="text-lg font-semibold">{v}</div></div>)}</div></Box>}
        {section === 'data-conversion' && <DataConversion />}
      </div>
    </div>
  )
}

function Box({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return <div className="card m-4 p-5"><div className="flex justify-between items-center mb-4"><div className="text-lg font-semibold">{title}</div>{action}</div>{children}</div>
}
function Partner({ name, desc }: { name: string; desc: string }) {
  const [c, setC] = useState(false)
  return <div className="flex items-center justify-between py-3 border-b border-slate-100"><div><div className="font-medium">{name}</div><div className="text-xs text-slate-500">{desc}</div></div><span className="flex items-center gap-3"><span className={`text-xs ${c ? 'text-green-600' : 'text-slate-400'}`}>{c ? 'Đã kết nối' : 'Chưa kết nối'}</span><button className="btn btn-outline-primary h-8" onClick={() => { setC(!c); toast(c ? 'Đã ngắt kết nối' : 'Cần tài khoản của đối tác để kết nối thật') }}>{c ? 'Ngắt kết nối' : 'Kết nối'}</button></span></div>
}

function Sec({ id, title, children, edit, setEdit }: { id: string; title: string; children: ReactNode; edit: string; setEdit: (s: string) => void }) {
  const on = edit === id
  return <div id={title} className="card mx-4 mt-4 p-5"><div className="flex justify-between items-center mb-4"><div className="text-lg font-semibold">{title}</div>{on ? <button className="btn btn-primary h-8" onClick={() => { setEdit(''); toast('Lưu thiết lập thành công') }}>Lưu</button> : <button className="btn h-8" onClick={() => setEdit(id)}><Pencil size={14} />Sửa</button>}</div><fieldset disabled={!on} className="space-y-3">{children}</fieldset></div>
}

function General() {
  const db = useDB()
  const s = db.settings()
  const [edit, setEdit] = useState('')
  const set = (k: string, v: any) => api.setSetting(k, v)
  const T = ({ k, l, d }: { k: string; l: string; d?: string }) => <Toggle checked={!!s[k]} onChange={(v) => edit && set(k, v)} label={<span>{l}{d && <span className="block text-xs text-slate-500">{d}</span>}</span>} />
  const I = ({ k, l, req }: { k: string; l: string; req?: boolean }) => <div className="flex items-center gap-3"><span className="w-40">{l}{req && <span className="text-red-500"> *</span>}</span><input className="input max-w-md" defaultValue={s[k] || ''} onBlur={(e) => set(k, e.target.value)} /></div>
  const H = ({ t }: { t: string }) => <div className="text-xs font-semibold text-slate-500 uppercase pt-2">{t}</div>
  const numbering = db.list('numbering')
  return (
    <div className="pb-6">
      <Sec id="shop" title="Thông tin cửa hàng" edit={edit} setEdit={setEdit}>
        <div className="flex gap-6"><div className="w-28 h-28 rounded-lg bg-slate-100 flex items-center justify-center text-xs text-slate-400 text-center">Ảnh đại diện<br />Dung lượng tối đa 1MB</div>
          <div className="flex-1 space-y-3">{I({ k: "idCard", l: "Căn cước công dân" })}{I({ k: "taxCode", l: "Mã số thuế", req: true })}{I({ k: "phone", l: "Số điện thoại", req: true })}{I({ k: "shopCode", l: "Mã cửa hàng" })}{I({ k: "shopName", l: "Tên cửa hàng", req: true })}{I({ k: "address", l: "Địa chỉ", req: true })}{I({ k: "industry", l: "Ngành hàng" })}</div></div>
      </Sec>
      <Sec id="stock" title="Kho" edit={edit} setEdit={setEdit}>{T({ k: "warnOverStock", l: "Cảnh báo khi xuất quá số lượng tồn kho" })}{T({ k: "warnMinStock", l: "Cảnh báo xuất quá số lượng tồn kho tối thiểu" })}{T({ k: "costByWarehouse", l: "Tính giá xuất kho theo kho" })}{T({ k: "updateReturnCost", l: "Cập nhật giá xuất kho vào giá nhập kho hàng bán trả lại" })}</Sec>
      <Sec id="item" title="Hàng hóa" edit={edit} setEdit={setEdit}>{T({ k: "manageLot", l: "Quản lý hàng hóa theo Lô/HSD" })}{T({ k: "multiBarcode", l: "Quản lý hàng hóa theo nhiều mã vạch" })}{T({ k: "scanAddNew", l: "Cho phép quét mã vạch các hàng hóa chưa có trong danh mục để thêm mới tại màn hình bán hàng" })}</Sec>
      <Sec id="sale" title="Bán hàng" edit={edit} setEdit={setEdit}>
        {T({ k: "defaultUnitOnScan", l: "Tự động hiển thị về đơn vị bán mặc định khi quét mã vạch của đơn vị tính cơ bản", d: "Khi quét mã vạch của đơn vị tính cơ bản, hệ thống sẽ tự động hiển thị hàng hóa theo đơn vị tính được đánh dấu “Bán mặc định”" })}
        {H({ t: "Kho mặc định" })}<table className="tbl w-full max-w-2xl"><thead><tr><th>Kênh áp dụng</th><th>Kho mặc định</th></tr></thead><tbody>{['TikTok', 'Facebook', 'ZALO', 'Instagram', 'Bán tại cửa hàng', 'Nguồn khác'].map((c) => <tr key={c}><td>{c}</td><td><select className="input h-8" value={s['wh_' + c] || 'w1'} onChange={(e) => set('wh_' + c, e.target.value)}>{db.list('warehouse').map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}</select></td></tr>)}</tbody></table>
        {H({ t: "Đơn vị vận chuyển" })}<div className="flex gap-3 items-center"><span className="w-72">Đơn vị vận chuyển mặc định</span><select className="input max-w-xs" value={s.defaultShipper || 'sp1'} onChange={(e) => set('defaultShipper', e.target.value)}>{db.list('shippingPartner').map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></div>
        <div className="flex gap-3 items-center"><span className="w-72">Phí giao hàng mặc định cửa hàng thu khách</span><input type="number" className="input max-w-xs" defaultValue={s.defaultShipFee || 0} onBlur={(e) => set('defaultShipFee', Number(e.target.value))} /></div>
        {H({ t: "Đổi trả hàng" })}{T({ k: "allowReturnPromo", l: "Cho phép đổi trả hàng khuyến mại/hàng tặng" })}{T({ k: "quickReturn", l: "Cho phép đổi trả hàng nhanh" })}
        {H({ t: "Thanh toán" })}{T({ k: "allowNoPayment", l: "Cho phép lên đơn bán hàng với hình thức thanh toán Không thu tiền", d: "Lưu ý: Đơn hàng có hình thức thanh toán “Không thu tiền” chưa được hỗ trợ chuyển sang phần mềm kế toán." })}
        {T({ k: "autoCloseAfterPay", l: "Tự động đóng màn hình đơn hàng và in phiếu tính tiền khi khách hàng thanh toán thành công qua đối tác thanh toán" })}{T({ k: "allowDraft", l: "Cho phép lưu nháp đơn hàng" })}{T({ k: "printTemp", l: "Cho phép in Phiếu tạm tính" })}{T({ k: "warnBelowCost", l: "Cảnh báo khi giá hàng hóa thấp hơn giá xuất kho" })}
        <div className="flex gap-6 items-center"><span>Lựa chọn cách tính giá xuất kho</span><label className="flex gap-1.5"><input type="radio" checked={s.costMethod !== 'max'} onChange={() => set('costMethod', 'avg')} />Tính theo giá vốn bình quân mỗi lần nhập</label><label className="flex gap-1.5"><input type="radio" checked={s.costMethod === 'max'} onChange={() => set('costMethod', 'max')} />Tính theo giá nhập hàng cao nhất</label></div>
        {T({ k: "showCostOnPick", l: "Cho phép hiển thị giá vốn trên danh sách chọn hàng hóa khi lên đơn" })}
        {H({ t: "Nội dung thanh toán" })}<input className="input max-w-xl" defaultValue={s.payContent || 'Thanh toan tai cua hang {TenCuaHang} {SoDonHang}'} onBlur={(e) => set('payContent', e.target.value)} /><div className="text-xs text-slate-500">Tham số: Tên cửa hàng, Số đơn hàng, Mã khách hàng, Tên khách hàng, Mã cửa hàng</div>
        {H({ t: "Khách hàng" })}{T({ k: "requirePhone", l: "Bắt buộc nhập số điện thoại khi khai báo thông tin khách hàng" })}
        {H({ t: "Xử lý đơn giá, thành tiền trên đơn hàng" })}{T({ k: "roundUnitPrice", l: "Tính lại Đơn giá và cập nhật Thành tiền theo Đơn giá làm tròn", d: "Khi bật, hệ thống tính lại Đơn giá = Thành tiền / Số lượng → Làm tròn Đơn giá → Tính lại Thành tiền mới." })}
      </Sec>
      <Sec id="rec" title="Đối soát" edit={edit} setEdit={setEdit}><label className="flex gap-2"><input type="radio" checked={s.reconcileMode !== 'sum'} onChange={() => set('reconcileMode', 'detail')} /><span>Sinh phiếu thu chi chi tiết theo từng khoản<span className="block text-xs text-slate-500">Tự động sinh các loại phiếu: Doanh thu từ đối tác sàn, chi phí sàn, xử lý chênh lệch, chi điều chỉnh Trả hàng hoàn tiền.</span></span></label><label className="flex gap-2"><input type="radio" checked={s.reconcileMode === 'sum'} onChange={() => set('reconcileMode', 'sum')} /><span>Sinh phiếu thu tổng sau chi phí<span className="block text-xs text-slate-500">Doanh thu từ đối tác sàn = Doanh thu - Tổng phí sàn +/- chênh lệch</span></span></label></Sec>
      <Sec id="cur" title="Tiền tệ" edit={edit} setEdit={setEdit}>{I({ k: "currency", l: "Đơn vị" })}{I({ k: "currencySymbol", l: "Ký hiệu" })}<div className="flex gap-3 items-center"><span className="w-40">Vị trí ký hiệu</span><select className="input max-w-xs" value={s.symbolPos} onChange={(e) => set('symbolPos', e.target.value)}><option value="after">Sau số tiền</option><option value="before">Trước số tiền</option></select></div>
        <div className="flex gap-3 items-center"><span className="w-40">Cách đọc số 0 ở hàng chục</span><select className="input max-w-xs" value={s.readZeroTen} onChange={(e) => set('readZeroTen', e.target.value)}><option>linh</option><option>lẻ</option></select><span className="text-xs text-slate-500">Ví dụ: 105 đọc là: một trăm {s.readZeroTen} năm đồng</span></div>
        <div className="flex gap-3 items-center"><span className="w-40">Cách đọc số 0 ở hàng nghìn</span><select className="input max-w-xs" value={s.readZeroThousand} onChange={(e) => set('readZeroThousand', e.target.value)}><option>không trăm</option><option>bỏ qua</option></select></div>
        {T({ k: "readEven", l: 'Hiển thị chữ "chẵn" khi đọc số tiền. Ví dụ: 100 đọc là: một trăm đồng chẵn' })}</Sec>
      <Sec id="num" title="Định dạng số" edit={edit} setEdit={setEdit}>{H({ t: "Ký tự ngăn cách" })}{I({ k: "thousandSep", l: "Ngăn cách hàng nghìn" })}{I({ k: "decimalSep", l: "Ngăn cách hàng thập phân" })}{H({ t: "Số chữ số hàng thập phân" })}<div className="text-xs text-slate-500">(Lưu ý: Khi thay đổi số chữ số thập phân có thể ảnh hưởng đến tính chính xác của các số liệu trước đó)</div>{I({ k: "qtyDecimals", l: "Số lượng" })}{I({ k: "priceDecimals", l: "Đơn giá, thành tiền" })}{I({ k: "rateDecimals", l: "Hệ số tỷ lệ" })}</Sec>
      <Sec id="numbering" title="Quy tắc đánh số chứng từ" edit={edit} setEdit={setEdit}>
        {(['voucher', 'dict'] as const).map((g) => <div key={g}>{H({ t: g === 'voucher' ? 'Danh sách chứng từ' : 'Danh sách danh mục' })}<table className="tbl w-full"><thead><tr><th>Loại chứng từ</th><th>Tiền tố</th><th>Độ dài phần số</th><th>Số khởi đầu</th><th>Hậu tố</th><th>Ví dụ</th></tr></thead>
          <tbody>{numbering.filter((n) => n.group === g).map((n) => <tr key={n.id}><td>{n.kind}</td>{(['prefix', 'len', 'next', 'suffix'] as const).map((k) => <td key={k}><input className="input h-8 w-28" value={n[k] ?? ''} onChange={(e) => api.update('numbering', n.id, { [k]: k === 'len' || k === 'next' ? Number(e.target.value) : e.target.value })} /></td>)}<td>{n.prefix}{String(n.next).padStart(n.len, '0')}{n.suffix}</td></tr>)}</tbody></table></div>)}
      </Sec>
    </div>
  )
}

function PrintTemplates() {
  const db = useDB()
  const [tab, setTab] = useState('Hóa đơn')
  const [edit, setEdit] = useState<any>(null)
  const list = (db.settings().printTemplates || [{ id: 'p1', type: 'Hóa đơn', name: 'Phiếu tính tiền K80', size: 'K80', header: '', footer: 'Cảm ơn quý khách và hẹn gặp lại!' }, { id: 'p2', type: 'Tem nhãn', name: 'Tem 3 nhãn 104x22', size: '104x22' }, { id: 'p3', type: 'Phiếu giao hàng', name: 'Phiếu giao hàng A5', size: 'A5' }]) as any[]
  const save = (all: any[]) => api.setSetting('printTemplates', all)
  return (
    <Box title="Máy in - Mẫu in" action={<button className="btn btn-primary" onClick={() => setEdit({ id: Math.random().toString(36).slice(2), type: tab, name: '', size: 'K80' })}><Plus size={16} />Thêm mẫu</button>}>
      <div className="flex gap-6 border-b border-slate-200 mb-3">{['Hóa đơn', 'Hội thoại', 'Tem nhãn', 'Phiếu giao hàng'].map((t) => <button key={t} onClick={() => setTab(t)} className={`py-2 border-b-2 -mb-px ${tab === t ? 'border-brand text-brand' : 'border-transparent'}`}>{t}</button>)}</div>
      <div className="mb-3 p-3 rounded bg-slate-50 flex items-center justify-between"><span>Công cụ in: tải về và thiết lập phần mềm hỗ trợ in để có thể in hàng loạt hóa đơn, chứng từ...</span><button className="btn" onClick={() => toast('Trình duyệt sẽ dùng máy in mặc định')}><Download size={16} />Tải xuống</button></div>
      <table className="tbl w-full"><thead><tr><th>Tên mẫu</th><th>Khổ giấy</th><th>Mặc định</th><th /></tr></thead>
        <tbody>{list.filter((p) => p.type === tab).map((p) => <tr key={p.id}><td>{p.name}</td><td>{p.size}</td><td><input type="radio" checked={db.settings()['defPrint_' + tab] === p.id} onChange={() => api.setSetting('defPrint_' + tab, p.id)} /></td><td className="flex gap-2"><button className="btn h-7" onClick={() => setEdit(p)}>Sửa mẫu</button><button className="btn h-7" onClick={() => { const w = window.open('', '_blank')!; w.document.write(`<div style="font:13px sans-serif;width:300px"><b>${db.settings().shopName}</b><p>${p.header || ''}</p><p>IN THỬ - ${p.name}</p><p>${p.footer || ''}</p></div><script>print()</script>`) }}>In thử</button><button className="btn h-7 text-red-500" onClick={() => save(list.filter((x) => x.id !== p.id))}>Xóa mẫu</button></td></tr>)}</tbody></table>
      {edit && <Modal title="Sửa mẫu in" onClose={() => setEdit(null)} footer={<><button className="btn" onClick={() => setEdit(null)}>Hủy</button><button className="btn btn-primary" onClick={() => { save(list.some((x) => x.id === edit.id) ? list.map((x) => (x.id === edit.id ? edit : x)) : [...list, edit]); setEdit(null); toast('Lưu thiết lập thành công') }}>Lưu thiết lập</button></>}>
        <div className="grid grid-cols-2 gap-3">{[['name', 'Tên mẫu'], ['size', 'Khổ giấy'], ['header', 'Nội dung đầu trang'], ['footer', 'Nội dung chân trang']].map(([k, l]) => <div key={k}><div className="mb-1">{l}</div><input className="input" value={edit[k] || ''} onChange={(e) => setEdit({ ...edit, [k]: e.target.value })} /></div>)}</div>
      </Modal>}
    </Box>
  )
}

function Roles() {
  const db = useDB()
  const [edit, setEdit] = useState<any>(null)
  const PERMS = ['Bán hàng', 'Đơn hàng', 'Hàng hóa', 'Kho', 'Thu chi', 'Báo cáo', 'Khách hàng', 'Nhà cung cấp', 'Hóa đơn', 'Kê khai thuế', 'Thiết lập']
  return (
    <Box title="Quản lý vai trò" action={<button className="btn btn-primary" onClick={() => setEdit({ name: '', desc: '', users: [], perms: [] })}><Plus size={16} />Thêm vai trò</button>}>
      {db.list('roles').map((r) => <div key={r.id} className="flex items-center justify-between py-3 border-b border-slate-100"><div><div className="font-medium">{r.name}</div><div className="text-xs text-slate-500">{r.desc}</div></div><div className="flex items-center gap-3"><span className="text-xs text-slate-500">{(r.users || []).map((u: string) => api.get('employee', u)?.name).join(', ') || 'Chọn người dùng'}</span><button className="btn h-8" onClick={() => setEdit(r)}>Sửa</button></div></div>)}
      {edit && <Modal title={edit.id ? 'Sửa vai trò' : 'Thêm vai trò'} onClose={() => setEdit(null)} footer={<><button className="btn" onClick={() => setEdit(null)}>Hủy</button><button className="btn btn-primary" onClick={() => { if (edit.id) api.update('roles', edit.id, edit); else api.insert('roles', edit); setEdit(null); toast('Lưu thành công') }}>Lưu</button></>}>
        <div className="space-y-3"><input className="input" placeholder="Tên vai trò" value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /><input className="input" placeholder="Mô tả" value={edit.desc} onChange={(e) => setEdit({ ...edit, desc: e.target.value })} />
          <div className="font-medium">Người dùng</div><div className="flex flex-wrap gap-3">{db.list('employee').map((e) => <label key={e.id} className="flex gap-1.5"><input type="checkbox" checked={(edit.users || []).includes(e.id)} onChange={(x) => setEdit({ ...edit, users: x.target.checked ? [...(edit.users || []), e.id] : edit.users.filter((u: string) => u !== e.id) })} />{e.name}</label>)}</div>
          <div className="font-medium">Quyền</div><div className="grid grid-cols-3 gap-2">{PERMS.map((p) => <label key={p} className="flex gap-1.5"><input type="checkbox" checked={edit.id === 'r1' || (edit.perms || []).includes(p)} onChange={(x) => setEdit({ ...edit, perms: x.target.checked ? [...(edit.perms || []), p] : (edit.perms || []).filter((u: string) => u !== p) })} />{p}</label>)}</div></div>
      </Modal>}
    </Box>
  )
}

function TaxSettings() {
  const db = useDB()
  const s = db.settings()
  return (
    <Box title="Thuế GTGT">
      <div className="space-y-3">
        <div className="text-xs font-semibold text-slate-500 uppercase">Phương pháp tính thuế</div>
        <div>Phương pháp tính thuế: <b>Trực tiếp trên doanh thu</b><div className="text-xs text-slate-500">Áp dụng với hộ kinh doanh, cá nhân kinh doanh theo dõi thuế GTGT theo phương pháp trực tiếp trên doanh thu và xuất hóa đơn bán hàng</div></div>
        <div className="text-xs font-semibold text-slate-500 uppercase pt-2">Thiết lập thuế GTGT</div>
        <div className="flex gap-4">Kênh bán hàng áp dụng: {['Bán tại cửa hàng', 'Nguồn khác', 'Mạng xã hội', 'Sàn TMĐT'].map((c) => <label key={c} className="flex gap-1.5"><input type="checkbox" checked={(s.vatChannels || []).includes(c)} onChange={(e) => api.setSetting('vatChannels', e.target.checked ? [...(s.vatChannels || []), c] : s.vatChannels.filter((x: string) => x !== c))} />{c}</label>)}</div>
        <Toggle checked={!!s.reduceVat} onChange={(v) => api.setSetting('reduceVat', v)} label="Áp dụng giảm thuế GTGT" />
        <Toggle checked={!!s.shipFeeTaxSocial} onChange={(v) => api.setSetting('shipFeeTaxSocial', v)} label="Tính thuế phí giao hàng cho đơn hàng MXH và nguồn khác" />
        <Toggle checked={!!s.shipFeeTaxEcom} onChange={(v) => api.setSetting('shipFeeTaxEcom', v)} label="Tính thuế cho phí giao hàng đơn hàng sàn TMĐT" />
        <table className="tbl w-full"><thead><tr><th>Loại hàng hóa/dịch vụ</th><th>% tính thuế GTGT</th><th>% tính thuế TNCN</th><th>Nhóm ngành nghề</th></tr></thead><tbody>{VAT_GROUPS.map((g) => <tr key={g.label}><td>{g.label}</td><td>{g.vat}%</td><td>{g.pit}%</td><td>{g.label}</td></tr>)}</tbody></table>
      </div>
    </Box>
  )
}

function Channels() {
  const groups: [string, string[]][] = [['Thương mại điện tử', ['Shopee', 'TikTok Shop', 'Lazada']], ['Mạng xã hội', ['Facebook', 'Instagram', 'Zalo OA', 'Zalo cá nhân', 'TikTok cá nhân']], ['Website', ['Haravan']], ['Khác', ['Bán tại cửa hàng', 'Nguồn khác']]]
  return <Box title="Kênh bán hàng">{groups.map(([g, list]) => <div key={g} className="mb-4"><div className="font-semibold mb-1">{g}</div>{list.map((c) => <Partner key={c} name={c} desc={`Bán hàng trên ${c}`} />)}</div>)}</Box>
}

function ShipFee() {
  const db = useDB()
  const rules = (db.settings().shipFees || []) as any[]
  const save = (r: any[]) => api.setSetting('shipFees', r)
  return <Box title="Thiết lập giao vận" action={<button className="btn btn-primary" onClick={() => save([...rules, { area: '', fee: 0, freeFrom: 0 }])}><Plus size={16} />Thêm</button>}>
    <div className="font-semibold mb-2">Cước vận chuyển</div>
    <table className="tbl w-full"><thead><tr><th>Khu vực</th><th>Phí giao hàng</th><th>Miễn phí cho đơn từ</th><th /></tr></thead>
      <tbody>{rules.map((r, i) => <tr key={i}>{(['area', 'fee', 'freeFrom'] as const).map((k) => <td key={k}><input className="input h-8" value={r[k]} onChange={(e) => save(rules.map((x, j) => (j === i ? { ...x, [k]: k === 'area' ? e.target.value : Number(e.target.value) } : x)))} /></td>)}<td><button className="text-red-500" onClick={() => save(rules.filter((_, j) => j !== i))}>Xóa</button></td></tr>)}</tbody></table>
  </Box>
}

function AuditLog() {
  const db = useDB()
  return <div className="flex flex-col h-full"><div className="flex justify-between items-center px-5 py-3 bg-white border-b border-slate-200"><span className="text-lg font-semibold">Nhật ký truy cập</span><button className="btn" onClick={() => api._set('auditLog', [])}>Xóa nhật ký</button></div>
    <DataTable rows={[...db.list('auditLog'), ...db.list('itemHistory')].sort((a, b) => b.time.localeCompare(a.time))} selectable={false} columns={[{ key: 'time', label: 'Thời gian', type: 'datetime' }, { key: 'user', label: 'Người thực hiện' }, { key: 'action', label: 'Hành động' }, { key: 'ref', label: 'Tham chiếu' }, { key: 'desc', label: 'Mô tả' }, { key: 'device', label: 'Tên thiết bị' }, { key: 'ip', label: 'Địa chỉ IP' }]} /></div>
}

function DeletedOrders() {
  const db = useDB()
  return <div className="flex flex-col h-full"><div className="px-5 py-3 bg-white border-b border-slate-200 text-lg font-semibold">Lịch sử xóa đơn hàng</div>
    <DataTable rows={db.list('deletedOrders')} selectable={false} columns={[{ key: 'ecomCode', label: 'Mã đơn hàng sàn' }, { key: 'code', label: 'Mã đơn hàng' }, { key: 'total', label: 'Tổng tiền đơn hàng', type: 'money' }, { key: 'revenue', label: 'Doanh thu', type: 'money' }, { key: 'outCode', label: 'Số phiếu xuất kho' }, { key: 'inCode', label: 'Số phiếu nhập kho' }, { key: 'deletedAt', label: 'Thời gian xóa', type: 'datetime' }, { key: 'by', label: 'Người xóa' }]} /></div>
}

function DataConversion() {
  const exportAll = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([localStorage.getItem('shop_db_v1') || '{}'], { type: 'application/json' })); a.download = `sao-luu-${new Date().toISOString().slice(0, 10)}.json`; a.click() }
  const importAll = (f: File) => { const r = new FileReader(); r.onload = () => { try { JSON.parse(String(r.result)); localStorage.setItem('shop_db_v1', String(r.result)); location.reload() } catch { toast('Tệp không hợp lệ') } }; r.readAsText(f) }
  return <Box title="Chuyển đổi dữ liệu">
    <div className="space-y-4"><div className="flex items-center justify-between p-4 rounded bg-slate-50"><div><div className="font-medium">Sao lưu dữ liệu</div><div className="text-xs text-slate-500">Tải toàn bộ dữ liệu cửa hàng về máy dưới dạng tệp JSON</div></div><button className="btn btn-primary" onClick={exportAll}><Download size={16} />Sao lưu</button></div>
      <div className="flex items-center justify-between p-4 rounded bg-slate-50"><div><div className="font-medium">Khôi phục dữ liệu</div><div className="text-xs text-slate-500">Nạp lại dữ liệu từ tệp sao lưu (ghi đè dữ liệu hiện tại)</div></div><label className="btn cursor-pointer"><Upload size={16} />Chọn tệp<input type="file" accept=".json" className="hidden" onChange={(e) => e.target.files?.[0] && importAll(e.target.files[0])} /></label></div>
      <div className="flex items-center justify-between p-4 rounded bg-red-50"><div><div className="font-medium text-red-600">Xóa dữ liệu, dùng lại từ đầu</div><div className="text-xs text-slate-500">Đưa dữ liệu về trạng thái mẫu ban đầu</div></div><button className="btn text-red-600" onClick={() => { if (confirm('Xóa toàn bộ dữ liệu và khôi phục dữ liệu mẫu?')) api.reset() }}>Xóa dữ liệu</button></div></div>
    <span className="hidden">{fmtDateTime('')}</span>
  </Box>
}
