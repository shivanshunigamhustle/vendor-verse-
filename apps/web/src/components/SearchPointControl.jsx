import { useState } from 'react'
import { parseSearchPoint } from '../../../../packages/shared/search-point.js'

export default function SearchPointControl({ point, onChange }) {
  const [latitude, setLatitude] = useState(point ? String(point.latitude) : '')
  const [longitude, setLongitude] = useState(point ? String(point.longitude) : '')
  const [error, setError] = useState('')
  const apply = () => {
    const next = parseSearchPoint(latitude, longitude)
    if (!next) { setError('Enter a latitude from -90 to 90 and a longitude from -180 to 180.'); return }
    setError(''); onChange(next)
  }
  return <details className="rounded-xl bg-white p-3 ring-1 ring-ink-200">
    <summary className="cursor-pointer text-sm font-semibold text-ink-800">Search by exact location {point ? '(active)' : '(optional)'}</summary>
    <p className="mt-2 text-xs text-ink-500">Enter coordinates within the selected location to include vendors serving a radius around it. Coordinates are sent with listing searches. Other search results use your selected city or pincode.</p>
    <div className="mt-3 flex flex-wrap gap-2">
      <label className="text-xs text-ink-700">Latitude<input className="mt-1 block rounded-md border border-ink-200 p-2 text-sm" inputMode="decimal" value={latitude} onChange={event => setLatitude(event.target.value)} /></label>
      <label className="text-xs text-ink-700">Longitude<input className="mt-1 block rounded-md border border-ink-200 p-2 text-sm" inputMode="decimal" value={longitude} onChange={event => setLongitude(event.target.value)} /></label>
    </div>
    {!!error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
    <div className="mt-3 flex gap-3"><button type="button" className="font-semibold text-ink-800 underline" onClick={apply}>Apply location</button>{!!point && <button type="button" className="font-semibold text-ink-800 underline" onClick={() => { setLatitude(''); setLongitude(''); setError(''); onChange(null) }}>Clear location</button>}</div>
  </details>
}
