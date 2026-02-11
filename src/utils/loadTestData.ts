import { db } from '../services/offline/db'
import type { DemoPresetKey } from './demoPresets'
import { DEMO_PRESETS } from './demoPresets'

export interface LoadTestOptions {
  preset?: DemoPresetKey
  force?: boolean
}

const DEFAULT_PRESET: DemoPresetKey = 'concepcion'

function getPresetFromQuery(): DemoPresetKey | null {
  if (typeof window === 'undefined') return null
  const params = new URLSearchParams(window.location.search)
  const preset = params.get('preset') as DemoPresetKey | null
  if (!preset) return null
  return preset in DEMO_PRESETS ? preset : null
}

function resolvePreset(preset?: DemoPresetKey): DemoPresetKey {
  const queryPreset = getPresetFromQuery()
  if (preset && preset in DEMO_PRESETS) return preset
  if (queryPreset) return queryPreset
  return DEFAULT_PRESET
}

export async function loadTestExperiences(options: LoadTestOptions = {}): Promise<number> {
  const preset = resolvePreset(options.preset)
  const entries = DEMO_PRESETS[preset] ?? DEMO_PRESETS[DEFAULT_PRESET]

  if (options.force) {
    await db.experiences.clear()
    await db.photos.clear()
  } else {
    const existingCount = await db.experiences.count()
    if (existingCount > 0) {
      console.log('Ya hay experiencias cargadas. Usa clearTestData() si quieres recargar.')
      return existingCount
    }
  }

  for (const exp of entries) {
    await db.experiences.add({
      ...exp,
      syncStatus: 'local-only',
      updatedAt: exp.createdAt
    })
  }

  console.log(`✓ ${entries.length} experiencias de prueba cargadas (${preset})`)
  return entries.length
}

export async function clearTestData(): Promise<void> {
  await db.experiences.clear()
  await db.photos.clear()
  console.log('✓ Datos de prueba eliminados')
}

if (typeof window !== 'undefined') {
  ;(window as unknown as { loadTestExperiences: typeof loadTestExperiences }).loadTestExperiences = loadTestExperiences
  ;(window as unknown as { clearTestData: typeof clearTestData }).clearTestData = clearTestData
}
