import { useEffect, useState } from 'react'
import { MapContainer, TileLayer, CircleMarker, Tooltip as LTooltip, useMap } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import { LoadingState, ErrorState } from '@/components/ui/States'
import { StatCard } from '@/components/ui/StatCard'
import {
  loadProspectivityPredictions, loadExplorationSamples,
  loadSpatialBlocks, type ProspectivityRow, type ExplorationSample, type SpatialBlock,
} from '@/lib/data'
import { formatNumber } from '@/lib/utils'
import { MapPin, Layers, Info } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip as RTooltip } from 'recharts'

// Map component to handle zoom updates
function MapController() {
  const map = useMap()
  useEffect(() => {
    map.invalidateSize()
  }, [map])
  return null
}

interface ZoneDetail {
  grid_id: string
  lat: number
  lon: number
  elevation_m: number
  slope: number
  terrain: number
  precip: number
  temp: number
  score: number
  cls: string
}

function classColor(cls: string): string {
  switch (cls) {
    case 'High': return '#f59e0b'
    case 'Medium-High': return '#f97316'
    case 'Medium': return '#3b82f6'
    default: return '#374151'
  }
}

function classRadius(score: number): number {
  if (score >= 0.7) return 7
  if (score >= 0.4) return 5
  if (score >= 0.2) return 4
  return 3
}

export function ReserveIntelligence() {
  const [grid, setGrid] = useState<ProspectivityRow[]>([])
  const [samples, setSamples] = useState<ExplorationSample[]>([])
  const [blocks, setBlocks] = useState<SpatialBlock[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selected, setSelected] = useState<ZoneDetail | null>(null)
  const [showHigh, setShowHigh] = useState(true)
  const [showMedHigh, setShowMedHigh] = useState(true)
  const [showMed, setShowMed] = useState(true)
  const [showLow, setShowLow] = useState(false)

  useEffect(() => {
    Promise.all([
      loadProspectivityPredictions(),
      loadExplorationSamples('balaghat'),
      loadSpatialBlocks(),
    ])
      .then(([g, s, b]) => {
        setGrid(g)
        setSamples(s)
        setBlocks(b)
        setLoading(false)
      })
      .catch(e => { setError(e.message); setLoading(false) })
  }, [])

  if (loading) return <LoadingState message="Loading reserve intelligence data…" />
  if (error) return <ErrorState message={error} />

  const highProsp = grid.filter(g => g.prospectivity_class === 'High')
  const medHighProsp = grid.filter(g => g.prospectivity_class === 'Medium-High')
  const highMnSamples = samples.filter(s => s.mno_percent >= 40)

  const totalManganesePoints = blocks.reduce((s, b) => s + b.manganese_points, 0)
  const totalSamples = blocks.reduce((s, b) => s + b.total_samples, 0)

  const filteredGrid = grid.filter(g => {
    if (g.prospectivity_class === 'High') return showHigh
    if (g.prospectivity_class === 'Medium-High') return showMedHigh
    if (g.prospectivity_class === 'Medium') return showMed
    return showLow
  })

  // Block chart data
  const blockData = blocks.map(b => ({
    block: b.spatial_block,
    Manganese: b.manganese_points,
    Background: b.background_points,
  }))

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-lg font-bold text-foreground">Reserve Intelligence</h1>
        <p className="text-xs text-muted-foreground mt-0.5">
          CatBoost prospectivity model — 2,773 grid points · Balaghat–Bhandara region (21.3°N–21.9°N, 79.1°E–80.0°E)
        </p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard label="Grid Points" value={formatNumber(grid.length)} sub="predicted" accent="default" />
        <StatCard label="High Prospectivity" value={formatNumber(highProsp.length)} sub={`${((highProsp.length / grid.length) * 100).toFixed(1)}% of area`} accent="amber" />
        <StatCard label="Med-High Zones" value={formatNumber(medHighProsp.length)} accent="default" />
        <StatCard label="Mn Samples ≥40% MnO" value={formatNumber(highMnSamples.length)} sub={`of ${samples.length} field samples`} accent="green" />
      </div>

      {/* Map + Detail panel */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        {/* Map */}
        <div className="xl:col-span-2 card-panel overflow-hidden" style={{ height: 520 }}>
          {/* Layer controls */}
          <div className="flex items-center gap-2 px-3 py-2 border-b border-[#2a3142] flex-wrap">
            <Layers size={13} className="text-muted-foreground" />
            <span className="text-[10px] text-muted-foreground uppercase tracking-widest mr-1">Layers</span>
            {[
              { label: 'High', color: '#f59e0b', state: showHigh, set: setShowHigh },
              { label: 'Med-High', color: '#f97316', state: showMedHigh, set: setShowMedHigh },
              { label: 'Medium', color: '#3b82f6', state: showMed, set: setShowMed },
              { label: 'Low', color: '#4b5563', state: showLow, set: setShowLow },
            ].map(l => (
              <button
                key={l.label}
                onClick={() => l.set(v => !v)}
                className={`flex items-center gap-1 px-2 py-0.5 rounded text-[10px] border transition-all ${l.state
                    ? 'border-current text-foreground bg-[#252b38]'
                    : 'border-[#2a3142] text-muted-foreground'
                  }`}
                style={{ borderColor: l.state ? l.color : undefined, color: l.state ? l.color : undefined }}
              >
                <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: l.color }} />
                {l.label}
              </button>
            ))}
            {selected && (
              <button
                onClick={() => setSelected(null)}
                className="ml-auto text-[10px] text-muted-foreground hover:text-foreground px-2 py-0.5 border border-[#2a3142] rounded"
              >
                Clear selection
              </button>
            )}
          </div>

          <MapContainer
            center={[21.58, 79.55]}
            zoom={9}
            style={{ height: 'calc(100% - 40px)', width: '100%', background: '#151820' }}
          >
            <MapController />
            <TileLayer
              url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
              attribution='&copy; <a href="https://carto.com/">CartoDB</a>'
              maxZoom={18}
            />

            {/* Prospectivity grid */}
            {filteredGrid.map(g => (
              <CircleMarker
                key={g.grid_id}
                center={[g.latitude, g.longitude]}
                radius={classRadius(g.prospectivity_score)}
                pathOptions={{
                  fillColor: classColor(g.prospectivity_class),
                  color: 'transparent',
                  fillOpacity: g.prospectivity_class === 'High' ? 0.85 : 0.5,
                }}
                eventHandlers={{
                  click: () => setSelected({
                    grid_id: g.grid_id,
                    lat: g.latitude,
                    lon: g.longitude,
                    elevation_m: g.elevation_m,
                    slope: g.slope_degrees,
                    terrain: g.terrain_ruggedness,
                    precip: g.avg_precipitation_mm_day,
                    temp: g.avg_temperature_c,
                    score: g.prospectivity_score,
                    cls: g.prospectivity_class,
                  }),
                }}
              >
                <LTooltip>
                  <div style={{ fontSize: 11, color: '#e8eaf0', background: '#21262f', border: '1px solid #2a3142', padding: '4px 8px', borderRadius: 4 }}>
                    <div style={{ fontWeight: 600, color: classColor(g.prospectivity_class) }}>{g.prospectivity_class} Prospectivity</div>
                    <div>Score: {(g.prospectivity_score * 100).toFixed(1)}%</div>
                    <div>{g.latitude.toFixed(4)}°N, {g.longitude.toFixed(4)}°E</div>
                  </div>
                </LTooltip>
              </CircleMarker>
            ))}

            {/* High Mn exploration samples */}
            {highMnSamples.map(s => (
              <CircleMarker
                key={s.sample_id}
                center={[s.latitude, s.longitude]}
                radius={5}
                pathOptions={{ fillColor: '#22c55e', color: '#16a34a', weight: 1.5, fillOpacity: 0.9 }}
              >
                <LTooltip>
                  <div style={{ fontSize: 11, color: '#e8eaf0', background: '#21262f', border: '1px solid #2a3142', padding: '4px 8px', borderRadius: 4 }}>
                    <div style={{ fontWeight: 600, color: '#22c55e' }}>Mn Sample — {s.sample_id}</div>
                    <div>MnO: {s.mno_percent}%</div>
                    <div>Stage: {s.exploration_stage}</div>
                    <div>{s.location}</div>
                  </div>
                </LTooltip>
              </CircleMarker>
            ))}
          </MapContainer>
        </div>

        {/* Detail panel */}
        <div className="space-y-3">
          {/* Legend */}
          <div className="card-panel p-3">
            <div className="text-xs font-semibold text-foreground mb-2">Map Legend</div>
            <div className="space-y-1.5">
              {[
                { color: '#f59e0b', label: 'High Prospectivity (≥0.7)', count: highProsp.length },
                { color: '#f97316', label: 'Med-High (0.4–0.7)', count: medHighProsp.length },
                { color: '#3b82f6', label: 'Medium (0.2–0.4)', count: grid.filter(g => g.prospectivity_class === 'Medium').length },
                { color: '#4b5563', label: 'Low (<0.2)', count: grid.filter(g => g.prospectivity_class === 'Low').length },
                { color: '#22c55e', label: 'Field Sample ≥40% MnO', count: highMnSamples.length },
              ].map(({ color, label, count }) => (
                <div key={label} className="flex items-center gap-2 text-xs">
                  <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: color }} />
                  <span className="text-muted-foreground flex-1">{label}</span>
                  <span className="text-foreground/60 tabular-nums">{count}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Selected zone detail */}
          {selected ? (
            <div className="card-panel p-3 border-amber-500/30">
              <div className="flex items-center gap-2 mb-2">
                <MapPin size={13} className="text-amber-400" />
                <span className="text-xs font-semibold text-amber-400">{selected.grid_id}</span>
                <span className={`ml-auto text-[10px] px-1.5 py-0.5 rounded font-medium`}
                  style={{
                    background: classColor(selected.cls) + '22',
                    color: classColor(selected.cls),
                    border: `1px solid ${classColor(selected.cls)}44`,
                  }}
                >
                  {selected.cls}
                </span>
              </div>

              <div className="space-y-2">
                {/* Score bar */}
                <div>
                  <div className="flex justify-between text-[10px] text-muted-foreground mb-1">
                    <span>Prospectivity Score</span>
                    <span className="font-medium" style={{ color: classColor(selected.cls) }}>
                      {(selected.score * 100).toFixed(1)}%
                    </span>
                  </div>
                  <div className="h-1.5 bg-[#2a3142] rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${selected.score * 100}%`, background: classColor(selected.cls) }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  {[
                    { label: 'Latitude', val: `${selected.lat.toFixed(4)}°N` },
                    { label: 'Longitude', val: `${selected.lon.toFixed(4)}°E` },
                    { label: 'Elevation', val: `${selected.elevation_m} m` },
                    { label: 'Slope', val: `${selected.slope.toFixed(1)}°` },
                    { label: 'Terrain Ruggedness', val: selected.terrain.toFixed(2) },
                    { label: 'Precipitation', val: `${selected.precip.toFixed(2)} mm/d` },
                    { label: 'Avg Temperature', val: `${selected.temp.toFixed(1)}°C` },
                  ].map(({ label, val }) => (
                    <div key={label} className="bg-[#252b38] rounded p-1.5">
                      <div className="text-[10px] text-muted-foreground">{label}</div>
                      <div className="text-foreground font-medium">{val}</div>
                    </div>
                  ))}
                </div>

                <div className="text-[10px] text-muted-foreground border-t border-[#2a3142] pt-2 mt-1">
                  <Info size={10} className="inline mr-1" />
                  {selected.cls === 'High'
                    ? 'High prospectivity zone — priority target for exploration drilling. Elevated terrain ruggedness and specific aspect orientation are key drivers.'
                    : selected.cls === 'Medium-High'
                      ? 'Medium-high prospectivity — secondary exploration target. Verify with geophysical survey before commitment.'
                      : 'Low/medium prospectivity — not a priority target. Monitor regional geology for changes.'}
                </div>
              </div>
            </div>
          ) : (
            <div className="card-panel p-3">
              <div className="text-xs text-muted-foreground text-center py-4">
                <MapPin size={20} className="mx-auto mb-2 opacity-40" />
                Click any grid point on the map to see zone details
              </div>
            </div>
          )}

          {/* Spatial block distribution */}
          <div className="card-panel p-3">
            <div className="text-xs font-semibold text-foreground mb-2">Spatial Block Distribution</div>
            <div className="text-[10px] text-muted-foreground mb-2">
              {totalManganesePoints} Mn points / {totalSamples} total samples across {blocks.length} blocks
            </div>
            <div style={{ height: 110 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={blockData} margin={{ top: 0, right: 0, left: -25, bottom: 0 }}>
                  <XAxis dataKey="block" tick={{ fill: '#5a6478', fontSize: 9 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#5a6478', fontSize: 9 }} axisLine={false} tickLine={false} />
                  <RTooltip
                    contentStyle={{ background: '#21262f', border: '1px solid #2a3142', borderRadius: 4, fontSize: 11 }}
                    labelStyle={{ color: '#e8eaf0', fontWeight: 600 }}
                    itemStyle={{ color: '#8b95a8' }}
                  />
                  <Bar dataKey="Manganese" fill="#f59e0b" maxBarSize={12} radius={[2, 2, 0, 0]} />
                  <Bar dataKey="Background" fill="#374151" maxBarSize={12} radius={[2, 2, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
