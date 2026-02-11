// Ajustes visuales de lazos: widths/alpha/blur para iterar rápido.
export const CONNECTIONS_VISUAL = {
  k: 3,
  minDist: 20,
  maxEdges: 180,
  radius: {
    base: 240,
    min: 160,
    max: 700,
    exponent: 0.45,
    zoomRef: 13
  },
  zoomFade: {
    start: 9,
    end: 11
  },
  distanceFade: {
    focus: 0.6,
    falloff: 1.5
  },
  curve: {
    amplitude: 0.12,
    min: 6,
    max: 48,
    wobble: 0.05
  },
  wash: {
    widths: { low: 32, mid: 24, high: 18 },
    alpha: 0.1,
    blur: 18
  },
  core: {
    widths: { low: 12, mid: 8, high: 6 },
    alpha: 0.12,
    blur: 0
  },
  highlight: {
    widths: { low: 2.0, mid: 1.6, high: 1.2 },
    alpha: 0.12,
    dash: [6, 10] as [number, number],
    shimmerSpeed: 0.6
  },
  braid: {
    strands: 3,
    spacing: 7,
    drift: 3,
    taper: 0.55
  },
  grain: {
    enabled: true,
    count: 35,
    radius: 14,
    alpha: 0.06
  },
  grooves: {
    enabled: true,
    passes: 2,
    widths: [2.2, 1.4] as [number, number],
    dash: [[10, 14], [2, 10]] as [number[], number[]],
    alpha: 0.18
  },
  dotted: {
    enabled: true,
    alpha: 0.08,
    width: 1.1,
    dash: [2, 10] as [number, number]
  },
  colors: {
    wash: 'rgba(88, 98, 90, 1)',
    core: 'rgba(65, 76, 62, 1)',
    highlight: 'rgba(255,255,255,1)'
  },
  sparkles: {
    enabled: true,
    probability: 0.08,
    size: 1.4,
    alpha: 0.18
  },
  lowPower: {
    dpr: 1.5,
    maxEdges: 120,
    k: 2,
    blurScale: 0.7,
    fps: 30
  },
  perf: {
    degradeMs: 22,
    stopAnimMs: 30
  }
} as const
