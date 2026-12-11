import { useSyncExternalStore } from 'react'
import { seed } from './seed'
import { supabase } from './supabase'

export type Row = { id: string; [k: string]: any }
type DB = Record<string, Row[]> & { __counters?: any }

const KEY = 'shop_db_v1'
let db: DB = load()
const listeners = new Set<() => void>()
let version = 0

function load(): DB {
  try {
    const s = localStorage.getItem(KEY)
    if (s) return JSON.parse(s)
  } catch { /* ignore */ }
  return structuredClone(seed) as DB
}
// ---- Đồng bộ với Supabase: so sánh toàn bộ dữ liệu với bản đã đồng bộ, gửi phần thay đổi ----
let shopId: string | null = null
let synced = new Map<string, string>()
let timer: any = null
export const syncState = { status: 'idle' as 'idle' | 'saving' | 'error', error: '' }
function flatten(d: DB) {
  const m = new Map<string, string>()
  for (const [tbl, rows] of Object.entries(d)) {
    if (tbl === 'settings') { m.set('_settings|main', JSON.stringify(rows)); continue }
    if (!Array.isArray(rows)) continue
    for (const r of rows) m.set(`${tbl}|${r.id}`, JSON.stringify(r))
  }
  return m
}
async function flush() {
  if (!shopId) return
  const cur = flatten(db)
  const ups: any[] = []; const dels: [string, string][] = []
  cur.forEach((v, k) => { if (synced.get(k) !== v) { const [tbl, id] = k.split('|'); ups.push({ shop_id: shopId, tbl, id, data: JSON.parse(v), updated_at: new Date().toISOString() }) } })
  synced.forEach((_, k) => { if (!cur.has(k)) dels.push(k.split('|') as [string, string]) })
  if (!ups.length && !dels.length) return
  syncState.status = 'saving'; notify()
  try {
    for (let i = 0; i < ups.length; i += 500) { const { error } = await supabase.from('records').upsert(ups.slice(i, i + 500)); if (error) throw error }
    const byTbl: Record<string, string[]> = {}
    dels.forEach(([t, id]) => (byTbl[t] = [...(byTbl[t] || []), id]))
    for (const [t, ids] of Object.entries(byTbl)) { const { error } = await supabase.from('records').delete().eq('shop_id', shopId).eq('tbl', t).in('id', ids); if (error) throw error }
    synced = cur; syncState.status = 'idle'; syncState.error = ''
  } catch (e: any) { syncState.status = 'error'; syncState.error = e.message || String(e) }
  notify()
}
function notify() { version++; listeners.forEach((l) => l()) }
function persist() {
  localStorage.setItem(KEY + (shopId || ''), JSON.stringify(db))
  notify()
  if (shopId) { clearTimeout(timer); timer = setTimeout(flush, 400) }
}
/** Tải dữ liệu cửa hàng từ máy chủ. Lần đầu (chưa có dữ liệu) thì khởi tạo dữ liệu mẫu. */
export async function loadShop(id: string, shopName?: string) {
  shopId = id
  const all: any[] = []
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase.from('records').select('tbl,id,data').eq('shop_id', id).range(from, from + 999)
    if (error) throw error
    all.push(...data); if (data.length < 1000) break
  }
  if (!all.length) {
    db = structuredClone(seed) as DB
    if (shopName) (db.settings as any).shopName = shopName
    synced = new Map(); persist(); await flush()
    return
  }
  const d: any = {}
  for (const k of Object.keys(seed)) d[k] = Array.isArray(seed[k]) ? [] : {}
  for (const r of all) { if (r.tbl === '_settings') d.settings = r.data; else (d[r.tbl] = d[r.tbl] || []).push(r.data) }
  db = d; synced = flatten(db); notify()
}
export function unloadShop() { shopId = null; db = load(); synced = new Map(); notify() }
export function subscribe(l: () => void) { listeners.add(l); return () => { listeners.delete(l) } }
export function useDB() { useSyncExternalStore(subscribe, () => version); return api }

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)

/** Quy tắc đánh số chứng từ: { [loai]: {prefix, len, next, suffix} } */
export function nextCode(kind: string, peek = false): string {
  const rules: Row[] = db.numbering || []
  const r = rules.find((x) => x.kind === kind)
  if (!r) return ''
  const code = `${r.prefix}${String(r.next).padStart(r.len, '0')}${r.suffix || ''}`
  if (!peek) { db.numbering = rules.map((x) => (x === r ? { ...x, next: Number(x.next) + 1 } : x)) }
  return code
}

export const api = {
  list(table: string): Row[] { return db[table] || [] },
  get(table: string, id?: string): Row | undefined { return (db[table] || []).find((r) => r.id === id) },
  find(table: string, pred: (r: Row) => boolean) { return (db[table] || []).find(pred) },
  insert(table: string, row: Partial<Row>, codeKind?: string, codeField = 'code'): Row {
    const r: Row = { createdAt: new Date().toISOString(), ...row, id: row.id || uid() } as Row
    if (codeKind && !r[codeField]) r[codeField] = nextCode(codeKind)
    db[table] = [...(db[table] || []), r]
    persist(); return r
  },
  update(table: string, id: string, patch: Partial<Row>) {
    db[table] = (db[table] || []).map((r) => (r.id === id ? { ...r, ...patch } : r))
    persist()
  },
  remove(table: string, ids: string[]) {
    db[table] = (db[table] || []).filter((r) => !ids.includes(r.id))
    persist()
  },
  setSetting(key: string, value: any) { db.settings = { ...(db.settings as any), [key]: value } as any; persist() },
  settings(): Record<string, any> { return (db.settings as any) || {} },
  touch: persist,
  _set(table: string, rows: Row[]) { db[table] = rows; persist() },
  reset() { db = structuredClone(seed) as DB; persist() },
  log(action: string, ref: string, desc: string) {
    db.auditLog = [{ id: uid(), time: new Date().toISOString(), user: 'Quản trị', action, ref, desc, device: navigator.platform, ip: '127.0.0.1' }, ...(db.auditLog || [])]
  },
}

export const fmtMoney = (n: any) => (Number(n) || 0).toLocaleString('vi-VN')
export const fmtDate = (s?: string) => (s ? new Date(s).toLocaleDateString('vi-VN') : '')
export const fmtDateTime = (s?: string) => (s ? new Date(s).toLocaleString('vi-VN', { hour12: false }) : '')
