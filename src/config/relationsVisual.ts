export const RELATIONS_VISUAL = {
  viewportPadding: 0.15,
  maxEdgesTotal: 200,
  maxEdgesPerAuthor: 6,
  base: {
    color: 'rgba(86, 96, 84, 0.18)',
    weight: 4,
    opacity: 0.18
  },
  highlight: {
    color: 'rgba(255,255,255,0.12)',
    weight: 1.5,
    opacity: 0.12,
    dashArray: '6 10'
  },
  curve: {
    enabled: true,
    offset: 18
  },
  lowPower: {
    maxEdgesTotal: 80,
    maxEdgesPerAuthor: 4,
    weightScale: 0.8
  }
} as const
