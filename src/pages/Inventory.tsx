import { Barcode, Pencil, Plus, Printer, ScanLine, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { DataTable } from '../components/DataTable'
import { Confirm, Modal, PageHeader, Tabs, toast } from '../components/ui'
import { api, fmtDateTime, fmtMoney, uid, useDB, type Row } from '../data/store'
import { onHand, postStock, unpostStock } from '../data/stock'

const TYPES = ['Hàng hóa thường', 'Hàng hóa dịch vụ', 'Combo', 'Hàng hóa có biến thể']
export const VAT_GROUPS = [
  { label: 'Phân phối, cung cấp hàng hóa', vat: 1, pit: 0.5 },
  { label: 'Dịch vụ, xây dựng không bao thầu nguyên vật liệu', vat: 5, pit: 2 },
  { label: 'Sản xuất, vận tải, dịch vụ có gắn với hàng hóa', vat: 3, pit: 1.5 },
  { label: 'Hoạt động kinh doanh khác', vat: 2, pit: 1 },
  { label: 'Cho thuê tài sản', vat: 5, pit: 5 },
]

export function InventoryList() {
  const db = useDB()
  const nav = useNavigate()
  const [tab, setTab] = useState('Hàng hóa')
  const [sel, setSel] = useState<string[]>([])
  const [del, setDel] = useState<string[] | null>(null)
  const [stamp, setStamp] = useState(false)
  const [scan, setScan] = useState(false)
  const [type, setType] = useState('')
  const [st, setSt] = useState('active')
  const rows = db.list('item').filter((r) => (!type || r.type === type) && (!st || (r.status || 'active') === st)).map((r) => ({ ...r, stock: r.type === 'Hàng hóa dịch vụ' ? '--' : onHand(r.id) }))
  return (
    <div className="flex flex-col h-full">
      <Tabs tabs={['Hàng hóa', 'Lịch sử thay đổi']} value={tab} onChange={setTab} />
      {tab === 'Hàng hóa' ? (
        <DataTable rows={rows} selected={sel} onSelect={setSel} searchKeys={['code', 'name', 'barcode']} searchPlaceholder="Tìm kiếm theo mã, tên, mã vạch"
          columns={[{ key: 'code', label: 'Mã hàng hóa', type: 'code' }, { key: 'name', label: 'Tên hàng hóa' }, { key: 'price', label: 'Giá bán', type: 'money' }, { key: 'unitId', label: 'Đơn vị tính', type: 'ref', ref: 'unit' }, { key: 'type', label: 'Loại hàng hóa' }, { key: 'stock', label: 'Tồn kho', align: 'right' }, { key: 'status', label: 'Trạng thái', type: 'status' }]}
          onRowClick={(r) => nav('/inventory/' + r.id)}
          leftTools={<>
            <select className="input w-40" value={st} onChange={(e) => setSt(e.target.value)}><option value="">Tất cả trạng thái</option><option value="active">Đang theo dõi</option><option value="inactive">Ngừng theo dõi</option></select>
            <select className="input w-44" value={type} onChange={(e) => setType(e.target.value)}><option value="">Tất cả loại hàng</option>{TYPES.map((t) => <option key={t}>{t}</option>)}</select>
            {sel.length > 0 && <button className="btn text-red-600" onClick={() => setDel(sel)}><Trash2 size={16} />Xóa ({sel.length})</button>}
          </>}
          toolbar={<>
            <button className="btn btn-outline-primary" onClick={() => setStamp(true)}><Printer size={16} />In tem mã</button>
            <button className="btn btn-outline-primary" onClick={() => setScan(true)}><ScanLine size={16} />Quét mã vạch thêm hàng hóa</button>
            <button className="btn btn-primary" onClick={() => nav('/inventory/new')}><Plus size={16} />Thêm hàng hóa</button>
          </>}
          actions={(r) => r.system ? null : <div className="flex justify-center gap-1"><button className="p-1 text-brand" onClick={() => nav('/inventory/' + r.id)}><Pencil size={15} /></button><button className="p-1 text-red-500" onClick={() => setDel([r.id])}><Trash2 size={15} /></button></div>}
        />
      ) : (
        <DataTable rows={db.list('itemHistory')} selectable={false}
          columns={[{ key: 'time', label: 'Thời gian', type: 'datetime' }, { key: 'user', label: 'Người thực hiện' }, { key: 'action', label: 'Hành động' }, { key: 'ref', label: 'Tham chiếu' }, { key: 'desc', label: 'Mô tả' }, { key: 'device', label: 'Tên thiết bị' }, { key: 'ip', label: 'Địa chỉ IP' }]} />
      )}
      {del && <Confirm text={`Bạn có chắc chắn muốn xóa ${del.length} hàng hóa?`} onNo={() => setDel(null)} onYes={() => { const ids = del.filter((id) => !api.get('item', id)?.system); ids.forEach((id) => hist('Xóa', api.get('item', id)!)); api.remove('item', ids); setSel([]); setDel(null); toast('Xóa thành công') }} />}
      {stamp && <StampDialog ids={sel} onClose={() => setStamp(false)} />}
      {scan && <ScanDialog onClose={() => setScan(false)} />}
    </div>
  )
}

function hist(action: string, r: Row) {
  const list = api.list('itemHistory')
  ;(api as any)._set('itemHistory', [{ id: uid(), time: new Date().toISOString(), user: 'Quản trị', action, ref: r.code, desc: `${action} hàng hóa ${r.name}`, device: navigator.platform, ip: '127.0.0.1' }, ...list])
}

function StampDialog({ ids, onClose }: { ids: string[]; onClose: () => void }) {
  const items = (ids.length ? ids.map((id) => api.get('item', id)!) : api.list('item')).filter((x) => x && !x.system)
  const [qty, setQty] = useState<Record<string, number>>(Object.fromEntries(items.map((i) => [i.id, 1])))
  const [size, setSize] = useState('Khổ 3 tem (104x22mm)')
  const print = () => {
    const w = window.open('', '_blank')!
    const cells = items.flatMap((i) => Array(qty[i.id] || 0).fill(i)).map((i) => `<div style="border:1px dashed #ccc;padding:6px;text-align:center;font:12px sans-serif"><div>${i.name}</div><div style="font:20px monospace;letter-spacing:2px">|||| ${i.barcode || i.code} ||||</div><div>${fmtMoney(i.price)} đ</div></div>`).join('')
    w.document.write(`<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:4px">${cells}</div><script>print()</script>`)
  }
  return (
    <Modal title="In tem mã" onClose={onClose} footer={<><button className="btn" onClick={onClose}>Hủy</button><button className="btn btn-primary" onClick={print}><Printer size={16} />In</button></>}>
      <div className="flex items-center gap-3 mb-3">Khổ giấy<select className="input w-64" value={size} onChange={(e) => setSize(e.target.value)}>{['Khổ 3 tem (104x22mm)', 'Khổ 2 tem (72x22mm)', 'Khổ 1 tem (50x30mm)', 'Giấy A4 (65 tem)'].map((x) => <option key={x}>{x}</option>)}</select></div>
      <table className="tbl w-full"><thead><tr><th>Mã hàng</th><th>Tên hàng</th><th>Giá bán</th><th className="w-28">Số tem</th></tr></thead>
        <tbody>{items.map((i) => <tr key={i.id}><td>{i.code}</td><td>{i.name}</td><td>{fmtMoney(i.price)}</td><td><input type="number" className="input h-8" value={qty[i.id]} onChange={(e) => setQty({ ...qty, [i.id]: Number(e.target.value) })} /></td></tr>)}</tbody></table>
    </Modal>
  )
}

function ScanDialog({ onClose }: { onClose: () => void }) {
  const nav = useNavigate()
  const [code, setCode] = useState('')
  const go = () => {
    const ex = api.find('item', (i) => i.barcode === code)
    if (ex) { toast('Mã vạch đã có: ' + ex.name); nav('/inventory/' + ex.id) } else nav('/inventory/new?barcode=' + encodeURIComponent(code))
    onClose()
  }
  return (
    <Modal title="Quét mã vạch thêm hàng hóa" width={460} onClose={onClose} footer={<><button className="btn" onClick={onClose}>Hủy</button><button className="btn btn-primary" onClick={go}>Tiếp tục</button></>}>
      <div className="flex flex-col items-center gap-3"><Barcode size={64} className="text-brand" /><div>Dùng máy quét hoặc nhập mã vạch</div>
        <input autoFocus className="input" value={code} onChange={(e) => setCode(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && go()} placeholder="Mã vạch" /></div>
    </Modal>
  )
}

function Section({ title, children, sub }: { title: string; sub?: string; children: React.ReactNode }) {
  return <div className="card p-5 mb-3"><div className="text-base font-semibold mb-4">{title} {sub && <span className="font-normal text-sm text-slate-500">{sub}</span>}</div>{children}</div>
}
function L({ label, req, children, info }: { label: string; req?: boolean; info?: string; children: React.ReactNode }) {
  return <div className="flex items-start gap-3"><div className="w-36 pt-2 text-slate-700 shrink-0" title={info}>{label}{req && <span className="text-red-500"> *</span>}</div><div className="flex-1">{children}</div></div>
}

export function ItemForm() {
  useDB()
  const { id } = useParams()
  const nav = useNavigate()
  const isNew = id === 'new'
  const init = isNew ? { status: 'active', type: 'Hàng hóa thường', price: 0, cost: 0, vat: 1, pit: 0.5, vatGroup: VAT_GROUPS[0].label, conversions: [], attrs: [], opening: { qty: 0, price: 0 }, extras: [], barcode: new URLSearchParams(location.search).get('barcode') || '' } : { conversions: [], attrs: [], extras: [], opening: { qty: 0, price: 0 }, ...api.get('item', id) }
  const [v, setV] = useState<any>(init)
  const [err, setErr] = useState('')
  const set = (k: string, x: any) => setV({ ...v, [k]: x })
  const save = (again: boolean) => {
    if (!v.name) return setErr('Tên hàng hóa không được để trống.')
    if (v.code && api.list('item').some((r) => r.code === v.code && r.id !== v.id)) return setErr('Mã hàng hóa đã tồn tại.')
    let row: Row
    if (isNew) { row = api.insert('item', v, 'Hàng hóa'); hist('Thêm', row) } else { api.update('item', id!, v); row = api.get('item', id)!; hist('Sửa', row) }
    if (Number(v.opening?.qty) > 0) postStock('open_' + row.id, 'Tồn đầu kỳ', 'opening', new Date().toISOString(), [{ itemId: row.id, qty: Number(v.opening.qty), cost: Number(v.opening.price) }], 1)
    else unpostStock('open_' + row.id)
    toast('Lưu dữ liệu thành công')
    if (again) { setV({ ...init, code: '', name: '' }); nav('/inventory/new') } else nav('/inventory')
  }
  return (
    <div className="flex flex-col h-full">
      <PageHeader title={isNew ? 'Thêm hàng hóa' : 'Sửa hàng hóa'} back={() => nav('/inventory')} />
      <div className="flex-1 overflow-auto p-4">
        {err && <div className="mb-3 p-2 rounded bg-red-50 text-red-600">{err}</div>}
        <Section title="Thông tin cơ bản">
          <div className="grid grid-cols-2 gap-x-8 gap-y-3">
            <L label="Tên hàng hóa" req><input autoFocus className="input" placeholder="Nhập tên hàng hóa" value={v.name || ''} onChange={(e) => set('name', e.target.value)} /></L>
            <L label="Mã hàng hóa" req><input className="input" placeholder="Tự sinh khi bỏ trống" value={v.code || ''} onChange={(e) => set('code', e.target.value)} /></L>
            <L label="Thương hiệu"><select className="input" value={v.brandId || ''} onChange={(e) => set('brandId', e.target.value)}><option value="">Nhập thương hiệu</option>{api.list('brand').map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></L>
            <L label="Mã vạch"><input className="input" placeholder="Tự sinh khi bỏ trống" value={v.barcode || ''} onChange={(e) => set('barcode', e.target.value)} /></L>
            <L label="Nhóm hàng hóa"><select className="input" value={v.categoryId || ''} onChange={(e) => set('categoryId', e.target.value)}><option value="">Nhập nhóm hàng hóa</option>{api.list('itemCategory').map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></L>
            <L label="Giá bán"><input type="number" className="input text-right" value={v.price} onChange={(e) => set('price', Number(e.target.value))} /></L>
            <L label="Trọng lượng (gr)"><input type="number" className="input text-right" placeholder="Trọng lượng (gr)" value={v.weight || ''} onChange={(e) => set('weight', Number(e.target.value))} /></L>
            <L label="Đơn giá vốn" info="Tính theo giá vốn bình quân"><input disabled className="input text-right" value={fmtMoney(v.cost)} /></L>
            <L label="Loại hàng hóa"><select className="input" value={v.type} onChange={(e) => set('type', e.target.value)}>{TYPES.map((t) => <option key={t}>{t}</option>)}</select></L>
            <L label="Trạng thái"><select className="input" value={v.status} onChange={(e) => set('status', e.target.value)}><option value="active">Đang theo dõi</option><option value="inactive">Ngừng theo dõi</option></select></L>
            <L label="Mô tả"><textarea className="input h-24 py-2" placeholder="Nhập mô tả" value={v.desc || ''} onChange={(e) => set('desc', e.target.value)} /></L>
            <L label="Ảnh hàng hóa">
              <div className="flex gap-2 flex-wrap">
                {(v.images || []).map((src: string, i: number) => <img key={i} src={src} className="w-24 h-24 object-cover rounded-lg border" onClick={() => set('images', v.images.filter((_: any, j: number) => j !== i))} />)}
                {(v.images || []).length < 9 && <label className="w-24 h-24 rounded-lg border border-brand bg-brand-50 text-brand text-xs flex flex-col items-center justify-center cursor-pointer">Thêm ảnh<br />({(v.images || []).length}/9)
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (!f) return; if (f.size > 2e6) return alert('Dung lượng file tối đa 2MB'); const r = new FileReader(); r.onload = () => set('images', [...(v.images || []), r.result]); r.readAsDataURL(f) }} /></label>}
              </div>
              <div className="text-xs text-slate-400 mt-1">Dung lượng file tối đa 2MB</div>
            </L>
          </div>
          <label className="flex items-center gap-2 mt-3"><input type="checkbox" checked={!!v.favorite} onChange={(e) => set('favorite', e.target.checked)} />Thêm vào yêu thích</label>
        </Section>
        <Section title="Thuế" sub="(Chỉ áp dụng khi doanh thu của cửa hàng trên 1 tỷ đồng/năm)">
          <div className="grid grid-cols-2 gap-x-8 gap-y-3">
            <L label="Nhóm ngành nghề" req><select className="input" value={v.vatGroup} onChange={(e) => { const g = VAT_GROUPS.find((x) => x.label === e.target.value)!; setV({ ...v, vatGroup: g.label, vat: g.vat, pit: g.pit }) }}>{VAT_GROUPS.map((g) => <option key={g.label}>{g.label}</option>)}</select></L>
            <L label="Tên hàng hóa trên Hóa đơn"><input className="input" value={v.invoiceName || ''} placeholder={v.name} onChange={(e) => set('invoiceName', e.target.value)} /></L>
            <L label="% tính thuế GTGT" req><input type="number" className="input text-right" value={v.vat} onChange={(e) => set('vat', Number(e.target.value))} /></L>
            <L label="% tính thuế TNCN" req><input type="number" className="input text-right" value={v.pit} onChange={(e) => set('pit', Number(e.target.value))} /></L>
          </div>
        </Section>
        <Section title="Đơn vị tính">
          <div className="grid grid-cols-2 gap-x-8"><L label="Đơn vị cơ bản"><select className="input" value={v.unitId || ''} onChange={(e) => set('unitId', e.target.value)}><option value="">Chọn đơn vị</option>{api.list('unit').map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</select><div className="text-xs text-slate-400 mt-1">Nên để đơn vị tính nhỏ nhất. VD: Vải bán theo Cuộn và Mét thì đơn vị tính là Mét</div></L></div>
          {v.conversions.length > 0 && <table className="tbl w-full mt-3"><thead><tr><th>Đơn vị chuyển đổi</th><th>Tỷ lệ chuyển đổi</th><th>Giá bán</th><th>Mã vạch</th><th>Bán mặc định</th><th /></tr></thead>
            <tbody>{v.conversions.map((c: any, i: number) => { const up = (k: string, x: any) => set('conversions', v.conversions.map((y: any, j: number) => j === i ? { ...y, [k]: x } : y)); return <tr key={i}><td><select className="input h-8" value={c.unitId || ''} onChange={(e) => up('unitId', e.target.value)}><option value="" />{api.list('unit').map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</select></td><td><input type="number" className="input h-8" value={c.rate || ''} onChange={(e) => up('rate', Number(e.target.value))} /></td><td><input type="number" className="input h-8" value={c.price || ''} onChange={(e) => up('price', Number(e.target.value))} /></td><td><input className="input h-8" value={c.barcode || ''} onChange={(e) => up('barcode', e.target.value)} /></td><td><input type="checkbox" checked={!!c.isDefault} onChange={(e) => up('isDefault', e.target.checked)} /></td><td><button className="text-red-500" onClick={() => set('conversions', v.conversions.filter((_: any, j: number) => j !== i))}><Trash2 size={15} /></button></td></tr> })}</tbody></table>}
          <button className="text-brand mt-3 flex items-center gap-1" onClick={() => set('conversions', [...v.conversions, { rate: 1 }])}><Plus size={15} />Thêm đơn vị chuyển đổi</button>
        </Section>
        <Section title="Thuộc tính">
          {v.attrs.map((a: any, i: number) => <div key={i} className="flex gap-3 mb-2"><select className="input w-48" value={a.attributeId || ''} onChange={(e) => set('attrs', v.attrs.map((y: any, j: number) => j === i ? { ...y, attributeId: e.target.value } : y))}><option value="">Thuộc tính</option>{api.list('attribute').map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select><input className="input" placeholder="Giá trị, cách nhau bởi dấu phẩy" value={a.values || ''} onChange={(e) => set('attrs', v.attrs.map((y: any, j: number) => j === i ? { ...y, values: e.target.value } : y))} /><button className="text-red-500" onClick={() => set('attrs', v.attrs.filter((_: any, j: number) => j !== i))}><Trash2 size={15} /></button></div>)}
          <button className="text-brand flex items-center gap-1" onClick={() => set('attrs', [...v.attrs, {}])}><Plus size={15} />Thêm thuộc tính</button>
          <div className="text-xs text-slate-400 mt-1">Ví dụ: Kích thước, màu sắc.</div>
        </Section>
        {v.type !== 'Hàng hóa dịch vụ' && <Section title="Tồn kho ban đầu">
          <div className="grid grid-cols-3 gap-6"><L label="Số lượng"><input type="number" className="input text-right" value={v.opening?.qty || 0} onChange={(e) => set('opening', { ...v.opening, qty: Number(e.target.value) })} /></L><L label="Đơn giá"><input type="number" className="input text-right" value={v.opening?.price || 0} onChange={(e) => set('opening', { ...v.opening, price: Number(e.target.value) })} /></L><L label="Thành tiền"><input disabled className="input text-right" value={fmtMoney((v.opening?.qty || 0) * (v.opening?.price || 0))} /></L></div>
        </Section>}
        <Section title="Thông tin bổ sung">
          <div className="grid grid-cols-2 gap-x-8 gap-y-3">
            <L label="Nhãn"><input className="input" value={v.tags || ''} onChange={(e) => set('tags', e.target.value)} /></L>
            <L label="Nhà cung cấp"><select className="input" value={v.vendorId || ''} onChange={(e) => set('vendorId', e.target.value)}><option value="" />{api.list('vendor').map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></L>
            <L label="Tồn kho tối thiểu"><input type="number" className="input text-right" value={v.minStock || 0} onChange={(e) => set('minStock', Number(e.target.value))} /></L>
            <L label="Vị trí lưu kho"><select className="input" value={v.locationId || ''} onChange={(e) => set('locationId', e.target.value)}><option value="" />{api.list('stockLocation').map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></L>
          </div>
        </Section>
        <Section title="Thông tin mở rộng">
          {v.extras.map((x: any, i: number) => <div key={i} className="flex gap-3 mb-2"><input className="input w-56" placeholder="Tên trường" value={x.name || ''} onChange={(e) => set('extras', v.extras.map((y: any, j: number) => j === i ? { ...y, name: e.target.value } : y))} /><input className="input" placeholder="Giá trị" value={x.value || ''} onChange={(e) => set('extras', v.extras.map((y: any, j: number) => j === i ? { ...y, value: e.target.value } : y))} /><button className="text-red-500" onClick={() => set('extras', v.extras.filter((_: any, j: number) => j !== i))}><Trash2 size={15} /></button></div>)}
          <button className="text-brand flex items-center gap-1" onClick={() => set('extras', [...v.extras, {}])}><Plus size={15} />Thêm trường mở rộng</button>
        </Section>
        {!isNew && <div className="text-xs text-slate-400">Tạo lúc {fmtDateTime(v.createdAt)}</div>}
      </div>
      <div className="bg-white border-t border-slate-200 px-5 py-3 flex justify-end gap-2">
        <button className="btn" onClick={() => nav('/inventory')}>Hủy</button>
        <button className="btn btn-outline-primary" onClick={() => save(false)}>Lưu</button>
        <button className="btn btn-primary" onClick={() => save(true)}>Lưu và thêm mới</button>
      </div>
    </div>
  )
}
