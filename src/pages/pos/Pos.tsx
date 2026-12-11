import { ChevronDown, Gift, LayoutGrid, Minus, MoreVertical, Pencil, Plus, ScanLine, Search, Sparkles, Trash2, User, X, FileText, PackageSearch } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Modal, Toggle, toast } from '../../components/ui'
import { EntityForm } from '../../components/CrudPage'
import { entities } from '../../config/entities'
import { calc, lineAmount, saveOrder, type Line } from '../../data/orders'
import { api, fmtDateTime, fmtMoney, useDB, type Row } from '../../data/store'
import { onHand } from '../../data/stock'
import { PosTopRight } from './PosLayout'

type Draft = { key: number; id?: string; code?: string; status?: string; lines: Line[]; customerId?: string; discount?: number; couponCode?: string; payMethod: string; given?: number; note?: string; employeeId: string; channel: string; toDebt?: boolean; issueInvoice?: boolean; print: boolean; date?: string; invoiceInfo?: any }
const blank = (key: number): Draft => ({ key, lines: [], payMethod: 'Tiền mặt', employeeId: 'e1', channel: 'Bán tại cửa hàng', print: true })

export function printReceipt(o: Row) {
  const s = api.settings()
  const w = window.open('', '_blank', 'width=420,height=640'); if (!w) return
  const cus = api.get('customer', o.customerId)
  w.document.write(`<html><body style="font:13px sans-serif;width:300px;margin:auto">
  <div style="text-align:center"><b style="font-size:16px">${s.shopName}</b><br>${s.address || ''}<br>ĐT: ${s.phone || ''}<h3>PHIẾU TÍNH TIỀN</h3>Số: ${o.code}<br>${fmtDateTime(o.date)}</div>
  <div>Khách hàng: ${cus?.name || 'Khách lẻ'}</div><hr>
  <table style="width:100%;font-size:13px">${o.lines.map((l: Line) => `<tr><td colspan=3>${l.name}</td></tr><tr><td>${l.qty} x ${fmtMoney(l.price)}</td><td></td><td style="text-align:right">${fmtMoney(lineAmount(l))}</td></tr>`).join('')}</table><hr>
  <table style="width:100%"><tr><td>Tổng tiền hàng</td><td style="text-align:right">${fmtMoney(o.subtotal)}</td></tr>
  <tr><td>Chiết khấu</td><td style="text-align:right">${fmtMoney(o.discount || 0)}</td></tr>
  <tr><td><b>Tổng thanh toán</b></td><td style="text-align:right"><b>${fmtMoney(o.total)}</b></td></tr>
  <tr><td>Khách đưa (${o.payMethod})</td><td style="text-align:right">${fmtMoney(o.givenAmount ?? o.paid)}</td></tr>
  <tr><td>Tiền thừa</td><td style="text-align:right">${fmtMoney(Math.max(0, (o.givenAmount ?? 0) - o.total))}</td></tr></table>
  <p style="text-align:center">Cảm ơn quý khách và hẹn gặp lại!</p><script>print()</script></body></html>`)
}

export function Pos() {
  const db = useDB()
  const [tabs, setTabs] = useState<Draft[]>([blank(1)])
  const [active, setActive] = useState(1)
  const d = tabs.find((t) => t.key === active) || tabs[0]
  const up = useCallback((p: Partial<Draft>) => setTabs((ts) => ts.map((t) => (t.key === active ? { ...t, ...p } : t))), [active])
  const [q, setQ] = useState('')
  const [focusSearch, setFocusSearch] = useState(false)
  const [cq, setCq] = useState('')
  const [cusFocus, setCusFocus] = useState(false)
  const [cat, setCat] = useState('')
  const [bigImg, setBigImg] = useState(false)
  const [splitLine, setSplitLine] = useState(false)
  const [drafts, setDrafts] = useState(false)
  const [addCus, setAddCus] = useState(false)
  const [advice, setAdvice] = useState(false)
  const [invInfo, setInvInfo] = useState(false)
  const [promo, setPromo] = useState(false)
  const searchRef = useRef<HTMLInputElement>(null)
  const cusRef = useRef<HTMLInputElement>(null)
  const items = db.list('item').filter((i) => i.status !== 'inactive' && !i.system)
  const results = q ? items.filter((i) => [i.name, i.code, i.barcode].some((x) => String(x || '').toLowerCase().includes(q.toLowerCase()))).slice(0, 20) : []
  const grid = items.filter((i) => !cat || i.categoryId === cat)
  const { subtotal, total } = calc(d)
  const given = d.given ?? total
  const change = given - total
  const customers = cq ? db.list('customer').filter((c) => [c.name, c.phone, c.code].some((x) => String(x || '').toLowerCase().includes(cq.toLowerCase()))).slice(0, 10) : []
  const customer = db.get('customer', d.customerId)
  const qtyCount = d.lines.reduce((a, l) => a + l.qty, 0)

  const add = (i: Row) => {
    const unit = db.get('unit', i.unitId)?.name
    if (!splitLine) {
      const ex = d.lines.findIndex((l) => l.itemId === i.id)
      if (ex >= 0) return up({ lines: d.lines.map((l, j) => (j === ex ? { ...l, qty: l.qty + 1 } : l)) })
    }
    if (db.settings().warnOverStock && i.type !== 'Hàng hóa dịch vụ' && onHand(i.id) <= 0) toast(`Cảnh báo: ${i.name} đã hết tồn kho`)
    up({ lines: [...d.lines, { itemId: i.id, name: i.name, unit, qty: 1, price: Number(i.price) || 0 }] })
    setQ('')
  }
  const setLine = (j: number, p: Partial<Line>) => up({ lines: d.lines.map((l, k) => (k === j ? { ...l, ...p } : l)) })
  const newTab = () => { const k = Math.max(...tabs.map((t) => t.key)) + 1; setTabs([...tabs, blank(k)]); setActive(k) }
  const closeTab = (k: number) => {
    const rest = tabs.filter((t) => t.key !== k)
    if (!rest.length) { setTabs([blank(1)]); setActive(1) } else { setTabs(rest); if (k === active) setActive(rest[rest.length - 1].key) }
  }
  const resetCurrent = () => setTabs((ts) => ts.map((t) => (t.key === active ? blank(active) : t)))
  const applyCoupon = () => {
    const c = db.find('coupon', (x) => (x.codes || '').split(/[\s,]+/).includes(d.couponCode))
    const v = db.find('voucher', (x) => (x.codes || '').split(/[\s,]+/).includes(d.couponCode))
    if (c) up({ discount: c.discountType === '%' ? Math.round((subtotal * c.discountValue) / 100) : Number(c.discountValue) })
    else if (v) up({ discount: Number(v.value) })
    else toast('Mã ưu đãi không hợp lệ')
  }
  const pay = () => {
    if (!d.lines.length) return toast('Vui lòng chọn hàng hóa')
    if (db.settings().requirePhone && !customer) return toast('Vui lòng nhập thông tin khách hàng')
    if (given < total && !d.toDebt && d.payMethod === 'Tiền mặt') { if (!confirm('Khách đưa chưa đủ tiền. Ghi nhận phần còn thiếu vào công nợ?')) return; d.toDebt = true }
    const o = saveOrder({ ...d, id: d.id, given: Math.min(given, total), givenAmount: given, status: d.status }, 'complete')
    if (d.issueInvoice) api.insert('invoice', { orderId: o.id, orderCode: o.code, date: new Date().toISOString(), customerName: customer?.name || 'Khách lẻ', total: o.total, status: 'Chưa phát hành', ...d.invoiceInfo })
    toast('Thanh toán thành công ' + o.code)
    if (d.print) printReceipt({ ...o, givenAmount: given })
    resetCurrent()
  }
  const saveDraft = (printTemp = false) => {
    if (!d.lines.length) return toast('Vui lòng chọn hàng hóa')
    const o = saveOrder({ ...d }, 'draft')
    toast('Đã lưu nháp ' + o.code)
    if (printTemp) printReceipt(o)
    resetCurrent()
  }
  const openDraft = (o: Row) => {
    const k = Math.max(...tabs.map((t) => t.key)) + 1
    setTabs([...tabs, { ...blank(k), ...o, key: k } as any]); setActive(k); setDrafts(false)
  }

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key === 'F3') { e.preventDefault(); searchRef.current?.focus() }
      if (e.key === 'F4') { e.preventDefault(); cusRef.current?.focus() }
      if (e.key === 'F7') { e.preventDefault(); setAdvice(true) }
      if (e.key === 'F8') { e.preventDefault(); saveDraft() }
      if (e.key === 'F9') { e.preventDefault(); pay() }
      if (e.key === 'F10') { e.preventDefault(); up({ print: !d.print }) }
    }
    window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h)
  })

  const draftList = db.list('order').filter((o) => o.status === 'Đơn nháp')
  const topSellers = useMemo(() => {
    const m: Record<string, number> = {}
    db.list('order').filter((o) => o.status === 'Đã hoàn thành').forEach((o) => o.lines.forEach((l: Line) => (m[l.itemId] = (m[l.itemId] || 0) + l.qty)))
    return Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([id, n]) => ({ item: db.get('item', id), n })).filter((x) => x.item)
  }, [db])

  return (
    <div className="flex flex-col h-full">
      <div className="h-12 bg-brand flex items-center pl-2 pr-4 gap-2 shrink-0">
        <div className="flex items-end h-full gap-1 overflow-x-auto">
          {tabs.map((t, i) => (
            <div key={t.key} onClick={() => setActive(t.key)} className={`h-10 px-4 rounded-t-lg flex items-center gap-3 cursor-pointer whitespace-nowrap ${t.key === active ? 'bg-slate-100 text-slate-900 font-semibold' : 'text-white/90 bg-white/10'}`}>
              {t.code?.startsWith('#') ? t.code : `Đơn hàng ${i + 1}`}<X size={15} onClick={(e) => { e.stopPropagation(); closeTab(t.key) }} />
            </div>
          ))}
        </div>
        <button className="h-8 px-3 rounded-md bg-white/15 text-white flex items-center gap-2" onClick={() => setDrafts(true)}><FileText size={16} />ĐH lưu nháp {draftList.length > 0 && `(${draftList.length})`}</button>
        <button className="h-8 w-8 rounded-md bg-white/15 text-white flex items-center justify-center" onClick={newTab} title="Thêm đơn"><Plus size={16} /></button>
        <div className="flex-1" />
        <PosTopRight />
      </div>
      <div className="flex-1 min-h-0 flex gap-3 p-3">
        <div className="flex-1 min-w-0 card flex flex-col">
          <div className="flex items-center gap-4 p-3">
            <div className="relative flex-1 max-w-2xl">
              <div className="flex items-center border-2 border-brand/60 rounded-lg h-10 px-2 gap-2 focus-within:border-brand">
                <Sparkles size={16} className="text-brand" /><ChevronDown size={14} />
                <input ref={searchRef} className="flex-1 outline-none" placeholder="Tìm kiếm thông minh (F3)" value={q} onChange={(e) => setQ(e.target.value)} onFocus={() => setFocusSearch(true)} onBlur={() => setTimeout(() => setFocusSearch(false), 200)}
                  onKeyDown={(e) => { if (e.key === 'Enter') { const ex = items.find((i) => i.barcode === q || i.code === q) || results[0]; if (ex) add(ex) } }} />
                <ScanLine size={18} className="text-brand" />
              </div>
              {focusSearch && results.length > 0 && (
                <div className="absolute z-30 top-11 left-0 right-0 card shadow-xl border border-slate-200 max-h-96 overflow-auto">
                  {results.map((i) => <div key={i.id} onMouseDown={() => add(i)} className="px-3 py-2 hover:bg-brand-50 cursor-pointer flex justify-between"><div><div className="font-medium">{i.name}</div><div className="text-xs text-slate-500">{i.code} · Tồn: {onHand(i.id)}</div></div><div className="text-brand font-medium">{fmtMoney(i.price)}</div></div>)}
                </div>
              )}
            </div>
            <button className="text-brand flex items-center gap-1.5" onClick={() => setAdvice(true)}><PackageSearch size={18} />Tư vấn bán hàng (F7)</button>
            <Toggle checked={splitLine} onChange={setSplitLine} label="Tách dòng" />
          </div>
          <div className="flex-1 min-h-0 overflow-auto px-3">
            {d.lines.length === 0 ? <div className="h-full flex flex-col items-center justify-center text-slate-400"><div className="text-6xl">🛒</div>Chưa có hàng hóa trong đơn</div> : (
              <table className="tbl w-full"><thead><tr><th className="w-10">STT</th><th>Tên hàng hóa</th><th>ĐVT</th><th className="text-center!">Số lượng</th><th className="text-right!">Đơn giá</th><th className="text-right!">Chiết khấu</th><th className="text-right!">Thành tiền</th><th /></tr></thead>
                <tbody>{d.lines.map((l, j) => (
                  <tr key={j}><td>{j + 1}</td><td><div className="font-medium">{l.name}</div><input className="text-xs text-slate-500 outline-none w-full" placeholder="Ghi chú" value={l.note || ''} onChange={(e) => setLine(j, { note: e.target.value })} /></td><td>{l.unit}</td>
                    <td><div className="flex items-center justify-center gap-1"><button className="btn h-7 px-1.5" onClick={() => setLine(j, { qty: Math.max(1, l.qty - 1) })}><Minus size={13} /></button><input type="number" className="input h-7 w-16 text-center" value={l.qty} onChange={(e) => setLine(j, { qty: Number(e.target.value) })} /><button className="btn h-7 px-1.5" onClick={() => setLine(j, { qty: l.qty + 1 })}><Plus size={13} /></button></div></td>
                    <td><input type="number" className="input h-7 w-28 text-right ml-auto" value={l.price} onChange={(e) => setLine(j, { price: Number(e.target.value) })} /></td>
                    <td><input type="number" className="input h-7 w-24 text-right ml-auto" value={l.discount || 0} onChange={(e) => setLine(j, { discount: Number(e.target.value) })} /></td>
                    <td className="text-right font-medium">{fmtMoney(lineAmount(l))}</td>
                    <td><button className="text-red-500" onClick={() => up({ lines: d.lines.filter((_, k) => k !== j) })}><Trash2 size={15} /></button></td></tr>
                ))}</tbody></table>
            )}
          </div>
          <div className="border-t border-slate-200 h-[42%] flex flex-col">
            <div className="flex items-center justify-between p-3">
              <div className="flex items-center gap-2 border border-slate-300 rounded-md px-2 h-9"><LayoutGrid size={16} /><select className="outline-none bg-transparent" value={cat} onChange={(e) => setCat(e.target.value)}><option value="">Tất cả hàng hóa</option>{db.list('itemCategory').map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
              <Toggle checked={bigImg} onChange={setBigImg} label="Ảnh lớn" />
            </div>
            <div className={`flex-1 overflow-auto px-3 pb-3 grid gap-3 content-start ${bigImg ? 'grid-cols-5' : 'grid-cols-3'}`}>
              {grid.map((i) => (
                <button key={i.id} onClick={() => add(i)} className={`border border-slate-200 rounded-lg p-2 text-left hover:border-brand flex gap-3 ${bigImg ? 'flex-col' : ''}`}>
                  <div className={`${bigImg ? 'w-full h-24' : 'w-14 h-14'} bg-slate-100 rounded flex items-center justify-center shrink-0 overflow-hidden`}>{i.images?.[0] ? <img src={i.images[0]} className="w-full h-full object-cover" /> : '🖼'}</div>
                  <div className="min-w-0 flex-1"><div className="truncate">{i.name}</div><div className="text-brand font-semibold">{fmtMoney(i.price)}</div><div className="flex justify-between text-xs text-slate-500"><span>ĐVT: {db.get('unit', i.unitId)?.name || ''}</span><span>Tồn: {i.type === 'Hàng hóa dịch vụ' ? '--' : onHand(i.id)}</span></div></div>
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-4 p-2 border-t border-slate-200">
            <input className="input flex-1 bg-slate-100 border-0" placeholder="Nhập ghi chú đơn hàng" value={d.note || ''} onChange={(e) => up({ note: e.target.value })} />
            <div className="flex items-center gap-1"><User size={16} />Nhân viên: <select className="outline-none font-medium" value={d.employeeId} onChange={(e) => up({ employeeId: e.target.value })}>{db.list('employee').map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}</select></div>
            <div className="flex items-center gap-1">Kênh: <select className="outline-none font-medium" value={d.channel} onChange={(e) => up({ channel: e.target.value })}>{['Bán tại cửa hàng', 'Facebook', 'Zalo', 'Instagram', 'TikTok', 'Nguồn khác'].map((c) => <option key={c}>{c}</option>)}</select></div>
          </div>
        </div>
        <div className="w-[380px] flex flex-col gap-3 shrink-0">
          <div className="card p-2 flex gap-2">
            <div className="relative flex-1">
              {customer ? (
                <div className="input flex items-center justify-between bg-brand-50"><span><b>{customer.name}</b> {customer.phone}</span><X size={15} className="cursor-pointer" onClick={() => up({ customerId: undefined })} /></div>
              ) : (
                <div className="flex items-center input bg-slate-100 border-0 gap-2"><input ref={cusRef} className="flex-1 outline-none bg-transparent" placeholder="SĐT, Mã/Tên khách hàng (F4)" value={cq} onChange={(e) => setCq(e.target.value)} onFocus={() => setCusFocus(true)} onBlur={() => setTimeout(() => setCusFocus(false), 200)} /><Plus size={18} className="text-brand cursor-pointer" onClick={() => setAddCus(true)} /></div>
              )}
              {cusFocus && customers.length > 0 && <div className="absolute z-30 top-10 left-0 right-0 card shadow-xl border border-slate-200">{customers.map((c) => <div key={c.id} onMouseDown={() => { up({ customerId: c.id }); setCq('') }} className="px-3 py-2 hover:bg-brand-50 cursor-pointer"><div className="font-medium">{c.name}</div><div className="text-xs text-slate-500">{c.code} · {c.phone}</div></div>)}</div>}
            </div>
            <button className="btn px-2 text-red-500" title="Chương trình khuyến mại" onClick={() => setPromo(true)}><Gift size={18} /></button>
            <button className="btn px-2"><MoreVertical size={16} /></button>
          </div>
          <div className="card p-4 flex-1 flex flex-col">
            <div className="flex justify-between items-center mb-3"><span className="text-base font-semibold">Thanh toán</span><span className="flex items-center gap-1 text-slate-600"><Pencil size={13} />{fmtDateTime(d.date || new Date().toISOString()).slice(0, -3)}</span></div>
            <div className="flex justify-between mb-2"><span>Tổng tiền <b>({qtyCount} hàng hóa)</b></span><span>{fmtMoney(subtotal)}</span></div>
            <div className="flex gap-2 mb-2"><input className="input" placeholder="Nhập mã ưu đãi" value={d.couponCode || ''} onChange={(e) => up({ couponCode: e.target.value })} onKeyDown={(e) => e.key === 'Enter' && applyCoupon()} />{d.couponCode && <button className="btn" onClick={applyCoupon}>Áp dụng</button>}</div>
            <div className="flex justify-between items-center mb-2"><span>Chiết khấu đơn</span><input type="number" className="input w-32 h-8 text-right" value={d.discount || 0} onChange={(e) => up({ discount: Number(e.target.value) })} /></div>
            <div className="flex justify-between text-base font-bold mb-3"><span>Còn phải thu</span><span>{fmtMoney(total)}</span></div>
            <div className="flex gap-3 mb-3 flex-wrap">{['Tiền mặt', 'Chuyển khoản', 'Thẻ', 'Ví'].map((m) => <label key={m} className="flex items-center gap-1.5"><input type="radio" checked={d.payMethod === m} onChange={() => up({ payMethod: m })} />{m}</label>)}</div>
            {d.payMethod === 'Chuyển khoản' && <div className="mb-3 p-3 bg-slate-50 rounded text-center text-xs">Mã QR chuyển khoản sẽ hiển thị khi kết nối tài khoản ngân hàng tại Thiết lập → Đối tác thanh toán</div>}
            <div className="flex justify-between items-center mb-2"><span>Tiền khách đưa</span><input type="number" className="input w-52 text-right" value={given} onChange={(e) => up({ given: Number(e.target.value) })} /></div>
            {d.payMethod === 'Tiền mặt' && <div className="flex gap-1 mb-2 justify-end flex-wrap">{[total, ...[50000, 100000, 200000, 500000].filter((x) => x > total)].slice(0, 4).map((x) => <button key={x} className="btn h-7 text-xs" onClick={() => up({ given: x })}>{fmtMoney(x)}</button>)}</div>}
            <div className="flex justify-between font-bold mb-2 border-t border-slate-200 pt-2"><span>{change >= 0 ? 'Tiền thừa trả khách' : 'Tính vào công nợ'}</span><span>{fmtMoney(Math.abs(change))}</span></div>
            <button className="text-brand text-left mb-2" onClick={() => setInvInfo(true)}>Thông tin xuất HĐĐT →</button>
            <label className="flex items-center gap-2 mb-2"><input type="checkbox" checked={!!d.issueInvoice} onChange={(e) => up({ issueInvoice: e.target.checked })} />Phát hành hóa đơn ngay</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={d.print} onChange={(e) => up({ print: e.target.checked })} />In phiếu tính tiền (F10)</label>
            <div className="flex-1" />
            <div className="flex gap-2 mt-3">
              <div className="flex flex-1"><button className="btn btn-green h-14 flex-1 justify-center text-base rounded-r-none" onClick={() => saveDraft()}>Lưu nháp (F8)</button><DraftMenu onPrint={() => saveDraft(true)} /></div>
              <button className="btn btn-primary h-14 flex-1 justify-center text-base" onClick={pay}>Thanh toán (F9)</button>
            </div>
          </div>
        </div>
      </div>
      {drafts && (
        <Modal title="Đơn hàng lưu nháp" onClose={() => setDrafts(false)} width={800}>
          <table className="tbl w-full"><thead><tr><th>Mã đơn</th><th>Thời gian</th><th>Khách hàng</th><th className="text-right!">Tổng tiền</th><th>Ghi chú</th><th /></tr></thead>
            <tbody>{draftList.map((o) => <tr key={o.id}><td className="text-brand">{o.code}</td><td>{fmtDateTime(o.date)}</td><td>{db.get('customer', o.customerId)?.name || 'Khách lẻ'}</td><td className="text-right">{fmtMoney(o.total)}</td><td>{o.note}</td><td className="flex gap-2"><button className="btn h-7" onClick={() => openDraft(o)}>Mở</button><button className="btn h-7 text-red-500" onClick={() => api.remove('order', [o.id])}><Trash2 size={14} /></button></td></tr>)}</tbody></table>
          {!draftList.length && <div className="text-center text-slate-400 py-8">Không có đơn nháp</div>}
        </Modal>
      )}
      {addCus && <EntityForm entity={entities.customer} onClose={() => { setAddCus(false); const last = db.list('customer').slice(-1)[0]; if (last && Date.now() - new Date(last.createdAt).getTime() < 5000) up({ customerId: last.id }) }} />}
      {advice && (
        <Modal title="Tư vấn bán hàng" onClose={() => setAdvice(false)}>
          <div className="mb-2 text-slate-600">Hàng bán chạy gợi ý cho khách:</div>
          {topSellers.length ? topSellers.map(({ item, n }) => <div key={item!.id} className="flex justify-between py-2 border-b border-slate-100"><span>{item!.name} <span className="text-slate-400">(đã bán {n})</span></span><button className="btn h-7" onClick={() => add(item!)}>Thêm</button></div>) : <div className="text-slate-400">Chưa có dữ liệu bán hàng.</div>}
        </Modal>
      )}
      {invInfo && <InvoiceInfo value={d.invoiceInfo || { buyerName: customer?.name, taxCode: customer?.taxCode, address: customer?.address }} onClose={() => setInvInfo(false)} onSave={(v) => { up({ invoiceInfo: v }); setInvInfo(false) }} />}
      {promo && (
        <Modal title="Chương trình khuyến mại" onClose={() => setPromo(false)}>
          {db.list('promotion').filter((p) => p.status !== 'inactive').map((p) => <div key={p.id} className="flex justify-between py-2 border-b border-slate-100"><span>{p.name} – giảm {p.discountType === '%' ? p.discountValue + '%' : fmtMoney(p.discountValue)}</span><button className="btn h-7" onClick={() => { up({ discount: p.discountType === '%' ? Math.round(subtotal * p.discountValue / 100) : Number(p.discountValue) }); setPromo(false) }}>Áp dụng</button></div>)}
          {!db.list('promotion').length && <div className="text-slate-400">Chưa có chương trình khuyến mại.</div>}
        </Modal>
      )}
    </div>
  )
}

function DraftMenu({ onPrint }: { onPrint: () => void }) {
  const [o, setO] = useState(false)
  return (
    <div className="relative"><button className="btn btn-green h-14 px-2 rounded-l-none border-l-white/40" onClick={() => setO(!o)}><ChevronDown size={16} /></button>
      {o && <div className="absolute bottom-16 right-0 card shadow-lg border border-slate-200 w-48 z-20"><button className="w-full text-left px-3 py-2 hover:bg-slate-50" onClick={() => { setO(false); onPrint() }}>Lưu nháp và in phiếu tạm tính</button></div>}
    </div>
  )
}

function InvoiceInfo({ value, onSave, onClose }: { value: any; onSave: (v: any) => void; onClose: () => void }) {
  const [v, setV] = useState(value || {})
  const f = (k: string, l: string) => <div><div className="mb-1 text-slate-600">{l}</div><input className="input" value={v[k] || ''} onChange={(e) => setV({ ...v, [k]: e.target.value })} /></div>
  return (
    <Modal title="Thông tin xuất hóa đơn điện tử" onClose={onClose} footer={<><button className="btn" onClick={onClose}>Hủy</button><button className="btn btn-primary" onClick={() => onSave(v)}>Đồng ý</button></>}>
      <div className="grid grid-cols-2 gap-3">{f('taxCode', 'Mã số thuế')}{f('buyerName', 'Tên người mua')}{f('company', 'Tên đơn vị')}{f('idCard', 'Số CCCD')}<div className="col-span-2">{f('address', 'Địa chỉ')}</div>{f('email', 'Email nhận hóa đơn')}{f('phone', 'Số điện thoại')}</div>
      <div className="mt-3 text-xs text-slate-500"><Search size={12} className="inline" /> Hệ thống sẽ phát hành hóa đơn khi đã kết nối phần mềm hóa đơn điện tử.</div>
    </Modal>
  )
}
