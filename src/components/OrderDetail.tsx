import { Printer, Undo2, XCircle } from 'lucide-react'
import { useState } from 'react'
import { cancelOrder, lineAmount, returnOrder, PAY, type Line } from '../data/orders'
import { api, fmtDateTime, fmtMoney, useDB, type Row } from '../data/store'
import { printReceipt } from '../pages/pos/Pos'
import { Modal, toast } from './ui'

export const FLOW = ['Đơn mới', 'Chờ xử lý', 'Chờ lấy hàng', 'Đã bàn giao cho ĐVVC', 'Đang giao hàng', 'Đã giao', 'Đã hoàn thành']

export function StatusPill({ s }: { s: string }) {
  const c = s === 'Đã hoàn thành' || s === 'Đã giao' ? 'bg-green-50 text-green-700' : s === 'Đơn hủy' ? 'bg-red-50 text-red-600' : s === 'Đơn nháp' ? 'bg-slate-100 text-slate-600' : s?.includes('không thành công') ? 'bg-orange-50 text-orange-600' : 'bg-blue-50 text-blue-700'
  return <span className={`px-2 py-0.5 rounded-full text-xs ${c}`}>{s}</span>
}

export function OrderDetail({ id, onClose }: { id: string; onClose: () => void }) {
  const db = useDB()
  const o = db.get('order', id)
  const [ret, setRet] = useState(false)
  const [cancel, setCancel] = useState(false)
  const [reason, setReason] = useState('')
  if (!o) return null
  const cus = db.get('customer', o.customerId)
  const idx = FLOW.indexOf(o.status)
  const isDelivery = o.channel !== 'Bán tại cửa hàng' || o.delivery
  const next = isDelivery && idx >= 0 && idx < FLOW.length - 1 ? FLOW[idx + 1] : null
  return (
    <Modal title={<span className="flex items-center gap-3">Chi tiết đơn hàng {o.code} <StatusPill s={o.status} /></span>} onClose={onClose} width={980}
      footer={<>
        {o.status !== 'Đơn hủy' && o.status !== 'Đơn nháp' && <button className="btn text-red-600" onClick={() => setCancel(true)}><XCircle size={16} />Hủy đơn</button>}
        {(o.status === 'Đã hoàn thành' || o.status === 'Đã giao') && <button className="btn" onClick={() => setRet(true)}><Undo2 size={16} />Đổi trả hàng</button>}
        {isDelivery && o.status !== 'Đơn hủy' && o.status !== 'Đã hoàn thành' && <button className="btn text-orange-600" onClick={() => { api.update('order', id, { status: 'Giao hàng không thành công', failStatus: 'Đang trả cho người bán', failReason: 'Khách không nhận hàng' }); toast('Đã cập nhật') }}>Giao không thành công</button>}
        {next && <button className="btn btn-outline-primary" onClick={() => { api.update('order', id, { status: next, [`t_${next}`]: new Date().toISOString(), ...(next === 'Đã hoàn thành' ? { completedAt: new Date().toISOString() } : {}) }); toast('Chuyển trạng thái: ' + next) }}>Chuyển sang "{next}"</button>}
        <button className="btn btn-primary" onClick={() => printReceipt(o)}><Printer size={16} />In</button>
      </>}>
      <div className="grid grid-cols-3 gap-4 mb-4">
        <Info l="Khách hàng" v={cus ? `${cus.name} - ${cus.phone || ''}` : 'Khách lẻ'} />
        <Info l="Thời gian tạo" v={fmtDateTime(o.date)} />
        <Info l="Nguồn đơn / Kênh" v={o.source || o.channel} />
        <Info l="Nhân viên" v={db.get('employee', o.employeeId)?.name} />
        <Info l="Kho xuất" v={db.get('warehouse', o.warehouseId || 'w1')?.name} />
        <Info l="Hình thức thanh toán" v={o.payMethod} />
        {isDelivery && <><Info l="Người nhận" v={`${o.receiverName || ''} ${o.receiverPhone || ''}`} /><Info l="Địa chỉ giao" v={o.receiverAddress} /><Info l="Đơn vị vận chuyển" v={db.get('shippingPartner', o.shippingPartnerId)?.name} /><Info l="Mã vận đơn" v={o.trackingCode} /></>}
        {o.note && <Info l="Ghi chú" v={o.note} />}
        {o.cancelReason && <Info l="Lý do hủy" v={o.cancelReason} />}
      </div>
      <table className="tbl w-full"><thead><tr><th>#</th><th>Hàng hóa</th><th>ĐVT</th><th className="text-right!">Số lượng</th><th className="text-right!">Đơn giá</th><th className="text-right!">Chiết khấu</th><th className="text-right!">Thành tiền</th></tr></thead>
        <tbody>{o.lines.map((l: Line, i: number) => <tr key={i}><td>{i + 1}</td><td>{l.name}</td><td>{l.unit}</td><td className="text-right">{l.qty}</td><td className="text-right">{fmtMoney(l.price)}</td><td className="text-right">{fmtMoney(l.discount)}</td><td className="text-right">{fmtMoney(lineAmount(l))}</td></tr>)}</tbody></table>
      <div className="ml-auto w-80 mt-3 space-y-1">
        <Row2 l="Tổng tiền hàng" v={o.subtotal} /><Row2 l="Chiết khấu" v={o.discount} /><Row2 l="Phí giao hàng" v={o.shippingFee} /><Row2 l="Đặt cọc" v={o.deposit} />
        <Row2 l="Tổng thanh toán" v={o.total} b /><Row2 l="Đã thanh toán" v={o.paid} /><Row2 l="Còn phải thu" v={Math.max(0, o.total - (o.paid || 0) - (o.deposit || 0))} b />
      </div>
      {ret && <ReturnDialog o={o} onClose={() => setRet(false)} />}
      {cancel && <Modal title="Hủy đơn hàng" width={460} onClose={() => setCancel(false)} footer={<><button className="btn" onClick={() => setCancel(false)}>Đóng</button><button className="btn btn-primary" onClick={() => { cancelOrder(id, reason); setCancel(false); toast('Đã hủy đơn') }}>Hủy đơn</button></>}>
        <div className="mb-1">Lý do hủy</div><textarea className="input h-20 py-2" value={reason} onChange={(e) => setReason(e.target.value)} />
      </Modal>}
    </Modal>
  )
}

const Info = ({ l, v }: { l: string; v: any }) => <div><div className="text-slate-500 text-xs">{l}</div><div className="font-medium">{v || '--'}</div></div>
const Row2 = ({ l, v, b }: { l: string; v: any; b?: boolean }) => <div className={`flex justify-between ${b ? 'font-bold' : ''}`}><span>{l}</span><span>{fmtMoney(v)}</span></div>

export function ReturnDialog({ o, onClose }: { o: Row; onClose: () => void }) {
  const [qty, setQty] = useState<number[]>(o.lines.map(() => 0))
  const [method, setMethod] = useState('Tiền mặt')
  const [note, setNote] = useState('')
  const lines = o.lines.map((l: Line, i: number) => ({ ...l, qty: qty[i] })).filter((l: Line) => l.qty > 0)
  const total = lines.reduce((a: number, l: Line) => a + l.qty * l.price, 0)
  const [refund, setRefund] = useState<number | null>(null)
  return (
    <Modal title={`Đổi trả hàng - ${o.code}`} onClose={onClose} width={760} footer={<><button className="btn" onClick={onClose}>Hủy</button><button className="btn btn-primary" onClick={() => { if (!lines.length) return toast('Chọn số lượng trả'); returnOrder(o.id, lines, refund ?? total, method, note); toast('Trả hàng thành công'); onClose() }}>Trả hàng</button></>}>
      <table className="tbl w-full"><thead><tr><th>Hàng hóa</th><th className="text-right!">SL mua</th><th className="text-right!">Đơn giá</th><th className="w-28">SL trả</th></tr></thead>
        <tbody>{o.lines.map((l: Line, i: number) => <tr key={i}><td>{l.name}</td><td className="text-right">{l.qty}</td><td className="text-right">{fmtMoney(l.price)}</td><td><input type="number" min={0} max={l.qty} className="input h-8" value={qty[i]} onChange={(e) => setQty(qty.map((q, j) => (j === i ? Math.min(l.qty, Math.max(0, Number(e.target.value))) : q)))} /></td></tr>)}</tbody></table>
      <div className="grid grid-cols-2 gap-3 mt-3">
        <div><div className="mb-1">Tiền trả khách</div><input type="number" className="input text-right" value={refund ?? total} onChange={(e) => setRefund(Number(e.target.value))} /></div>
        <div><div className="mb-1">Hình thức trả</div><select className="input" value={method} onChange={(e) => setMethod(e.target.value)}>{PAY.map((p) => <option key={p}>{p}</option>)}</select></div>
        <div className="col-span-2"><div className="mb-1">Ghi chú</div><input className="input" value={note} onChange={(e) => setNote(e.target.value)} /></div>
      </div>
    </Modal>
  )
}
