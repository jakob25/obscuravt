'use client'

import { useRef, useEffect, useState, useCallback } from 'react'
import { zoom, zoomIdentity, ZoomTransform, D3ZoomEvent } from 'd3-zoom'
import { select } from 'd3-selection'
import { useRouter } from 'next/navigation'
import { useStarMapData, getVTubersByConstellationLive } from '@/hooks/use-star-map-data'
import { AnalogStaticCanvas } from '@/components/vault/analog-static-canvas'
import type { VTuber, Constellation } from '@/lib/types'
import { fitMapTransform } from '@/lib/map-fit'

interface StarPosition {
  vtuber: VTuber
  x: number
  y: number
}

const ZOOM_THRESHOLD = 1.5
const MIN_ZOOM = 0.4
// Cluster label font as drawn when zoomed out (fixed screen size); used to keep labels in the initial view.
const LABEL_FONT = '700 16px "Space Grotesk", sans-serif'
const MAX_ZOOM = 5

export function StarMap({ hideOverlaysOnPhone = false }: { hideOverlaysOnPhone?: boolean }) {
  const { vtubers, constellations, loading, error, reload } = useStarMapData()
  const router = useRouter()

  const canvasRef = useRef<HTMLCanvasElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const rafRef = useRef<number | undefined>(undefined)
  const timeRef = useRef(0)

  // All hot-path state in refs — avoids stale closures in canvas loop
  const transformRef = useRef<ZoomTransform>(zoomIdentity)
  const starPositionsRef = useRef<StarPosition[]>([])
  const hoveredStarRef = useRef<StarPosition | null>(null)
  const hoveredConstRef = useRef<Constellation | null>(null)
  const constellationsRef = useRef<Constellation[]>([])
  const vtubersRef = useRef<VTuber[]>([])
  const imageCache = useRef<Map<string, HTMLImageElement>>(new Map())
  const zoomBehaviorRef = useRef<ReturnType<typeof zoom<HTMLCanvasElement, unknown>> | null>(null)
  // Initial fit only: stop re-fitting once the viewer pans, zooms or taps into a cluster.
  const fittingRef = useRef(false)
  const userMovedRef = useRef(false)
  const animRafRef = useRef<number | null>(null)
  const [hasMoved, setHasMoved] = useState(false)

  // Only use React state for things that affect overlay UI
  const [dimensions, setDimensions] = useState({ width: 900, height: 400 })
  const [zoomPct, setZoomPct] = useState(100)
  const [tooltip, setTooltip] = useState<{ vtuber: VTuber; sx: number; sy: number } | null>(null)
  const [retrying, setRetrying] = useState(false)
  useEffect(() => { if (!loading) setRetrying(false) }, [loading])

  // Keep refs in sync
  useEffect(() => { constellationsRef.current = constellations }, [constellations])
  useEffect(() => { vtubersRef.current = vtubers }, [vtubers])

  // Preload avatar images
  useEffect(() => {
    vtubers.forEach(v => {
      if (!imageCache.current.has(v.id)) {
        const img = new Image()
        img.crossOrigin = 'anonymous'
        img.src = v.avatarUrl
        imageCache.current.set(v.id, img)
      }
    })
  }, [vtubers])

  // Build star positions
  useEffect(() => {
    if (!vtubers.length || !constellations.length) return
    const positions: StarPosition[] = []
    constellations.forEach(c => {
      const members = getVTubersByConstellationLive(vtubers, c.id)
      const GOLDEN_ANGLE = 2.399963229728653
      members.forEach((vtuber, i) => {
        const angle = i * GOLDEN_ANGLE
        const radius = members.length === 1 ? 0 : 40 + Math.sqrt(i + 0.5) * 26
        positions.push({
          vtuber,
          x: c.position.x + Math.cos(angle) * radius,
          y: c.position.y + Math.sin(angle) * radius,
        })
      })
    })
    starPositionsRef.current = positions
  }, [vtubers, constellations])

  // Resize observer
  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const obs = new ResizeObserver(([entry]) => {
      if (entry) setDimensions({ width: entry.contentRect.width, height: Math.max(entry.contentRect.height, 300) })
    })
    obs.observe(el)
    setDimensions({ width: el.clientWidth, height: Math.max(el.clientHeight, 300) })
    return () => obs.disconnect()
  }, [])

  // D3 zoom setup
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const sel = select(canvas)
    const zb = zoom<HTMLCanvasElement, unknown>()
      .scaleExtent([MIN_ZOOM, MAX_ZOOM])
      .on('zoom', (event: D3ZoomEvent<HTMLCanvasElement, unknown>) => {
        transformRef.current = event.transform
        if (!fittingRef.current) { userMovedRef.current = true; setHasMoved(true) }
        setZoomPct(Math.round(event.transform.k * 100))
        // Clear tooltip on pan/zoom
        setTooltip(null)
      })
    zoomBehaviorRef.current = zb
    sel.call(zb)
    return () => { sel.on('.zoom', null) }
  }, [dimensions.width, dimensions.height])

  // Confirmed bug fix (initial viewport only): open centred on all clusters, zoomed
  // out as far as the zoom limits allow, instead of the world origin. Re-fits on
  // resize until the viewer moves the map. Positions/placement are untouched.
  useEffect(() => {
    const canvas = canvasRef.current
    const zb = zoomBehaviorRef.current
    if (!canvas || !zb || userMovedRef.current || !constellations.length) return
    const measure = document.createElement('canvas').getContext('2d')
    if (measure) measure.font = LABEL_FONT
    const points = constellations.map(c => ({
      ...c.position,
      weight: getVTubersByConstellationLive(vtubers, c.id).length,
      labelHalfWidthPx: (measure?.measureText(c.name).width ?? c.name.length * 9) / 2 + 6,
    }))
    const isPhone = dimensions.width < 640
    const fit = fitMapTransform(points, dimensions.width, dimensions.height, {
      pad: 110, minK: MIN_ZOOM, maxK: 1, insetTop: isPhone ? 68 : 96, insetBottom: isPhone ? 128 : 68, insetX: 16,
    })
    if (!fit) return
    fittingRef.current = true
    select(canvas).call(zb.transform, zoomIdentity.translate(fit.x, fit.y).scale(fit.k))
    fittingRef.current = false
  }, [constellations, vtubers, dimensions.width, dimensions.height])

  // ── Main render loop ─────────────────────────────────────────────────────────
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    // CCTV glitch state
    let glitchTimer = 0
    let glitchActive = false
    let glitchIntensity = 0
    let nextGlitch = 2 + Math.random() * 4

    const render = () => {
      timeRef.current += 0.016
      const t = timeRef.current
      const tr = transformRef.current
      const k = tr.k
      const { width, height } = dimensions
      const consts = constellationsRef.current
      const stars = starPositionsRef.current
      const hovStar = hoveredStarRef.current
      const hovConst = hoveredConstRef.current

      ctx.clearRect(0, 0, width, height)

      // ── Background ───────────────────────────────────────────────────────────
      ctx.fillStyle = '#020408'
      ctx.fillRect(0, 0, width, height)

      // Deep space vignette
      const vig = ctx.createRadialGradient(width / 2, height / 2, 0, width / 2, height / 2, Math.max(width, height) * 0.75)
      vig.addColorStop(0, 'rgba(5,10,30,0)')
      vig.addColorStop(1, 'rgba(0,0,8,0.85)')
      ctx.fillStyle = vig
      ctx.fillRect(0, 0, width, height)

      // ── CCTV Glitch effects ───────────────────────────────────────────────────
      glitchTimer += 0.016
      if (glitchTimer > nextGlitch) {
        glitchActive = true
        glitchIntensity = 0.3 + Math.random() * 0.7
        glitchTimer = 0
        nextGlitch = 1.5 + Math.random() * 5
        setTimeout(() => { glitchActive = false }, 80 + Math.random() * 120)
      }

      // Scanlines — always on, subtle
      ctx.save()
      for (let y = 0; y < height; y += 3) {
        ctx.globalAlpha = 0.04
        ctx.fillStyle = '#000'
        ctx.fillRect(0, y, width, 1)
      }
      ctx.globalAlpha = 1
      ctx.restore()

      // Static noise — always faint
      ctx.save()
      const noiseCount = 400
      for (let i = 0; i < noiseCount; i++) {
        const nx = Math.random() * width
        const ny = Math.random() * height
        const nb = Math.random()
        ctx.globalAlpha = nb * 0.06
        ctx.fillStyle = nb > 0.5 ? '#fff' : '#0af'
        ctx.fillRect(nx, ny, 1, 1)
      }
      ctx.globalAlpha = 1
      ctx.restore()

      // Active glitch: horizontal tear + color fringe
      if (glitchActive) {
        const tearCount = Math.floor(glitchIntensity * 5)
        for (let i = 0; i < tearCount; i++) {
          const gy = Math.random() * height
          const gh = 1 + Math.random() * 4
          const gx = (Math.random() - 0.5) * 30 * glitchIntensity
          ctx.save()
          ctx.globalAlpha = 0.15 + Math.random() * 0.2
          // Copy a horizontal slice and shift it
          try {
            const slice = ctx.getImageData(0, Math.max(0, gy - gh), width, gh * 2)
            ctx.putImageData(slice, gx, Math.max(0, gy - gh))
          } catch (_) {}
          ctx.restore()
        }
        // Color fringe flash
        ctx.save()
        ctx.globalAlpha = 0.04 * glitchIntensity
        ctx.fillStyle = `hsl(${Math.random() * 60 + 160}, 100%, 60%)`
        ctx.fillRect(0, Math.random() * height, width, 2 + Math.random() * 8)
        ctx.globalAlpha = 1
        ctx.restore()

        // Extra static burst
        ctx.save()
        for (let i = 0; i < 200 * glitchIntensity; i++) {
          ctx.globalAlpha = Math.random() * 0.3
          ctx.fillStyle = Math.random() > 0.5 ? '#0ff' : '#f0f'
          ctx.fillRect(Math.random() * width, Math.random() * height, 1, 1)
        }
        ctx.globalAlpha = 1
        ctx.restore()
      }

      // ── Apply map transform ───────────────────────────────────────────────────
      ctx.save()
      ctx.translate(tr.x, tr.y)
      ctx.scale(k, k)

      // Ambient background stars
      for (let i = 0; i < 220; i++) {
        const bx = ((i * 43 + 7) % 1100) - 50
        const by = ((i * 71 + 13) % 900) - 50
        const tw = Math.sin(t * 1.6 + i * 0.9) * 0.3 + 0.7
        ctx.globalAlpha = tw * 0.5
        const hue = (i * 37) % 360
        ctx.fillStyle = `hsl(${hue}, 60%, 80%)`
        ctx.beginPath()
        ctx.arc(bx, by, (i % 3) * 0.4 + 0.3, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.globalAlpha = 1

      const showStars = k >= ZOOM_THRESHOLD

      if (showStars) {
        // ── Connection lines between stars ──────────────────────────────────
        consts.forEach(c => {
          const members = stars.filter(s => s.vtuber.category === c.id)
          if (members.length < 2) return
          ctx.strokeStyle = `${c.color}35`
          ctx.lineWidth = 1.5 / k
          ctx.setLineDash([6 / k, 8 / k])
          ctx.beginPath()
          members.forEach((s, i) => {
            const fx = s.x + Math.sin(t * 0.7 + s.x * 0.012) * 2
            const fy = s.y + Math.cos(t * 1.0 + s.y * 0.012) * 2
            if (i === 0) ctx.moveTo(fx, fy)
            else ctx.lineTo(fx, fy)
          })
          ctx.stroke()
          ctx.setLineDash([])
        })

        // ── Individual stars ────────────────────────────────────────────────
        stars.forEach(star => {
          const isHov = hovStar?.vtuber.id === star.vtuber.id
          const c = consts.find(x => x.id === star.vtuber.category)
          const color = c?.color ?? '#64b5f6'

          const fx = star.x + Math.sin(t * 0.7 + star.x * 0.012) * 2
          const fy = star.y + Math.cos(t * 1.0 + star.y * 0.012) * 2
          const r = isHov ? 16 : 10

          // Glow — vibrant and large
          if (isHov) {
            const g1 = ctx.createRadialGradient(fx, fy, 0, fx, fy, 55)
            g1.addColorStop(0, `${color}cc`)
            g1.addColorStop(0.3, `${color}55`)
            g1.addColorStop(1, 'transparent')
            ctx.fillStyle = g1
            ctx.beginPath()
            ctx.arc(fx, fy, 55, 0, Math.PI * 2)
            ctx.fill()
          }

          // Ambient pulse glow
          const pulse = Math.sin(t * 2.5 + star.x * 0.05) * 0.4 + 0.6
          const g2 = ctx.createRadialGradient(fx, fy, 0, fx, fy, r * 2.5)
          g2.addColorStop(0, `${color}${isHov ? 'ff' : 'aa'}`)
          g2.addColorStop(0.5, `${color}${isHov ? '88' : '44'}`)
          g2.addColorStop(1, 'transparent')
          ctx.globalAlpha = pulse * (isHov ? 1 : 0.8)
          ctx.fillStyle = g2
          ctx.beginPath()
          ctx.arc(fx, fy, r * 2.5, 0, Math.PI * 2)
          ctx.fill()
          ctx.globalAlpha = 1

          // Avatar or colored core
          if (k >= 2) {
            const img = imageCache.current.get(star.vtuber.id)
            if (img?.complete && img.naturalWidth > 0) {
              ctx.save()
              ctx.beginPath()
              ctx.arc(fx, fy, r, 0, Math.PI * 2)
              ctx.clip()
              ctx.drawImage(img, fx - r, fy - r, r * 2, r * 2)
              ctx.restore()
            } else {
              const core = ctx.createRadialGradient(fx, fy, 0, fx, fy, r)
              core.addColorStop(0, '#fff')
              core.addColorStop(0.4, color)
              core.addColorStop(1, `${color}00`)
              ctx.fillStyle = core
              ctx.beginPath()
              ctx.arc(fx, fy, r, 0, Math.PI * 2)
              ctx.fill()
            }
            // Ring
            ctx.strokeStyle = isHov ? '#ffffff' : `${color}cc`
            ctx.lineWidth = (isHov ? 2.5 : 1.5) / k
            ctx.beginPath()
            ctx.arc(fx, fy, r, 0, Math.PI * 2)
            ctx.stroke()
          } else {
            // Point star
            const core = ctx.createRadialGradient(fx, fy, 0, fx, fy, r)
            core.addColorStop(0, '#ffffff')
            core.addColorStop(0.25, color)
            core.addColorStop(1, `${color}00`)
            ctx.fillStyle = core
            ctx.beginPath()
            ctx.arc(fx, fy, r, 0, Math.PI * 2)
            ctx.fill()
          }

          // Label
          if (isHov || k >= 3.5) {
            const fs = Math.max(10, 13 / k)
            ctx.font = `${isHov ? '700' : '500'} ${fs}px "Space Grotesk", sans-serif`
            ctx.textAlign = 'center'
            ctx.textBaseline = 'top'
            const ly = fy + r + 5 / k
            // Shadow
            ctx.fillStyle = 'rgba(0,0,0,0.8)'
            ctx.fillText(star.vtuber.name, fx + 0.8, ly + 0.8)
            ctx.fillStyle = isHov ? '#ffffff' : '#e8f4ff'
            ctx.fillText(star.vtuber.name, fx, ly)
          }
        })

      } else {
        // ── Constellation orbs (zoomed out) ─────────────────────────────────
        consts.forEach(c => {
          const cx = c.position.x
          const cy = c.position.y
          const isHov = hovConst?.id === c.id
          const count = getVTubersByConstellationLive(vtubersRef.current, c.id).length
          const pulse = Math.sin(t * 1.2 + cx * 0.004) * 0.1 + 0.9
          const orbR = (isHov ? 95 : 75) * pulse

          // Outer nebula — VIBRANT
          const neb = ctx.createRadialGradient(cx, cy, 0, cx, cy, orbR * 2.2)
          neb.addColorStop(0, `${c.color}88`)
          neb.addColorStop(0.35, `${c.color}33`)
          neb.addColorStop(0.7, `${c.color}11`)
          neb.addColorStop(1, 'transparent')
          ctx.fillStyle = neb
          ctx.beginPath()
          ctx.arc(cx, cy, orbR * 2.2, 0, Math.PI * 2)
          ctx.fill()

          // Core orb — bright and saturated
          const orb = ctx.createRadialGradient(cx - orbR * 0.2, cy - orbR * 0.2, 0, cx, cy, orbR)
          orb.addColorStop(0, '#ffffff')
          orb.addColorStop(0.15, `${c.color}ff`)
          orb.addColorStop(0.55, `${c.color}99`)
          orb.addColorStop(1, `${c.color}22`)
          ctx.fillStyle = orb
          ctx.beginPath()
          ctx.arc(cx, cy, orbR, 0, Math.PI * 2)
          ctx.fill()

          // Bright ring
          ctx.strokeStyle = isHov ? '#ffffff' : `${c.color}dd`
          ctx.lineWidth = (isHov ? 2.5 : 1.5) / k
          ctx.shadowColor = c.color
          ctx.shadowBlur = isHov ? 20 / k : 10 / k
          ctx.beginPath()
          ctx.arc(cx, cy, orbR, 0, Math.PI * 2)
          ctx.stroke()
          ctx.shadowBlur = 0

          // Orbiting mini-stars
          for (let i = 0; i < Math.min(count, 8); i++) {
            const ang = (i / Math.min(count, 8)) * Math.PI * 2 + t * (isHov ? 0.5 : 0.3)
            const sx = cx + Math.cos(ang) * orbR * 0.7
            const sy = cy + Math.sin(ang) * orbR * 0.7
            ctx.globalAlpha = 0.9
            ctx.fillStyle = '#ffffff'
            ctx.beginPath()
            ctx.arc(sx, sy, 3 / k, 0, Math.PI * 2)
            ctx.fill()
          }
          ctx.globalAlpha = 1

          // Label
          const fs = 16 / k
          ctx.font = `700 ${fs}px "Space Grotesk", sans-serif`
          ctx.textAlign = 'center'
          ctx.textBaseline = 'middle'
          // Glow text effect
          ctx.shadowColor = c.color
          ctx.shadowBlur = isHov ? 18 / k : 8 / k
          ctx.fillStyle = '#ffffff'
          ctx.fillText(c.name, cx, cy)
          ctx.shadowBlur = 0

          ctx.font = `500 ${11 / k}px "Space Grotesk", sans-serif`
          ctx.fillStyle = isHov ? c.color : 'rgba(200,220,255,0.7)'
          ctx.fillText(`${count} creator${count !== 1 ? 's' : ''}`, cx, cy + fs * 1.3)

          if (isHov) {
            ctx.font = `400 ${9 / k}px "Space Grotesk", sans-serif`
            ctx.fillStyle = 'rgba(200,220,255,0.5)'
            ctx.fillText('click to zoom in', cx, cy + fs * 2.5)
          }
        })
      }

      ctx.restore()

      rafRef.current = requestAnimationFrame(render)
    }

    render()
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current) }
  }, [dimensions])

  // ── Mouse move — uses refs, no stale closures ─────────────────────────────
  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()
    const tr = transformRef.current
    const mx = (e.clientX - rect.left - tr.x) / tr.k
    const my = (e.clientY - rect.top - tr.y) / tr.k

    if (tr.k >= ZOOM_THRESHOLD) {
      const hitR2 = (22 / tr.k) ** 2
      const hit = starPositionsRef.current.find(s =>
        (s.x - mx) ** 2 + (s.y - my) ** 2 < hitR2
      ) ?? null

      hoveredStarRef.current = hit
      hoveredConstRef.current = null

      if (hit) {
        const sx = hit.x * tr.k + tr.x
        const sy = hit.y * tr.k + tr.y
        setTooltip({ vtuber: hit.vtuber, sx, sy })
        canvas.style.cursor = 'pointer'
      } else {
        setTooltip(null)
        canvas.style.cursor = 'grab'
      }
    } else {
      hoveredStarRef.current = null
      const hit = constellationsRef.current.find(c =>
        (c.position.x - mx) ** 2 + (c.position.y - my) ** 2 < 85 ** 2
      ) ?? null
      hoveredConstRef.current = hit
      setTooltip(null)
      canvas.style.cursor = hit ? 'pointer' : 'grab'
    }
  }, [])

  const handleMouseLeave = useCallback(() => {
    hoveredStarRef.current = null
    hoveredConstRef.current = null
    setTooltip(null)
  }, [])

  // ── Click — reads from refs, always fresh ─────────────────────────────────
  const handleClick = useCallback(() => {
    const star = hoveredStarRef.current
    const c = hoveredConstRef.current
    const canvas = canvasRef.current
    const zb = zoomBehaviorRef.current

    if (star) {
      // Navigate to VTuber profile
      router.push(`/vtuber/${star.vtuber.id}`)
      return
    }

    if (c && canvas && zb) {
      // Smoothly zoom into constellation (respecting prefers-reduced-motion)
      const target = zoomIdentity
        .translate(dimensions.width / 2 - c.position.x * 2.4, dimensions.height / 2 - c.position.y * 2.4)
        .scale(2.4)
      const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
      if (reduced) {
        select(canvas).call(zb.transform, target)
        return
      }
      if (animRafRef.current) cancelAnimationFrame(animRafRef.current)
      const start = transformRef.current
      const startedAt = performance.now()
      const duration = 320
      const step = (now: number) => {
        const p = Math.min(1, (now - startedAt) / duration)
        const ease = 1 - Math.pow(1 - p, 3)
        const next = zoomIdentity
          .translate(start.x + (target.x - start.x) * ease, start.y + (target.y - start.y) * ease)
          .scale(start.k + (target.k - start.k) * ease)
        select(canvas).call(zb.transform, next)
        if (p < 1) {
          animRafRef.current = requestAnimationFrame(step)
        } else {
          animRafRef.current = null
        }
      }
      animRafRef.current = requestAnimationFrame(step)
    }
  }, [router, dimensions.width, dimensions.height])

  const resetView = useCallback(() => {
    const canvas = canvasRef.current
    const zb = zoomBehaviorRef.current
    if (!canvas || !zb || !constellationsRef.current.length) return
    const isPhone = dimensions.width < 640
    const points = constellationsRef.current.map(c => ({
      ...c.position,
      weight: getVTubersByConstellationLive(vtubersRef.current, c.id).length,
      labelHalfWidthPx: c.name.length * 4.5 + 6,
    }))
    const fit = fitMapTransform(points, dimensions.width, dimensions.height, {
      pad: 110, minK: MIN_ZOOM, maxK: 1, insetTop: isPhone ? 68 : 96, insetBottom: isPhone ? 128 : 68, insetX: 16,
    })
    if (!fit) return
    fittingRef.current = true
    userMovedRef.current = false
    setHasMoved(false)
    select(canvas).call(zb.transform, zoomIdentity.translate(fit.x, fit.y).scale(fit.k))
    fittingRef.current = false
  }, [dimensions.width, dimensions.height])

  return (
    <div ref={containerRef} className="relative w-full h-full min-h-[300px] md:min-h-[500px] bg-vault-void overflow-hidden">
      <AnalogStaticCanvas
        active
        intensity={0.35}
        className="absolute inset-0 w-full h-full pointer-events-none opacity-[0.12] mix-blend-screen"
      />
      <canvas
        ref={canvasRef}
        width={dimensions.width}
        height={dimensions.height}
        className="w-full h-full"
        style={{ touchAction: 'none', cursor: loading ? 'default' : 'grab', position: 'relative', zIndex: 1 }}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        onClick={handleClick}
      />

      {/* Loading overlay — rendered on top of canvas so refs are always attached */}
      {loading && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-vault-void">
          <div className="relative w-16 h-16">
            <div className="absolute inset-0 rounded-full border border-cyan-400/20 animate-ping" />
            <div className="absolute inset-0 rounded-full border border-cyan-400/40 animate-pulse" />
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="h-2 w-2 rounded-full bg-cyan-400 animate-pulse" />
            </div>
          </div>
          <p className="text-sm text-cyan-400/60 animate-pulse tracking-widest uppercase text-xs">
            Mapping constellations…
          </p>
        </div>
      )}

      {/* Load failure / empty overlay */}
      {(!loading || retrying) && (error || !vtubers.length) && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-vault-void/80">
          <p className="text-sm text-cyan-400/70">{error || retrying ? 'Couldn\u2019t load the vibe map.' : 'No creators to show yet.'}</p>
          {(error || retrying) && (
            <button type="button" onClick={() => { setRetrying(true); reload() }} disabled={retrying} className="px-3 py-1.5 rounded-lg bg-black/70 border border-white/10 text-xs text-white hover:border-cyan-400/40 transition-colors disabled:opacity-50 disabled:cursor-default">
              {retrying ? 'Loading\u2026' : 'Retry'}
            </button>
          )}
        </div>
      )}

      {/* Resting-state archive bar + zoom indicator (hidden on phone while first-visit card is open) */}
      {!loading && (
        <div className={`${hideOverlaysOnPhone ? 'hidden sm:flex' : 'flex'} absolute bottom-4 left-4 z-20 flex-wrap items-center gap-2.5 px-3.5 py-2 rounded-surface bg-black/80 border border-white/15 backdrop-blur-sm text-label select-none`}>
          <span className="font-mono uppercase tracking-[0.12em] text-vault-cream/85">
            {constellations.length} constellations · {vtubers.length} creators
          </span>
          <span className="text-white/25" aria-hidden>|</span>
          <span className="text-white/50">zoom <strong className="text-white font-medium tabular-nums">{zoomPct}%</strong></span>
          {zoomPct < ZOOM_THRESHOLD * 100 && (
            <span className="hidden md:inline text-vault-gold/80">· click a constellation to explore</span>
          )}
          {hasMoved && (
            <button
              type="button"
              onClick={resetView}
              className="ml-1 rounded-control border border-white/15 px-2 py-0.5 text-label font-mono uppercase tracking-wider text-vault-cream hover:border-vault-gold/60 hover:text-vault-gold transition-colors"
            >
              Reset
            </button>
          )}
        </div>
      )}

      {/* Desktop instructions — hidden on phones so it never collides with the top mode toggle */}
      {!loading && (
        <div className="hidden md:block absolute top-3 right-4 z-20 px-3 py-1.5 rounded-surface bg-black/65 border border-white/10 backdrop-blur-sm text-label text-white/50 select-none">
          scroll to zoom · drag to pan · click a constellation
        </div>
      )}

      {/* VTuber tooltip — click target */}
      {tooltip && (
        <div
          className="absolute z-20 pointer-events-none"
          style={{
            left: Math.min(tooltip.sx + 20, dimensions.width - 260),
            top: Math.max(tooltip.sy - 16, 8),
          }}
        >
          <div className="w-56 rounded-surface bg-black/95 border border-cyan-400/30 shadow-2xl shadow-cyan-900/40 overflow-hidden backdrop-blur-sm">
            <div className="flex items-center gap-3 p-3 border-b border-white/5">
              <img
                src={tooltip.vtuber.avatarUrl}
                alt={tooltip.vtuber.name}
                className="h-10 w-10 rounded-full border border-cyan-400/40 flex-shrink-0"
              />
              <div className="min-w-0">
                <p className="font-bold text-white text-sm truncate">{tooltip.vtuber.name}</p>
                <p className="text-xs text-cyan-400/70 truncate">
                  {constellationsRef.current.find(c => c.id === tooltip.vtuber.category)?.name ?? ''}
                </p>
              </div>
            </div>
            {tooltip.vtuber.bio && (
              <p className="px-3 py-2 text-xs text-white/50 line-clamp-2 leading-relaxed">
                {tooltip.vtuber.bio}
              </p>
            )}
            <div className="px-3 pb-2.5 pt-0.5 text-xs text-cyan-400/80 flex items-center gap-1.5">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-cyan-400 animate-pulse" />
              Click to open profile
            </div>
          </div>
        </div>
      )}

    </div>
  )
}
