import { X } from 'lucide-react'
import { useEffect, type ReactNode } from 'react'
import type { Field } from '../config/entities'
import { api } from '../data/store'

export function Modal({ title, onClose, children, footer, width = 720 }: { title: ReactNode; onClose: () => void; children: ReactNode; footer?: ReactNode; width?: number }) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h)
  }, [onClose])
  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onMouseDown={onClose}>
      <div className="card shadow-xl max-h-[92vh] flex flex-col w-full" style={{ maxWidth: width }} onMouseDown={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-3 border-b border-slate-200">
          <div className="text-base font-semibold">{title}</div>
          <button onClick={onClose} className="p-1 rounded hover:bg-slate-100"><X size={18} /></button>
        </div>
        <div className="p-5 overflow-auto">{children}</div>
        {footer && <div className="px-5 py-3 border-t border-slate-200 flex justify-end gap-2">{footer}</div>}
      </div>
    </div>
  )
}

export function Confirm({ text, onYes, onNo }: { text: string; onYes: () => void; onNo: () => void }) {
  return (
    <Modal title="Xác nhận" onClose={onNo} width={420} footer={<><button className="btn" onClick={onNo}>Không</button><button className="btn btn-primary" onClick={onYes}>Có</button></>}>
      {text}
    </Modal>
  )
}

export function StatusBadge({ v }: { v: string }) {
  const active = v !== 'inactive'
  return <span className={`px-2 py-0.5 rounded-full text-xs ${active ? 'bg-green-50 text-green-700' : 'bg-slate-100 text-slate-500'}`}>{active ? 'Đang theo dõi' : 'Ngừng theo dõi'}</span>
}

export function Tabs({ tabs, value, onChange }: { tabs: string[]; value: string; onChange: (t: string) => void }) {
  return (
    <div className="flex gap-6 border-b border-slate-200 bg-white px-4 overflow-x-auto">
      {tabs.map((t) => (
        <button key={t} onClick={() => onChange(t)} className={`py-3 whitespace-nowrap border-b-2 -mb-px ${value === t ? 'border-brand text-brand font-medium' : 'border-transparent text-slate-600 hover:text-slate-900'}`}>{t}</button>
      ))}
    </div>
  )
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label?: ReactNode }) {
  return (
    <label className="inline-flex items-center gap-2 cursor-pointer select-none">
      <span onClick={() => onChange(!checked)} className={`w-9 h-5 rounded-full relative transition ${checked ? 'bg-brand' : 'bg-slate-300'}`}>
        <span className={`absolute top-0.5 w-4 h-4 bg-white rounded-full transition ${checked ? 'left-4.5' : 'left-0.5'}`} />
      </span>
      {label && <span>{label}</span>}
    </label>
  )
}

export function FieldInput({ f, value, onChange }: { f: Field; value: any; onChange: (v: any) => void }) {
  const t = f.type || 'text'
  if (t === 'textarea') return <textarea className="input h-20 py-2" value={value ?? ''} placeholder={f.placeholder} onChange={(e) => onChange(e.target.value)} />
  if (t === 'select') return (
    <select className="input" value={value ?? ''} onChange={(e) => onChange(e.target.value)}>
      <option value="">-- Chọn --</option>
      {f.options!.map((o) => <option key={o}>{o}</option>)}
    </select>
  )
  if (t === 'ref') return (
    <select className="input" value={value ?? ''} onChange={(e) => onChange(e.target.value)}>
      <option value="">-- Chọn --</option>
      {api.list(f.ref!).filter((r) => r.status !== 'inactive').map((r) => <option key={r.id} value={r.id}>{r[f.refLabel || 'name']}</option>)}
    </select>
  )
  if (t === 'status') return (
    <select className="input" value={value || 'active'} onChange={(e) => onChange(e.target.value)}>
      <option value="active">Đang theo dõi</option><option value="inactive">Ngừng theo dõi</option>
    </select>
  )
  if (t === 'checkbox') return <input type="checkbox" checked={!!value} onChange={(e) => onChange(e.target.checked)} />
  if (t === 'number' || t === 'money') return <input className="input text-right" type="number" value={value ?? ''} disabled={f.readonly} onChange={(e) => onChange(e.target.value === '' ? '' : Number(e.target.value))} />
  if (t === 'date') return <input className="input" type="date" value={(value || '').slice(0, 10)} onChange={(e) => onChange(e.target.value)} />
  if (t === 'datetime') return <input className="input" type="datetime-local" value={(value || '').slice(0, 16)} onChange={(e) => onChange(e.target.value)} />
  return <input className="input" value={value ?? ''} placeholder={f.placeholder} disabled={f.readonly} onChange={(e) => onChange(e.target.value)} />
}

export function Empty({ text = 'Không có dữ liệu' }: { text?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-slate-400">
      <div className="w-24 h-20 rounded-2xl bg-brand-50 mb-3 flex items-center justify-center text-brand text-3xl">∅</div>
      {text}
    </div>
  )
}

export function PageHeader({ title, children, back }: { title: ReactNode; children?: ReactNode; back?: () => void }) {
  return (
    <div className="flex items-center justify-between px-5 py-3 bg-white border-b border-slate-200 min-h-14">
      <div className="flex items-center gap-2 text-lg font-semibold">{back && <button onClick={back} className="text-slate-500 hover:text-slate-900">←</button>}{title}</div>
      <div className="flex items-center gap-2">{children}</div>
    </div>
  )
}

export function toast(msg: string) {
  const d = document.createElement('div')
  d.className = 'fixed top-16 right-5 z-[100] bg-green-600 text-white px-4 py-2 rounded-md shadow-lg'
  d.textContent = msg; document.body.appendChild(d)
  setTimeout(() => d.remove(), 2200)
}
