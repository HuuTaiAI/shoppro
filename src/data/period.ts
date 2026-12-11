export const PERIODS = ['Hôm nay', 'Hôm qua', 'Tuần này', 'Tuần trước', 'Tháng này', 'Tháng trước', 'Quý này', 'Quý trước', 'Năm nay', 'Năm trước', 'Tất cả', 'Tùy chọn']
const iso = (d: Date) => { const z = new Date(d.getTime() - d.getTimezoneOffset() * 60000); return z.toISOString().slice(0, 10) }
export function periodRange(p: string): [string, string] {
  const n = new Date(); const y = n.getFullYear(); const m = n.getMonth(); const day = n.getDate()
  const dow = (n.getDay() + 6) % 7
  const q = Math.floor(m / 3)
  switch (p) {
    case 'Hôm nay': return [iso(n), iso(n)]
    case 'Hôm qua': { const d = new Date(y, m, day - 1); return [iso(d), iso(d)] }
    case 'Tuần này': return [iso(new Date(y, m, day - dow)), iso(new Date(y, m, day - dow + 6))]
    case 'Tuần trước': return [iso(new Date(y, m, day - dow - 7)), iso(new Date(y, m, day - dow - 1))]
    case 'Tháng này': return [iso(new Date(y, m, 1)), iso(new Date(y, m + 1, 0))]
    case 'Tháng trước': return [iso(new Date(y, m - 1, 1)), iso(new Date(y, m, 0))]
    case 'Quý này': return [iso(new Date(y, q * 3, 1)), iso(new Date(y, q * 3 + 3, 0))]
    case 'Quý trước': return [iso(new Date(y, q * 3 - 3, 1)), iso(new Date(y, q * 3, 0))]
    case 'Năm nay': return [`${y}-01-01`, `${y}-12-31`]
    case 'Năm trước': return [`${y - 1}-01-01`, `${y - 1}-12-31`]
    default: return ['2000-01-01', '2100-12-31']
  }
}
export const inRange = (d: string | undefined, [a, b]: [string, string]) => { if (!d) return false; const s = iso(new Date(d)); return s >= a && s <= b }
export const todayISO = () => iso(new Date())
