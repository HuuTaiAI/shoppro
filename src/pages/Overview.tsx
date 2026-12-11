import { Bot, Send } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Tabs } from '../components/ui'
import { periodRange, inRange, PERIODS } from '../data/period'
import { api, fmtMoney, useDB } from '../data/store'
import { onHand } from '../data/stock'

export function Overview() {
  const db = useDB()
  const nav = useNavigate()
  const [tab, setTab] = useState('Tổng quan')
  const [period, setPeriod] = useState('Hôm nay')
  const range = periodRange(period)
  const orders = db.list('order').filter((o) => o.status === 'Đã hoàn thành' && inRange(o.completedAt || o.date, range))
  const revenue = orders.reduce((a, o) => a + o.revenue, 0)
  const cost = orders.reduce((a, o) => a + db.list('stockMove').filter((m) => m.refId === o.id).reduce((b, m) => b - m.qty * m.cost, 0), 0)
  const pending = db.list('order').filter((o) => ['Đơn mới', 'Chờ xử lý', 'Chờ lấy hàng'].includes(o.status)).length
  const ret = db.list('returns').filter((r) => inRange(r.date, range)).reduce((a, r) => a + r.total, 0)
  const days = [...Array(7)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); const k = d.toISOString().slice(0, 10); return { k, label: d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' }), v: db.list('order').filter((o) => o.status === 'Đã hoàn thành' && (o.completedAt || o.date).slice(0, 10) === k).reduce((a, o) => a + o.revenue, 0) } })
  const max = Math.max(1, ...days.map((d) => d.v))
  const top: Record<string, { name: string; qty: number; amount: number }> = {}
  orders.forEach((o) => o.lines.forEach((l: any) => { top[l.itemId] = top[l.itemId] || { name: l.name, qty: 0, amount: 0 }; top[l.itemId].qty += l.qty; top[l.itemId].amount += l.qty * l.price }))
  const tops = Object.values(top).sort((a, b) => b.amount - a.amount).slice(0, 5)
  const low = db.list('item').filter((i) => !i.system && i.type !== 'Hàng hóa dịch vụ' && onHand(i.id) <= (i.minStock || 0))
  const kpi = [['Doanh thu', revenue], ['Số đơn hàng', orders.length], ['Lợi nhuận gộp', revenue - cost], ['Trả hàng', ret], ['Đơn chờ xử lý', pending]]
  return (
    <div className="flex flex-col h-full">
      <Tabs tabs={['Tổng quan', 'Trợ lý AI']} value={tab} onChange={setTab} />
      {tab === 'Tổng quan' ? (
        <div className="p-4 grid grid-cols-[1fr_300px] gap-4 overflow-auto">
          <div className="space-y-4">
            <div className="card p-4">
              <div className="flex justify-between mb-3"><span className="text-base font-semibold">Kết quả bán hàng</span><select className="input w-36 h-8" value={period} onChange={(e) => setPeriod(e.target.value)}>{PERIODS.filter((p) => p !== 'Tùy chọn').map((p) => <option key={p}>{p}</option>)}</select></div>
              <div className="grid grid-cols-5 gap-3">{kpi.map(([l, v]) => <div key={l as string} className="rounded-lg bg-brand-50 p-3"><div className="text-slate-600 text-xs">{l}</div><div className="text-lg font-bold text-brand">{typeof v === 'number' && l !== 'Số đơn hàng' && l !== 'Đơn chờ xử lý' ? fmtMoney(v) : v}</div></div>)}</div>
            </div>
            <div className="card p-4"><div className="text-base font-semibold mb-3">Doanh thu 7 ngày gần nhất</div>
              <div className="flex items-end gap-4 h-48">{days.map((d) => <div key={d.k} className="flex-1 flex flex-col items-center gap-1"><span className="text-[10px] text-slate-500">{d.v ? fmtMoney(d.v) : ''}</span><div className="w-full bg-brand rounded-t" style={{ height: `${(d.v / max) * 150}px`, minHeight: 2 }} /><span className="text-xs">{d.label}</span></div>)}</div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="card p-4"><div className="text-base font-semibold mb-3">Top sản phẩm bán chạy</div>{tops.length ? tops.map((t, i) => <div key={i} className="flex justify-between py-1.5 border-b border-slate-100"><span>{i + 1}. {t.name}</span><span>{t.qty} · {fmtMoney(t.amount)}</span></div>) : <div className="text-slate-400 py-6 text-center">Chưa có dữ liệu</div>}</div>
              <div className="card p-4"><div className="text-base font-semibold mb-3">Hàng hóa sắp hết/cảnh báo tồn kho</div>{low.length ? low.map((i) => <div key={i.id} className="flex justify-between py-1.5 border-b border-slate-100"><span>{i.name}</span><span className="text-red-500">Tồn {onHand(i.id)} / tối thiểu {i.minStock || 0}</span></div>) : <div className="text-slate-400 py-6 text-center">Không có hàng sắp hết</div>}{low.length > 0 && <button className="btn btn-outline-primary mt-3" onClick={() => nav('/business/inward')}>Nhập kho</button>}</div>
            </div>
          </div>
          <div className="space-y-4">
            <div className="card p-4"><div className="font-semibold mb-2">TIỆN ÍCH</div>{[['Bán tại cửa hàng', '/sale/pos'], ['Nhập kho', '/business/inward'], ['Thu chi', '/business/moneymanagement'], ['Báo cáo', '/report-list'], ['Ứng dụng', '/application']].map(([l, to]) => <button key={to} onClick={() => nav(to)} className="block w-full text-left py-2 text-brand border-b border-slate-100">{l}</button>)}</div>
            <div className="card p-4"><div className="font-semibold mb-2">Kiến thức hữu ích</div><div className="text-slate-500 text-xs">Hướng dẫn sử dụng, mẹo bán hàng và quản lý cửa hàng hiệu quả.</div></div>
          </div>
        </div>
      ) : <Assistant />}
    </div>
  )
}

function Assistant() {
  const db = useDB()
  const [msgs, setMsgs] = useState<{ me: boolean; t: string }[]>([{ me: false, t: 'Xin chào! Em là trợ lý. Anh có thể hỏi: "doanh thu hôm nay", "hàng sắp hết", "đơn chờ xử lý", "top bán chạy".' }])
  const [q, setQ] = useState('')
  const answer = (s: string) => {
    const t = s.toLowerCase()
    const today = periodRange('Hôm nay'); const month = periodRange('Tháng này')
    const rev = (r: [string, string]) => db.list('order').filter((o) => o.status === 'Đã hoàn thành' && inRange(o.date, r)).reduce((a, o) => a + o.revenue, 0)
    if (t.includes('doanh thu')) return `Doanh thu hôm nay: ${fmtMoney(rev(today))} đ. Tháng này: ${fmtMoney(rev(month))} đ.`
    if (t.includes('hết') || t.includes('tồn')) { const low = db.list('item').filter((i) => !i.system && i.type !== 'Hàng hóa dịch vụ' && onHand(i.id) <= (i.minStock || 0)); return low.length ? 'Hàng sắp hết: ' + low.map((i) => `${i.name} (${onHand(i.id)})`).join(', ') : 'Không có hàng sắp hết.' }
    if (t.includes('chờ')) return `Có ${db.list('order').filter((o) => ['Đơn mới', 'Chờ xử lý', 'Chờ lấy hàng'].includes(o.status)).length} đơn đang chờ xử lý.`
    if (t.includes('chạy') || t.includes('top')) { const m: Record<string, number> = {}; db.list('order').filter((o) => o.status === 'Đã hoàn thành').forEach((o) => o.lines.forEach((l: any) => (m[l.name] = (m[l.name] || 0) + l.qty))); const s2 = Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 5); return s2.length ? 'Top bán chạy: ' + s2.map(([n, c]) => `${n} (${c})`).join(', ') : 'Chưa có dữ liệu.' }
    return 'Em chưa hiểu câu hỏi. Anh thử hỏi về doanh thu, tồn kho, đơn chờ xử lý hoặc hàng bán chạy.'
  }
  const send = () => { if (!q) return; setMsgs([...msgs, { me: true, t: q }, { me: false, t: answer(q) }]); setQ('') }
  return (
    <div className="flex-1 flex flex-col card m-4">
      <div className="flex-1 overflow-auto p-4 space-y-3">{msgs.map((m, i) => <div key={i} className={`flex ${m.me ? 'justify-end' : ''}`}><div className={`max-w-xl rounded-lg px-3 py-2 ${m.me ? 'bg-brand text-white' : 'bg-slate-100'}`}>{!m.me && <Bot size={14} className="inline mr-1" />}{m.t}</div></div>)}</div>
      <div className="flex gap-2 p-3 border-t border-slate-200"><input className="input" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && send()} placeholder="Hỏi trợ lý..." /><button className="btn btn-primary" onClick={send}><Send size={16} /></button></div>
      <span className="hidden">{api.list('x').length}</span>
    </div>
  )
}
