import { ArrowRight, BookOpen, Boxes, PlayCircle, ReceiptText, Store } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { api, useDB } from '../data/store'

export function Desk() {
  const db = useDB()
  const nav = useNavigate()
  const steps = [
    { n: 1, title: 'KHAI BÁO BAN ĐẦU', icon: <Boxes size={64} />, links: [['Thêm hàng hóa', '/inventory/new'], ['Nhập tồn kho ban đầu', '/business/opening-entry']] },
    { n: 2, title: 'BÁN HÀNG', icon: <Store size={64} />, links: [['Bán tại cửa hàng', '/sale/pos'], ['Xuất hóa đơn điện tử', '/invoice']] },
    { n: 3, title: 'KÊ KHAI THUẾ', icon: <ReceiptText size={64} />, links: [['Tạo tờ khai', '/tax-declaration?new=1'], ['Xem danh sách tờ khai', '/tax-declaration']] },
  ]
  if (db.settings().hideDesk) return (
    <div className="p-6"><div className="card p-6 text-center">Bàn làm việc đang ẩn. <button className="text-brand" onClick={() => api.setSetting('hideDesk', false)}>Hiện lại</button></div></div>
  )
  return (
    <div className="p-5">
      <h1 className="text-xl font-semibold mb-4">Bàn làm việc</h1>
      <div className="card p-4">
        <div className="flex justify-between mb-4 text-slate-600"><span>Để bắt đầu sử dụng phần mềm vui lòng thực hiện theo các bước sau</span><button className="text-brand" onClick={() => api.setSetting('hideDesk', true)}>Ẩn Bàn làm việc</button></div>
        <div className="grid grid-cols-[1fr_1fr_1fr_260px] gap-4">
          {steps.map((s) => (
            <div key={s.n} className="rounded-xl bg-gradient-to-b from-white to-brand-50 border border-slate-100 overflow-hidden">
              <div className="h-40 flex items-center justify-center text-brand bg-brand-50/60">{s.icon}</div>
              <div className="p-4">
                <div className="text-xs text-slate-500">Bước {s.n}</div>
                <div className="font-bold text-base">{s.title}</div>
                <button className="text-brand text-sm flex items-center gap-1 my-2"><PlayCircle size={14} />Xem hướng dẫn</button>
                {s.links.map(([l, to]) => <button key={l} onClick={() => nav(to)} className="w-full bg-white rounded-md px-3 py-2 mb-2 flex justify-between items-center text-brand hover:shadow">{l}<ArrowRight size={14} /></button>)}
              </div>
            </div>
          ))}
          <div className="rounded-xl border border-slate-100 p-4 flex flex-col">
            <div className="font-bold mb-3">BÁO CÁO</div>
            {[['Tổng hợp bán hàng theo ngày', 'DailySalesReport'], ['Tổng hợp tồn kho', 'InventorySummary'], ['Sổ chi tiết bán hàng', 'SalesDetail'], ['Doanh thu - Lợi nhuận theo mặt hàng', 'ProfitByItem']].map(([l, k]) => <button key={k} onClick={() => nav('/report/' + k)} className="text-left text-brand py-2 border-b border-slate-100">• {l}</button>)}
            <div className="flex-1" /><button className="text-brand text-right" onClick={() => nav('/report-list')}>Xem thêm →</button>
          </div>
        </div>
        <div className="mt-4 rounded-lg bg-brand-50 px-4 py-2 flex items-center gap-2 text-slate-700"><BookOpen size={16} />Khám phá thêm các kênh bán khác tại đây! <button className="text-brand" onClick={() => nav('/ecom/general/sale-channel')}>Xem</button></div>
      </div>
    </div>
  )
}
