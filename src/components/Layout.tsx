import { Bell, BookOpen, ChevronDown, CircleHelp, Ellipsis, FileText, Flag, Gauge, LayoutGrid, List, ListChecks, Menu, Plus, ReceiptText, Settings, ShoppingBag, Store, BarChart3, Calculator, Boxes, Users } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { APP_NAME, APP_SHORT } from '../config/app'
import { fmtDateTime, syncState, useDB } from '../data/store'
import { supabase } from '../data/supabase'

type Pop = { title: string; items: { label: string; to: string }[] }[]
export const businessMenu: Pop = [
  { title: 'Kho', items: [{ label: 'Nhập kho', to: '/business/inward' }, { label: 'Xuất kho', to: '/business/outward' }, { label: 'Chuyển kho', to: '/business/transfer-stock' }, { label: 'Kiểm kê kho', to: '/business/auditward' }, { label: 'Tính giá xuất kho', to: '/business/calculate-price' }, { label: 'Tổng hợp tồn kho', to: '/report/InventorySummary' }] },
  { title: 'Quản lý tiền', items: [{ label: 'Thu chi', to: '/business/moneymanagement' }, { label: 'Kiểm kê quỹ tiền mặt', to: '/business/ca-audit' }] },
  { title: 'Mua hàng', items: [{ label: 'Đặt hàng', to: '/business/pu-order' }, { label: 'Báo hàng', to: '/business/pu-request' }] },
  { title: 'Đối soát vận chuyển', items: [{ label: 'Đối soát vận chuyển', to: '/business/shipping-partner-reconcile' }] },
  { title: 'Khác', items: [{ label: 'Nhập số dư ban đầu', to: '/business/opening-entry' }] },
]
export const dictMenu: Pop = [
  { title: 'Hàng hóa', items: [{ label: 'Nhóm hàng hóa', to: '/dictionary/itemCategory' }, { label: 'Hàng hóa', to: '/inventory' }, { label: 'Kho', to: '/dictionary/warehouse' }, { label: 'Vị trí lưu kho', to: '/dictionary/stockLocation' }, { label: 'Bảng giá', to: '/dictionary/pricePolicy' }, { label: 'Đơn vị tính', to: '/dictionary/unit' }, { label: 'Thương hiệu', to: '/dictionary/brand' }, { label: 'Phân loại hàng', to: '/dictionary/attribute' }] },
  { title: 'Nhà cung cấp', items: [{ label: 'Nhóm nhà cung cấp', to: '/dictionary/vendorCategory' }, { label: 'Nhà cung cấp', to: '/dictionary/vendor' }] },
  { title: 'Khách hàng', items: [{ label: 'Nhóm khách hàng', to: '/dictionary/customerCategory' }, { label: 'Khách hàng', to: '/dictionary/customer' }] },
  { title: 'Khác', items: [{ label: 'Nhân viên', to: '/dictionary/employee' }, { label: 'Chức danh', to: '/dictionary/title' }, { label: 'Mục thu/chi', to: '/dictionary/budgetItem' }, { label: 'Cơ cấu tổ chức', to: '/dictionary/branch' }] },
]
const otherMenu: Pop = [{ title: '', items: [{ label: 'Đơn hàng', to: '/ocm/other' }, { label: 'Giao hàng không thành công', to: '/ocm/other-delivery-failed' }] }]
const crmMenu: Pop = [
  { title: 'Khách hàng', items: [{ label: 'Khách hàng thành viên', to: '/customer-manage/customer-member' }] },
  { title: 'Ưu đãi', items: [{ label: 'Chương trình ưu đãi', to: '/customer-support/coupon' }, { label: 'Voucher', to: '/customer-support/voucher' }, { label: 'Chương trình khuyến mại', to: '/promotion' }] },
  { title: 'Tích điểm', items: [{ label: 'Chính sách tích điểm', to: '/customer-support/point-setting' }, { label: 'Chính sách đổi điểm', to: '/customer-support/point-exchange-setting' }, { label: 'Thẻ thành viên', to: '/customer-support/rank-setting' }] },
  { title: 'Chăm sóc', items: [{ label: 'Chiến dịch chăm sóc khách hàng', to: '/customer-support/customer-campaign' }, { label: 'Mẫu tin nhắn', to: '/customer-support/message-sample' }] },
]

function PopMenu({ menu, onClose, anchorTop }: { menu: Pop; onClose: () => void; anchorTop: number }) {
  const nav = useNavigate()
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) onClose() }
    setTimeout(() => document.addEventListener('mousedown', h)); return () => document.removeEventListener('mousedown', h)
  }, [onClose])
  const cols = menu.length > 3 ? 2 : 1
  const [top, setTop] = useState(Math.max(56, anchorTop - 20))
  useLayoutEffect(() => {
    const h = ref.current?.offsetHeight || 0
    setTop(Math.max(56, Math.min(anchorTop - 20, window.innerHeight - h - 8)))
  }, [anchorTop])
  return (
    <div ref={ref} className="fixed z-40 card shadow-xl border border-slate-200 p-4 grid gap-x-8 overflow-auto" style={{ left: 212, top, maxHeight: 'calc(100vh - 64px)', gridTemplateColumns: `repeat(${cols}, minmax(200px, auto))` }}>
      {menu.map((g, i) => (
        <div key={i} className="mb-2">
          {g.title && <div className="font-semibold text-slate-800 mb-1">{g.title}</div>}
          {g.items.map((it) => <button key={it.to} onClick={() => { nav(it.to); onClose() }} className="block w-full text-left px-2 py-1.5 rounded hover:bg-brand-50 text-slate-700">{it.label}</button>)}
        </div>
      ))}
    </div>
  )
}

function SideItem({ to, icon, label, badge, onClick, active }: { to?: string; icon: ReactNode; label: string; badge?: string; onClick?: (e: React.MouseEvent) => void; active?: boolean }) {
  const cls = (a: boolean) => `flex items-center gap-3 mx-2 px-3 h-9 rounded-md cursor-pointer ${a ? 'bg-brand-50 text-brand font-medium' : 'text-slate-700 hover:bg-slate-100'}`
  const inner = <>{icon}<span className="flex-1 truncate">{label}</span>{badge && <span className="text-[10px] bg-red-500 text-white rounded px-1">{badge}</span>}</>
  if (to) return <NavLink to={to} className={({ isActive }) => cls(isActive)}>{inner}</NavLink>
  return <div className={cls(!!active)} onClick={onClick}>{inner}</div>
}

export function Layout() {
  const db = useDB()
  const nav = useNavigate()
  const loc = useLocation()
  const [pop, setPop] = useState<{ menu: Pop; top: number; key: string } | null>(null)
  const [collapsed, setCollapsed] = useState(false)
  const [bell, setBell] = useState(false)
  const open = (key: string, menu: Pop) => (e: React.MouseEvent) => setPop(pop?.key === key ? null : { key, menu, top: (e.currentTarget as HTMLElement).getBoundingClientRect().top })
  const s = db.settings()
  const ic = 18
  const is = (p: string) => loc.pathname.startsWith(p)
  return (
    <div className="h-full flex flex-col">
      <header className="h-12 bg-brand text-white flex items-center px-4 gap-4 shrink-0">
        <div className="flex items-center gap-2 font-bold text-lg w-48 cursor-pointer" onClick={() => nav('/')}>
          <span className="w-8 h-8 rounded-lg bg-white text-brand flex items-center justify-center">{APP_SHORT}</span>{APP_NAME}
        </div>
        <button className="flex items-center gap-1 opacity-90 hover:opacity-100">{s.shopName}<ChevronDown size={16} /></button>
        <div className="flex-1" />
        <button className="opacity-90 hover:opacity-100" onClick={() => nav('/getting-started')}>Hướng dẫn ban đầu</button>
        <button className="bg-white text-brand rounded-md px-3 h-8 font-medium flex items-center gap-1.5" onClick={() => nav('/sale/pos')}><ShoppingBag size={16} />Bán tại cửa hàng</button>
        <div className="relative">
          <button className="relative p-1" onClick={() => setBell(!bell)}><Bell size={20} />{db.list('notifications').length > 0 && <span className="absolute -top-1 -right-1 bg-red-500 text-[10px] rounded-full w-4 h-4 flex items-center justify-center">{db.list('notifications').length}</span>}</button>
          {bell && (
            <div className="absolute right-0 top-9 w-96 card shadow-xl text-slate-800 z-50 border border-slate-200">
              <div className="px-4 py-3 font-semibold border-b border-slate-200">Thông báo</div>
              <div className="max-h-96 overflow-auto">{db.list('notifications').map((n) => <div key={n.id} className="px-4 py-3 border-b border-slate-100"><div>{n.text}</div><div className="text-xs text-slate-400 mt-1">{fmtDateTime(n.time)}</div></div>)}</div>
            </div>
          )}
        </div>
        <button className="p-1" title="Trợ giúp"><CircleHelp size={20} /></button>
        <button className="p-1" title="Tiện ích" onClick={() => nav('/application')}><Ellipsis size={20} /></button>
        <button className="p-1" title="Thiết lập" onClick={() => nav('/ecom/general/general-setting')}><Settings size={20} /></button>
        <span className="text-xs opacity-80 w-20 text-right">{syncState.status === 'saving' ? 'Đang lưu...' : syncState.status === 'error' ? <span title={syncState.error} className="text-red-200">Lỗi lưu!</span> : 'Đã lưu'}</span>
        <div className="relative group">
          <div className="w-8 h-8 rounded-full bg-amber-300 text-slate-800 flex items-center justify-center font-semibold cursor-pointer">{s.shopName?.[0] || 'Q'}</div>
          <div className="hidden group-hover:block absolute right-0 top-8 pt-2 z-50"><div className="card shadow-xl border border-slate-200 text-slate-800 w-48 py-1">
            <button className="block w-full text-left px-4 py-2 hover:bg-slate-50" onClick={() => nav('/ecom/general/general-setting')}>Thông tin cửa hàng</button>
            <button className="block w-full text-left px-4 py-2 hover:bg-slate-50 text-red-600" onClick={() => supabase.auth.signOut()}>Đăng xuất</button>
          </div></div>
        </div>
      </header>
      <div className="flex flex-1 min-h-0">
        <aside className={`${collapsed ? 'w-16' : 'w-52'} bg-white border-r border-slate-200 flex flex-col py-2 shrink-0 transition-all`}>
          <div className="flex-1 overflow-auto space-y-0.5">
            <SideItem to="/menu-getting-started" icon={<Flag size={ic} />} label="Bàn làm việc" />
            <SideItem to="/general-info" icon={<Gauge size={ic} />} label="Tổng quan" />
            <SideItem to="/general-order" icon={<ReceiptText size={ic} />} label="Đơn hàng" />
            <SideItem to="/invoice" icon={<FileText size={ic} />} label="Hóa đơn bán hàng" />
            <SideItem to="/purchase-invoice" icon={<FileText size={ic} />} label="Hóa đơn mua hàng" />
            <SideItem to="/tax-declaration" icon={<Calculator size={ic} />} label="Kê khai thuế" badge="Mới" />
            <SideItem to="/report-list" icon={<BarChart3 size={ic} />} label="Báo cáo" />
            <SideItem icon={<ListChecks size={ic} />} label="Nghiệp vụ khác" onClick={open('biz', businessMenu)} active={is('/business')} />
            <SideItem icon={<Users size={ic} />} label="Khách hàng" onClick={open('crm', crmMenu)} active={is('/customer') || is('/promotion')} />
            {!collapsed && <div className="flex items-center justify-between px-5 pt-3 pb-1 text-xs text-slate-400 uppercase">Kênh bán hàng<button onClick={() => nav('/ecom/general/sale-channel')}><Plus size={14} /></button></div>}
            <SideItem to="/sale/pos" icon={<Store size={ic} className="text-brand" />} label="Bán tại cửa hàng" />
            <div className="border-t border-slate-200 mx-4 my-2" />
            <SideItem icon={<Boxes size={ic} className="text-green-600" />} label="Nguồn khác" onClick={open('other', otherMenu)} active={is('/ocm')} />
            <SideItem to="/application" icon={<LayoutGrid size={ic} />} label="Ứng dụng" />
            <SideItem icon={<List size={ic} />} label="Danh mục" onClick={open('dict', dictMenu)} active={is('/dictionary') || is('/inventory')} />
          </div>
          <button className="mx-auto mt-2 p-2 text-slate-500 hover:bg-slate-100 rounded" onClick={() => setCollapsed(!collapsed)}><Menu size={18} /></button>
        </aside>
        <main className="flex-1 min-w-0 flex flex-col overflow-auto"><Outlet /></main>
      </div>
      {pop && <PopMenu menu={pop.menu} anchorTop={pop.top} onClose={() => setPop(null)} />}
      <span className="hidden"><BookOpen /></span>
    </div>
  )
}
