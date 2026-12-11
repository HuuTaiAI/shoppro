import { DataTable } from '../components/DataTable'
import { PageHeader } from '../components/ui'
import { api, useDB } from '../data/store'

export function CustomerMembers() {
  const db = useDB()
  const rows = db.list('customer').filter((c) => c.source !== 'Hệ thống').map((c) => {
    const os = db.list('order').filter((o) => o.customerId === c.id && o.status === 'Đã hoàn thành')
    const last = os.map((o) => o.date).sort().pop()
    return { ...c, orders: os.length, spend: os.reduce((a, o) => a + o.total, 0), last }
  })
  return (
    <div className="flex flex-col h-full"><PageHeader title="Khách hàng thành viên" />
      <DataTable rows={rows} searchKeys={['name', 'phone']} columns={[{ key: 'name', label: 'Tên khách hàng' }, { key: 'phone', label: 'Số điện thoại' }, { key: 'gender', label: 'Giới tính' }, { key: 'birthday', label: 'Ngày sinh', type: 'date' }, { key: 'orders', label: 'Số đơn hàng', align: 'right' }, { key: 'spend', label: 'Tổng chi tiêu', type: 'money' }, { key: 'status', label: 'Trạng thái', type: 'status' }, { key: 'last', label: 'Ngày mua hàng gần nhất', type: 'date' }]} />
      <span className="hidden">{api.list('x').length}</span>
    </div>
  )
}
