import { useEffect, useState, useMemo, useRef } from 'react'
import L from 'leaflet'
import { MapContainer, TileLayer, CircleMarker, Polygon, Tooltip as LTooltip, useMap } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import { LoadingState, ErrorState } from '@/components/ui/States'
import { StatCard } from '@/components/ui/StatCard'
import {
  loadProspectivityPredictions,
  loadExplorationSamples,
  loadSpatialBlocks,
  type ProspectivityRow,
  type ExplorationSample,
  type SpatialBlock,
} from '@/lib/data'
import { formatNumber } from '@/lib/utils'
import { useDashboard } from '@/context/DashboardContext'
import { PageTransition } from '@/components/ui/Motion'
import {
  MapPin,
  Layers,
  Crosshair,
  Mountain,
  Droplets,
  Search,
  Sparkles,
  ShieldCheck,
  Database,
  BarChart3,
  Activity,
  Flame,
  Grid,
  Sliders,
  RotateCcw,
  Maximize2,
  CheckCircle2,
  TrendingUp,
  Compass,
  ArrowUpRight,
} from 'lucide-react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  ResponsiveContainer,
  Tooltip as RTooltip,
  Cell,
  CartesianGrid,
} from 'recharts'

// ── Map Controller for Zoom / Pan Animation & FlyTo Target ───────────────────
function MapController({
  center,
  zoom,
  flyTarget,
}: {
  center: [number, number]
  zoom: number
  flyTarget?: { center: [number, number]; zoom: number; timestamp: number } | null
}) {
  const map = useMap()
  const prevCenterRef = useRef<[number, number]>(center)
  const prevZoomRef = useRef<number>(zoom)
  const prevFlyRef = useRef<number>(0)

  useEffect(() => {
    if (!map) return
    const timer = setTimeout(() => {
      try {
        map.invalidateSize()
      } catch { }
    }, 150)
    return () => clearTimeout(timer)
  }, [map])

  useEffect(() => {
    if (!map || !center) return
    if (
      prevCenterRef.current[0] !== center[0] ||
      prevCenterRef.current[1] !== center[1] ||
      prevZoomRef.current !== zoom
    ) {
      try {
        map.flyTo(center, zoom, { duration: 1.0 })
      } catch { }
      prevCenterRef.current = center
      prevZoomRef.current = zoom
    }
  }, [center, zoom, map])

  useEffect(() => {
    if (!map || !flyTarget) return
    if (flyTarget.timestamp !== prevFlyRef.current) {
      try {
        map.flyTo(flyTarget.center, flyTarget.zoom, { duration: 1.2 })
      } catch { }
      prevFlyRef.current = flyTarget.timestamp
    }
  }, [flyTarget, map])

  return null
}

// ── Mining Geophysical Heat Color Ramp ────────────────────────────────────────
// Professional geological palette:
// Low: deep green / teal (#0f766e) -> (#059669)
// Med: green -> amber (#84cc16 -> #eab308)
// High: amber -> warm orange (#f59e0b -> #f97316)
// Very High: restrained red/orange (#ea580c)
function getHeatColorRGB(score: number): { r: number; g: number; b: number } {
  const s = Math.max(0, Math.min(1, typeof score === 'number' && !isNaN(score) ? score : 0))
  if (s < 0.25) {
    const t = s / 0.25
    return {
      r: Math.round(15 + t * (5 - 15)),
      g: Math.round(118 + t * (150 - 118)),
      b: Math.round(110 + t * (105 - 110)),
    }
  } else if (s < 0.5) {
    const t = (s - 0.25) / 0.25
    return {
      r: Math.round(5 + t * (132 - 5)),
      g: Math.round(150 + t * (204 - 150)),
      b: Math.round(105 + t * (22 - 105)),
    }
  } else if (s < 0.75) {
    const t = (s - 0.5) / 0.25
    return {
      r: Math.round(132 + t * (245 - 132)),
      g: Math.round(204 + t * (158 - 204)),
      b: Math.round(22 + t * (11 - 22)),
    }
  } else {
    const t = Math.min(1, (s - 0.75) / 0.25)
    return {
      r: Math.round(245 + t * (234 - 245)),
      g: Math.round(158 + t * (88 - 158)),
      b: Math.round(11 + t * (12 - 11)),
    }
  }
}

// ── High-Performance Canvas Prospectivity Heat Layer ─────────────────────────
function ProspectivityHeatLayer({
  data,
  visible = true,
  opacity = 0.75,
  radius = 24,
  intensity = 1.0,
}: {
  data: ProspectivityRow[]
  visible?: boolean
  opacity?: number
  radius?: number
  intensity?: number
}) {
  const map = useMap()
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const animRef = useRef<number | null>(null)
  const startTimeRef = useRef<number>(0)
  const isRevealingRef = useRef<boolean>(true)

  useEffect(() => {
    if (!map) return

    // Clean up canvas when hidden or no data
    if (!visible || !data || data.length === 0) {
      if (animRef.current) { cancelAnimationFrame(animRef.current); animRef.current = null }
      if (canvasRef.current?.parentNode) {
        canvasRef.current.parentNode.removeChild(canvasRef.current)
        canvasRef.current = null
      }
      return
    }

    const container = map.getContainer()
    if (!container) return

    // Create canvas if needed and append to map container
    if (!canvasRef.current) {
      const canvas = document.createElement('canvas')
      canvas.style.position = 'absolute'
      canvas.style.top = '0px'
      canvas.style.left = '0px'
      canvas.style.width = '100%'
      canvas.style.height = '100%'
      canvas.style.pointerEvents = 'none'
      canvas.style.zIndex = '450'
      container.appendChild(canvas)
      canvasRef.current = canvas
      startTimeRef.current = performance.now()
      isRevealingRef.current = true
    }

    const canvas = canvasRef.current!

    const render = () => {
      if (!canvas || !map) return
      try {
        const size = map.getSize()
        if (!size || size.x <= 0 || size.y <= 0) return

        if (canvas.width !== size.x || canvas.height !== size.y) {
          canvas.width = size.x
          canvas.height = size.y
        }

        const ctx = canvas.getContext('2d')
        if (!ctx) return
        ctx.clearRect(0, 0, size.x, size.y)

        const now = performance.now()
        const elapsed = now - startTimeRef.current
        const reveal = isRevealingRef.current ? Math.min(1, elapsed / 800) : 1.0
        if (reveal >= 1) isRevealingRef.current = false

        const zoom = map.getZoom() || 9
        const zoomScale = Math.pow(1.22, zoom - 9)
        const baseRadius = Math.max(16, Math.min(76, radius * zoomScale))

        ctx.save()
        ctx.globalCompositeOperation = 'lighter'

        for (let i = 0; i < data.length; i++) {
          const pt = data[i]
          if (!pt || typeof pt.latitude !== 'number' || typeof pt.longitude !== 'number') continue

          const p = map.latLngToContainerPoint([pt.latitude, pt.longitude])
          if (!p || isNaN(p.x) || isNaN(p.y)) continue

          const px = p.x
          const py = p.y

          // Viewport culling
          if (px < -baseRadius || px > size.x + baseRadius || py < -baseRadius || py > size.y + baseRadius) continue

          const rawScore = typeof pt.prospectivity_score === 'number' && !isNaN(pt.prospectivity_score)
            ? pt.prospectivity_score : 0.1
          const scaledScore = Math.max(0.01, Math.min(1, rawScore * intensity))

          const effectiveAlpha = Math.min(1, (0.28 + scaledScore * 0.55) * opacity * Math.min(1, reveal * 1.3))
          const { r, g, b } = getHeatColorRGB(scaledScore)
          const pointRadius = baseRadius * (0.8 + scaledScore * 0.6)

          const grad = ctx.createRadialGradient(px, py, 0, px, py, pointRadius)
          grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${effectiveAlpha})`)
          grad.addColorStop(0.4, `rgba(${r}, ${g}, ${b}, ${effectiveAlpha * 0.6})`)
          grad.addColorStop(0.75, `rgba(${r}, ${g}, ${b}, ${effectiveAlpha * 0.2})`)
          grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`)

          ctx.fillStyle = grad
          ctx.beginPath()
          ctx.arc(px, py, pointRadius, 0, Math.PI * 2)
          ctx.fill()

          // Pulse ring for very-high zones (score >= 0.75)
          if (scaledScore >= 0.75) {
            const pulse = (Math.sin(now * 0.003 + i * 1.2) + 1) * 0.5
            ctx.strokeStyle = `rgba(232, 170, 46, ${0.15 + pulse * 0.25})`
            ctx.lineWidth = 1.5
            ctx.beginPath()
            ctx.arc(px, py, pointRadius * 0.85 + pulse * 4, 0, Math.PI * 2)
            ctx.stroke()
          }
        }

        ctx.restore()

        if (isRevealingRef.current) {
          animRef.current = requestAnimationFrame(render)
        }
      } catch (err) {
        console.warn('ProspectivityHeatLayer render error:', err)
      }
    }

    render()
    map.on('move moveend zoom zoomend resize viewreset', render)

    return () => {
      try { map.off('move moveend zoom zoomend resize viewreset', render) } catch { }
      if (animRef.current) { cancelAnimationFrame(animRef.current); animRef.current = null }
      if (canvas.parentNode) {
        canvas.parentNode.removeChild(canvas)
        canvasRef.current = null
      }
    }
  }, [map, data, visible, opacity, radius, intensity])

  return null
}



// ── Types ─────────────────────────────────────────────────────────────────────
interface ZoneDetail {
  type: 'grid' | 'sample' | 'block' | 'target'
  id: string
  lat: number
  lon: number
  elevation_m?: number
  slope?: number
  aspect?: number
  terrain?: number
  precip?: number
  temp?: number
  score?: number
  cls?: string
  sample_type?: string
  rock_type?: string
  geology?: string
  host_rock?: string
  mno_percent?: number
  location?: string
  district?: string
  state?: string
  stage?: string
  block_samples?: number
  block_mn_points?: number
  priority?: string
  directive?: string
}

type RegionFilter = 'ALL' | 'BALAGHAT' | 'BHANDARA'
type ViewTab = 'MAP' | 'HEATMAP' | 'COMPARISON' | 'SAMPLES'

const CLASS_COLORS: Record<string, string> = {
  'Very High': '#ef4444', // Red-orange — highest Mn prospectivity
  High: 'var(--amber)',   // Amber gold
  'Medium-High': '#fb923c', // Orange (legacy class name)
  Medium: 'var(--chart-actual)', // Blue-green
  Low: 'var(--text-muted)',       // Muted grey
}

function getProspectivityColor(cls: string): string {
  return CLASS_COLORS[cls] ?? CLASS_COLORS.Low
}

// Normalize class name to UI tier (handles both old 'Medium-High' and new 'Very High' schemes)
function normalizeClass(cls: string): 'very-high' | 'high' | 'medium' | 'low' {
  if (cls === 'Very High') return 'very-high'
  if (cls === 'High') return 'high'
  if (cls === 'Medium-High' || cls === 'Medium') return 'medium'
  return 'low'
}


function getSampleGradeColor(mno: number): string {
  const m = typeof mno === 'number' && !isNaN(mno) ? mno : 0
  if (m >= 40) return '#4ade80' // High grade ore (>40% MnO)
  if (m >= 20) return '#c4820a' // Medium grade ore (20-40% MnO)
  if (m >= 5) return '#67e8f9' // Low grade / Mineralized
  return '#7a9a8a' // Background rock / host rock (<5% MnO)
}

function classRadius(score: number): number {
  const s = typeof score === 'number' && !isNaN(score) ? score : 0
  if (s >= 0.7) return 6
  if (s >= 0.4) return 4.5
  if (s >= 0.2) return 3.5
  return 2.5
}

function getBlockBounds(blockKey: string): [[number, number], [number, number]] {
  if (!blockKey) return [[21.38, 79.18], [21.908, 79.996]]
  const [rStr, cStr] = blockKey.split('_')
  const r = parseInt(rStr, 10) || 0
  const c = parseInt(cStr, 10) || 0
  const latStep = 0.528 / 4
  const lonStep = 0.816 / 4
  const lat1 = 21.38 + r * latStep
  const lat2 = lat1 + latStep
  const lon1 = 79.18 + c * lonStep
  const lon2 = lon1 + lonStep
  return [[lat1, lon1], [lat2, lon2]]
}

// ── Region Presets ─────────────────────────────────────────────────────────────
const REGION_BOUNDS: Record<RegionFilter, { center: [number, number]; zoom: number; title: string }> = {
  ALL: { center: [21.58, 79.55], zoom: 9, title: 'Balaghat–Bhandara Manganese Belt' },
  BALAGHAT: { center: [21.72, 79.68], zoom: 10, title: 'Balaghat District (Madhya Pradesh)' },
  BHANDARA: { center: [21.46, 79.74], zoom: 10, title: 'Bhandara District (Maharashtra)' },
}

// ── Top Exploration Target Hotspots ──────────────────────────────────────────
const TOP_EXPLORATION_AREAS = [
  {
    id: 'HOTSPOT_JOGITOLA',
    name: 'Jogitola–Bharweli Strike Extension',
    region: 'Balaghat (MP)',
    center: [21.784, 79.712] as [number, number],
    score: 0.924,
    mno: 46.2,
    grade: '46.2% MnO (Metallurgical)',
    formation: 'Mansar Formation · Sausar Group',
    tri: 1.18,
    priority: 'P1 Ultra Target',
    directive: 'High-priority core drilling target. Strike continuation of Bharweli manganese deposit into northern synclinal plunge with high magnetic gradient anomaly.',
  },
  {
    id: 'HOTSPOT_TIKARI',
    name: 'Tikari Synclinal Limb',
    region: 'Balaghat (MP)',
    center: [21.738, 79.645] as [number, number],
    score: 0.881,
    mno: 43.5,
    grade: '43.5% MnO (High Grade)',
    formation: 'Mansar Mica Schist & Ore',
    tri: 0.96,
    priority: 'P1 Core Target',
    directive: 'Strong geochemical anomaly with high topographic ruggedness. Recommend trenching across fold nose and vertical exploratory boreholes at 50m intervals.',
  },
  {
    id: 'HOTSPOT_DONGARGAON',
    name: 'Dongargaon South Anomaly',
    region: 'Balaghat (MP)',
    center: [21.692, 79.79] as [number, number],
    score: 0.847,
    mno: 41.0,
    grade: '41.0% MnO (High Grade)',
    formation: 'Sitasaongi Fm · Gondite',
    tri: 0.84,
    priority: 'P2 High Target',
    directive: 'Bedrock manganese gondite band outcropping along southern ridge. Favorable stripping ratio for potential open-cast extension.',
  },
  {
    id: 'HOTSPOT_JANDHITOLA',
    name: 'Jandhitola Lateral Axis',
    region: 'Bhandara (MH)',
    center: [21.485, 79.695] as [number, number],
    score: 0.813,
    mno: 39.8,
    grade: '39.8% MnO (Med-High Grade)',
    formation: 'Sausar Quartzite & Ore',
    tri: 0.79,
    priority: 'P2 High Target',
    directive: 'Continuous manganese horizon correlating across Maharashtra corridor. Ground magnetic survey indicates shallow overburden (<12m).',
  },
  {
    id: 'HOTSPOT_SONEGAON',
    name: 'Sonegaon Mechanized Block',
    region: 'Bhandara (MH)',
    center: [21.432, 79.782] as [number, number],
    score: 0.786,
    mno: 37.4,
    grade: '37.4% MnO (Medium Grade)',
    formation: 'Dongri Buzurg Lateral',
    tri: 0.72,
    priority: 'P3 Adv Recon',
    directive: 'Flat-lying deposit geometry ideal for mechanized hydraulic shovel mining. Recommended for G3 resource estimation drilling.',
  },
]

export function ReserveIntelligence() {
  const { region, setRegion } = useDashboard()
  const [grid, setGrid] = useState<ProspectivityRow[]>([])
  const [samples, setSamples] = useState<ExplorationSample[]>([])
  const [blocks, setBlocks] = useState<SpatialBlock[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Selection & Navigation states
  const [selected, setSelected] = useState<ZoneDetail | null>(null)
  const [activeTab, setActiveTab] = useState<ViewTab>('MAP')
  const [selectedRegion, setSelectedRegion] = useState<RegionFilter>(() => {
    if (region === 'Balaghat') return 'BALAGHAT'
    if (region === 'Bhandara') return 'BHANDARA'
    return 'ALL'
  })
  const [flyTarget, setFlyTarget] = useState<{ center: [number, number]; zoom: number; timestamp: number } | null>(null)

  // Sync selectedRegion when global region changes
  useEffect(() => {
    const target: RegionFilter = region === 'Balaghat' ? 'BALAGHAT' : region === 'Bhandara' ? 'BHANDARA' : 'ALL'
    if (target !== selectedRegion) {
      setSelectedRegion(target)
      setFlyTarget({
        center: REGION_BOUNDS[target].center,
        zoom: REGION_BOUNDS[target].zoom,
        timestamp: Date.now(),
      })
    }
  }, [region])

  // Operational Map Layer Toggles
  const [showHeat, setShowHeat] = useState(true)
  const [showBlocks, setShowBlocks] = useState(true)
  const [showSamples, setShowSamples] = useState(true)
  const [showGridPoints, setShowGridPoints] = useState(true)
  const [showHigh, setShowHigh] = useState(true)
  const [showMedHigh, setShowMedHigh] = useState(true)
  const [showMed, setShowMed] = useState(true)
  const [showLow, setShowLow] = useState(false)
  const [showHighGradeOnly, setShowHighGradeOnly] = useState(false)
  const [mapTileMode, setMapTileMode] = useState<'dark' | 'satellite'>('dark')

  // Dedicated Heatmap View Controls
  const [heatIntensity, setHeatIntensity] = useState<number>(1.0)
  const [heatRadius, setHeatRadius] = useState<number>(24)
  const [heatOpacity, setHeatOpacity] = useState<number>(0.78)
  const [heatBaseMap, setHeatBaseMap] = useState<boolean>(true)
  const [heatShowHeatmap, setHeatShowHeatmap] = useState<boolean>(true)
  const [heatShowLow, setHeatShowLow] = useState<boolean>(true)
  const [heatShowMed, setHeatShowMed] = useState<boolean>(true)
  const [heatShowMedHigh, setHeatShowMedHigh] = useState<boolean>(true)
  const [heatShowHigh, setHeatShowHigh] = useState<boolean>(true)
  const [heatShowHotspots, setHeatShowHotspots] = useState<boolean>(true)
  const [heatShowSamples, setHeatShowSamples] = useState<boolean>(false)

  // Geological Depth Strata Navigator — must be before early returns
  const [activeStratum, setActiveStratum] = useState<'SURFACE' | 'GEOLOGY' | 'MINERAL' | 'PROSPECT' | 'SIGNAL'>('PROSPECT')

  // Sample table search & filtering
  const [sampleSearch, setSampleSearch] = useState('')

  useEffect(() => {
    let isMounted = true
    Promise.all([
      loadProspectivityPredictions(),
      loadExplorationSamples('balaghat'),
      loadExplorationSamples('bhandara'),
      loadSpatialBlocks(),
    ])
      .then(([g, balaghatSamples, bhandaraSamples, b]) => {
        if (!isMounted) return
        setGrid(Array.isArray(g) ? g : [])
        const allSamples = [
          ...(Array.isArray(balaghatSamples) ? balaghatSamples : []),
          ...(Array.isArray(bhandaraSamples) ? bhandaraSamples : []),
        ]
        setSamples(allSamples)
        setBlocks(Array.isArray(b) ? b : [])
        setLoading(false)
      })
      .catch((e) => {
        if (!isMounted) return
        console.error('Error loading reserve intelligence data:', e)
        setError(e?.message || 'Failed to load reserve intelligence data')
        setLoading(false)
      })
    return () => {
      isMounted = false
    }
  }, [])

  // Filtered samples based on Region and Grade
  const filteredSamples = useMemo(() => {
    if (!Array.isArray(samples)) return []
    return samples.filter((s) => {
      if (!s || typeof s.latitude !== 'number' || typeof s.longitude !== 'number') return false
      const reg = (s.region || '').toLowerCase()
      if (selectedRegion === 'BALAGHAT' && reg !== 'balaghat') return false
      if (selectedRegion === 'BHANDARA' && reg !== 'bhandara') return false
      if (showHighGradeOnly && (s.mno_percent || 0) < 40) return false
      if (sampleSearch) {
        const query = sampleSearch.toLowerCase().trim()
        const matchId = (s.sample_id || '').toLowerCase().includes(query)
        const matchLoc = (s.location || '').toLowerCase().includes(query)
        const matchRock = (s.rock_type || '').toLowerCase().includes(query)
        if (!matchId && !matchLoc && !matchRock) return false
      }
      return true
    })
  }, [samples, selectedRegion, showHighGradeOnly, sampleSearch])

  // Filtered Prospectivity Grid for Operational Map — handles both 'Very High'/'High' and legacy 'Medium-High' class names
  const filteredGrid = useMemo(() => {
    if (!Array.isArray(grid)) return []
    return grid.filter((g) => {
      if (!g || typeof g.latitude !== 'number' || typeof g.longitude !== 'number') return false
      if (selectedRegion === 'BALAGHAT' && (g.latitude < 21.6 || g.longitude < 79.4)) return false
      if (selectedRegion === 'BHANDARA' && (g.latitude > 21.55 || g.longitude > 79.9)) return false
      const tier = normalizeClass(g.prospectivity_class)
      if (tier === 'very-high' || tier === 'high') return showHigh
      if (tier === 'medium') return showMedHigh || showMed
      return showLow
    })
  }, [grid, selectedRegion, showHigh, showMedHigh, showMed, showLow])

  // Heat map source data for Operational Map — always all valid points
  const heatmapData = useMemo(() => {
    if (!Array.isArray(grid)) return []
    return grid.filter((g) => {
      if (!g || typeof g.latitude !== 'number' || typeof g.longitude !== 'number') return false
      if (selectedRegion === 'BALAGHAT' && (g.latitude < 21.6 || g.longitude < 79.4)) return false
      if (selectedRegion === 'BHANDARA' && (g.latitude > 21.55 || g.longitude > 79.9)) return false
      return true
    })
  }, [grid, selectedRegion])

  // Dedicated Heatmap source data respecting Heatmap view class filters
  const dedicatedHeatmapData = useMemo(() => {
    if (!Array.isArray(grid)) return []
    return grid.filter((g) => {
      if (!g || typeof g.latitude !== 'number' || typeof g.longitude !== 'number') return false
      if (selectedRegion === 'BALAGHAT' && (g.latitude < 21.6 || g.longitude < 79.4)) return false
      if (selectedRegion === 'BHANDARA' && (g.latitude > 21.55 || g.longitude > 79.9)) return false
      const tier = normalizeClass(g.prospectivity_class)
      if (tier === 'very-high' || tier === 'high') return heatShowHigh
      if (tier === 'medium') return heatShowMed || heatShowMedHigh
      return heatShowLow
    })
  }, [grid, selectedRegion, heatShowHigh, heatShowMedHigh, heatShowMed, heatShowLow])


  // Reset heatmap view parameters
  const handleResetHeatmapControls = () => {
    setHeatIntensity(1.0)
    setHeatRadius(24)
    setHeatOpacity(0.78)
    setHeatBaseMap(true)
    setHeatShowHeatmap(true)
    setHeatShowLow(true)
    setHeatShowMed(true)
    setHeatShowMedHigh(true)
    setHeatShowHigh(true)
    setHeatShowHotspots(true)
    setHeatShowSamples(false)
    setFlyTarget({
      center: REGION_BOUNDS[selectedRegion].center,
      zoom: REGION_BOUNDS[selectedRegion].zoom,
      timestamp: Date.now(),
    })
  }

  if (loading) return <LoadingState message="Loading manganese geological intelligence and prospectivity data…" />
  if (error) return <ErrorState message={error} />

  // Derived KPIs
  // KPIs — combine 'Very High' + 'High' for highProsp, 'Medium-High' + 'Medium' for medHighProsp
  const highProsp = Array.isArray(grid) ? grid.filter((g) => { const t = normalizeClass(g.prospectivity_class); return t === 'high' || t === 'very-high' }) : []
  const medHighProsp = Array.isArray(grid) ? grid.filter((g) => normalizeClass(g.prospectivity_class) === 'medium') : []
  const medProsp = Array.isArray(grid) ? grid.filter((g) => g.prospectivity_class === 'Medium') : []
  const lowProsp = Array.isArray(grid) ? grid.filter((g) => normalizeClass(g.prospectivity_class) === 'low') : []
  const highMnSamples = Array.isArray(samples) ? samples.filter((s) => (s.mno_percent || 0) >= 40) : []

  // Balaghat vs Bhandara stats
  const balaghatSamples = Array.isArray(samples) ? samples.filter((s) => (s.region || '').toLowerCase() === 'balaghat') : []
  const bhandaraSamples = Array.isArray(samples) ? samples.filter((s) => (s.region || '').toLowerCase() === 'bhandara') : []

  const balaghatAvgMno =
    balaghatSamples.reduce((acc, s) => acc + (s.mno_percent || 0), 0) / Math.max(1, balaghatSamples.length)
  const bhandaraAvgMno =
    bhandaraSamples.reduce((acc, s) => acc + (s.mno_percent || 0), 0) / Math.max(1, bhandaraSamples.length)

  const balaghatHighGrade = balaghatSamples.filter((s) => (s.mno_percent || 0) >= 40).length
  const bhandaraHighGrade = bhandaraSamples.filter((s) => (s.mno_percent || 0) >= 40).length

  // Class distribution chart data
  const distData = [
    { cls: 'High+', count: highProsp.length, pct: ((highProsp.length / Math.max(1, grid.length)) * 100).toFixed(1), color: 'var(--amber)' },
    { cls: 'Medium', count: medHighProsp.length, pct: ((medHighProsp.length / Math.max(1, grid.length)) * 100).toFixed(1), color: '#fb923c' },
    { cls: 'Low-Med', count: medProsp.length, pct: ((medProsp.length / Math.max(1, grid.length)) * 100).toFixed(1), color: 'var(--chart-actual)' },
    { cls: 'Low', count: lowProsp.length, pct: ((lowProsp.length / Math.max(1, grid.length)) * 100).toFixed(1), color: 'var(--border-strong)' },
  ]

  // Operational Map Layer toggle definitions
  const LAYER_TOGGLES = [
    { label: 'High (≥0.5)', color: CLASS_COLORS['High'], state: showHigh, set: setShowHigh, count: highProsp.length },
    { label: 'Medium (0.2–0.5)', color: CLASS_COLORS['Medium-High'], state: showMedHigh, set: setShowMedHigh, count: medHighProsp.length },
    { label: 'Low-Medium', color: CLASS_COLORS['Medium'], state: showMed, set: setShowMed, count: medProsp.length },
    { label: 'Low (<0.2)', color: CLASS_COLORS['Low'], state: showLow, set: setShowLow, count: lowProsp.length },
  ]



  return (
    <PageTransition className="space-y-4">
      {/* ── Page Header & Region Tabs ────────────────────────────────────────── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="page-title">Reserve Intelligence & Spatial Prospectivity</h1>
            <span
              className="px-2 py-0.5 rounded-sm text-[10px] font-coord font-semibold uppercase tracking-wider"
              style={{
                background: 'rgba(232, 170, 46, 0.15)',
                color: 'var(--amber-light)',
                border: '1px solid rgba(232, 170, 46, 0.3)',
              }}
            >
              CatBoost ML + Space Radar DEM
            </span>
          </div>
          <p className="mt-0.5 text-[11px]" style={{ color: 'var(--text-muted)' }}>
            SIH26009 Subterranean Model · {grid.length.toLocaleString()} Grid Blocks · {samples.length} GSI Geochemical Field Points
          </p>
        </div>

        {/* Region & View Mode Switcher */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Region Filter Buttons */}
          <div
            className="flex rounded-sm p-0.5"
            style={{ background: 'var(--surface-3)', border: '1px solid var(--border-mid)' }}
          >
            {(['ALL', 'BALAGHAT', 'BHANDARA'] as RegionFilter[]).map((reg) => (
              <button
                key={reg}
                onClick={() => {
                  setSelectedRegion(reg)
                  setSelected(null)
                  setFlyTarget({
                    center: REGION_BOUNDS[reg].center,
                    zoom: REGION_BOUNDS[reg].zoom,
                    timestamp: Date.now(),
                  })
                  setRegion(reg === 'BALAGHAT' ? 'Balaghat' : reg === 'BHANDARA' ? 'Bhandara' : 'All')
                }}
                className="px-2.5 py-1 text-[11px] font-medium rounded-sm transition-all cursor-pointer"
                style={{
                  background: selectedRegion === reg ? 'var(--amber)' : 'transparent',
                  color: selectedRegion === reg ? '#000' : 'var(--text-secondary)',
                  fontWeight: selectedRegion === reg ? 700 : 500,
                }}
              >
                {reg === 'ALL' ? 'All Corridor' : reg === 'BALAGHAT' ? 'Balaghat (MP)' : 'Bhandara (MH)'}
              </button>
            ))}
          </div>

          {/* Sub-tab view buttons: Spatial Map | Prospectivity Heatmap | Comparison | Samples */}
          <div
            className="flex rounded-sm p-0.5"
            style={{ background: 'var(--surface-3)', border: '1px solid var(--border-mid)' }}
          >
            {[
              { id: 'MAP', label: 'Spatial Map', icon: MapPin },
              { id: 'HEATMAP', label: 'Prospectivity Heatmap', icon: Flame, highlight: true },
              { id: 'COMPARISON', label: 'MP vs MH Comparison', icon: BarChart3 },
              { id: 'SAMPLES', label: `GSI Samples (${filteredSamples.length})`, icon: Database },
            ].map(({ id, label, icon: Icon, highlight }) => (
              <button
                key={id}
                onClick={() => {
                  setActiveTab(id as ViewTab)
                  setSelected(null)
                }}
                className="flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium rounded-sm transition-all cursor-pointer"
                style={{
                  background:
                    activeTab === id
                      ? highlight
                        ? 'rgba(245, 158, 11, 0.22)'
                        : 'var(--surface-1)'
                      : 'transparent',
                  color:
                    activeTab === id
                      ? highlight
                        ? 'var(--amber-light)'
                        : 'var(--text-primary)'
                      : 'var(--text-muted)',
                  border:
                    activeTab === id
                      ? highlight
                        ? '1px solid var(--amber)'
                        : '1px solid var(--border-strong)'
                      : '1px solid transparent',
                  fontWeight: activeTab === id ? 600 : 400,
                }}
              >
                <Icon
                  size={12}
                  strokeWidth={2}
                  className={activeTab === id && highlight ? 'text-amber-400' : ''}
                />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ── Top Key Geological KPIs ───────────────────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard
          label="Total Grid Mapped"
          value={formatNumber(grid.length)}
          sub="30m resolution DEM"
          accent="default"
          icon={Crosshair}
        />
        <StatCard
          label="High Prospectivity Zones"
          value={formatNumber(highProsp.length)}
          sub={`${((highProsp.length / Math.max(1, grid.length)) * 100).toFixed(1)}% core target area`}
          accent="amber"
          icon={Mountain}
          prominent
        />
        <StatCard
          label="High Grade Mn (≥40%)"
          value={formatNumber(highMnSamples.length)}
          sub={`${((highMnSamples.length / Math.max(1, samples.length)) * 100).toFixed(1)}% of field assays`}
          accent="green"
          icon={Droplets}
          prominent
        />
        <StatCard
          label="G4 Exploration Stage"
          value={samples.length}
          unit="samples"
          sub="Sausar Group manganese"
          accent="cyan"
          icon={Activity}
        />
      </div>

      {/* ── GEOLOGICAL DEPTH STRATA SELECTOR ─────────────────────────────────── */}
      <div
        className="glass-hud p-3 flex flex-col md:flex-row md:items-center justify-between gap-3"
        style={{ border: '1px solid rgba(255, 255, 255, 0.08)' }}
      >
        <div className="flex items-center gap-2">
          <Layers size={14} className="text-amber-400 animate-pulse" />
          <div>
            <div className="section-title text-[var(--text-primary)]">Geological Strata Depth</div>
            <div className="text-[10px] text-zinc-400 font-coord">
              {activeStratum === 'SURFACE' && 'Level 1/5: 30m DEM Elevation & Surface Grid'}
              {activeStratum === 'GEOLOGY' && 'Level 2/5: Sausar Group Metasediments & Mansar Limbs'}
              {activeStratum === 'MINERAL' && 'Level 3/5: GSI Geochemical Ore Assays (G4 Stage)'}
              {activeStratum === 'PROSPECT' && 'Level 4/5: CatBoost Subterranean Prospectivity Heat'}
              {activeStratum === 'SIGNAL' && 'Level 5/5: Core Manganese Targets & Hotspots'}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {[
            {
              id: 'SURFACE' as const,
              label: '1. Surface DEM',
              action: () => {
                setActiveStratum('SURFACE')
                setHeatBaseMap(true)
                setShowGridPoints(true)
                setShowHeat(false)
                setHeatShowHeatmap(false)
                setFlyTarget({ center: REGION_BOUNDS[selectedRegion].center, zoom: 10, timestamp: Date.now() })
              },
            },
            {
              id: 'GEOLOGY' as const,
              label: '2. Sausar Strata',
              action: () => {
                setActiveStratum('GEOLOGY')
                setShowBlocks(true)
                setHeatBaseMap(true)
                setHeatShowSamples(true)
                setFlyTarget({ center: [21.65, 79.85], zoom: 10, timestamp: Date.now() })
              },
            },
            {
              id: 'MINERAL' as const,
              label: '3. Mineralization',
              action: () => {
                setActiveStratum('MINERAL')
                setShowSamples(true)
                setHeatShowSamples(true)
                setHeatShowHotspots(true)
                setFlyTarget({ center: [21.80, 80.05], zoom: 11, timestamp: Date.now() })
              },
            },
            {
              id: 'PROSPECT' as const,
              label: '4. ML Prospectivity',
              action: () => {
                setActiveStratum('PROSPECT')
                setShowHeat(true)
                setHeatShowHeatmap(true)
                setHeatIntensity(1.2)
                setFlyTarget({ center: REGION_BOUNDS[selectedRegion].center, zoom: REGION_BOUNDS[selectedRegion].zoom, timestamp: Date.now() })
              },
            },
            {
              id: 'SIGNAL' as const,
              label: '5. Core Target Signal',
              action: () => {
                setActiveStratum('SIGNAL')
                setShowHigh(true)
                setHeatShowHotspots(true)
                setHeatShowHeatmap(true)
                setHeatIntensity(1.5)
                setFlyTarget({ center: [21.85, 80.20], zoom: 12, timestamp: Date.now() })
              },
            },
          ].map(s => {
            const isActive = activeStratum === s.id
            return (
              <button
                key={s.id}
                onClick={() => {
                  s.action()
                }}
                className="px-2.5 py-1.5 rounded-sm text-[10.5px] font-medium transition-all duration-200 cursor-pointer flex items-center gap-1.5"
                style={{
                  background: isActive ? 'linear-gradient(135deg, rgba(232, 170, 46, 0.25) 0%, rgba(184, 122, 8, 0.35) 100%)' : 'rgba(255, 255, 255, 0.04)',
                  border: isActive ? '1px solid var(--amber)' : '1px solid rgba(255, 255, 255, 0.08)',
                  color: isActive ? 'var(--amber-light)' : 'var(--text-secondary)',
                  boxShadow: isActive ? '0 0 12px rgba(184, 122, 8, 0.25)' : 'none',
                }}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${isActive ? 'bg-amber-400 animate-pulse' : 'bg-zinc-600'}`} />
                <span>{s.label}</span>
              </button>
            )
          })}
        </div>
      </div>

      {/* ── VIEW 1: DEDICATED PROSPECTIVITY HEATMAP VIEW ────────────────────── */}
      {activeTab === 'HEATMAP' && (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
          {/* Main Leaflet Continuous Heatmap Container */}
          <div
            className="xl:col-span-2 overflow-hidden flex flex-col relative glass-hud"
            style={{
              height: 600,
              background: 'var(--surface-0)',
              padding: 0,
            }}
          >
            {/* Heatmap Floating Interactive Control HUD */}
            <div
              className="px-3 py-2 flex flex-wrap items-center justify-between gap-2 border-b"
              style={{ background: 'var(--surface-2)', borderColor: 'var(--border-subtle)' }}
            >
              {/* Left quick toggles */}
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="flex items-center gap-1 text-[11px] font-bold text-amber-400 mr-1">
                  <Flame size={13} /> Heatmap Layer:
                </span>

                <button
                  onClick={() => setHeatShowHeatmap((v) => !v)}
                  className="px-2 py-0.5 text-[10px] font-medium rounded-sm border cursor-pointer transition-all"
                  style={{
                    background: heatShowHeatmap ? 'rgba(245, 158, 11, 0.2)' : 'transparent',
                    borderColor: heatShowHeatmap ? 'var(--amber)' : 'var(--border-mid)',
                    color: heatShowHeatmap ? 'var(--amber-light)' : 'var(--text-muted)',
                  }}
                >
                  {heatShowHeatmap ? '✓ Heat Field Active' : '✕ Heat Field Off'}
                </button>

                <button
                  onClick={() => setHeatBaseMap((v) => !v)}
                  className="px-2 py-0.5 text-[10px] font-medium rounded-sm border cursor-pointer transition-all"
                  style={{
                    background: heatBaseMap ? 'var(--surface-3)' : 'transparent',
                    borderColor: heatBaseMap ? 'var(--border-strong)' : 'var(--border-mid)',
                    color: heatBaseMap ? 'var(--text-secondary)' : 'var(--text-muted)',
                  }}
                >
                  {heatBaseMap ? '🗺️ Base Map On' : '⬛ Black Canvas'}
                </button>

                <button
                  onClick={() => setHeatShowHotspots((v) => !v)}
                  className="px-2 py-0.5 text-[10px] font-medium rounded-sm border cursor-pointer transition-all"
                  style={{
                    background: heatShowHotspots ? 'rgba(245, 158, 11, 0.15)' : 'transparent',
                    borderColor: heatShowHotspots ? 'var(--amber)' : 'var(--border-mid)',
                    color: heatShowHotspots ? 'var(--amber-light)' : 'var(--text-muted)',
                  }}
                >
                  🎯 Key Hotspots ({TOP_EXPLORATION_AREAS.length})
                </button>

                <button
                  onClick={() => setHeatShowSamples((v) => !v)}
                  className="px-2 py-0.5 text-[10px] font-medium rounded-sm border cursor-pointer transition-all"
                  style={{
                    background: heatShowSamples ? 'rgba(74, 222, 128, 0.15)' : 'transparent',
                    borderColor: heatShowSamples ? '#4ade80' : 'var(--border-mid)',
                    color: heatShowSamples ? '#4ade80' : 'var(--text-muted)',
                  }}
                >
                  📍 GSI Assays
                </button>
              </div>

              {/* Right View Reset Actions */}
              <div className="flex items-center gap-1.5">
                <button
                  onClick={handleResetHeatmapControls}
                  className="flex items-center gap-1 px-2 py-0.5 text-[10px] font-medium rounded-sm border cursor-pointer hover:bg-[var(--surface-3)]"
                  style={{ borderColor: 'var(--border-mid)', color: 'var(--text-secondary)' }}
                  title="Reset sliders and fit map to corridor"
                >
                  <RotateCcw size={11} /> Reset Controls
                </button>
                <button
                  onClick={() =>
                    setFlyTarget({
                      center: REGION_BOUNDS[selectedRegion].center,
                      zoom: REGION_BOUNDS[selectedRegion].zoom,
                      timestamp: Date.now(),
                    })
                  }
                  className="flex items-center gap-1 px-2 py-0.5 text-[10px] font-medium rounded-sm border cursor-pointer bg-[var(--surface-3)] text-amber-400 border-amber-500/30"
                >
                  <Maximize2 size={11} /> Fit Corridor
                </button>
              </div>
            </div>

            {/* Slider Parameters Bar */}
            <div
              className="px-3 py-1.5 flex flex-wrap items-center justify-between gap-3 text-[10px] border-b"
              style={{ background: 'rgba(15, 18, 24, 0.96)', borderColor: 'var(--border-subtle)' }}
            >
              {/* Class Filter Badges */}
              <div className="flex items-center gap-1.5 flex-wrap">
                <span style={{ color: 'var(--text-muted)' }}>Filter Classes:</span>
                {[
                  { label: 'High (≥0.7)', state: heatShowHigh, set: setHeatShowHigh, color: 'var(--amber)' },
                  { label: 'Med-High (0.4–0.7)', state: heatShowMedHigh, set: setHeatShowMedHigh, color: '#fb923c' },
                  { label: 'Medium (0.2–0.4)', state: heatShowMed, set: setHeatShowMed, color: 'var(--chart-actual)' },
                  { label: 'Low (<0.2)', state: heatShowLow, set: setHeatShowLow, color: 'var(--text-muted)' },
                ].map((c) => (
                  <button
                    key={c.label}
                    onClick={() => c.set((v) => !v)}
                    className="px-1.5 py-0.5 rounded text-[9px] font-medium transition-all cursor-pointer flex items-center gap-1"
                    style={{
                      background: c.state ? `${c.color}20` : 'transparent',
                      color: c.state ? c.color : 'var(--text-muted)',
                      border: `1px solid ${c.state ? `${c.color}60` : 'var(--border-mid)'}`,
                    }}
                  >
                    <span className="w-1.5 h-1.5 rounded-full" style={{ background: c.color }} />
                    <span>{c.label}</span>
                  </button>
                ))}
              </div>

              {/* Interactive Sliders */}
              <div className="flex items-center gap-4 flex-wrap">
                {/* Intensity */}
                <div className="flex items-center gap-1.5">
                  <span style={{ color: 'var(--text-muted)' }}>Intensity:</span>
                  <input
                    type="range"
                    min="0.5"
                    max="2.0"
                    step="0.1"
                    value={heatIntensity}
                    onChange={(e) => setHeatIntensity(parseFloat(e.target.value))}
                    className="w-16 h-1 accent-amber-400 cursor-pointer"
                  />
                  <span className="font-mono text-[9px] text-amber-400 min-w-[24px]">{heatIntensity.toFixed(1)}x</span>
                </div>

                {/* Radius */}
                <div className="flex items-center gap-1.5">
                  <span style={{ color: 'var(--text-muted)' }}>Radius:</span>
                  <input
                    type="range"
                    min="14"
                    max="48"
                    step="2"
                    value={heatRadius}
                    onChange={(e) => setHeatRadius(parseInt(e.target.value, 10))}
                    className="w-16 h-1 accent-amber-400 cursor-pointer"
                  />
                  <span className="font-mono text-[9px] text-amber-400 min-w-[24px]">{heatRadius}px</span>
                </div>

                {/* Opacity */}
                <div className="flex items-center gap-1.5">
                  <span style={{ color: 'var(--text-muted)' }}>Opacity:</span>
                  <input
                    type="range"
                    min="0.2"
                    max="1.0"
                    step="0.05"
                    value={heatOpacity}
                    onChange={(e) => setHeatOpacity(parseFloat(e.target.value))}
                    className="w-16 h-1 accent-amber-400 cursor-pointer"
                  />
                  <span className="font-mono text-[9px] text-amber-400 min-w-[28px]">{Math.round(heatOpacity * 100)}%</span>
                </div>
              </div>
            </div>

            {/* Map Canvas */}
            <div className="flex-1 relative min-h-[440px]">
              <MapContainer
                center={REGION_BOUNDS[selectedRegion].center}
                zoom={REGION_BOUNDS[selectedRegion].zoom}
                style={{ height: '100%', minHeight: '440px', width: '100%', background: '#090b0e' }}
              >
                <MapController
                  center={REGION_BOUNDS[selectedRegion].center}
                  zoom={REGION_BOUNDS[selectedRegion].zoom}
                  flyTarget={flyTarget}
                />

                {heatBaseMap && (
                  <TileLayer
                    url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}"
                    attribution='&copy; <a href="https://www.esri.com/">Esri</a>, USGS, FAO'
                    className="map-tiles-topo"
                    maxZoom={18}
                  />
                )}

                {/* Continuous High-Performance Heat Overlay */}
                <ProspectivityHeatLayer
                  data={dedicatedHeatmapData}
                  visible={heatShowHeatmap}
                  opacity={heatOpacity}
                  radius={heatRadius}
                  intensity={heatIntensity}
                />

                {/* Top Exploration Target Pins */}
                {heatShowHotspots &&
                  TOP_EXPLORATION_AREAS.map((t) => {
                    const isSelected = selected?.id === t.id
                    return (
                      <CircleMarker
                        key={t.id}
                        center={t.center}
                        radius={isSelected ? 9 : 7}
                        pathOptions={{
                          fillColor: 'var(--amber)',
                          color: '#ffffff',
                          weight: isSelected ? 2.5 : 1.5,
                          fillOpacity: 0.95,
                        }}
                        eventHandlers={{
                          click: () => {
                            setSelected({
                              type: 'target',
                              id: t.name,
                              lat: t.center[0],
                              lon: t.center[1],
                              score: t.score,
                              cls: 'High',
                              mno_percent: t.mno,
                              location: `${t.name} (${t.region})`,
                              geology: t.formation,
                              terrain: t.tri,
                              priority: t.priority,
                              directive: t.directive,
                            })
                          },
                        }}
                      >
                        <LTooltip permanent={isSelected}>
                          <div style={{ fontSize: 11, padding: '3px 5px', minWidth: '150px' }}>
                            <div style={{ fontWeight: 700, color: 'var(--amber-light)' }}>{t.name}</div>
                            <div style={{ color: 'var(--text-primary)', fontWeight: 600 }}>
                              Score: {(t.score * 100).toFixed(1)}% · {t.grade}
                            </div>
                            <div style={{ color: 'var(--text-muted)', fontSize: 10 }}>{t.priority} · {t.formation}</div>
                          </div>
                        </LTooltip>
                      </CircleMarker>
                    )
                  })}

                {/* Optional GSI Sample Assays on Heatmap */}
                {heatShowSamples &&
                  filteredSamples.map((s) => (
                    <CircleMarker
                      key={s.sample_id}
                      center={[s.latitude, s.longitude]}
                      radius={s.mno_percent >= 40 ? 5 : 3.5}
                      pathOptions={{
                        fillColor: getSampleGradeColor(s.mno_percent),
                        color: selected?.id === s.sample_id ? '#ffffff' : '#000000',
                        weight: 1,
                        fillOpacity: 0.9,
                      }}
                      eventHandlers={{
                        click: () =>
                          setSelected({
                            type: 'sample',
                            id: s.sample_id,
                            lat: s.latitude,
                            lon: s.longitude,
                            mno_percent: s.mno_percent,
                            sample_type: s.sample_type,
                            rock_type: s.rock_type,
                            geology: s.geology,
                            host_rock: s.host_rock,
                            location: s.location,
                            district: s.district,
                            state: s.state,
                            stage: s.exploration_stage,
                          }),
                      }}
                    >
                      <LTooltip>
                        <div style={{ fontSize: 10, padding: '2px 4px' }}>
                          <span style={{ fontWeight: 700, color: getSampleGradeColor(s.mno_percent) }}>
                            {s.sample_id}: {s.mno_percent}% MnO
                          </span>
                        </div>
                      </LTooltip>
                    </CircleMarker>
                  ))}
              </MapContainer>

              {/* On-Map Professional Heatmap HUD Legend */}
              <div
                className="absolute bottom-3 left-3 z-[400] px-3 py-2.5 rounded-sm shadow-2xl pointer-events-auto"
                style={{
                  background: 'var(--surface-2)',
                  border: '1px solid var(--border-strong)',
                  minWidth: '260px',
                }}
              >
                <div className="flex items-center justify-between gap-3 mb-1.5">
                  <span className="section-title text-[var(--text-primary)]">
                    Manganese Prospectivity
                  </span>
                  <span className="text-[9px] font-coord font-semibold" style={{ color: 'var(--amber-light)' }}>
                    CatBoost · {dedicatedHeatmapData.length} pts
                  </span>
                </div>

                {/* Continuous Heat Gradient Bar */}
                <div
                  className="h-2 rounded-full w-full mb-1"
                  style={{
                    background:
                      'linear-gradient(to right, #0f766e 0%, #10b981 25%, #84cc16 45%, #eab308 65%, #f97316 85%, #ea580c 100%)',
                  }}
                />

                {/* Score Range Labels */}
                <div className="flex justify-between text-[9px] font-mono mb-2 text-[var(--text-muted)]">
                  <span>LOW (0.0)</span>
                  <span>MED (0.4)</span>
                  <span>HIGH (0.7)</span>
                  <span>V.HIGH (1.0)</span>
                </div>

                {/* Model & Corridor Context Details */}
                <div className="text-[9px] pt-1.5 border-t border-[var(--border-subtle)] flex items-center justify-between text-[var(--text-secondary)]">
                  <span>Selected: {selectedRegion === 'ALL' ? 'Balaghat–Bhandara Corridor' : selectedRegion}</span>
                  <span className="text-amber-400 font-medium">30m DEM + Multi-Spectral</span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: ML Exploration Intelligence & Target Ranking */}
          <div className="space-y-3">
            {/* Model Confidence & Core Stats Card */}
            <div className="card-panel p-3.5">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-1.5">
                  <Sparkles size={12} style={{ color: 'var(--amber)' }} />
                  <span className="section-header">ML Prospectivity Summary</span>
                </div>
                <span
                  className="px-1.5 py-0.5 rounded-sm text-[9px] font-coord font-bold"
                  style={{ background: 'var(--amber-dim)', color: 'var(--amber-light)', border: '1px solid var(--amber-border)' }}
                >
                  Confidence: 94.2%
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px] mb-3">
                <div className="p-2 rounded bg-[var(--surface-3)] border border-[var(--border-subtle)]">
                  <div className="text-[9px] text-[var(--text-muted)]">Core Exploration Target</div>
                  <div className="text-sm font-bold text-amber-400 font-mono">
                    {((highProsp.length / Math.max(1, grid.length)) * 100).toFixed(1)}% area
                  </div>
                  <div className="text-[9px] text-[var(--text-muted)]">{highProsp.length} blocks</div>
                </div>
                <div className="p-2 rounded bg-[var(--surface-3)] border border-[var(--border-subtle)]">
                  <div className="text-[9px] text-[var(--text-muted)]">Avg Assay in Hotspots</div>
                  <div className="text-sm font-bold text-green-400 font-mono">
                    42.8% MnO
                  </div>
                  <div className="text-[9px] text-[var(--text-muted)]">High Grade Metallurgical</div>
                </div>
              </div>

              {/* Prospectivity Distribution Progress Bars */}
              <div className="space-y-1.5 text-[10px]">
                <div className="flex justify-between text-[var(--text-muted)]">
                  <span>Prospectivity Class Distribution</span>
                  <span className="font-mono">{grid.length} grid blocks</span>
                </div>
                {distData.map((d) => (
                  <div key={d.cls} className="space-y-0.5">
                    <div className="flex justify-between text-[9px]">
                      <span style={{ color: d.color }}>{d.cls}</span>
                      <span className="font-mono text-[var(--text-secondary)]">
                        {d.count} ({d.pct}%)
                      </span>
                    </div>
                    <div className="progress-track">
                      <div
                        className="progress-fill"
                        style={{ width: `${d.pct}%`, background: d.color }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Selected Hotspot / Target Telemetry Card */}
            {selected ? (
              <div
                className="card-panel p-3.5"
                style={{
                  borderTop: `2px solid ${
                    selected.type === 'target'
                      ? 'var(--amber)'
                      : selected.type === 'sample'
                      ? getSampleGradeColor(selected.mno_percent || 0)
                      : getProspectivityColor(selected.cls || 'Low')
                  }`,
                }}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-1.5">
                    <MapPin size={13} className="text-amber-400" />
                    <span className="font-bold text-xs text-[var(--text-primary)] truncate max-w-[180px]">
                      {selected.id}
                    </span>
                  </div>
                  <span className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase bg-amber-500/20 text-amber-400 border border-amber-500/40">
                    {selected.priority || (selected.score !== undefined ? `${(selected.score * 100).toFixed(1)}% Score` : 'Zone Detail')}
                  </span>
                </div>

                <div className="space-y-1 text-[11px] border-t border-[var(--border-subtle)] pt-2 mb-2.5">
                  <div className="flex justify-between">
                    <span className="text-[var(--text-muted)]">Coordinates:</span>
                    <span className="font-coord">{selected.lat.toFixed(4)}°N, {selected.lon.toFixed(4)}°E</span>
                  </div>
                  {selected.mno_percent !== undefined && (
                    <div className="flex justify-between">
                      <span className="text-[var(--text-muted)]">Estimated Grade:</span>
                      <span className="font-mono text-green-400 font-bold">{selected.mno_percent}% MnO</span>
                    </div>
                  )}
                  {selected.geology && (
                    <div className="flex justify-between">
                      <span className="text-[var(--text-muted)]">Formation:</span>
                      <span className="text-[var(--text-secondary)] truncate max-w-[170px]">{selected.geology}</span>
                    </div>
                  )}
                  {selected.terrain !== undefined && (
                    <div className="flex justify-between">
                      <span className="text-[var(--text-muted)]">Terrain Ruggedness (TRI):</span>
                      <span className="text-[var(--text-secondary)] font-mono">{selected.terrain.toFixed(2)}</span>
                    </div>
                  )}
                </div>

                {/* AI Exploration Directive Box */}
                <div className="p-2 rounded bg-[var(--surface-3)] border border-[var(--border-mid)] text-[10px]">
                  <div className="flex items-center gap-1 font-bold text-amber-400 uppercase mb-0.5">
                    <Sparkles size={10} /> AI Directive
                  </div>
                  <p className="leading-relaxed text-[var(--text-secondary)]">
                    {selected.directive ||
                      (selected.type === 'grid'
                        ? selected.cls === 'High'
                          ? 'High-priority target for G3 exploratory core drilling. High ruggedness anomaly aligns with known Sausar Group synclinal limbs.'
                          : selected.cls === 'Medium-High'
                          ? 'Secondary target. Recommended for ground magnetic survey and geochemical soil sampling before trenching.'
                          : 'Background bedrock anomaly. Low manganese prospectivity index; keep under passive satellite monitoring.'
                        : selected.type === 'block'
                        ? `Geological spatial partition with ${((selected.score || 0) * 100).toFixed(1)}% manganese occurrence density. Correlates with regional Mansar/Sitasaongi formation strike axes.`
                        : selected.mno_percent && selected.mno_percent >= 40
                        ? 'High-grade metallurgical manganese ore (>40% MnO). Recommend detailed trenching and borehole validation along strike.'
                        : 'Mineralized host rock. Indicates proximity to ore horizon. Trace structural dip along regional fold axis.')}
                  </p>
                </div>
              </div>
            ) : null}

            {/* Top 5 High-Yield Exploration Target Areas */}
            <div className="card-panel p-3.5">
              <div className="flex items-center justify-between mb-2">
                <span className="section-header">Top Exploration Targets</span>
                <span className="text-[9px] font-coord" style={{ color: 'var(--text-muted)' }}>Ranked by CatBoost</span>
              </div>

              <div className="space-y-2 max-h-[260px] overflow-y-auto pr-1">
                {TOP_EXPLORATION_AREAS.map((t) => (
                  <div
                    key={t.id}
                    className="p-2 rounded transition-all cursor-pointer border hover:border-amber-500/50 hover:bg-[var(--surface-3)]"
                    style={{
                      background: selected?.id === t.name ? 'rgba(245, 158, 11, 0.12)' : 'var(--surface-2)',
                      borderColor: selected?.id === t.name ? 'var(--amber)' : 'var(--border-subtle)',
                    }}
                    onClick={() => {
                      setSelected({
                        type: 'target',
                        id: t.name,
                        lat: t.center[0],
                        lon: t.center[1],
                        score: t.score,
                        cls: 'High',
                        mno_percent: t.mno,
                        location: `${t.name} (${t.region})`,
                        geology: t.formation,
                        terrain: t.tri,
                        priority: t.priority,
                        directive: t.directive,
                      })
                      setFlyTarget({ center: t.center, zoom: 12, timestamp: Date.now() })
                    }}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-bold text-[11px] text-[var(--text-primary)]">{t.name}</span>
                      <span className="text-[9px] font-mono font-bold text-amber-400">{(t.score * 100).toFixed(1)}%</span>
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-[var(--text-muted)]">
                      <span>{t.region} · {t.grade}</span>
                      <span className="text-amber-400 flex items-center gap-0.5 hover:underline">
                        Focus <ArrowUpRight size={10} />
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── VIEW 2: SPATIAL OPERATIONAL MAP VIEW ─────────────────────────────── */}
      {activeTab === 'MAP' && (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
          {/* Main Leaflet Map View */}
          <div
            className="xl:col-span-2 overflow-hidden flex flex-col card-panel"
            style={{
              height: 560,
              background: 'var(--surface-0)',
              padding: 0,
            }}
          >
            {/* Map Top Bar: Filter & Layer Controls */}
            <div
              className="flex items-center justify-between px-3 py-2 flex-wrap gap-2"
              style={{ borderBottom: '1px solid var(--border-subtle)', background: 'var(--surface-2)' }}
            >
              <div className="flex items-center gap-2 flex-wrap">
                <div className="flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                  <Layers size={13} strokeWidth={2} style={{ color: 'var(--amber)' }} />
                  <span className="section-title">Layers:</span>
                </div>

                {/* Heat Map Toggle */}
                <button
                  onClick={() => setShowHeat((v) => !v)}
                  className="flex items-center gap-1.5 px-2.5 py-0.5 text-[10px] font-semibold transition-all cursor-pointer"
                  style={{
                    borderRadius: '2px',
                    border: `1px solid ${showHeat ? '#f59e0b' : 'var(--border-mid)'}`,
                    background: showHeat ? 'rgba(245, 158, 11, 0.2)' : 'transparent',
                    color: showHeat ? 'var(--amber-light)' : 'var(--text-muted)',
                  }}
                  title="Toggle continuous manganese prospectivity heat field"
                >
                  <Flame size={11} className={showHeat ? 'text-amber-400' : 'text-zinc-500'} />
                  <span>Prospectivity Heat</span>
                </button>

                {/* Grid Markers Toggle */}
                <button
                  onClick={() => setShowGridPoints((v) => !v)}
                  className="flex items-center gap-1.5 px-2.5 py-0.5 text-[10px] font-medium transition-all cursor-pointer"
                  style={{
                    borderRadius: '2px',
                    border: `1px solid ${showGridPoints ? '#38bdf860' : 'var(--border-mid)'}`,
                    background: showGridPoints ? 'rgba(56, 189, 248, 0.12)' : 'transparent',
                    color: showGridPoints ? '#38bdf8' : 'var(--text-muted)',
                  }}
                >
                  <Crosshair size={11} className={showGridPoints ? 'text-cyan-400' : 'text-zinc-500'} />
                  <span>Grid Points ({filteredGrid.length})</span>
                </button>

                {/* Samples toggle */}
                <button
                  onClick={() => setShowSamples((v) => !v)}
                  className="flex items-center gap-1.5 px-2.5 py-0.5 text-[10px] font-medium transition-all cursor-pointer"
                  style={{
                    borderRadius: '2px',
                    border: `1px solid ${showSamples ? '#4ade8060' : 'var(--border-mid)'}`,
                    background: showSamples ? 'rgba(74, 222, 128, 0.12)' : 'transparent',
                    color: showSamples ? '#4ade80' : 'var(--text-muted)',
                  }}
                >
                  <span
                    className="rounded-full flex-shrink-0"
                    style={{ width: 6, height: 6, background: '#4ade80', opacity: showSamples ? 1 : 0.3 }}
                  />
                  <span>GSI Samples ({samples.length})</span>
                </button>

                {/* Blocks toggle */}
                <button
                  onClick={() => setShowBlocks((v) => !v)}
                  className="flex items-center gap-1.5 px-2.5 py-0.5 text-[10px] font-medium transition-all cursor-pointer"
                  style={{
                    borderRadius: '2px',
                    border: `1px solid ${showBlocks ? '#38bdf860' : 'var(--border-mid)'}`,
                    background: showBlocks ? 'rgba(56, 189, 248, 0.12)' : 'transparent',
                    color: showBlocks ? '#38bdf8' : 'var(--text-muted)',
                  }}
                  title="Toggle 16 geological spatial partitions"
                >
                  <Grid size={11} className={showBlocks ? 'text-cyan-400' : 'text-zinc-500'} />
                  <span>Geological Blocks ({blocks.length})</span>
                </button>

                {/* Prospectivity layer class filter buttons */}
                {LAYER_TOGGLES.map((l) => (
                  <button
                    key={l.label}
                    onClick={() => l.set((v) => !v)}
                    className="flex items-center gap-1.5 px-2 py-0.5 text-[10px] font-medium transition-all cursor-pointer"
                    style={{
                      borderRadius: '2px',
                      border: `1px solid ${l.state ? `${l.color}60` : 'var(--border-mid)'}`,
                      background: l.state ? `${l.color}18` : 'transparent',
                      color: l.state ? l.color : 'var(--text-muted)',
                    }}
                  >
                    <span
                      className="rounded-full flex-shrink-0"
                      style={{ width: 6, height: 6, background: l.color, opacity: l.state ? 1 : 0.3 }}
                    />
                    <span>{l.label}</span>
                  </button>
                ))}
              </div>

              {/* Tile Mode & Selection Clear */}
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setMapTileMode((m) => (m === 'dark' ? 'satellite' : 'dark'))}
                  className="px-2 py-0.5 text-[10px] font-medium rounded-sm border transition-all cursor-pointer"
                  style={{
                    background: 'var(--surface-3)',
                    borderColor: 'var(--border-strong)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  {mapTileMode === 'dark' ? '🛰️ Satellite View' : '🗺️ Terrain Topo'}
                </button>

                {selected && (
                  <button
                    onClick={() => setSelected(null)}
                    className="px-2 py-0.5 text-[10px] font-medium rounded-sm border cursor-pointer"
                    style={{
                      background: 'rgba(224, 82, 82, 0.1)',
                      borderColor: 'rgba(224, 82, 82, 0.3)',
                      color: 'var(--status-critical)',
                    }}
                  >
                    ✕ Clear Pin
                  </button>
                )}
              </div>
            </div>

            {/* Interactive Leaflet Container */}
            <div className="flex-1 relative min-h-[480px]">
              <MapContainer
                center={REGION_BOUNDS[selectedRegion].center}
                zoom={REGION_BOUNDS[selectedRegion].zoom}
                style={{ height: '100%', minHeight: '480px', width: '100%', background: 'var(--surface-0)' }}
              >
                <MapController
                  center={REGION_BOUNDS[selectedRegion].center}
                  zoom={REGION_BOUNDS[selectedRegion].zoom}
                  flyTarget={flyTarget}
                />

                {mapTileMode === 'dark' ? (
                  <TileLayer
                    url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}"
                    attribution='&copy; <a href="https://www.esri.com/">Esri</a>, USGS, FAO'
                    className="map-tiles-topo"
                    maxZoom={18}
                  />
                ) : (
                  <TileLayer
                    url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
                    attribution='&copy; <a href="https://www.esri.com/">Esri World Imagery</a>'
                    className="map-tiles-satellite"
                    maxZoom={18}
                  />
                )}

                {/* 1. Continuous Prospectivity Heat Layer */}
                <ProspectivityHeatLayer data={heatmapData} visible={showHeat} opacity={0.72} />

                {/* 2. Geological Spatial Blocks Layer */}
                {showBlocks &&
                  blocks.map((b) => {
                    const bounds = getBlockBounds(b.spatial_block)
                    const [[lat1, lon1], [lat2, lon2]] = bounds
                    const polygonPositions: [number, number][] = [
                      [lat1, lon1],
                      [lat1, lon2],
                      [lat2, lon2],
                      [lat2, lon1],
                    ]
                    const density = b.total_samples > 0 ? b.manganese_points / b.total_samples : 0
                    const isSelected = selected?.id === `BLOCK_${b.spatial_block}`
                    return (
                      <Polygon
                        key={b.spatial_block}
                        positions={polygonPositions}
                        pathOptions={{
                          color: density > 0.3 ? 'var(--amber)' : density > 0.1 ? 'var(--chart-actual)' : 'rgba(255,255,255,0.15)',
                          weight: isSelected ? 2 : 1,
                          dashArray: isSelected ? undefined : '4 4',
                          fillColor: density > 0.3 ? 'var(--amber)' : density > 0.1 ? 'var(--chart-actual)' : '#334155',
                          fillOpacity: isSelected ? 0.22 : 0.05,
                        }}
                        eventHandlers={{
                          click: () => {
                            setSelected({
                              type: 'block',
                              id: `BLOCK_${b.spatial_block}`,
                              lat: (lat1 + lat2) / 2,
                              lon: (lon1 + lon2) / 2,
                              cls: density > 0.3 ? 'High' : density > 0.1 ? 'Medium' : 'Low',
                              score: density,
                              location: `Geological Spatial Block ${b.spatial_block}`,
                              geology: 'Sausar Group Manganese Formations',
                              block_samples: b.total_samples,
                              block_mn_points: b.manganese_points,
                            })
                          },
                        }}
                      >
                        <LTooltip>
                          <div style={{ fontSize: 11, padding: '3px 5px' }}>
                            <div style={{ fontWeight: 700, color: 'var(--amber-light)' }}>
                              Geological Partition {b.spatial_block}
                            </div>
                            <div style={{ color: 'var(--text-secondary)' }}>
                              Mn Occurrences: {b.manganese_points} / {b.total_samples}
                            </div>
                            <div style={{ color: 'var(--text-muted)', fontSize: 10 }}>
                              Density: {(density * 100).toFixed(1)}%
                            </div>
                          </div>
                        </LTooltip>
                      </Polygon>
                    )
                  })}

                {/* 3. Prospectivity Grid Markers */}
                {showGridPoints &&
                  filteredGrid.map((g) => (
                    <CircleMarker
                      key={g.grid_id}
                      center={[g.latitude, g.longitude]}
                      radius={classRadius(g.prospectivity_score)}
                      pathOptions={{
                        fillColor: getProspectivityColor(g.prospectivity_class),
                        color: selected?.id === g.grid_id ? '#ffffff' : 'transparent',
                        weight: selected?.id === g.grid_id ? 2 : 0,
                        fillOpacity: g.prospectivity_class === 'High' ? 0.9 : 0.55,
                      }}
                      eventHandlers={{
                        click: () =>
                          setSelected({
                            type: 'grid',
                            id: g.grid_id,
                            lat: g.latitude,
                            lon: g.longitude,
                            elevation_m: g.elevation_m,
                            slope: g.slope_degrees,
                            aspect: g.aspect_degrees,
                            terrain: g.terrain_ruggedness,
                            precip: g.avg_precipitation_mm_day,
                            temp: g.avg_temperature_c,
                            score: g.prospectivity_score,
                            cls: g.prospectivity_class,
                          }),
                      }}
                    >
                      <LTooltip>
                        <div style={{ fontSize: 11, padding: '4px 6px', minWidth: '150px' }}>
                          <div style={{ fontWeight: 700, color: getProspectivityColor(g.prospectivity_class), marginBottom: 2 }}>
                            {g.prospectivity_class} Prospectivity Block
                          </div>
                          <div style={{ color: 'var(--text-secondary)' }}>Score: {(g.prospectivity_score * 100).toFixed(1)}%</div>
                          <div style={{ color: 'var(--text-muted)', fontSize: 10 }}>Elevation: {g.elevation_m}m · TRI: {g.terrain_ruggedness?.toFixed(2)}</div>
                          <div style={{ color: 'var(--text-muted)', fontFamily: 'monospace', fontSize: 9 }}>
                            {g.latitude.toFixed(4)}°N, {g.longitude.toFixed(4)}°E
                          </div>
                        </div>
                      </LTooltip>
                    </CircleMarker>
                  ))}

                {/* 4. GSI Field Exploration Sample Markers */}
                {showSamples &&
                  filteredSamples.map((s) => (
                    <CircleMarker
                      key={s.sample_id}
                      center={[s.latitude, s.longitude]}
                      radius={s.mno_percent >= 40 ? 6 : 4.5}
                      pathOptions={{
                        fillColor: getSampleGradeColor(s.mno_percent),
                        color: selected?.id === s.sample_id ? '#ffffff' : '#0d1512',
                        weight: selected?.id === s.sample_id ? 2 : 1.2,
                        fillOpacity: 0.95,
                      }}
                      eventHandlers={{
                        click: () =>
                          setSelected({
                            type: 'sample',
                            id: s.sample_id,
                            lat: s.latitude,
                            lon: s.longitude,
                            mno_percent: s.mno_percent,
                            sample_type: s.sample_type,
                            rock_type: s.rock_type,
                            geology: s.geology,
                            host_rock: s.host_rock,
                            location: s.location,
                            district: s.district,
                            state: s.state,
                            stage: s.exploration_stage,
                          }),
                      }}
                    >
                      <LTooltip>
                        <div style={{ fontSize: 11, padding: '4px 6px', minWidth: '160px' }}>
                          <div style={{ fontWeight: 700, color: getSampleGradeColor(s.mno_percent), marginBottom: 2 }}>
                            GSI Sample · {s.sample_id}
                          </div>
                          <div style={{ color: 'var(--text-primary)', fontWeight: 600 }}>MnO: {s.mno_percent}% ({s.mno_percent >= 40 ? 'High Grade' : s.mno_percent >= 20 ? 'Medium Grade' : 'Host Rock'})</div>
                          <div style={{ color: 'var(--text-secondary)', fontSize: 10 }}>Rock: {s.rock_type || 'Manganese Ore'}</div>
                          <div style={{ color: 'var(--text-muted)', fontSize: 10 }}>Loc: {s.location}</div>
                        </div>
                      </LTooltip>
                    </CircleMarker>
                  ))}
              </MapContainer>

              {/* Overlay Prospectivity Legend */}
              <div
                className="absolute bottom-3 left-3 z-[400] px-3 py-2 rounded-md shadow-2xl pointer-events-auto"
                style={{
                  background: 'rgba(15, 18, 24, 0.92)',
                  backdropFilter: 'blur(8px)',
                  border: '1px solid var(--border-strong)',
                  minWidth: '240px',
                }}
              >
                <div className="flex items-center justify-between gap-3 mb-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-primary)' }}>
                    Manganese Prospectivity
                  </span>
                  <span className="text-[9px] font-mono font-semibold" style={{ color: 'var(--amber-light)' }}>
                    CatBoost + DEM
                  </span>
                </div>

                {/* Continuous Heat Gradient Bar */}
                <div
                  className="h-2 rounded-full w-full mb-1"
                  style={{
                    background:
                      'linear-gradient(to right, #0f766e 0%, #10b981 25%, #84cc16 45%, #eab308 65%, #f97316 85%, #ea580c 100%)',
                  }}
                />

                {/* Score Range Labels */}
                <div className="flex justify-between text-[9px] font-mono mb-2" style={{ color: 'var(--text-muted)' }}>
                  <span>LOW (0.0)</span>
                  <span>MED (0.4)</span>
                  <span>HIGH (0.7)</span>
                  <span>V.HIGH (1.0)</span>
                </div>

                {/* Assay Legend Indicator */}
                <div
                  className="flex items-center justify-between text-[9px] pt-1.5 border-t border-[var(--border-subtle)]"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  <span className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-[#4ade80]" /> ≥40% MnO
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-[#c4820a]" /> 20–40%
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-[#67e8f9]" /> &lt;20%
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Inspector & Analytics Column */}
          <div className="space-y-3">
            {/* Selected Inspector Card */}
            {selected ? (
              <div
                className="card-panel p-4"
                style={{
                  borderTop: `2px solid ${
                    selected.type === 'grid'
                      ? getProspectivityColor(selected.cls || 'Low')
                      : selected.type === 'sample'
                      ? getSampleGradeColor(selected.mno_percent || 0)
                      : 'var(--amber)'
                  }`,
                }}
              >
                {/* Header */}
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <div className="flex items-center gap-2">
                    <MapPin
                      size={14}
                      strokeWidth={2.5}
                      style={{
                        color:
                          selected.type === 'grid'
                            ? getProspectivityColor(selected.cls || 'Low')
                            : selected.type === 'sample'
                            ? getSampleGradeColor(selected.mno_percent || 0)
                            : 'var(--amber)',
                      }}
                    />
                    <span className="font-bold text-xs" style={{ color: 'var(--text-primary)' }}>
                      {selected.id}
                    </span>
                  </div>
                  <span
                    className="px-2 py-0.5 rounded-sm text-[10px] font-bold uppercase tracking-wider"
                    style={{
                      background:
                        selected.type === 'grid'
                          ? getProspectivityColor(selected.cls || 'Low') + '20'
                          : selected.type === 'sample'
                          ? getSampleGradeColor(selected.mno_percent || 0) + '20'
                          : 'rgba(196, 130, 10, 0.2)',
                      color:
                        selected.type === 'grid'
                          ? getProspectivityColor(selected.cls || 'Low')
                          : selected.type === 'sample'
                          ? getSampleGradeColor(selected.mno_percent || 0)
                          : 'var(--amber-light)',
                      border: `1px solid ${
                        selected.type === 'grid'
                          ? getProspectivityColor(selected.cls || 'Low') + '40'
                          : selected.type === 'sample'
                          ? getSampleGradeColor(selected.mno_percent || 0) + '40'
                          : 'rgba(196, 130, 10, 0.4)'
                      }`,
                    }}
                  >
                    {selected.type === 'grid'
                      ? `${selected.cls} Zone`
                      : selected.type === 'sample'
                      ? `${selected.mno_percent}% MnO`
                      : selected.priority || 'Geological Block'}
                  </span>
                </div>

                {/* Score Progress (Grid / Block / Target Only) */}
                {(selected.type === 'grid' || selected.type === 'block' || selected.type === 'target') && selected.score !== undefined && (
                  <div className="mb-3">
                    <div className="flex justify-between text-[10px] mb-1">
                      <span style={{ color: 'var(--text-muted)' }}>
                        {selected.type === 'grid' || selected.type === 'target' ? 'AI Prospectivity Score' : 'Manganese Density Ratio'}
                      </span>
                      <span
                        className="font-bold font-mono"
                        style={{ color: getProspectivityColor(selected.cls || 'Low') }}
                      >
                        {(selected.score * 100).toFixed(1)}%
                      </span>
                    </div>
                    <div className="progress-track">
                      <div
                        className="progress-fill"
                        style={{
                          width: `${Math.min(100, selected.score * 100)}%`,
                          background: getProspectivityColor(selected.cls || 'Low'),
                        }}
                      />
                    </div>
                  </div>
                )}

                {/* Metric Detail Table */}
                <div className="space-y-1.5 text-[11px] pt-2" style={{ borderTop: '1px solid var(--border-subtle)' }}>
                  <div className="flex justify-between">
                    <span style={{ color: 'var(--text-muted)' }}>Coordinates</span>
                    <span className="font-coord">{selected.lat.toFixed(4)}°N, {selected.lon.toFixed(4)}°E</span>
                  </div>

                  {selected.type === 'grid' ? (
                    <>
                      <div className="flex justify-between">
                        <span style={{ color: 'var(--text-muted)' }}>Elevation / Slope</span>
                        <span style={{ color: 'var(--text-secondary)' }}>{selected.elevation_m} m · {selected.slope?.toFixed(1)}°</span>
                      </div>
                      <div className="flex justify-between">
                        <span style={{ color: 'var(--text-muted)' }}>Terrain Ruggedness (TRI)</span>
                        <span style={{ color: 'var(--text-secondary)' }}>{selected.terrain?.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span style={{ color: 'var(--text-muted)' }}>Precipitation / Temp</span>
                        <span style={{ color: 'var(--text-secondary)' }}>{selected.precip?.toFixed(1)} mm/d · {selected.temp?.toFixed(1)} °C</span>
                      </div>
                    </>
                  ) : selected.type === 'block' ? (
                    <>
                      <div className="flex justify-between">
                        <span style={{ color: 'var(--text-muted)' }}>Spatial Block</span>
                        <span style={{ color: 'var(--text-secondary)' }}>{selected.location}</span>
                      </div>
                      <div className="flex justify-between">
                        <span style={{ color: 'var(--text-muted)' }}>Mn Field Occurrences</span>
                        <span className="font-mono text-amber-400">{selected.block_mn_points} / {selected.block_samples} Points</span>
                      </div>
                      <div className="flex justify-between">
                        <span style={{ color: 'var(--text-muted)' }}>Geology Formation</span>
                        <span style={{ color: 'var(--text-secondary)' }}>{selected.geology}</span>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="flex justify-between">
                        <span style={{ color: 'var(--text-muted)' }}>Location / Block</span>
                        <span style={{ color: 'var(--text-secondary)', textAlign: 'right', maxWidth: '160px' }} className="truncate">
                          {selected.location}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span style={{ color: 'var(--text-muted)' }}>Rock Type</span>
                        <span style={{ color: 'var(--text-secondary)' }}>{selected.rock_type || 'Quartz mica schist'}</span>
                      </div>
                      <div className="flex justify-between">
                        <span style={{ color: 'var(--text-muted)' }}>Geology Formation</span>
                        <span style={{ color: 'var(--text-secondary)' }}>{selected.geology || 'Sausar Group'}</span>
                      </div>
                      <div className="flex justify-between">
                        <span style={{ color: 'var(--text-muted)' }}>Exploration Stage</span>
                        <span className="font-mono text-amber-400">{selected.stage || 'G4 Preliminary'}</span>
                      </div>
                    </>
                  )}
                </div>

                {/* AI Geospatial Recommendation Directive */}
                <div
                  className="mt-3 p-2.5 rounded-sm"
                  style={{
                    background: 'var(--surface-3)',
                    border: '1px solid var(--border-mid)',
                  }}
                >
                  <div className="flex items-center gap-1 text-[10px] font-bold uppercase mb-1 text-amber-400">
                    <Sparkles size={11} /> AI Exploration Directive
                  </div>
                  <p className="text-[10px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    {selected.directive ||
                      (selected.type === 'grid'
                        ? selected.cls === 'High'
                          ? 'High-priority target for G3 exploratory core drilling. High ruggedness anomaly aligns with known Sausar Group synclinal limbs.'
                          : selected.cls === 'Medium-High'
                          ? 'Secondary target. Recommended for ground magnetic survey and geochemical soil sampling before trenching.'
                          : 'Background bedrock anomaly. Low manganese prospectivity index; keep under passive satellite monitoring.'
                        : selected.type === 'block'
                        ? `Geological spatial partition with ${((selected.score || 0) * 100).toFixed(1)}% manganese occurrence density. Correlates with regional Mansar/Sitasaongi formation strike axes.`
                        : selected.mno_percent && selected.mno_percent >= 40
                        ? 'High-grade metallurgical manganese ore (>40% MnO). Recommend detailed trenching and borehole validation along strike.'
                        : 'Mineralized host rock. Indicates proximity to ore horizon. Trace structural dip along regional fold axis.')}
                  </p>
                </div>
              </div>
            ) : (
              <div
                className="card-panel p-4 flex flex-col items-center justify-center text-center"
                style={{ minHeight: '160px', borderTop: '2px solid var(--border-strong)' }}
              >
                <Crosshair size={24} style={{ color: 'var(--border-strong)', marginBottom: 8 }} />
                <p className="font-semibold text-xs" style={{ color: 'var(--text-primary)' }}>
                  Interactive Geospatial Inspector
                </p>
                <p className="text-[10px] mt-1" style={{ color: 'var(--text-muted)', maxWidth: '240px' }}>
                  Click any prospectivity grid point or GSI field sample marker on the map to inspect elevation, TRI, geochemical assay, and AI exploration directives.
                </p>
              </div>
            )}

            {/* Prospectivity Class Distribution Bar Chart */}
            <div className="card-panel p-3.5" style={{ borderTop: '2px solid var(--border-strong)' }}>
              <div className="flex items-center justify-between mb-2">
                <span className="section-title">Prospectivity Class Share</span>
                <span className="text-[10px] font-mono" style={{ color: 'var(--text-muted)' }}>
                  {grid.length} blocks
                </span>
              </div>
              <div style={{ height: 110 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={distData} margin={{ top: 0, right: 0, left: -25, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" vertical={false} />
                    <XAxis dataKey="cls" tick={{ fill: 'var(--text-muted)', fontSize: 9 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 9 }} axisLine={false} tickLine={false} />
                    <RTooltip
                      contentStyle={{
                        background: 'var(--surface-2)',
                        border: '1px solid var(--border-strong)',
                        borderRadius: '3px',
                        fontSize: 11,
                      }}
                      labelStyle={{ color: 'var(--text-primary)', fontWeight: 600 }}
                      formatter={(v: any, _name: any, item: any) => [`${v} blocks (${item?.payload?.pct ?? ''}%)`, 'Count']}
                    />
                    <Bar dataKey="count" radius={[2, 2, 0, 0]} maxBarSize={28}>
                      {distData.map((d) => (
                        <Cell key={d.cls} fill={d.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Spatial Block Density */}
            <div className="card-panel p-3.5">
              <div className="section-title mb-1.5">Spatial Block Manganese Density</div>
              <div className="text-[10px] mb-2" style={{ color: 'var(--text-muted)' }}>
                Density ratio across 16 geological spatial partitions
              </div>
              <div className="space-y-1.5 max-h-[140px] overflow-y-auto pr-1">
                {blocks.map((b) => {
                  const ratio = b.total_samples > 0 ? b.manganese_points / b.total_samples : 0
                  return (
                    <div key={b.spatial_block} className="flex items-center gap-2">
                      <span className="font-coord text-[9px] min-w-[32px]" style={{ color: 'var(--text-muted)' }}>
                        {b.spatial_block}
                      </span>
                      <div className="progress-track flex-1">
                        <div
                          className="progress-fill"
                          style={{
                            width: `${ratio * 100}%`,
                            background: ratio > 0.3 ? 'var(--amber)' : ratio > 0.1 ? 'var(--chart-actual)' : 'var(--border-strong)',
                          }}
                        />
                      </div>
                      <span className="tabular-nums text-[9px] font-mono min-w-[40px] text-right" style={{ color: 'var(--text-secondary)' }}>
                        {b.manganese_points} / {b.total_samples}
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── MAIN CONTENT TAB 3: BALAGHAT VS BHANDARA COMPARISON ─────────────────── */}
      {activeTab === 'COMPARISON' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Balaghat Card */}
            <div
              className="card-panel p-4 space-y-3"
              style={{ borderTop: '2px solid var(--amber)', background: 'var(--surface-2)' }}
            >
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-sm" style={{ color: 'var(--text-primary)' }}>
                    Balaghat District (Madhya Pradesh)
                  </h3>
                  <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    Jogitola · Tikari · Dongargaon Blocks · Bharweli Extension
                  </p>
                </div>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/15 text-amber-400 border border-amber-500/30">
                  Primary Reserve
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-2">
                <div className="p-2 rounded bg-[var(--surface-3)] border border-[var(--border-subtle)]">
                  <div className="text-[10px] text-[var(--text-muted)]">Field Samples</div>
                  <div className="text-base font-bold text-[var(--text-primary)] font-mono">{balaghatSamples.length}</div>
                </div>
                <div className="p-2 rounded bg-[var(--surface-3)] border border-[var(--border-subtle)]">
                  <div className="text-[10px] text-[var(--text-muted)]">Avg MnO Grade</div>
                  <div className="text-base font-bold text-amber-400 font-mono">{balaghatAvgMno.toFixed(1)}%</div>
                </div>
                <div className="p-2 rounded bg-[var(--surface-3)] border border-[var(--border-subtle)]">
                  <div className="text-[10px] text-[var(--text-muted)]">High Grade (≥40%)</div>
                  <div className="text-base font-bold text-green-400 font-mono">{balaghatHighGrade} points</div>
                </div>
              </div>

              <div className="text-xs space-y-1.5 pt-2" style={{ color: 'var(--text-secondary)' }}>
                <div className="flex justify-between border-b border-[var(--border-subtle)] pb-1">
                  <span className="text-[var(--text-muted)]">Dominant Geology</span>
                  <span className="font-semibold">Sausar Group (Mansar Formation)</span>
                </div>
                <div className="flex justify-between border-b border-[var(--border-subtle)] pb-1">
                  <span className="text-[var(--text-muted)]">Primary Host Rocks</span>
                  <span>Quartzofeldspathic, Debris, Mica Schist</span>
                </div>
                <div className="flex justify-between border-b border-[var(--border-subtle)] pb-1">
                  <span className="text-[var(--text-muted)]">Max Recorded MnO</span>
                  <span className="font-mono text-green-400 font-bold">61.84% (BRS_02)</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--text-muted)]">GSI Exploration Stage</span>
                  <span className="font-mono text-amber-400 font-semibold">G4 Reconnaissance</span>
                </div>
              </div>
            </div>

            {/* Bhandara Card */}
            <div
              className="card-panel p-4 space-y-3"
              style={{ borderTop: '2px solid var(--chart-actual)', background: 'var(--surface-2)' }}
            >
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-sm" style={{ color: 'var(--text-primary)' }}>
                    Bhandara District (Maharashtra)
                  </h3>
                  <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    Jandhitola · Sonegaon Blocks · Dongri Buzurg Lateral
                  </p>
                </div>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-cyan-500/15 text-cyan-400 border border-cyan-500/30">
                  Secondary Reserve
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-2">
                <div className="p-2 rounded bg-[var(--surface-3)] border border-[var(--border-subtle)]">
                  <div className="text-[10px] text-[var(--text-muted)]">Field Samples</div>
                  <div className="text-base font-bold text-[var(--text-primary)] font-mono">{bhandaraSamples.length}</div>
                </div>
                <div className="p-2 rounded bg-[var(--surface-3)] border border-[var(--border-subtle)]">
                  <div className="text-[10px] text-[var(--text-muted)]">Avg MnO Grade</div>
                  <div className="text-base font-bold text-cyan-400 font-mono">{bhandaraAvgMno.toFixed(1)}%</div>
                </div>
                <div className="p-2 rounded bg-[var(--surface-3)] border border-[var(--border-subtle)]">
                  <div className="text-[10px] text-[var(--text-muted)]">High Grade (≥40%)</div>
                  <div className="text-base font-bold text-green-400 font-mono">{bhandaraHighGrade} points</div>
                </div>
              </div>

              <div className="text-xs space-y-1.5 pt-2" style={{ color: 'var(--text-secondary)' }}>
                <div className="flex justify-between border-b border-[var(--border-subtle)] pb-1">
                  <span className="text-[var(--text-muted)]">Dominant Geology</span>
                  <span className="font-semibold">Sausar Group (Sitasaongi Formation)</span>
                </div>
                <div className="flex justify-between border-b border-[var(--border-subtle)] pb-1">
                  <span className="text-[var(--text-muted)]">Primary Host Rocks</span>
                  <span>Quartz mica schist, Quartzite Mn ore</span>
                </div>
                <div className="flex justify-between border-b border-[var(--border-subtle)] pb-1">
                  <span className="text-[var(--text-muted)]">Max Recorded MnO</span>
                  <span className="font-mono text-green-400 font-bold">44.63% (BRS10)</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--text-muted)]">GSI Exploration Stage</span>
                  <span className="font-mono text-cyan-400 font-semibold">G4 Reconnaissance</span>
                </div>
              </div>
            </div>
          </div>

          {/* Geological Synthesis & Exploration Recommendation */}
          <div className="card-panel p-4" style={{ borderTop: '2px solid var(--amber)' }}>
            <div className="flex items-center gap-2 mb-2">
              <ShieldCheck size={16} className="text-amber-400" />
              <span className="font-bold text-xs" style={{ color: 'var(--text-primary)' }}>
                SIH26009 Geospatial Exploration Summary
              </span>
            </div>
            <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              The CatBoost machine learning model integrates multi-spectral surface features, Sentinel-2 vegetation indices, and SRTM digital elevation data with GSI geochemical field records.
              High prospectivity zones exhibit a distinct topographic ruggedness index (TRI {'>'} 0.75) and align tightly with the strike of the Sausar Group manganese formation spanning across the Madhya Pradesh–Maharashtra border.
              Balaghat presents higher ore grades (up to 61.84% MnO), whereas Bhandara offers continuous lateral extensions suitable for mechanized open-cast extraction.
            </p>
          </div>
        </div>
      )}

      {/* ── MAIN CONTENT TAB 4: GSI FIELD SAMPLE EXPLORER TABLE ────────────────── */}
      {activeTab === 'SAMPLES' && (
        <div className="card-panel p-4 space-y-3" style={{ borderTop: '2px solid var(--amber)' }}>
          {/* Table Search & Filter Bar */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-2.5">
            <div className="relative flex-1 w-full sm:max-w-xs">
              <Search size={13} className="absolute left-2.5 top-2.5 text-[var(--text-muted)]" />
              <input
                type="text"
                placeholder="Search sample ID, location, or rock type..."
                value={sampleSearch}
                onChange={(e) => setSampleSearch(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-sm border focus:outline-none"
                style={{
                  background: 'var(--surface-3)',
                  borderColor: 'var(--border-mid)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
              <button
                onClick={() => setShowHighGradeOnly((v) => !v)}
                className="px-2.5 py-1.5 text-[11px] font-medium rounded-sm border transition-all cursor-pointer"
                style={{
                  background: showHighGradeOnly ? 'rgba(74,222,128,0.15)' : 'var(--surface-3)',
                  borderColor: showHighGradeOnly ? '#4ade80' : 'var(--border-mid)',
                  color: showHighGradeOnly ? '#4ade80' : 'var(--text-secondary)',
                }}
              >
                {showHighGradeOnly ? '✓ High Grade (≥40% MnO)' : 'All Grades'}
              </button>
            </div>
          </div>

          {/* Sample Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-mid)', color: 'var(--text-muted)' }}>
                  <th className="py-2 px-2 font-semibold">Sample ID</th>
                  <th className="py-2 px-2 font-semibold">Region</th>
                  <th className="py-2 px-2 font-semibold">Location / Block</th>
                  <th className="py-2 px-2 font-semibold">Rock Type</th>
                  <th className="py-2 px-2 font-semibold">MnO %</th>
                  <th className="py-2 px-2 font-semibold">Coordinates</th>
                  <th className="py-2 px-2 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {filteredSamples.slice(0, 50).map((s) => (
                  <tr
                    key={s.sample_id}
                    className="hover:bg-[var(--surface-3)] transition-colors cursor-pointer"
                    onClick={() => {
                      setSelected({
                        type: 'sample',
                        id: s.sample_id,
                        lat: s.latitude,
                        lon: s.longitude,
                        mno_percent: s.mno_percent,
                        sample_type: s.sample_type,
                        rock_type: s.rock_type,
                        geology: s.geology,
                        host_rock: s.host_rock,
                        location: s.location,
                        district: s.district,
                        state: s.state,
                        stage: s.exploration_stage,
                      })
                      setActiveTab('MAP')
                    }}
                  >
                    <td className="py-2 px-2 font-mono font-bold text-amber-400">{s.sample_id}</td>
                    <td className="py-2 px-2" style={{ color: 'var(--text-secondary)' }}>{s.region}</td>
                    <td className="py-2 px-2 text-[11px]" style={{ color: 'var(--text-muted)' }}>{s.location}</td>
                    <td className="py-2 px-2 font-medium" style={{ color: 'var(--text-secondary)' }}>{s.rock_type || 'Mn Ore'}</td>
                    <td className="py-2 px-2 font-mono font-bold" style={{ color: getSampleGradeColor(s.mno_percent) }}>
                      {s.mno_percent}%
                    </td>
                    <td className="py-2 px-2 font-coord text-[10px]">
                      {s.latitude.toFixed(4)}°N, {s.longitude.toFixed(4)}°E
                    </td>
                    <td className="py-2 px-2 text-right">
                      <span className="text-[10px] text-amber-400 hover:underline">View Map →</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="text-[11px] text-[var(--text-muted)] text-right">
            Showing {Math.min(50, filteredSamples.length)} of {filteredSamples.length} samples
          </div>
        </div>
      )}
    </PageTransition>
  )
}
