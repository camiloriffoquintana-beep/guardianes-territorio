export const NODE_VISUAL = {
  size: 160,
  baseRadius: 22,
  ringGap: 6,
  zoomThresholds: {
    high: 15,
    mid: 13
  },
  ringCountByZoom: {
    high: 7,
    mid: 4,
    low: 3
  },
  profile: {
    steps: 96,
    amplitudes: [0.04, 0.025, 0.02] as [number, number, number],
    amplitudeJitter: [0.03, 0.02, 0.015] as [number, number, number],
    frequencies: {
      primary: 2,
      secondaryRange: [1, 2] as [number, number],
      tertiary: 2
    },
    clamp: {
      min: 0.85,
      max: 1.2
    }
  },
  haloOpacity: 0.44,
  haloRadius: 15.4,
  haloBlur: 7,
  haloOuterOpacityFactor: 0.35,
  ringOpacityRange: [0.5, 0.24] as [number, number],
  ringStrokeWidthRange: [1.15, 0.6] as [number, number],
  ringBlur: 0.6,
  ringRadiusJitter: [0.99, 1.01] as [number, number],
  ringDash: '3 6',
  diamondBlur: 8,
  diamondCoreOpacity: 0.42,
  diamondAuraOpacity: 0.28,
  diamondSize: 34,
  diamondAuraScale: 2.2,
  diamondMidScale: 1.7,
  diamondCoreScale: 1.15,
  diamondMidOpacityFactor: 0.6,
  diamondCornerRadius: 12,
  diamondMidCornerRadius: 10,
  diamondCoreCornerRadius: 9,
  iconScale: 1.2,
  iconOpacity: 1,
  iconBaseSize: 24,
  ghostOpacityMultiplier: 0.85,
  ghostSaturation: 0.55,
  cluster: {
    scaleByZoom: {
      high: 1,
      mid: 1.1,
      low: 1.2
    },
    counter: {
      fontSize: 12,
      offset: { x: 20, y: 20 },
      opacity: 0.9,
      fontFamily: "'Crimson Text', serif"
    },
    accentMax: 2,
    accentScale: 0.5,
    accentOpacity: 0.55,
    accentPositions: [
      { x: -22, y: 18 },
      { x: 22, y: -18 }
    ]
  }
} as const
