import React, { useEffect, useRef, useState, useCallback } from 'react'
import { SkipForward, Compass, Radio } from 'lucide-react'

interface MiningIntroProps {
  onComplete?: () => void
  forceShow?: boolean
}

interface DustParticle {
  x: number
  y: number
  z: number
  size: number
  alpha: number
  speedZ: number
}

interface ArchRib {
  worldZ: number
  lampIntensity: number
}

interface OreBoulder {
  worldZ: number
  side: 'left' | 'right'
  offsetX: number
  size: number
  color: string
  facets: { dx: number; dy: number }[]
}

/**
 * MiningIntro: Authentic Manganese Ore Subterranean Mine Sequence (~11.5 - 12.0s)
 * 
 * • Real Manganese Ore: Charcoal black, dark grey, earthy brown-black, metallic sheen, fractured rocks (NO neon fantasy crystals).
 * • Realistic Infrastructure: Heavy steel arch sets, dual rail tracks with ballast & sleepers,
 *   overhead ribbed ventilation duct, industrial cable lines, parked ore haulage car, LHD loader silhouette.
 * • Camera Journey:
 *   0.0–2.5s : Black → Slowly reveal authentic manganese mine environment (stationary camera).
 *   2.5–5.5s : Slow forward camera dolly; passes close to rough rock walls, steel arches, and an ore cart loaded with manganese ore.
 *   5.5–7.5s : Increased speed along tracks; passes mining machinery silhouette & exposed mineral veins; dust whips through light cones.
 *   7.5–9.5s : Camera approaches exposed geological manganese rock face; mineral texture catches warm industrial light.
 *   9.5–11s  : GEOLOGY → DATA: Rock striations transform into spatial telemetry grid & coordinate lines.
 *   11–12s   : Seamless optical reveal into the live OreCast-Mn command center dashboard.
 */
export function MiningIntro({ onComplete, forceShow = false }: MiningIntroProps) {
  const [active, setActive] = useState<boolean>(true)
  const [phase, setPhase] = useState<'establish' | 'slow_dolly' | 'rush' | 'ore_face' | 'geology_to_data' | 'reveal' | 'done'>('establish')
  const [dataGridProgress, setDataGridProgress] = useState(0)
  const [fadeProgress, setFadeProgress] = useState(0)
  const [telemetryHeader, setTelemetryHeader] = useState('ORECAST-MN // SUBTERRANEAN INTELLIGENCE')
  const [telemetrySub, setTelemetrySub] = useState('BALAGHAT — BHANDARA CORRIDOR · DEPTH -380 M')
  const [telemetryStatus, setTelemetryStatus] = useState('MANGANESE ORE ZONE // SHAFT INGRESS')

  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const animRef = useRef<number>(0)
  const startTimeRef = useRef<number>(0)
  const dustRef = useRef<DustParticle[]>([])
  const archesRef = useRef<ArchRib[]>([])
  const orePilesRef = useRef<OreBoulder[]>([])

  // Skip & Finish handler
  const handleFinish = useCallback(() => {
    sessionStorage.setItem('orecast_intro_shown', 'true')
    setActive(false)
    setPhase('done')
    if (onComplete) onComplete()
  }, [onComplete])

  useEffect(() => {
    // Check URL override: ?intro=1 always plays
    const urlParams = new URLSearchParams(window.location.search)
    const forceUrl = urlParams.get('intro') === '1'

    // DEVELOPMENT REQUIREMENT: Always play during development/testing unless explicitly completed in runtime
    // When deploying to production with strict session behavior:
    // const hasSeen = sessionStorage.getItem('orecast_intro_shown')
    // if (hasSeen && !forceShow && !forceUrl) { setActive(false); onComplete?.(); return; }

    setActive(true)
    startTimeRef.current = performance.now()

    // Keyboard ESC to skip
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleFinish()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [forceShow, handleFinish, onComplete])

  // Canvas-based photorealistic 3D camera dolly simulation
  useEffect(() => {
    if (!active || phase === 'done') return

    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d', { alpha: false })
    if (!ctx) return

    let width = (canvas.width = window.innerWidth)
    let height = (canvas.height = window.innerHeight)

    const onResize = () => {
      if (!canvas) return
      width = canvas.width = window.innerWidth
      height = canvas.height = window.innerHeight
    }
    window.addEventListener('resize', onResize)

    // Generate floating 3D dust particles in tunnel volume
    const dustCount = 170
    dustRef.current = Array.from({ length: dustCount }, () => ({
      x: (Math.random() - 0.5) * 1800,
      y: (Math.random() - 0.5) * 1000,
      z: Math.random() * 3000 + 100,
      size: Math.random() * 2.4 + 0.8,
      alpha: Math.random() * 0.65 + 0.25,
      speedZ: Math.random() * 0.7 + 0.5,
    }))

    // Generate structural steel arches along the tunnel
    const archCount = 18
    const archSpacing = 200
    archesRef.current = Array.from({ length: archCount }, (_, i) => ({
      worldZ: (i + 1) * archSpacing,
      lampIntensity: 0.8 + Math.random() * 0.25,
    }))

    // Generate realistic manganese ore boulders (pyrolusite / braunite dark fractured chunks)
    const oreColors = ['#151820', '#1c222d', '#25211d', '#111318', '#2d2824', '#1f2633']
    orePilesRef.current = Array.from({ length: 28 }, (_, i) => {
      const facets = Array.from({ length: 6 }, () => ({
        dx: (Math.random() - 0.5) * 1.6,
        dy: (Math.random() - 0.5) * 1.4,
      }))
      return {
        worldZ: (i * 110) + 60,
        side: i % 2 === 0 ? 'left' : 'right',
        offsetX: (i % 2 === 0 ? -1 : 1) * (260 + (i % 4) * 35),
        size: 14 + (i % 5) * 8,
        color: oreColors[i % oreColors.length],
        facets,
      }
    })

    let cameraZ = 0
    const focalLength = 520
    const tunnelLength = archCount * archSpacing

    // Main 60fps render loop
    const render = (now: number) => {
      if (!startTimeRef.current) startTimeRef.current = now
      const elapsed = now - startTimeRef.current

      // Vanishing point (center of the subterranean horizon)
      const vpX = width * 0.5
      const vpY = height * 0.46

      // Timeline phases & Camera Dolly kinematics (Total ~11.5 - 12.0s):
      // 0.0s - 2.5s : Environment establishment (slow reveal, almost static camera)
      // 2.5s - 5.5s : Slow physical forward camera movement; pass rock walls & ore cart
      // 5.5s - 7.5s : Accelerating tunnel flight; machinery silhouette & exposed ore veins
      // 7.5s - 9.5s : Camera moves extremely close to exposed manganese rock face
      // 9.5s - 11.0s: GEOLOGY -> DATA: Mineral texture transforms into spatial data grid
      // 11.0s - 12.0s: Smooth fade into live dashboard

      let speed = 0.35
      let revealFade = 1.0
      let gridMorph = 0

      if (elapsed < 2500) {
        setPhase('establish')
        revealFade = Math.min(1, elapsed / 1800)
        speed = 0.32
        setTelemetryHeader('ORECAST-MN // SUBTERRANEAN INTELLIGENCE')
        setTelemetrySub('BALAGHAT — BHANDARA CORRIDOR · DEPTH -380 M')
        setTelemetryStatus('MANGANESE ORE ZONE // SHAFT INGRESS')
      } else if (elapsed >= 2500 && elapsed < 5500) {
        setPhase('slow_dolly')
        const t = (elapsed - 2500) / 3000
        speed = 1.2 + t * 4.2
        setTelemetryHeader('ORECAST-MN // SUBTERRANEAN INTELLIGENCE')
        setTelemetrySub('BALAGHAT — BHANDARA CORRIDOR · DEPTH -380 M')
        setTelemetryStatus('HAULAGE TRACK VECTOR // SCANNING ORE LOADS')
      } else if (elapsed >= 5500 && elapsed < 7500) {
        setPhase('rush')
        const t = (elapsed - 5500) / 2000
        speed = 5.4 + t * 14.0
        setTelemetryHeader('ORECAST-MN // SUBTERRANEAN INTELLIGENCE')
        setTelemetrySub('DEPTH -380 M // MANGANESE VEIN SECTOR 04')
        setTelemetryStatus('MINERAL SEAM INTERCEPT // TELEMETRY ACTIVE')
      } else if (elapsed >= 7500 && elapsed < 9500) {
        setPhase('ore_face')
        const t = (elapsed - 7500) / 2000
        speed = 19.4 + t * 8.0
        setTelemetryHeader('ORECAST-MN // EXPOSED MANGANESE ORE SEAM')
        setTelemetrySub('HIGH-GRADE PYROLUSITE / BRAUNITE FORMATION')
        setTelemetryStatus('GEOLOGICAL SCAN // MINERAL TEXTURE EXTRACTION')
      } else if (elapsed >= 9500 && elapsed < 11000) {
        setPhase('geology_to_data')
        const t = (elapsed - 9500) / 1500
        speed = 27.4 + t * 5.0
        gridMorph = Math.min(1, t)
        setDataGridProgress(gridMorph)
        setTelemetryHeader('ORECAST-MN // GEOLOGY → SPATIAL DATA')
        setTelemetrySub('CALIBRATING 2,773 DEPOSIT SURVEY NODES')
        setTelemetryStatus('INITIALIZING MISSION CONTROL DASHBOARD')
      } else if (elapsed >= 11000 && elapsed < 12000) {
        setPhase('reveal')
        const t = (elapsed - 11000) / 1000
        setFadeProgress(Math.min(1, t))
      } else {
        handleFinish()
        return
      }

      cameraZ += speed

      // ── 1. Clear Frame / Subterranean Darkness Base ─────────────────────────
      ctx.fillStyle = '#030508'
      ctx.fillRect(0, 0, width, height)

      // ── 2. Atmospheric Cavern Horizon Gradient ─────────────────────────────
      const bgGrad = ctx.createRadialGradient(vpX, vpY, 20, vpX, vpY, Math.max(width, height) * 0.72)
      bgGrad.addColorStop(0, 'rgba(26, 34, 48, 0.95)')
      bgGrad.addColorStop(0.35, 'rgba(14, 18, 28, 0.98)')
      bgGrad.addColorStop(0.7, '#06080e')
      bgGrad.addColorStop(1, '#020305')
      ctx.fillStyle = bgGrad
      ctx.fillRect(0, 0, width, height)

      // ── 3. High-Fidelity Geological Rock Wall Caverns & Manganese Veins ─────
      const drawRockCaverns = () => {
        ctx.save()
        // Left Rock Wall with 3D Depth
        ctx.beginPath()
        ctx.moveTo(0, 0)
        ctx.lineTo(0, height)
        ctx.lineTo(vpX * 0.48, height * 0.88)
        ctx.lineTo(vpX * 0.90, vpY + 22)
        ctx.lineTo(vpX * 0.90, vpY - 22)
        ctx.lineTo(vpX * 0.48, height * 0.12)
        ctx.closePath()

        const leftWallGrad = ctx.createLinearGradient(0, height * 0.5, vpX * 0.9, vpY)
        leftWallGrad.addColorStop(0, 'rgba(28, 34, 46, 0.98)')
        leftWallGrad.addColorStop(0.4, 'rgba(18, 22, 32, 0.95)')
        leftWallGrad.addColorStop(0.8, 'rgba(10, 13, 20, 0.98)')
        leftWallGrad.addColorStop(1, 'rgba(4, 5, 8, 1)')
        ctx.fillStyle = leftWallGrad
        ctx.fill()

        // Right Rock Wall with 3D Depth
        ctx.beginPath()
        ctx.moveTo(width, 0)
        ctx.lineTo(width, height)
        ctx.lineTo(width - (width - vpX) * 0.52, height * 0.88)
        ctx.lineTo(vpX + (width - vpX) * 0.10, vpY + 22)
        ctx.lineTo(vpX + (width - vpX) * 0.10, vpY - 22)
        ctx.lineTo(width - (width - vpX) * 0.52, height * 0.12)
        ctx.closePath()

        const rightWallGrad = ctx.createLinearGradient(width, height * 0.5, vpX * 1.1, vpY)
        rightWallGrad.addColorStop(0, 'rgba(28, 34, 46, 0.98)')
        rightWallGrad.addColorStop(0.4, 'rgba(18, 22, 32, 0.95)')
        rightWallGrad.addColorStop(0.8, 'rgba(10, 13, 20, 0.98)')
        rightWallGrad.addColorStop(1, 'rgba(4, 5, 8, 1)')
        ctx.fillStyle = rightWallGrad
        ctx.fill()

        // Geological Manganese Ore Veins (Dark pyrolusite bands with metallic graphite luster)
        const veinCount = 14
        for (let v = 1; v <= veinCount; v++) {
          const ratio = v / veinCount
          const isDarkOre = v % 3 === 0
          ctx.strokeStyle = isDarkOre ? 'rgba(12, 16, 24, 0.95)' : 'rgba(180, 195, 215, 0.045)'
          ctx.lineWidth = isDarkOre ? 3.5 : 1.2

          // Left vein
          ctx.beginPath()
          ctx.moveTo(0, height * ratio)
          ctx.lineTo(vpX * 0.90, vpY + (ratio - 0.5) * 44)
          ctx.stroke()

          // Right vein
          ctx.beginPath()
          ctx.moveTo(width, height * ratio)
          ctx.lineTo(vpX + (width - vpX) * 0.10, vpY + (ratio - 0.5) * 44)
          ctx.stroke()
        }

        // Exposed Manganese Ore Face close-up (Active during phase 'ore_face')
        if (phase === 'ore_face' || phase === 'geology_to_data') {
          const faceAlpha = phase === 'ore_face' ? 0.75 : Math.max(0, 0.75 - gridMorph * 0.75)
          const rockGrad = ctx.createLinearGradient(0, height * 0.3, width * 0.4, height * 0.8)
          rockGrad.addColorStop(0, `rgba(18, 22, 30, ${faceAlpha})`)
          rockGrad.addColorStop(0.5, `rgba(32, 38, 50, ${faceAlpha})`)
          rockGrad.addColorStop(1, `rgba(12, 15, 22, ${faceAlpha})`)

          ctx.fillStyle = rockGrad
          ctx.beginPath()
          ctx.moveTo(0, height * 0.15)
          ctx.lineTo(width * 0.42, height * 0.35)
          ctx.lineTo(width * 0.35, height * 0.85)
          ctx.lineTo(0, height)
          ctx.closePath()
          ctx.fill()

          // Mineral fractures & crystalline facets
          ctx.strokeStyle = `rgba(232, 170, 46, ${faceAlpha * 0.4})`
          ctx.lineWidth = 1.6
          ctx.beginPath()
          ctx.moveTo(width * 0.08, height * 0.28)
          ctx.lineTo(width * 0.22, height * 0.48)
          ctx.lineTo(width * 0.18, height * 0.68)
          ctx.lineTo(width * 0.32, height * 0.78)
          ctx.stroke()
        }

        ctx.restore()
      }
      drawRockCaverns()

      // ── 4. Overhead Industrial Ribbed Mine Ventilation Duct ────────────────
      const drawVentilationDuct = () => {
        ctx.save()
        // Yellow-grey heavy industrial flexible spiral duct running along top-right ceiling
        const ductStartX = width * 0.84
        const ductStartY = height * 0.12
        const ductEndX = vpX + 16
        const ductEndY = vpY - 18

        ctx.strokeStyle = 'rgba(180, 140, 45, 0.45)'
        ctx.lineWidth = 12
        ctx.beginPath()
        ctx.moveTo(ductStartX, ductStartY)
        ctx.lineTo(ductEndX, ductEndY)
        ctx.stroke()

        // Ribbed rings along duct
        ctx.strokeStyle = 'rgba(255, 220, 100, 0.25)'
        ctx.lineWidth = 2
        for (let r = 0; r < 20; r++) {
          const t = r / 20
          const rx = ductStartX + (ductEndX - ductStartX) * t
          const ry = ductStartY + (ductEndY - ductStartY) * t
          ctx.beginPath()
          ctx.arc(rx, ry, 6 * (1 - t * 0.7), 0, Math.PI * 2)
          ctx.stroke()
        }
        ctx.restore()
      }
      drawVentilationDuct()

      // ── 5. Photorealistic Dual Steel Rails & Ballast Sleepers ───────────────
      const drawRailTracks = () => {
        ctx.save()

        const trackBaseLeft = vpX - width * 0.36
        const trackBaseRight = vpX + width * 0.36
        const trackTopLeft = vpX - 9
        const trackTopRight = vpX + 9
        const trackBottomY = height + 40
        const trackTopY = vpY + 8

        // Ballast Stone Bed
        ctx.beginPath()
        ctx.moveTo(trackBaseLeft - 70, trackBottomY)
        ctx.lineTo(trackBaseRight + 70, trackBottomY)
        ctx.lineTo(trackTopRight + 24, trackTopY)
        ctx.lineTo(trackTopLeft - 24, trackTopY)
        ctx.closePath()
        const ballastGrad = ctx.createLinearGradient(vpX, trackBottomY, vpX, trackTopY)
        ballastGrad.addColorStop(0, 'rgba(20, 25, 38, 0.98)')
        ballastGrad.addColorStop(0.5, 'rgba(12, 16, 25, 0.96)')
        ballastGrad.addColorStop(1, 'rgba(5, 8, 12, 0.98)')
        ctx.fillStyle = ballastGrad
        ctx.fill()

        // Procedural Sleepers (Cross-Ties)
        const sleeperSpacing = 42
        const sleeperCount = 32
        for (let s = 0; s < sleeperCount; s++) {
          const baseZ = (s * sleeperSpacing - (cameraZ % sleeperSpacing) + sleeperSpacing) % (sleeperCount * sleeperSpacing)
          if (baseZ <= 0) continue

          const z = baseZ + 18
          const k = focalLength / (z + focalLength)
          const sleeperY = vpY + (trackBottomY - vpY) * k

          if (sleeperY > trackTopY && sleeperY <= height + 30) {
            const span = (width * 0.42) * k
            const sleeperLeft = vpX - span
            const sleeperRight = vpX + span
            const sleeperThickness = Math.max(2.0, 7.5 * k)

            // Heavy timber/steel sleeper body
            ctx.fillStyle = `rgba(35, 44, 62, ${Math.min(0.95, 0.25 + k * 0.85)})`
            ctx.fillRect(sleeperLeft, sleeperY - sleeperThickness * 0.5, sleeperRight - sleeperLeft, sleeperThickness)

            // Steel baseplate tie-clips
            ctx.fillStyle = `rgba(232, 170, 46, ${Math.min(0.85, k * 0.9)})`
            ctx.fillRect(sleeperLeft + span * 0.16, sleeperY - sleeperThickness * 0.6, 5 * k, sleeperThickness * 1.2)
            ctx.fillRect(sleeperRight - span * 0.16 - 5 * k, sleeperY - sleeperThickness * 0.6, 5 * k, sleeperThickness * 1.2)
          }
        }

        // Left Steel Rail (Polished Top Sheen)
        ctx.beginPath()
        ctx.moveTo(trackBaseLeft, trackBottomY)
        ctx.lineTo(trackTopLeft, trackTopY)
        ctx.strokeStyle = 'rgba(215, 230, 250, 0.92)'
        ctx.lineWidth = 4.0
        ctx.shadowColor = 'rgba(56, 189, 248, 0.65)'
        ctx.shadowBlur = 10
        ctx.stroke()

        // Right Steel Rail (Polished Top Sheen)
        ctx.beginPath()
        ctx.moveTo(trackBaseRight, trackBottomY)
        ctx.lineTo(trackTopRight, trackTopY)
        ctx.strokeStyle = 'rgba(215, 230, 250, 0.92)'
        ctx.lineWidth = 4.0
        ctx.shadowColor = 'rgba(56, 189, 248, 0.65)'
        ctx.shadowBlur = 10
        ctx.stroke()
        ctx.shadowBlur = 0

        ctx.restore()
      }
      drawRailTracks()

      // ── 6. Parked Underground Ore Haulage Cart (Filled with Manganese Ore) ──
      const drawOreCart = () => {
        ctx.save()
        // Cart positioned on side track at worldZ = 520
        const cartZ = ((520 - cameraZ) % tunnelLength + tunnelLength) % tunnelLength
        if (cartZ > 20 && cartZ < 1400) {
          const k = focalLength / (cartZ + focalLength)
          const cartWidth = 140 * k
          const cartHeight = 70 * k
          const cartX = vpX - (width * 0.28) * k - cartWidth * 0.5
          const cartY = vpY + (height * 0.44) * k

          const alpha = Math.min(1, 0.35 + k * 0.8)

          // Heavy industrial steel hopper body
          ctx.fillStyle = `rgba(22, 28, 40, ${alpha})`
          ctx.strokeStyle = `rgba(50, 65, 90, ${alpha})`
          ctx.lineWidth = Math.max(1, 3 * k)
          ctx.fillRect(cartX, cartY, cartWidth, cartHeight)
          ctx.strokeRect(cartX, cartY, cartWidth, cartHeight)

          // Stenciled Unit Marker
          ctx.fillStyle = `rgba(232, 170, 46, ${alpha * 0.8})`
          ctx.font = `bold ${Math.max(6, 10 * k)}px monospace`
          ctx.fillText('MOIL-07', cartX + 10 * k, cartY + cartHeight * 0.55)

          // Dark Manganese Ore Boulders heaped inside cart
          const oreLumps = 6
          for (let l = 0; l < oreLumps; l++) {
            const lumpX = cartX + (cartWidth / oreLumps) * (l + 0.5)
            const lumpY = cartY - 6 * k
            const lumpRadius = (10 + (l % 3) * 4) * k

            ctx.fillStyle = l % 2 === 0 ? `rgba(16, 20, 28, ${alpha})` : `rgba(28, 34, 46, ${alpha})`
            ctx.beginPath()
            ctx.arc(lumpX, lumpY, lumpRadius, 0, Math.PI * 2)
            ctx.fill()
          }

          // Iron Wheels & Axle
          ctx.fillStyle = `rgba(10, 14, 20, ${alpha})`
          ctx.beginPath()
          ctx.arc(cartX + 22 * k, cartY + cartHeight + 8 * k, 12 * k, 0, Math.PI * 2)
          ctx.arc(cartX + cartWidth - 22 * k, cartY + cartHeight + 8 * k, 12 * k, 0, Math.PI * 2)
          ctx.fill()
        }
        ctx.restore()
      }
      drawOreCart()

      // ── 7. LHD Loader / Drilling Rig Silhouette in Midground ────────────────
      const drawMachinerySilhouette = () => {
        ctx.save()
        const macZ = ((980 - cameraZ) % tunnelLength + tunnelLength) % tunnelLength
        if (macZ > 30 && macZ < 1600) {
          const k = focalLength / (macZ + focalLength)
          const macWidth = 110 * k
          const macHeight = 55 * k
          const macX = vpX + (width * 0.22) * k
          const macY = vpY + (height * 0.38) * k

          const alpha = Math.min(0.85, 0.2 + k * 0.7)

          // Heavy loader body silhouette
          ctx.fillStyle = `rgba(14, 18, 26, ${alpha})`
          ctx.fillRect(macX, macY, macWidth, macHeight * 0.7)

          // Bucket mechanism
          ctx.beginPath()
          ctx.moveTo(macX + macWidth, macY + macHeight * 0.7)
          ctx.lineTo(macX + macWidth + 24 * k, macY + macHeight * 0.85)
          ctx.lineTo(macX + macWidth + 18 * k, macY + macHeight * 0.2)
          ctx.lineTo(macX + macWidth - 5 * k, macY + macHeight * 0.3)
          ctx.closePath()
          ctx.fill()

          // Cab window amber glow reflection
          ctx.fillStyle = `rgba(245, 158, 11, ${alpha * 0.6})`
          ctx.fillRect(macX + 15 * k, macY + 6 * k, 20 * k, 12 * k)

          // Tires
          ctx.fillStyle = `rgba(8, 11, 16, ${alpha})`
          ctx.beginPath()
          ctx.arc(macX + 22 * k, macY + macHeight + 6 * k, 16 * k, 0, Math.PI * 2)
          ctx.arc(macX + macWidth - 22 * k, macY + macHeight + 6 * k, 16 * k, 0, Math.PI * 2)
          ctx.fill()
        }
        ctx.restore()
      }
      drawMachinerySilhouette()

      // ── 8. Manganese Ore Boulders & Fractured Chunks along Rail Track ───────
      const drawOreBoulders = () => {
        ctx.save()
        orePilesRef.current.forEach((boulder) => {
          let relZ = ((boulder.worldZ - cameraZ) % tunnelLength + tunnelLength) % tunnelLength
          if (relZ < 10 || relZ > 1800) return

          const k = focalLength / (relZ + focalLength)
          const px = vpX + boulder.offsetX * k
          const py = vpY + (height * 0.48) * k
          const r = boulder.size * k

          if (px > 0 && px < width && py > 0 && py < height + 30) {
            const alpha = Math.min(1, 0.3 + k * 0.8)

            // Draw irregular polygonal fractured boulder
            ctx.fillStyle = boulder.color
            ctx.beginPath()
            ctx.moveTo(px + boulder.facets[0].dx * r, py + boulder.facets[0].dy * r)
            for (let f = 1; f < boulder.facets.length; f++) {
              ctx.lineTo(px + boulder.facets[f].dx * r, py + boulder.facets[f].dy * r)
            }
            ctx.closePath()
            ctx.fill()

            // Specular mineral sheen facet catching mine lighting
            ctx.fillStyle = `rgba(180, 195, 220, ${alpha * 0.25})`
            ctx.beginPath()
            ctx.moveTo(px, py)
            ctx.lineTo(px + boulder.facets[1].dx * r * 0.6, py + boulder.facets[1].dy * r * 0.6)
            ctx.lineTo(px + boulder.facets[2].dx * r * 0.6, py + boulder.facets[2].dy * r * 0.6)
            ctx.closePath()
            ctx.fill()
          }
        })
        ctx.restore()
      }
      drawOreBoulders()

      // ── 9. Structural Steel Arch Sets & Industrial Sodium Lamps ─────────────
      const drawArches = () => {
        ctx.save()

        archesRef.current.forEach((arch) => {
          let relZ = ((arch.worldZ - cameraZ) % tunnelLength + tunnelLength) % tunnelLength
          if (relZ < 15) return

          const k = focalLength / (relZ + focalLength)
          if (k <= 0) return

          const archWidth = (width * 0.90) * k
          const archHeight = (height * 0.88) * k
          const archLeft = vpX - archWidth * 0.5
          const archRight = vpX + archWidth * 0.5
          const archBottom = vpY + (height * 0.55) * k
          const archTop = vpY - archHeight * 0.65

          const beamThickness = Math.max(2.5, 16 * k)
          const alpha = Math.min(1, 0.35 + k * 0.75)

          // Arch Profile: Vertical Legs + Curved Vault Crown
          ctx.beginPath()
          ctx.moveTo(archLeft, archBottom)
          ctx.lineTo(archLeft, archTop + archHeight * 0.32)
          ctx.quadraticCurveTo(archLeft, archTop, vpX, archTop)
          ctx.quadraticCurveTo(archRight, archTop, archRight, archTop + archHeight * 0.32)
          ctx.lineTo(archRight, archBottom)

          // Heavy steel I-beam rib
          ctx.strokeStyle = `rgba(45, 58, 80, ${alpha})`
          ctx.lineWidth = beamThickness
          ctx.lineCap = 'square'
          ctx.stroke()

          // Inner flange specular ridge highlight
          ctx.strokeStyle = `rgba(190, 210, 235, ${alpha * 0.45})`
          ctx.lineWidth = Math.max(1, beamThickness * 0.22)
          ctx.stroke()

          // Industrial Sodium Lamp hanging from crown apex
          const lampX = vpX
          const lampY = archTop + beamThickness * 0.85
          const lampSize = Math.max(2.5, 8 * k)

          // Downward volumetric sodium light cone
          const coneRadius = Math.max(35, 290 * k)
          const lampGrad = ctx.createRadialGradient(lampX, lampY, 2, lampX, lampY + 140 * k, coneRadius)
          lampGrad.addColorStop(0, `rgba(255, 235, 180, ${0.52 * arch.lampIntensity * alpha})`)
          lampGrad.addColorStop(0.35, `rgba(245, 158, 11, ${0.22 * arch.lampIntensity * alpha})`)
          lampGrad.addColorStop(0.7, `rgba(56, 189, 248, ${0.04 * alpha})`)
          lampGrad.addColorStop(1, 'transparent')

          ctx.fillStyle = lampGrad
          ctx.beginPath()
          ctx.moveTo(lampX, lampY)
          ctx.arc(lampX, lampY, coneRadius, Math.PI * 0.12, Math.PI * 0.88)
          ctx.closePath()
          ctx.fill()

          // Sodium Lamp Bulb Core
          ctx.fillStyle = `rgba(255, 245, 220, ${alpha})`
          ctx.shadowColor = 'rgba(245, 158, 11, 0.95)'
          ctx.shadowBlur = 14 * k
          ctx.beginPath()
          ctx.arc(lampX, lampY, lampSize, 0, Math.PI * 2)
          ctx.fill()
          ctx.shadowBlur = 0
        })

        ctx.restore()
      }
      drawArches()

      // ── 10. Heavy Industrial Cable Conduits ────────────────────────────────
      const drawConduits = () => {
        ctx.save()
        ctx.strokeStyle = 'rgba(35, 48, 68, 0.85)'
        ctx.lineWidth = 2.4
        // Left conduit
        ctx.beginPath()
        ctx.moveTo(0, height * 0.22)
        ctx.lineTo(vpX * 0.92, vpY - 14)
        ctx.stroke()
        // Right conduit
        ctx.beginPath()
        ctx.moveTo(width, height * 0.22)
        ctx.lineTo(vpX + (width - vpX) * 0.08, vpY - 14)
        ctx.stroke()
        ctx.restore()
      }
      drawConduits()

      // ── 11. Suspended Fine Mineral Dust Particles ──────────────────────────
      const drawParticles = () => {
        ctx.save()
        dustRef.current.forEach((p) => {
          p.z -= speed * p.speedZ
          if (p.z <= 10) {
            p.z = 3000
            p.x = (Math.random() - 0.5) * 1800
            p.y = (Math.random() - 0.5) * 1000
          }

          const k = focalLength / (p.z + focalLength)
          const px = vpX + p.x * k
          const py = vpY + p.y * k
          const pSize = Math.max(0.7, p.size * k * 2.4)

          if (px > 0 && px < width && py > 0 && py < height) {
            const alpha = Math.min(0.85, p.alpha * k * 2.2)
            ctx.fillStyle = p.z < 700 ? `rgba(255, 230, 160, ${alpha})` : `rgba(180, 205, 235, ${alpha * 0.6})`
            ctx.beginPath()
            ctx.arc(px, py, pSize, 0, Math.PI * 2)
            ctx.fill()
          }
        })
        ctx.restore()
      }
      drawParticles()

      // ── 12. GEOLOGY → DATA: Mineral Texture Transforms to Spatial Grid ─────
      if (gridMorph > 0) {
        ctx.save()
        const gridAlpha = Math.min(1, gridMorph * 1.3)
        const cellCount = 12

        // Spatial Node Grid Lines
        ctx.strokeStyle = `rgba(56, 189, 248, ${gridAlpha * 0.35})`
        ctx.lineWidth = 1.2

        for (let gx = 0; gx <= cellCount; gx++) {
          const x = (width / cellCount) * gx
          ctx.beginPath()
          ctx.moveTo(x, 0)
          ctx.lineTo(x, height)
          ctx.stroke()
        }

        for (let gy = 0; gy <= cellCount; gy++) {
          const y = (height / cellCount) * gy
          ctx.beginPath()
          ctx.moveTo(0, y)
          ctx.lineTo(width, y)
          ctx.stroke()
        }

        // Restrained warm amber core representing the ML convergence
        const dataCoreGrad = ctx.createRadialGradient(vpX, vpY, 4, vpX, vpY, Math.max(width, height) * 0.6)
        dataCoreGrad.addColorStop(0, `rgba(232, 170, 46, ${gridAlpha * 0.6})`)
        dataCoreGrad.addColorStop(0.3, `rgba(56, 189, 248, ${gridAlpha * 0.25})`)
        dataCoreGrad.addColorStop(0.7, `rgba(4, 6, 10, ${gridAlpha * 0.9})`)
        dataCoreGrad.addColorStop(1, `rgba(2, 3, 6, ${gridAlpha})`)
        ctx.fillStyle = dataCoreGrad
        ctx.fillRect(0, 0, width, height)

        ctx.restore()
      }

      // Initial reveal fade from black (0 - 1.8s)
      if (elapsed < 1800) {
        ctx.fillStyle = `rgba(3, 5, 8, ${Math.max(0, 1 - revealFade)})`
        ctx.fillRect(0, 0, width, height)
      }

      animRef.current = requestAnimationFrame(render)
    }

    animRef.current = requestAnimationFrame(render)

    return () => {
      cancelAnimationFrame(animRef.current)
      window.removeEventListener('resize', onResize)
    }
  }, [active, handleFinish, phase])

  if (!active || phase === 'done') return null

  return (
    <div
      className="fixed inset-0 z-[999999] overflow-hidden pointer-events-auto select-none bg-[#030508]"
      style={{
        opacity: phase === 'reveal' ? Math.max(0, 1 - fadeProgress) : 1,
        transition: phase === 'reveal' ? 'opacity 0.9s cubic-bezier(0.16, 1, 0.3, 1)' : 'none',
      }}
    >
      {/* ── Subterranean Canvas Tunnel Perspective ──────────────────────────── */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full pointer-events-none"
        style={{
          transform: phase === 'geology_to_data' || phase === 'reveal' ? `scale(${1 + dataGridProgress * 0.06})` : 'scale(1)',
          transition: 'transform 0.8s ease-out',
        }}
      />

      {/* ── Minimalist Subterranean HUD Telemetry (Bottom Left) ─────────────── */}
      <div className="absolute bottom-8 left-8 z-40 flex flex-col gap-1.5 font-coord text-xs pointer-events-none">
        <div className="flex items-center gap-2.5">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse shadow-[0_0_12px_rgba(245,158,11,0.9)]" />
          <span className="text-amber-300 font-bold tracking-widest text-[12px]">
            {telemetryHeader}
          </span>
        </div>
        <div className="text-slate-300 text-[10.5px] tracking-wider flex items-center gap-2">
          <span>{telemetrySub}</span>
        </div>
        <div className="text-slate-400 text-[10px] flex items-center gap-2">
          <Radio size={11} className="text-amber-400 animate-pulse" />
          <span>{telemetryStatus}</span>
        </div>
      </div>

      {/* ── Top-Left Ingress Status Marker ──────────────────────────────────── */}
      <div className="absolute top-6 left-6 z-50 flex items-center gap-2 px-3 py-1.5 rounded-sm bg-black/75 border border-white/15 text-slate-300 font-coord text-[10.5px] backdrop-blur-md shadow-[0_0_15px_rgba(0,0,0,0.7)]">
        <Compass size={12} className="text-amber-400 animate-spin" style={{ animationDuration: '10s' }} />
        <span className="tracking-wider uppercase font-semibold text-amber-200">
          {phase === 'geology_to_data' || phase === 'reveal' ? 'INTELLIGENCE ONLINE' : 'MANGANESE MINE INGRESS'}
        </span>
      </div>

      {/* ── Clean Industrial Skip Control (Top Right) ───────────────────────── */}
      <button
        onClick={handleFinish}
        className="absolute top-6 right-6 z-50 flex items-center gap-2 px-3.5 py-2 rounded-sm bg-black/75 hover:bg-black/90 border border-white/20 hover:border-amber-400/70 text-slate-200 hover:text-amber-300 font-coord text-xs transition-all duration-200 cursor-pointer backdrop-blur-md group shadow-[0_0_20px_rgba(0,0,0,0.7)]"
      >
        <span className="tracking-wider font-semibold">ENTER INTELLIGENCE</span>
        <span className="px-1.5 py-0.5 rounded text-[9px] bg-white/10 text-slate-300 group-hover:text-amber-200 font-mono">ESC</span>
        <SkipForward size={13} className="text-amber-400 group-hover:translate-x-0.5 transition-transform" />
      </button>
    </div>
  )
}
