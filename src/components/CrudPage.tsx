import { Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import type { Entity } from '../config/entities'
import { api, useDB, type Row } from '../data/store'
import { DataTable } from './DataTable'
import { Confirm, FieldInput, Modal, PageHeader, toast } from './ui'

export function EntityForm({ entity, row, onClose }: { entity: Entity; row?: Row | null; onClose: () => void }) {
  const [v, setV] = useState<Record<string, any>>(row ? { ...row } : { status: 'active' })
  const [err, setErr] = useState('')
  const save = (again: boolean) => {
    for (const f of entity.fields) if (f.required && (v[f.key] === undefined || v[f.key] === '')) return setErr(`${f.label} không được để trống.`)
    const cf = entity.codeField || 'code'
    if (v[cf] && api.list(entity.table).some((r) => r[cf] === v[cf] && r.id !== row?.id)) return setErr(`${v[cf]} đã tồn tại.`)
    if (row) api.update(entity.table, row.id, v)
    else api.insert(entity.table, v, entity.codeKind, cf)
    toast('Lưu dữ liệu thành công')
    if (again) { setV({ status: 'active' }); setErr('') } else onClose()
  }
  return (
    <Modal title={`${row ? 'Sửa' : 'Thêm'} ${entity.title.toLowerCase()}`} onClose={onClose}
      footer={<><button className="btn" onClick={onClose}>Hủy</button>{!row && <button className="btn btn-outline-primary" onClick={() => save(true)}>Lưu và thêm mới</button>}<button className="btn btn-primary" onClick={() => save(false)}>Lưu</button></>}>
      {err && <div className="mb-3 p-2 rounded bg-red-50 text-red-600">{err}</div>}
      <div className="grid grid-cols-2 gap-x-6 gap-y-3">
        {entity.fields.map((f) => (
          <div key={f.key} className={f.full ? 'col-span-2' : ''}>
            <div className="mb-1 text-slate-600">{f.label}{f.required && <span className="text-red-500"> *</span>}</div>
            <FieldInput f={f} value={v[f.key]} onChange={(x) => setV({ ...v, [f.key]: x })} />
            {f.hint && <div className="text-xs text-slate-400 mt-1">{f.hint}</div>}
          </div>
        ))}
      </div>
    </Modal>
  )
}

export function CrudPage({ entity, extraTools }: { entity: Entity; extraTools?: React.ReactNode }) {
  const db = useDB()
  const rows = db.list(entity.table)
  const [edit, setEdit] = useState<Row | null | undefined>(undefined)
  const [del, setDel] = useState<string[] | null>(null)
  const [sel, setSel] = useState<string[]>([])
  return (
    <div className="flex flex-col h-full">
      <PageHeader title={entity.title}>
        {extraTools}
        <button className="btn btn-primary" onClick={() => setEdit(null)}><Plus size={16} />{entity.addLabel || 'Thêm mới'}</button>
      </PageHeader>
      <DataTable columns={entity.columns} rows={rows} searchKeys={entity.searchKeys} selected={sel} onSelect={setSel}
        onRowClick={(r) => setEdit(r)}
        leftTools={sel.length > 0 && <button className="btn text-red-600" onClick={() => setDel(sel)}><Trash2 size={16} />Xóa ({sel.length})</button>}
        actions={(r) => (
          <div className="flex justify-center gap-1">
            <button className="p-1 text-brand hover:bg-brand-50 rounded" onClick={() => setEdit(r)}><Pencil size={15} /></button>
            <button className="p-1 text-red-500 hover:bg-red-50 rounded" onClick={() => setDel([r.id])}><Trash2 size={15} /></button>
          </div>
        )} />
      {edit !== undefined && <EntityForm entity={entity} row={edit} onClose={() => setEdit(undefined)} />}
      {del && <Confirm text={`Bạn có chắc chắn muốn xóa ${del.length} bản ghi đã chọn không?`} onNo={() => setDel(null)} onYes={() => { api.remove(entity.table, del); setSel([]); setDel(null); toast('Xóa thành công') }} />}
    </div>
  )
}
