import { useState } from 'react'
import { PERIODS, periodRange } from '../data/period'

export function usePeriod(init = 'Tháng này') {
  const [p, setP] = useState(init)
  const [range, setRange] = useState<[string, string]>(periodRange(init))
  const el = (
    <div className="flex items-center gap-2">
      <select className="input w-32" value={p} onChange={(e) => { setP(e.target.value); if (e.target.value !== 'Tùy chọn') setRange(periodRange(e.target.value)) }}>{PERIODS.map((x) => <option key={x}>{x}</option>)}</select>
      <input type="date" className="input w-36" value={range[0]} onChange={(e) => { setP('Tùy chọn'); setRange([e.target.value, range[1]]) }} />
      <span>-</span>
      <input type="date" className="input w-36" value={range[1]} onChange={(e) => { setP('Tùy chọn'); setRange([range[0], e.target.value]) }} />
    </div>
  )
  return { period: p, range, el }
}
