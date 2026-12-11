import { ChevronLeft, ChevronRight, RefreshCw, Search, Settings2 } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import type { Column } from '../config/entities'
import { api, fmtDate, fmtDateTime, fmtMoney, type Row } from '../data/store'
import { Empty, StatusBadge } from './ui'

export function renderCell(c: Column, r: Row): ReactNode {
  const v = r[c.key]
  switch (c.type) {
    case 'money': return fmtMoney(v)
    case 'number': return v ?? ''
    case 'date': return fmtDate(v)
    case 'datetime': return fmtDateTime(v)
    case 'status': return <StatusBadge v={v} />
    case 'ref': return api.get(c.ref!, v)?.[c.refLabel || 'name'] ?? ''
    case 'code': return <span className="text-brand">{v}</span>
    case 'checkbox': return v ? '✓' : ''
    default: return v ?? ''
  }
}

type Props = {
  columns: Column[]; rows: Row[]; searchKeys?: string[]; searchPlaceholder?: string
  onRowClick?: (r: Row) => void; actions?: (r: Row) => ReactNode; toolbar?: ReactNode; leftTools?: ReactNode
  selectable?: boolean; selected?: string[]; onSelect?: (ids: string[]) => void; footer?: ReactNode
}

export function DataTable({ columns, rows, searchKeys, searchPlaceholder = 'Tìm kiếm', onRowClick, actions, toolbar, leftTools, selectable = true, selected = [], onSelect, footer }: Props) {
  const [q, setQ] = useState('')
  const [page, setPage] = useState(1)
  const [size, setSize] = useState(50)
  const [hidden, setHidden] = useState<string[]>([])
  const [showCols, setShowCols] = useState(false)
  const filtered = useMemo(() => {
    if (!q) return rows
    const s = q.toLowerCase()
    const keys = searchKeys || columns.map((c) => c.key)
    return rows.filter((r) => keys.some((k) => String(r[k] ?? '').toLowerCase().includes(s)))
  }, [rows, q, searchKeys, columns])
  const pages = Math.max(1, Math.ceil(filtered.length / size))
  const cur = filtered.slice((page - 1) * size, page * size)
  const cols = columns.filter((c) => !hidden.includes(c.key))
  const allSel = cur.length > 0 && cur.every((r) => selected.includes(r.id))

  return (
    <div className="card flex flex-col min-h-0 flex-1 m-4 mt-3">
      <div className="flex items-center gap-2 p-3">
        <div className="relative w-80">
          <Search size={16} className="absolute left-2.5 top-2.5 text-slate-400" />
          <input className="input pl-8" placeholder={searchPlaceholder} value={q} onChange={(e) => { setQ(e.target.value); setPage(1) }} />
        </div>
        {leftTools}
        <div className="flex-1" />
        {toolbar}
        <button className="btn px-2" title="Lấy lại dữ liệu" onClick={() => api.touch()}><RefreshCw size={16} /></button>
        <div className="relative">
          <button className="btn px-2" title="Tùy chỉnh cột" onClick={() => setShowCols(!showCols)}><Settings2 size={16} /></button>
          {showCols && (
            <div className="absolute right-0 top-10 z-20 card shadow-lg border border-slate-200 p-3 w-64 max-h-80 overflow-auto">
              <div className="font-semibold mb-2">Tùy chỉnh cột</div>
              {columns.map((c) => (
                <label key={c.key} className="flex items-center gap-2 py-1">
                  <input type="checkbox" checked={!hidden.includes(c.key)} onChange={(e) => setHidden(e.target.checked ? hidden.filter((h) => h !== c.key) : [...hidden, c.key])} />{c.label}
                </label>
              ))}
            </div>
          )}
        </div>
      </div>
      <div className="overflow-auto flex-1 min-h-0">
        <table className="tbl w-full">
          <thead className="sticky top-0 z-10">
            <tr>
              {selectable && <th className="w-10"><input type="checkbox" checked={allSel} onChange={(e) => onSelect?.(e.target.checked ? [...new Set([...selected, ...cur.map((r) => r.id)])] : selected.filter((id) => !cur.find((r) => r.id === id)))} /></th>}
              {cols.map((c) => <th key={c.key} className={c.align === 'right' || c.type === 'money' ? 'text-right!' : ''}>{c.label}</th>)}
              {actions && <th className="w-24 text-center!">Chức năng</th>}
            </tr>
          </thead>
          <tbody>
            {cur.map((r) => (
              <tr key={r.id} className="cursor-pointer" onDoubleClick={() => onRowClick?.(r)}>
                {selectable && <td onClick={(e) => e.stopPropagation()}><input type="checkbox" checked={selected.includes(r.id)} onChange={(e) => onSelect?.(e.target.checked ? [...selected, r.id] : selected.filter((x) => x !== r.id))} /></td>}
                {cols.map((c) => <td key={c.key} className={c.align === 'right' || c.type === 'money' ? 'text-right' : ''} onClick={() => onRowClick?.(r)}>{renderCell(c, r)}</td>)}
                {actions && <td className="text-center">{actions(r)}</td>}
              </tr>
            ))}
          </tbody>
          {footer}
        </table>
        {cur.length === 0 && <Empty />}
      </div>
      <div className="flex items-center justify-between px-3 py-2 border-t border-slate-200 text-slate-600">
        <div>Tổng số: <b>{filtered.length}</b>{selected.length > 0 && <> · Đã chọn <b>{selected.length}</b></>}</div>
        <div className="flex items-center gap-3 whitespace-nowrap">
          Số dòng/trang
          <select className="input w-20 h-8" value={size} onChange={(e) => { setSize(Number(e.target.value)); setPage(1) }}>{[10, 20, 50, 100].map((n) => <option key={n}>{n}</option>)}</select>
          <span>{filtered.length ? (page - 1) * size + 1 : 0} - {Math.min(page * size, filtered.length)}</span>
          <button className="btn px-1.5 h-8" disabled={page <= 1} onClick={() => setPage(page - 1)}><ChevronLeft size={16} /></button>
          <button className="btn px-1.5 h-8" disabled={page >= pages} onClick={() => setPage(page + 1)}><ChevronRight size={16} /></button>
        </div>
      </div>
    </div>
  )
}
