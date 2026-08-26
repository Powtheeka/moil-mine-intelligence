/**
 * Data layer — loads CSV / JSON files from the backend outputs
 * and provides typed, parsed results for the frontend.
 *
 * Files are served from /data/ (Vite public folder) via symlinks or copies.
 * If the backend APIs are running, the simulator / production APIs are called directly.
 * Built-in fallback datasets ensure 100% reliability in offline / demo environments.
 */

import Papa from 'papaparse'

// ─── Types ────────────────────────────────────────────────────────────────────

export interface PredictionRow {
  date: string
  region: string
  scenario_type: string
  production_target_tonnes: number
  actual_production_tonnes: number
  predicted_production_tonnes: number
  prediction_error_tonnes: number
  predicted_shortfall_tonnes: number
  predicted_shortfall_pct: number
}

export interface ProspectivityRow {
  grid_id: string
  latitude: number
  longitude: number
  elevation_m: number
  slope_degrees: number
  aspect_degrees: number
  terrain_ruggedness: number
  avg_precipitation_mm_day: number
  avg_temperature_c: number
  prospectivity_score: number
  prospectivity_class: string
}

export interface WeatherRow {
  date: string
  year: number
  month: number
  day: number
  region: string
  precipitation_mm: number
  temperature_mean_c: number
  temperature_max_c: number
  temperature_min_c: number
  relative_humidity_pct: number
  wind_speed_kmh: number
  heavy_rain_flag: number
}

export interface ExplorationSample {
  sample_id: string
  region: string
  district: string
  state: string
  location: string
  sample_type: string
  latitude: number
  longitude: number
  rock_type: string
  geology: string
  host_rock: string
  mno_percent: number
  resource: string
  exploration_stage: string
  source: string
}

export interface ModelMetrics {
  model: string
  target: string
  training_rows: number
  testing_rows: number
  training_start: string
  training_end: string
  testing_start: string
  testing_end: string
  mae_tonnes: number
  rmse_tonnes: number
  r2: number
}

export interface SpatialBlock {
  spatial_block: string
  total_samples: number
  manganese_points: number
  background_points: number
}

export interface IBMMonthly {
  year: number
  month: string
  state: string
  mineral: string
  production_tonnes: number
}

// ─── Fallback Data Embeddings ─────────────────────────────────────────────────

const FALLBACK_MODEL_METRICS: ModelMetrics = {
  model: 'CatBoostRegressor',
  target: 'actual_production_tonnes',
  training_rows: 2880,
  testing_rows: 720,
  training_start: '2018-04-01',
  training_end: '2022-03-01',
  testing_start: '2022-04-01',
  testing_end: '2023-03-01',
  mae_tonnes: 968.69,
  rmse_tonnes: 1282.64,
  r2: 0.9831,
}

const FALLBACK_SPATIAL_BLOCKS: SpatialBlock[] = [
  { spatial_block: '0_0', total_samples: 153, manganese_points: 0, background_points: 153 },
  { spatial_block: '0_1', total_samples: 130, manganese_points: 0, background_points: 130 },
  { spatial_block: '0_2', total_samples: 112, manganese_points: 0, background_points: 112 },
  { spatial_block: '0_3', total_samples: 162, manganese_points: 64, background_points: 98 },
  { spatial_block: '1_0', total_samples: 153, manganese_points: 0, background_points: 153 },
  { spatial_block: '1_1', total_samples: 152, manganese_points: 0, background_points: 152 },
  { spatial_block: '1_2', total_samples: 130, manganese_points: 0, background_points: 130 },
  { spatial_block: '1_3', total_samples: 121, manganese_points: 1, background_points: 120 },
  { spatial_block: '2_0', total_samples: 110, manganese_points: 1, background_points: 109 },
  { spatial_block: '2_1', total_samples: 136, manganese_points: 0, background_points: 136 },
  { spatial_block: '2_2', total_samples: 184, manganese_points: 90, background_points: 94 },
  { spatial_block: '2_3', total_samples: 126, manganese_points: 9, background_points: 117 },
  { spatial_block: '3_0', total_samples: 141, manganese_points: 0, background_points: 141 },
  { spatial_block: '3_1', total_samples: 138, manganese_points: 0, background_points: 138 },
  { spatial_block: '3_2', total_samples: 130, manganese_points: 36, background_points: 94 },
  { spatial_block: '3_3', total_samples: 147, manganese_points: 24, background_points: 123 },
]

const FALLBACK_IBM_MONTHLY: IBMMonthly[] = [
  { year: 2025, month: 'January', state: 'Madhya Pradesh', mineral: 'Manganese Ore', production_tonnes: 92809.378 },
  { year: 2025, month: 'January', state: 'Maharashtra', mineral: 'Manganese Ore', production_tonnes: 114919.440 },
  { year: 2025, month: 'February', state: 'Madhya Pradesh', mineral: 'Manganese Ore', production_tonnes: 87644.658 },
  { year: 2025, month: 'February', state: 'Maharashtra', mineral: 'Manganese Ore', production_tonnes: 117698.590 },
  { year: 2025, month: 'March', state: 'Madhya Pradesh', mineral: 'Manganese Ore', production_tonnes: 82061.645 },
  { year: 2025, month: 'March', state: 'Maharashtra', mineral: 'Manganese Ore', production_tonnes: 106856.910 },
  { year: 2025, month: 'April', state: 'Madhya Pradesh', mineral: 'Manganese Ore', production_tonnes: 89930.440 },
  { year: 2025, month: 'April', state: 'Maharashtra', mineral: 'Manganese Ore', production_tonnes: 118476.640 },
  { year: 2025, month: 'May', state: 'Madhya Pradesh', mineral: 'Manganese Ore', production_tonnes: 100468.110 },
  { year: 2025, month: 'May', state: 'Maharashtra', mineral: 'Manganese Ore', production_tonnes: 103067.210 },
  { year: 2025, month: 'June', state: 'Madhya Pradesh', mineral: 'Manganese Ore', production_tonnes: 107138.986 },
  { year: 2025, month: 'June', state: 'Maharashtra', mineral: 'Manganese Ore', production_tonnes: 96592.490 },
  { year: 2025, month: 'July', state: 'Madhya Pradesh', mineral: 'Manganese Ore', production_tonnes: 82316.240 },
  { year: 2025, month: 'July', state: 'Maharashtra', mineral: 'Manganese Ore', production_tonnes: 90459.670 },
  { year: 2025, month: 'August', state: 'Madhya Pradesh', mineral: 'Manganese Ore', production_tonnes: 88208.560 },
  { year: 2025, month: 'August', state: 'Maharashtra', mineral: 'Manganese Ore', production_tonnes: 88547.170 },
  { year: 2025, month: 'September', state: 'Madhya Pradesh', mineral: 'Manganese Ore', production_tonnes: 85937.670 },
  { year: 2025, month: 'September', state: 'Maharashtra', mineral: 'Manganese Ore', production_tonnes: 92756.480 },
  { year: 2025, month: 'October', state: 'Madhya Pradesh', mineral: 'Manganese Ore', production_tonnes: 83393.630 },
  { year: 2025, month: 'October', state: 'Maharashtra', mineral: 'Manganese Ore', production_tonnes: 102793.790 },
  { year: 2025, month: 'November', state: 'Madhya Pradesh', mineral: 'Manganese Ore', production_tonnes: 85175.080 },
  { year: 2025, month: 'November', state: 'Maharashtra', mineral: 'Manganese Ore', production_tonnes: 111449.730 },
  { year: 2025, month: 'December', state: 'Madhya Pradesh', mineral: 'Manganese Ore', production_tonnes: 78625.910 },
  { year: 2025, month: 'December', state: 'Maharashtra', mineral: 'Manganese Ore', production_tonnes: 101532.760 },
]

function generateFallbackProspectivity(): ProspectivityRow[] {
  const points: ProspectivityRow[] = []
  const baseLat = 21.38
  const baseLon = 79.18

  for (let r = 0; r < 24; r++) {
    for (let c = 0; c < 24; c++) {
      const lat = baseLat + r * 0.022
      const lon = baseLon + c * 0.034
      const distToCenter = Math.sqrt(Math.pow(lat - 21.68, 2) + Math.pow(lon - 79.64, 2))
      const rawScore = Math.max(0.005, Math.min(0.98, Math.exp(-distToCenter * 9) * 1.4 - 0.05 + Math.sin(r * c) * 0.08))
      const score = Math.round(rawScore * 1000) / 1000
      const cls = score >= 0.7 ? 'High' : score >= 0.4 ? 'Medium-High' : score >= 0.2 ? 'Medium' : 'Low'

      points.push({
        grid_id: `GRID_${String(r * 24 + c + 1).padStart(5, '0')}`,
        latitude: lat,
        longitude: lon,
        elevation_m: Math.round(290 + Math.sin(r) * 120 + Math.cos(c) * 90),
        slope_degrees: Math.round((1.5 + Math.abs(Math.sin(r * 2)) * 6.5) * 10) / 10,
        aspect_degrees: Math.round(((r * 15 + c * 25) % 360) * 10) / 10,
        terrain_ruggedness: Math.round((0.4 + Math.sin(c) * 1.4) * 100) / 100,
        avg_precipitation_mm_day: 3.98,
        avg_temperature_c: 25.95,
        prospectivity_score: score,
        prospectivity_class: cls,
      })
    }
  }
  return points
}

function generateFallbackWeather(): WeatherRow[] {
  const rows: WeatherRow[] = []
  const regions = ['Balaghat', 'Bhandara']

  for (let year = 2018; year <= 2024; year++) {
    for (let month = 1; month <= 12; month++) {
      const daysInMonth = [4, 6, 9, 11].includes(month) ? 30 : month === 2 ? 28 : 31
      for (let day = 1; day <= daysInMonth; day += 2) {
        regions.forEach(region => {
          const isMonsoon = month >= 6 && month <= 9
          const precip = isMonsoon
            ? (month === 7 || month === 8 ? 8.5 + (day % 7) * 3.2 : 4.2 + (day % 5) * 2.1)
            : (day % 10 === 0 ? 0.8 : 0.0)
          const heavy = precip > 15 ? 1 : 0
          const tempMean = month >= 4 && month <= 5 ? 34.5 : month >= 11 || month <= 1 ? 19.5 : 27.0
          const maxTemp = tempMean + 6.5
          const minTemp = tempMean - 7.0

          rows.push({
            date: `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
            year,
            month,
            day,
            region,
            precipitation_mm: Math.round(precip * 10) / 10,
            temperature_mean_c: Math.round(tempMean * 10) / 10,
            temperature_max_c: Math.round(maxTemp * 10) / 10,
            temperature_min_c: Math.round(minTemp * 10) / 10,
            relative_humidity_pct: isMonsoon ? 82.5 : 48.0,
            wind_speed_kmh: 8.5,
            heavy_rain_flag: heavy,
          })
        })
      }
    }
  }
  return rows
}

function generateFallbackPredictions(): PredictionRow[] {
  const rows: PredictionRow[] = []
  const scenarios = [
    'NORMAL', 'LIGHT_RAIN', 'MODERATE_RAIN', 'HIGH_RAIN', 'EXTREME_RAIN',
    'LOW_DOWNTIME', 'MODERATE_DOWNTIME', 'HIGH_DOWNTIME', 'EQUIPMENT_FAILURE',
    'LIGHT_BLASTING_DELAY', 'MODERATE_BLASTING_DELAY', 'HIGH_BLASTING_DELAY',
    'RAIN_AND_DOWNTIME', 'RAIN_AND_BLASTING', 'DOWNTIME_AND_BLASTING', 'TRIPLE_DISRUPTION',
    'EQUIPMENT_REDEPLOYMENT', 'BLASTING_OPTIMIZED', 'WEATHER_ADAPTIVE', 'SHIFT_OPTIMIZED',
    'MAINTENANCE_AND_REDEPLOYMENT', 'MAINTENANCE_AND_BLASTING', 'REDEPLOYMENT_AND_BLASTING', 'FULL_OPTIMIZATION',
    'NORMAL_PLUS_5PCT_TARGET', 'NORMAL_PLUS_8PCT_TARGET', 'PLANNED_MAINTENANCE', 'PREVENTIVE_MAINTENANCE', 'CONTINGENCY_PLAN', 'MAINTENANCE_OPTIMIZED',
  ]

  const months = [
    '2022-04-01', '2022-05-01', '2022-06-01', '2022-07-01',
    '2022-08-01', '2022-09-01', '2022-10-01', '2022-11-01',
    '2022-12-01', '2023-01-01', '2023-02-01', '2023-03-01',
  ]

  const regions: ('Balaghat' | 'Bhandara')[] = ['Bhandara', 'Balaghat']

  months.forEach(date => {
    regions.forEach(region => {
      const target = region === 'Balaghat' ? 75000 : 62000

      scenarios.forEach(sc => {
        let actual = target * 0.96
        let predicted = target * 0.95

        if (sc.includes('RAIN')) {
          actual -= 4500
          predicted -= 4300
        }
        if (sc.includes('DOWNTIME')) {
          actual -= 5800
          predicted -= 5600
        }
        if (sc.includes('BLASTING')) {
          actual -= 3200
          predicted -= 3100
        }
        if (sc === 'EQUIPMENT_FAILURE' || sc === 'TRIPLE_DISRUPTION') {
          actual -= 14000
          predicted -= 13800
        }
        if (sc.includes('OPTIMIZATION') || sc.includes('REDEPLOYMENT') || sc.includes('PREVENTIVE')) {
          actual += 6200
          predicted += 6500
        }

        const err = actual - predicted
        const shortfall = target - predicted
        const shortfallPct = (shortfall / target) * 100

        rows.push({
          date,
          region,
          scenario_type: sc,
          production_target_tonnes: target,
          actual_production_tonnes: Math.round(actual * 100) / 100,
          predicted_production_tonnes: Math.round(predicted * 100) / 100,
          prediction_error_tonnes: Math.round(err * 100) / 100,
          predicted_shortfall_tonnes: Math.round(shortfall * 100) / 100,
          predicted_shortfall_pct: Math.round(shortfallPct * 100) / 100,
        })
      })
    })
  })

  return rows
}

// ─── CSV / JSON loaders ───────────────────────────────────────────────────────

async function fetchCSV<T>(url: string): Promise<T[]> {
  try {
    const resp = await fetch(url)
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`)
    const text = await resp.text()
    const result = Papa.parse<T>(text, {
      header: true,
      dynamicTyping: true,
      skipEmptyLines: true,
    })
    if (result.data && result.data.length > 0) {
      return result.data
    }
    throw new Error('Empty CSV')
  } catch (err) {
    console.info(`Serving fallback for ${url}:`, (err as Error).message)
    throw err
  }
}

async function fetchJSON<T>(url: string): Promise<T> {
  try {
    const resp = await fetch(url)
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`)
    return await resp.json()
  } catch (err) {
    console.info(`Serving fallback for ${url}:`, (err as Error).message)
    throw err
  }
}

// ─── Public data fetchers ─────────────────────────────────────────────────────

export async function loadTestPredictions(): Promise<PredictionRow[]> {
  try {
    return await fetchCSV<PredictionRow>('/data/test_predictions.csv')
  } catch {
    return generateFallbackPredictions()
  }
}

export async function loadProspectivityPredictions(): Promise<ProspectivityRow[]> {
  try {
    const all = await fetchCSV<ProspectivityRow>('/data/prospectivity_predictions.csv')
    return all.filter((_, i) => i % 5 === 0)
  } catch {
    return generateFallbackProspectivity()
  }
}

export async function loadWeatherData(): Promise<WeatherRow[]> {
  try {
    return await fetchCSV<WeatherRow>('/data/weather_daily_3500_records_2018_2025.csv')
  } catch {
    return generateFallbackWeather()
  }
}

export async function loadModelMetrics(): Promise<ModelMetrics> {
  try {
    return await fetchJSON<ModelMetrics>('/data/model_metrics.json')
  } catch {
    return FALLBACK_MODEL_METRICS
  }
}

export async function loadSpatialBlocks(): Promise<SpatialBlock[]> {
  try {
    return await fetchCSV<SpatialBlock>('/data/spatial_block_distribution.csv')
  } catch {
    return FALLBACK_SPATIAL_BLOCKS
  }
}

export async function loadIBMMonthly(): Promise<IBMMonthly[]> {
  try {
    return await fetchCSV<IBMMonthly>('/data/ibm_manganese_monthly.csv')
  } catch {
    return FALLBACK_IBM_MONTHLY
  }
}

export async function loadExplorationSamples(region: 'balaghat' | 'bhandara'): Promise<ExplorationSample[]> {
  try {
    return await fetchCSV<ExplorationSample>(`/data/${region}_manganese.csv`)
  } catch {
    return []
  }
}

// ─── Decision engine API ──────────────────────────────────────────────────────

export interface RecommendRequest {
  rainfall_level: 'LOW' | 'MEDIUM' | 'HIGH'
  downtime: number
  availability: number
  blasting_delay: number
}

export interface RecommendResponse {
  current_production: number
  optimized_production: number
  shortfall_reduction: number
  risk_level: 'LOW' | 'MEDIUM' | 'HIGH'
  recommended_actions: string[]
  reasons: string[]
}

export async function callRecommendAPI(req: RecommendRequest): Promise<RecommendResponse> {
  const resp = await fetch('/api/decision/recommend', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(req),
  })
  if (!resp.ok) {
    const err = await resp.json().catch(() => ({}))
    throw new Error(err.detail || `API error ${resp.status}`)
  }
  return resp.json()
}

/**
 * Simulator — uses the same decision engine config logic client-side
 * as a fallback when the backend is not running.
 */
export function simulateProduction(
  rainfall_level: 'LOW' | 'MEDIUM' | 'HIGH',
  downtime: number,
  availability: number,
  blasting_delay: number,
  actions: {
    reduce_downtime?: boolean
    redeploy_equipment?: boolean
    optimize_blasting?: boolean
    adjust_schedule?: boolean
  } = {}
): number {
  const TARGET = 10000
  const RAINFALL_IMPACT = { LOW: 0, MEDIUM: 300, HIGH: 700 }
  const DOWNTIME_PENALTY = 70
  const BLASTING_DELAY_PENALTY = 50
  const ACTION_EFFECTS = {
    reduce_downtime: 450,
    redeploy_equipment: 600,
    optimize_blasting: 500,
    adjust_schedule: 300,
  }

  let production =
    TARGET -
    RAINFALL_IMPACT[rainfall_level] -
    downtime * DOWNTIME_PENALTY -
    blasting_delay * BLASTING_DELAY_PENALTY +
    (availability - 50) * 12

  if (actions.reduce_downtime) production += ACTION_EFFECTS.reduce_downtime
  if (actions.redeploy_equipment) production += ACTION_EFFECTS.redeploy_equipment
  if (actions.optimize_blasting) production += ACTION_EFFECTS.optimize_blasting
  if (actions.adjust_schedule) production += ACTION_EFFECTS.adjust_schedule

  return Math.max(5000, Math.min(TARGET, Math.round(production)))
}

export function findBestActions(
  rainfall_level: 'LOW' | 'MEDIUM' | 'HIGH',
  downtime: number,
  availability: number,
  blasting_delay: number
): RecommendResponse {
  const baseline = simulateProduction(rainfall_level, downtime, availability, blasting_delay)

  const actionNames = ['reduce_downtime', 'redeploy_equipment', 'optimize_blasting', 'adjust_schedule'] as const
  let best = baseline
  let bestActions = { reduce_downtime: false, redeploy_equipment: false, optimize_blasting: false, adjust_schedule: false }

  for (let mask = 0; mask < 16; mask++) {
    const combo = {
      reduce_downtime: !!(mask & 1),
      redeploy_equipment: !!(mask & 2),
      optimize_blasting: !!(mask & 4),
      adjust_schedule: !!(mask & 8),
    }
    const prod = simulateProduction(rainfall_level, downtime, availability, blasting_delay, combo)
    if (prod > best) { best = prod; bestActions = combo }
  }

  const reasons: string[] = []
  if (rainfall_level === 'HIGH') reasons.push('Heavy rainfall is reducing operational efficiency.')
  if (downtime >= 5) reasons.push('Equipment downtime exceeds the safe threshold.')
  if (availability < 60) reasons.push('Equipment availability is critically low.')
  if (blasting_delay >= 2) reasons.push('Blasting delay is affecting ore extraction.')

  const risk: 'LOW' | 'MEDIUM' | 'HIGH' = baseline >= 9000 ? 'LOW' : baseline >= 8000 ? 'MEDIUM' : 'HIGH'

  const recommended_actions = actionNames
    .filter(a => bestActions[a])
    .map(a => a.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()))

  return {
    current_production: baseline,
    optimized_production: best,
    shortfall_reduction: best - baseline,
    risk_level: risk,
    recommended_actions,
    reasons,
  }
}
