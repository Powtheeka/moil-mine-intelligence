import { useEffect, useRef } from 'react'

/**
 * MiningEnvironment: High-end 7-layer subterranean geological environment
 * - Layer 1: Deep geological mantle gradient atmosphere
 * - Layer 2: Iso-depth topographic contour curves with organic wave motion
 * - Layer 3: 3-plane suspended manganese ore dust & sensor telemetry particles
 * - Layer 4: Subterranean isometric grid & seismic radar node network
 * - Layer 5: Interactive volumetric amber hearth & cyan telemetry light pools
 * - Layer 6: Periodic sonar sweep ray across the viewport
 * - Layer 7: Cursor-reactive ambient spotlight & parallax motion
 * - Fully GPU-accelerated canvas with 60fps raf loop & prefers-reduced-motion check
 */
export function MiningEnvironment() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d', { alpha: true })
    if (!ctx) return

    let animationFrameId: number
    let width = (canvas.width = window.innerWidth)
    let height = (canvas.height = window.innerHeight)

    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    let reducedMotion = mediaQuery.matches

    const motionHandler = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches
    }
    mediaQuery.addEventListener('change', motionHandler)

    const handleResize = () => {
      if (!canvas) return
      width = canvas.width = window.innerWidth
      height = canvas.height = window.innerHeight
    }
    window.addEventListener('resize', handleResize)

    // Smooth interpolated mouse tracking for cinematic parallax
    const mouse = {
      targetX: width * 0.6,
      targetY: height * 0.35,
      currentX: width * 0.6,
      currentY: height * 0.35,
    }

    const handleMouseMove = (e: MouseEvent) => {
      mouse.targetX = e.clientX
      mouse.targetY = e.clientY
    }
    window.addEventListener('mousemove', handleMouseMove, { passive: true })

    // Multi-plane manganese ore particles (Deep, Mid, Close)
    const PARTICLE_COUNT = 65
    const particles: {
      x: number
      y: number
      size: number
      speedX: number
      speedY: number
      opacity: number
      pulse: number
      pulseSpeed: number
      depth: number // 1: deep, 2: mid, 3: close
      color: string
    }[] = []

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const depth = Math.random() > 0.75 ? 3 : Math.random() > 0.4 ? 2 : 1
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        size: depth === 3 ? Math.random() * 2.2 + 1.2 : depth === 2 ? Math.random() * 1.4 + 0.7 : Math.random() * 0.9 + 0.4,
        speedX: (Math.random() - 0.5) * (depth * 0.08),
        speedY: -Math.random() * (depth * 0.16) - 0.04,
        opacity: depth === 3 ? 0.45 : depth === 2 ? 0.28 : 0.15,
        pulse: Math.random() * Math.PI * 2,
        pulseSpeed: Math.random() * 0.02 + 0.01,
        depth,
        color: Math.random() > 0.55 ? '232, 170, 46' : '56, 189, 248', // Manganese amber vs Radar cyan
      })
    }

    let time = 0
    let scanProgress = 0

    const render = () => {
      time += 0.01
      ctx.clearRect(0, 0, width, height)

      // Smooth mouse lerp for silky parallax
      mouse.currentX += (mouse.targetX - mouse.currentX) * 0.035
      mouse.currentY += (mouse.targetY - mouse.currentY) * 0.035

      const parallaxX = (mouse.currentX / width - 0.5) * 22
      const parallaxY = (mouse.currentY / height - 0.5) * 16

      // ── Layer 1: Deep Geological Mantle Atmosphere Gradient ───────────────
      const bgGrad = ctx.createRadialGradient(
        width * 0.45 + parallaxX * 0.4, height * 0.3 + parallaxY * 0.4, 60,
        width * 0.5, height * 0.5, Math.max(width, height) * 0.95
      )
      bgGrad.addColorStop(0, '#0a0e18')
      bgGrad.addColorStop(0.45, '#06080f')
      bgGrad.addColorStop(0.85, '#030508')
      bgGrad.addColorStop(1, '#020305')
      ctx.fillStyle = bgGrad
      ctx.fillRect(0, 0, width, height)

      // ── Layer 2: Topographic / Iso-Depth Contour Curves ────────────────────
      ctx.save()
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.025)'
      ctx.lineWidth = 1
      const contourSteps = 6
      for (let c = 0; c < contourSteps; c++) {
        const baseY = height * (0.15 + c * 0.14) + parallaxY * (0.2 + c * 0.1)
        ctx.beginPath()
        for (let x = 0; x <= width; x += 30) {
          const wave1 = Math.sin(x * 0.003 + time * 0.2 + c) * 24
          const wave2 = Math.cos(x * 0.006 - time * 0.15 + c * 2) * 12
          const y = baseY + wave1 + wave2
          if (x === 0) ctx.moveTo(x, y)
          else ctx.lineTo(x, y)
        }
        ctx.stroke()
      }
      ctx.restore()

      // ── Layer 3: Interactive Volumetric Mineral Core Light (Amber hearth) ──
      const amberGlow = ctx.createRadialGradient(
        width * 0.82 + parallaxX * 0.9, height * 0.2 + parallaxY * 0.9, 10,
        width * 0.82 + parallaxX * 0.9, height * 0.2 + parallaxY * 0.9, width * 0.45
      )
      amberGlow.addColorStop(0, 'rgba(232, 170, 46, 0.085)')
      amberGlow.addColorStop(0.35, 'rgba(184, 122, 8, 0.03)')
      amberGlow.addColorStop(0.75, 'rgba(184, 122, 8, 0.008)')
      amberGlow.addColorStop(1, 'rgba(0, 0, 0, 0)')
      ctx.fillStyle = amberGlow
      ctx.fillRect(0, 0, width, height)

      // ── Layer 4: Interactive Sensor Telemetry Pool (Cyan light) ───────────
      const cyanGlow = ctx.createRadialGradient(
        width * 0.15 - parallaxX * 0.7, height * 0.8 - parallaxY * 0.7, 20,
        width * 0.15 - parallaxX * 0.7, height * 0.8 - parallaxY * 0.7, width * 0.48
      )
      cyanGlow.addColorStop(0, 'rgba(56, 189, 248, 0.065)')
      cyanGlow.addColorStop(0.4, 'rgba(47, 168, 224, 0.02)')
      cyanGlow.addColorStop(0.8, 'rgba(47, 168, 224, 0.005)')
      cyanGlow.addColorStop(1, 'rgba(0, 0, 0, 0)')
      ctx.fillStyle = cyanGlow
      ctx.fillRect(0, 0, width, height)

      // ── Layer 5: Cursor Ambient Spotlight ─────────────────────────────────
      const cursorSpotlight = ctx.createRadialGradient(
        mouse.currentX, mouse.currentY, 0,
        mouse.currentX, mouse.currentY, 320
      )
      cursorSpotlight.addColorStop(0, 'rgba(232, 170, 46, 0.045)')
      cursorSpotlight.addColorStop(0.5, 'rgba(56, 189, 248, 0.015)')
      cursorSpotlight.addColorStop(1, 'rgba(0, 0, 0, 0)')
      ctx.fillStyle = cursorSpotlight
      ctx.fillRect(0, 0, width, height)

      // ── Layer 6: Geological Mesh & Seismic Node Grid ───────────────────────
      ctx.save()
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.022)'
      ctx.lineWidth = 1
      const gridSize = 72
      const offsetX = (parallaxX * 0.5) % gridSize
      const offsetY = (parallaxY * 0.5) % gridSize

      for (let x = offsetX; x < width; x += gridSize) {
        ctx.beginPath()
        ctx.moveTo(x, 0)
        ctx.lineTo(x, height)
        ctx.stroke()
      }
      for (let y = offsetY; y < height; y += gridSize) {
        ctx.beginPath()
        ctx.moveTo(0, y)
        ctx.lineTo(width, y)
        ctx.stroke()
      }

      // Small node intersection dots
      ctx.fillStyle = 'rgba(255, 255, 255, 0.04)'
      for (let x = offsetX; x < width; x += gridSize * 2) {
        for (let y = offsetY; y < height; y += gridSize * 2) {
          ctx.beginPath()
          ctx.arc(x, y, 1.2, 0, Math.PI * 2)
          ctx.fill()
        }
      }
      ctx.restore()

      // ── Layer 7: Suspended Ore Dust Particles ─────────────────────────────
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i]

        if (!reducedMotion) {
          p.x += p.speedX
          p.y += p.speedY
          p.pulse += p.pulseSpeed

          // Wrap around viewport edges seamlessly
          if (p.y < -10) {
            p.y = height + 10
            p.x = Math.random() * width
          }
          if (p.x < -10) p.x = width + 10
          if (p.x > width + 10) p.x = -10
        }

        const depthParallaxX = parallaxX * (p.depth * 0.35)
        const depthParallaxY = parallaxY * (p.depth * 0.35)
        const pulseAlpha = (Math.sin(p.pulse) + 1) * 0.5
        const currentOpacity = Math.max(0.04, p.opacity * (0.7 + pulseAlpha * 0.5))

        ctx.fillStyle = `rgba(${p.color}, ${currentOpacity})`
        ctx.beginPath()
        ctx.arc(p.x + depthParallaxX, p.y + depthParallaxY, p.size, 0, Math.PI * 2)
        ctx.fill()

        // Soft halo for close foreground ore particles
        if (p.depth === 3 && p.size > 1.8) {
          ctx.fillStyle = `rgba(${p.color}, ${currentOpacity * 0.25})`
          ctx.beginPath()
          ctx.arc(p.x + depthParallaxX, p.y + depthParallaxY, p.size * 2.8, 0, Math.PI * 2)
          ctx.fill()
        }
      }

      // ── Layer 8: Periodic Sonar Sweep Ray ─────────────────────────────────
      if (!reducedMotion) {
        scanProgress = (scanProgress + 0.0006) % 1
        const scanY = scanProgress * (height + 300) - 150
        const scanGrad = ctx.createLinearGradient(0, scanY - 80, 0, scanY + 80)
        scanGrad.addColorStop(0, 'rgba(56, 189, 248, 0)')
        scanGrad.addColorStop(0.5, 'rgba(56, 189, 248, 0.032)')
        scanGrad.addColorStop(1, 'rgba(56, 189, 248, 0)')
        ctx.fillStyle = scanGrad
        ctx.fillRect(0, scanY - 80, width, 160)
      }

      animationFrameId = requestAnimationFrame(render)
    }

    render()

    return () => {
      cancelAnimationFrame(animationFrameId)
      window.removeEventListener('resize', handleResize)
      window.removeEventListener('mousemove', handleMouseMove)
      mediaQuery.removeEventListener('change', motionHandler)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none z-0"
      style={{
        width: '100%',
        height: '100%',
        display: 'block',
      }}
    />
  )
}
