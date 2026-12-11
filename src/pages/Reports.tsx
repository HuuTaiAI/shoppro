import { BarChart3, Download, FileSpreadsheet, Printer, RefreshCw, Search, Star } from 'lucide-react'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Empty, Modal } from '../components/ui'
import { GROUPS, REPORTS } from '../config/reports'
import { PERIODS, periodRange } from '../data/period'
import { api, fmtMoney, useDB } from '../data/store'

const favs = () => api.settings().favReports || ['DailySalesReport', 'OrderList', 'SalesDetail', 'ProfitByItem', 'InventorySummary', 'InventoryDetail']

export function ReportList() {
  useDB()
  const { group = 'favorite' } = useParams()
  const nav = useNavigate()
  const [q, setQ] = useState('')
  const f = favs()
  const list = REPORTS.filter((r) => (group === 'favorite' ? f.includes(r.key) : r.group === group) && r.name.toLowerCase().includes(q.toLowerCase()))
  return (
    <div className="flex flex-col h-full">
      <div className="flex gap-6 border-b border-slate-200 bg-white px-4">{GROUPS.map(([k, l]) => <button key={k} onClick={() => nav('/report-list/' + k)} className={`py-3 border-b-2 -mb-px ${group === k ? 'border-brand text-brand font-medium' : 'border-transparent text-slate-600'}`}>{l}</button>)}</div>
      <div className="card m-4 flex-1 overflow-auto">
        <div className="p-3 relative w-80"><Search size={16} className="absolute left-5.5 top-5.5 text-slate-400" /><input className="input pl-8" placeholder="Nhập tên báo cáo" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        {group === 'hkd' && <div className="px-4 py-2 bg-slate-50 font-semibold">Theo thông tư 152/2025/TT-BTC <span className="text-[10px] bg-red-500 text-white rounded px-1 ml-1">Mới</span></div>}
        {list.map((r, i) => (
          <div key={r.key}>
            {group === 'hkd' && i === 2 && <div className="px-4 py-2 bg-slate-50 font-semibold">Theo thông tư 88/2021/TT-BTC</div>}
            <div className="flex items-center gap-3 px-4 py-2.5 border-b border-slate-100 hover:bg-slate-50">
              <button onClick={() => api.setSetting('favReports', f.includes(r.key) ? f.filter((x: string) => x !== r.key) : [...f, r.key])}><Star size={16} className={f.includes(r.key) ? 'fill-amber-400 text-amber-400' : 'text-slate-400'} /></button>
              <div className="flex-1 cursor-pointer" onClick={() => nav('/report/' + r.key)}><div className="font-semibold hover:text-brand">{r.name}</div><div className="text-xs text-slate-500">{r.desc}</div></div>
              <button className="btn px-2 h-8" title="Xem dạng bảng" onClick={() => nav('/report/' + r.key)}><FileSpreadsheet size={15} /></button>
              <button className="btn px-2 h-8 text-brand" title="Xem dạng biểu đồ" onClick={() => nav('/report/' + r.key + '?chart=1')}><BarChart3 size={15} /></button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export function ReportViewer() {
  const db = useDB()
  const { key } = useParams()
  const nav = useNavigate()
  const r = REPORTS.find((x) => x.key === key)!
  const [params, setParams] = useState({ period: 'Tháng này', from: periodRange('Tháng này')[0], to: periodRange('Tháng này')[1], channel: 'Tất cả', by: 'complete' })
  const [dlg, setDlg] = useState(true)
  const [tmp, setTmp] = useState(params)
  const [side, setSide] = useState('')
  const chart = new URLSearchParams(location.search).get('chart')
  if (!r) return <Empty text="Không tìm thấy báo cáo" />
  const rows = r.run(params)
  const totals: any = {}
  r.cols.forEach((c) => { if (c.money || c.num) totals[c.key] = rows.reduce((a, x) => a + (Number(x[c.key]) || 0), 0) })
  const exportCsv = () => {
    const csv = [r.cols.map((c) => c.label).join(','), ...rows.map((x) => r.cols.map((c) => `"${String(x[c.key] ?? '').replace(/"/g, '""')}"`).join(','))].join('\n')
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv' })); a.download = r.name + '.csv'; a.click()
  }
  const moneyCol = r.cols.find((c) => c.money)
  const max = moneyCol ? Math.max(1, ...rows.map((x) => Number(x[moneyCol.key]) || 0)) : 1
  const fav = favs()
  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-3 px-5 py-3 bg-white border-b border-slate-200"><button onClick={() => nav('/report-list')} className="text-slate-500">←</button><span className="text-lg font-semibold">{r.name}</span></div>
      <div className="flex flex-1 min-h-0 gap-3 p-3">
        <div className="card w-64 p-3 overflow-auto shrink-0">
          <input className="input mb-2" placeholder="Nhập tên báo cáo" value={side} onChange={(e) => setSide(e.target.value)} />
          {GROUPS.map(([g, l]) => { const list = REPORTS.filter((x) => (g === 'favorite' ? fav.includes(x.key) : x.group === g) && x.name.toLowerCase().includes(side.toLowerCase())); return list.length ? <div key={g} className="mb-2"><div className="font-semibold py-1">{l}</div>{list.map((x) => <button key={x.key} onClick={() => nav('/report/' + x.key)} className={`block w-full text-left px-3 py-1.5 rounded truncate ${x.key === key ? 'bg-brand-50 text-brand' : 'hover:bg-slate-50'}`}>{x.name}</button>)}</div> : null })}
        </div>
        <div className="card flex-1 min-w-0 flex flex-col">
          <div className="flex items-center gap-3 p-3 border-b border-slate-200">
            <button className="btn btn-outline-primary" onClick={() => { setTmp(params); setDlg(true) }}>Chọn tham số</button>
            <span>{params.period} ({new Date(params.from).toLocaleDateString('vi-VN')} - {new Date(params.to).toLocaleDateString('vi-VN')})</span>
            <div className="flex-1" />
            <button className="btn px-2" onClick={() => api.touch()}><RefreshCw size={16} /></button><button className="btn px-2" onClick={exportCsv} title="Xuất khẩu"><Download size={16} /></button><button className="btn px-2" onClick={() => window.print()} title="In"><Printer size={16} /></button>
          </div>
          {chart && moneyCol && rows.length > 0 && <div className="p-4 border-b border-slate-200 space-y-1 max-h-72 overflow-auto">{rows.slice(0, 30).map((x) => <div key={x.id} className="flex items-center gap-2 text-xs"><span className="w-40 truncate">{x[r.cols[0].key] || x[r.cols[1].key]}</span><div className="flex-1 bg-slate-100 rounded h-4"><div className="bg-brand h-4 rounded" style={{ width: `${((Number(x[moneyCol.key]) || 0) / max) * 100}%` }} /></div><span className="w-24 text-right">{fmtMoney(x[moneyCol.key])}</span></div>)}</div>}
          <div className="flex-1 overflow-auto">
            <table className="tbl w-full"><thead className="sticky top-0"><tr>{r.cols.map((c) => <th key={c.key} className={c.money || c.num ? 'text-right!' : ''}>{c.label}</th>)}</tr></thead>
              <tbody>{rows.map((x) => <tr key={x.id}>{r.cols.map((c) => <td key={c.key} className={c.money || c.num ? 'text-right' : ''}>{c.money ? fmtMoney(x[c.key]) : x[c.key]}</td>)}</tr>)}</tbody>
              {r.total && rows.length > 0 && <tfoot><tr className="font-semibold bg-slate-50">{r.cols.map((c, i) => <td key={c.key} className={`px-3 py-2 ${c.money || c.num ? 'text-right' : ''}`}>{i === 0 ? 'Tổng cộng' : c.money ? fmtMoney(totals[c.key]) : c.num ? totals[c.key] : ''}</td>)}</tr></tfoot>}
            </table>
            {!rows.length && <Empty />}
          </div>
        </div>
      </div>
      {dlg && (
        <Modal title={<div>Chọn tham số<div className="text-xs font-normal text-slate-500">Báo cáo {r.name}</div></div>} width={560} onClose={() => setDlg(false)}
          footer={<><button className="btn" onClick={() => setDlg(false)}>Hủy</button><button className="btn btn-outline-primary" onClick={() => setTmp({ period: 'Tháng này', from: periodRange('Tháng này')[0], to: periodRange('Tháng này')[1], channel: 'Tất cả', by: 'complete' })}>Lấy lại mặc định</button><button className="btn btn-primary" onClick={() => { setParams(tmp); setDlg(false) }}>Xem báo cáo</button></>}>
          <div className="grid grid-cols-[120px_1fr] gap-3 items-center">
            <span>Kỳ báo cáo</span><select className="input" value={tmp.period} onChange={(e) => { const [a, b] = periodRange(e.target.value); setTmp({ ...tmp, period: e.target.value, ...(e.target.value !== 'Tùy chọn' ? { from: a, to: b } : {}) }) }}>{PERIODS.map((p) => <option key={p}>{p}</option>)}</select>
            <span>Thời gian</span><div className="flex items-center gap-2"><input type="date" className="input" value={tmp.from} onChange={(e) => setTmp({ ...tmp, period: 'Tùy chọn', from: e.target.value })} />-<input type="date" className="input" value={tmp.to} onChange={(e) => setTmp({ ...tmp, period: 'Tùy chọn', to: e.target.value })} /></div>
            {r.group === 'sa' && <><span>Thống kê theo</span><div className="space-y-1"><label className="flex items-center gap-2"><input type="radio" checked={tmp.by === 'complete'} onChange={() => setTmp({ ...tmp, by: 'complete' })} />Thời gian hoàn thành đơn hàng</label><label className="flex items-center gap-2"><input type="radio" checked={tmp.by === 'create'} onChange={() => setTmp({ ...tmp, by: 'create' })} />Thời gian tạo đơn</label></div>
              <span>Kênh bán</span><select className="input" value={tmp.channel} onChange={(e) => setTmp({ ...tmp, channel: e.target.value })}>{['Tất cả', 'Bán tại cửa hàng', 'Nguồn khác', 'Facebook', 'Zalo', 'Shopee', 'TikTok Shop', 'Lazada'].map((c) => <option key={c}>{c}</option>)}</select>
              <span>Gian hàng</span><select className="input"><option>Tất cả</option><option>{db.settings().shopName}</option></select></>}
          </div>
        </Modal>
      )}
    </div>
  )
}
