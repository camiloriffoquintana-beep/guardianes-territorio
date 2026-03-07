import { db } from './db'

export async function exportUserData(
  userId: string | null,
  format: 'json' | 'geojson' | 'csv',
  apodo?: string | null
): Promise<void> {
  const all = await db.experiences
    .filter((e) =>
      !e.deletedAt &&
      (
        (userId !== null && e.userId === userId) ||
        (apodo !== null && apodo !== undefined && e.apodo === apodo)
      )
    )
    .toArray()

  let content: string
  let filename: string
  let mimeType: string

  if (format === 'geojson') {
    const geojson = {
      type: 'FeatureCollection',
      features: all.map((e) => ({
        type: 'Feature',
        geometry: {
          type: 'Point',
          coordinates: [e.longitude, e.latitude]
        },
        properties: {
          id: e.localId,
          description: e.description,
          category: e.category,
          emotion: e.emotion,
          temporality: e.temporalityType,
          epoch: e.temporalityEpoch ?? null,
          locationName: e.locationName ?? null,
          validationStatus: e.validationStatus ?? 'new',
          sessionId: e.sessionId ?? null,
          sourceType: e.sourceType ?? 'registered',
          apodo: e.apodo ?? null,
          isPublic: e.isPublic,
          createdAt: e.createdAt
        }
      }))
    }
    content = JSON.stringify(geojson, null, 2)
    filename = `guardianes-territorio-${dateStamp()}.geojson`
    mimeType = 'application/geo+json'
  } else if (format === 'csv') {
    const header = 'id,description,category,emotion,temporality,latitude,longitude,locationName,sessionId,sourceType,apodo,createdAt'
    const rows = all.map((e) =>
      [
        e.localId,
        csvEscape(e.description),
        e.category,
        e.emotion,
        e.temporalityType,
        e.latitude,
        e.longitude,
        csvEscape(e.locationName ?? ''),
        e.sessionId ?? '',
        e.sourceType ?? 'registered',
        csvEscape(e.apodo ?? ''),
        e.createdAt
      ].join(',')
    )
    content = [header, ...rows].join('\n')
    filename = `guardianes-territorio-${dateStamp()}.csv`
    mimeType = 'text/csv'
  } else {
    content = JSON.stringify(all, null, 2)
    filename = `guardianes-territorio-${dateStamp()}.json`
    mimeType = 'application/json'
  }

  triggerDownload(content, filename, mimeType)
}

function csvEscape(value: string): string {
  if (value.includes(',') || value.includes('"') || value.includes('\n')) {
    return `"${value.replace(/"/g, '""')}"`
  }
  return value
}

function dateStamp(): string {
  return new Date().toISOString().slice(0, 10)
}

function triggerDownload(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}
