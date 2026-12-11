import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { PageHeader, Tabs, toast } from '../components/ui'

const APPS: [string, string, string, string?][] = [
  ['Kế toán', 'Kết nối phần mềm kế toán', 'Tự động chuyển chứng từ bán hàng, kho, thu chi sang phần mềm kế toán'],
  ['Kế toán', 'Kế toán hộ kinh doanh', 'Lập sổ sách kế toán HKD theo Thông tư 88 và 152', '/report-list/hkd'],
  ['Hóa đơn', 'Hóa đơn điện tử', 'Phát hành hóa đơn điện tử từ máy tính tiền', '/invoice'],
  ['Hóa đơn', 'Hóa đơn đầu vào', 'Tự động lấy hóa đơn mua hàng từ Cơ quan thuế', '/purchase-invoice'],
  ['Bán hàng', 'Hội thoại', 'Quản lý tin nhắn, bình luận từ Facebook, Zalo, Instagram'],
  ['Bán hàng', 'Livestream', 'Chốt đơn tự động khi livestream bán hàng'],
  ['Bán hàng', 'Quảng cáo Facebook', 'Theo dõi hiệu quả quảng cáo Facebook'],
  ['Khách hàng', 'Chăm sóc khách hàng', 'Tích điểm, thẻ thành viên, ưu đãi, chiến dịch CSKH', '/customer-support/customer-campaign'],
  ['Khác', 'Kết nối vay vốn', 'Vay vốn kinh doanh nhanh dựa trên dữ liệu bán hàng'],
  ['Khác', 'CSDL Dược', 'Liên thông dữ liệu với Cơ sở dữ liệu Dược quốc gia'],
  ['Khác', 'Open API', 'Kết nối hệ thống khác qua API'],
  ['Khác', 'Ứng dụng Mobile', 'Quản lý cửa hàng trên điện thoại'],
]

export function Apps() {
  const nav = useNavigate()
  const [tab, setTab] = useState('Tất cả')
  const [on, setOn] = useState<string[]>([])
  const cats = ['Tất cả', ...new Set(APPS.map((a) => a[0]))]
  return (
    <div className="flex flex-col h-full">
      <PageHeader title="Mở rộng" />
      <Tabs tabs={cats} value={tab} onChange={setTab} />
      <div className="grid grid-cols-3 gap-4 p-4">
        {APPS.filter((a) => tab === 'Tất cả' || a[0] === tab).map(([c, n, d, to]) => (
          <div key={n} className="card p-4 flex flex-col"><div className="flex items-center gap-3 mb-2"><div className="w-10 h-10 rounded-lg bg-brand-50 text-brand flex items-center justify-center font-bold">{n[0]}</div><div><div className="font-semibold">{n}</div><div className="text-xs text-slate-400">{c}</div></div></div>
            <div className="text-slate-600 text-xs flex-1 mb-3">{d}</div>
            <div className="flex gap-2">{to ? <button className="btn btn-primary h-8" onClick={() => nav(to)}>Khám phá ngay</button> : on.includes(n) ? <><button className="btn h-8">Thiết lập</button><button className="btn h-8" onClick={() => setOn(on.filter((x) => x !== n))}>Ngắt kết nối</button></> : <button className="btn btn-outline-primary h-8" onClick={() => { setOn([...on, n]); toast('Cần tích hợp với nhà cung cấp dịch vụ để hoạt động thật') }}>Kết nối</button>}<button className="btn h-8">Tìm hiểu thêm</button></div>
          </div>
        ))}
      </div>
    </div>
  )
}
