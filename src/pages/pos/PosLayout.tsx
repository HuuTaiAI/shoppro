import { BarChart3, Bell, CircleHelp, ClipboardList, LayoutGrid, PackageOpen, Settings, ShoppingBag, Store, Truck, Wallet } from 'lucide-react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { APP_SHORT } from '../../config/app'
import { useDB } from '../../data/store'

export function PosLayout() {
  const nav = useNavigate()
  const items: [string, string, any][] = [
    ['/sale/pos', 'Bán hàng', ShoppingBag], ['/ocm/other?from=pos', 'Giao hàng', Truck], ['/sale/orders', 'Đơn hàng', ClipboardList],
    ['/sale/order-list-return', 'Đổi trả', PackageOpen], ['/sale/money', 'Thu chi', Wallet], ['/sale/report', 'Báo cáo', BarChart3],
    ['/menu-getting-started', 'Bàn làm việc', LayoutGrid], ['/sale/setting', 'Thiết lập', Settings],
  ]
  return (
    <div className="h-full flex">
      <aside className="w-[72px] bg-white border-r border-slate-200 flex flex-col items-center shrink-0">
        <div className="h-12 w-full bg-brand flex items-center justify-center"><span className="w-8 h-8 rounded-lg bg-white text-brand font-bold flex items-center justify-center cursor-pointer" onClick={() => nav('/sale/pos')}>{APP_SHORT}</span></div>
        {items.map(([to, label, Icon]) => (
          <NavLink key={to} to={to} end className={({ isActive }) => `w-full flex flex-col items-center py-2.5 text-[11px] gap-1 ${isActive ? 'text-brand font-medium' : 'text-slate-500 hover:text-slate-900'}`}>
            <Icon size={20} />{label}
          </NavLink>
        ))}
      </aside>
      <div className="flex-1 min-w-0 flex flex-col"><Outlet /></div>
    </div>
  )
}

export function PosTopRight() {
  const db = useDB()
  const nav = useNavigate()
  return (
    <div className="flex items-center gap-4 text-white">
      <span className="flex items-center gap-2"><Store size={18} />{db.settings().shopName}</span>
      <button className="border border-white/50 rounded-md px-3 h-8 flex items-center gap-1.5" onClick={() => nav('/menu-getting-started')}>Quản lý cửa hàng</button>
      <Bell size={20} /><CircleHelp size={20} />
      <div className="w-8 h-8 rounded-full bg-amber-300 text-slate-800 flex items-center justify-center font-semibold">Q</div>
    </div>
  )
}

export function PosHeader({ children }: { children?: React.ReactNode }) {
  return <div className="h-12 bg-brand flex items-center px-4 gap-3 shrink-0"><div className="flex-1 flex items-center gap-2 text-white">{children}</div><PosTopRight /></div>
}
