import React, { useEffect, useState, useRef, useCallback } from 'react'

/**
 * Hook to detect user's reduced-motion preference
 */
export function usePrefersReducedMotion(): boolean {
  const [prefersReduced, setPrefersReduced] = useState(false)

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    setPrefersReduced(mediaQuery.matches)
    const handler = (event: MediaQueryListEvent) => { setPrefersReduced(event.matches) }
    mediaQuery.addEventListener('change', handler)
    return () => mediaQuery.removeEventListener('change', handler)
  }, [])

  return prefersReduced
}

/**
 * useInView: Fires once when element enters viewport using IntersectionObserver
 */
export function useInView(threshold = 0.12): [React.RefObject<HTMLDivElement>, boolean] {
  const ref = useRef<HTMLDivElement>(null!)
  const [inView, setInView] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) { setInView(true); observer.disconnect() }
      },
      { threshold }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [threshold])

  return [ref, inView]
}

/**
 * AnimatedNumber: Smooth count-up from 0 to value. Cinematic ease-out-quart.
 */
export function AnimatedNumber({
  value,
  duration = 950,
  formatter = (v: number) => v.toLocaleString('en-IN'),
}: {
  value: number | string
  duration?: number
  formatter?: (val: number) => string
}) {
  const numericValue = typeof value === 'number' ? value : parseFloat(String(value).replace(/[^0-9.-]/g, ''))
  const isNaNValue = isNaN(numericValue)

  const [displayValue, setDisplayValue] = useState<number>(0)
  const prefersReduced = usePrefersReducedMotion()
  const prevValueRef = useRef<number>(0)
  const startTimeRef = useRef<number>(0)
  const animFrameRef = useRef<number | null>(null)

  useEffect(() => {
    if (isNaNValue) return
    if (prefersReduced) {
      setDisplayValue(numericValue)
      prevValueRef.current = numericValue
      return
    }
    const startVal = prevValueRef.current
    const endVal = numericValue
    if (startVal === endVal) return
    startTimeRef.current = performance.now()
    const animate = (currentTime: number) => {
      const elapsed = currentTime - startTimeRef.current
      const progress = Math.min(elapsed / duration, 1)
      const easeProgress = 1 - Math.pow(1 - progress, 4)
      const current = startVal + (endVal - startVal) * easeProgress
      setDisplayValue(current)
      if (progress < 1) {
        animFrameRef.current = requestAnimationFrame(animate)
      } else {
        setDisplayValue(endVal)
        prevValueRef.current = endVal
      }
    }
    animFrameRef.current = requestAnimationFrame(animate)
    return () => { if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current) }
  }, [numericValue, isNaNValue, duration, prefersReduced])

  if (isNaNValue) return <span>{value}</span>
  return <span>{formatter(displayValue)}</span>
}

export function PageTransition({
  children,
  className = '',
}: {
  children: React.ReactNode
  className?: string
}) {
  return (
    <div className={`animate-page-enter w-full ${className}`}>
      {children}
    </div>
  )
}

/**
 * StaggerContainer: Progressive staggered entrance choreography
 */
export function StaggerContainer({
  children,
  delayBase = 70,
  className = '',
}: {
  children: React.ReactNode
  delayBase?: number
  className?: string
}) {
  return (
    <div className={`stagger-container ${className}`}>
      {React.Children.map(children, (child, idx) => {
        if (!React.isValidElement(child)) return child
        return (
          <div className="stagger-item" style={{ animationDelay: `${idx * delayBase}ms` }}>
            {child}
          </div>
        )
      })}
    </div>
  )
}

/**
 * DepthReveal: Timed entrance with depth and scale reveal
 */
export function DepthReveal({
  children,
  delay = 0,
  className = '',
}: {
  children: React.ReactNode
  delay?: number
  className?: string
}) {
  const [visible, setVisible] = useState(false)
  const prefersReduced = usePrefersReducedMotion()

  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), delay)
    return () => clearTimeout(timer)
  }, [delay])

  if (prefersReduced) return <div className={className}>{children}</div>

  return (
    <div
      className={className}
      style={{
        opacity: visible ? 1 : 0,
        transform: visible ? 'translateY(0) scale(1)' : 'translateY(10px) scale(0.982)',
        transition: `opacity 700ms cubic-bezier(0.16,1,0.3,1) ${delay}ms, transform 700ms cubic-bezier(0.16,1,0.3,1) ${delay}ms`,
      }}
    >
      {children}
    </div>
  )
}

/**
 * RevealOnScroll: Triggers entrance animation when element enters viewport
 */
export function RevealOnScroll({
  children,
  delay = 0,
  direction = 'up',
  className = '',
}: {
  children: React.ReactNode
  delay?: number
  direction?: 'up' | 'left' | 'none'
  className?: string
}) {
  const [ref, inView] = useInView(0.1)
  const prefersReduced = usePrefersReducedMotion()

  const hiddenTransform = direction === 'up'
    ? 'translateY(18px) scale(0.988)'
    : direction === 'left'
    ? 'translateX(-14px)'
    : 'none'

  if (prefersReduced) return <div className={className}>{children}</div>

  return (
    <div
      ref={ref}
      className={className}
      style={{
        opacity: inView ? 1 : 0,
        transform: inView ? 'none' : hiddenTransform,
        transition: `opacity 650ms cubic-bezier(0.16,1,0.3,1) ${delay}ms, transform 650ms cubic-bezier(0.16,1,0.3,1) ${delay}ms`,
      }}
    >
      {children}
    </div>
  )
}

/**
 * MagneticCard: Subtle magnetic tilt + specular highlight tracking on hover.
 * Max tilt ±2deg. Restrained, premium. No gaming effects.
 */
export function MagneticCard({
  children,
  className = '',
  intensity = 1.0,
  style,
}: {
  children: React.ReactNode
  className?: string
  intensity?: number
  style?: React.CSSProperties
}) {
  const cardRef = useRef<HTMLDivElement>(null)
  const prefersReduced = usePrefersReducedMotion()
  const [tilt, setTilt] = useState({ x: 0, y: 0, glowX: 50, glowY: 50 })
  const [hovered, setHovered] = useState(false)

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current || prefersReduced) return
    const rect = cardRef.current.getBoundingClientRect()
    const cx = (e.clientX - rect.left) / rect.width
    const cy = (e.clientY - rect.top) / rect.height
    setTilt({
      x: (cx - 0.5) * 4 * intensity,
      y: (cy - 0.5) * -4 * intensity,
      glowX: cx * 100,
      glowY: cy * 100,
    })
  }, [prefersReduced, intensity])

  return (
    <div
      ref={cardRef}
      className={className}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => { setHovered(false); setTilt({ x: 0, y: 0, glowX: 50, glowY: 50 }) }}
      style={{
        ...style,
        position: 'relative',
        transform: hovered && !prefersReduced
          ? `perspective(900px) rotateX(${tilt.y}deg) rotateY(${tilt.x}deg) translateZ(3px)`
          : 'perspective(900px) rotateX(0deg) rotateY(0deg) translateZ(0px)',
        transition: hovered ? 'transform 100ms ease-out' : 'transform 380ms cubic-bezier(0.16,1,0.3,1)',
        willChange: 'transform',
      }}
    >
      {hovered && !prefersReduced && (
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: `radial-gradient(200px circle at ${tilt.glowX}% ${tilt.glowY}%, rgba(232,170,46,0.07), transparent 70%)`,
            zIndex: 2,
            borderRadius: 'inherit',
          }}
        />
      )}
      {children}
    </div>
  )
}

/**
 * CursorGlow: Smooth cursor-following amber/cyan radial glow. Mount once in Layout.
 */
export function CursorGlow() {
  const glowRef = useRef<HTMLDivElement>(null)
  const posRef = useRef({ x: -500, y: -500 })
  const currentRef = useRef({ x: -500, y: -500 })
  const animRef = useRef<number>(0)
  const prefersReduced = usePrefersReducedMotion()

  useEffect(() => {
    if (prefersReduced) return
    const onMove = (e: MouseEvent) => { posRef.current = { x: e.clientX, y: e.clientY } }
    window.addEventListener('mousemove', onMove, { passive: true })
    const tick = () => {
      currentRef.current.x += (posRef.current.x - currentRef.current.x) * 0.08
      currentRef.current.y += (posRef.current.y - currentRef.current.y) * 0.08
      if (glowRef.current) {
        glowRef.current.style.background = `radial-gradient(420px circle at ${currentRef.current.x}px ${currentRef.current.y}px, rgba(232,170,46,0.042), rgba(56,189,248,0.018) 40%, transparent 70%)`
      }
      animRef.current = requestAnimationFrame(tick)
    }
    animRef.current = requestAnimationFrame(tick)
    return () => { window.removeEventListener('mousemove', onMove); cancelAnimationFrame(animRef.current) }
  }, [prefersReduced])

  if (prefersReduced) return null
  return (
    <div
      ref={glowRef}
      className="fixed inset-0 pointer-events-none"
      style={{ zIndex: 1, willChange: 'background' }}
    />
  )
}
