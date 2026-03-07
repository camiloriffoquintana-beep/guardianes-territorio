import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { db } from '../../services/offline/db'
import { generateSynthesis, prepareExperiencesForSynthesis, calculateStats, calculateAreaBounds } from '../../services/ai/synthesis'
import { useAuth } from '../../hooks/useAuth'
import { useLanguage } from '../../hooks/useLanguage'
import type { SynthesisFormat } from '../../prompts/synthesis-v1'
import styles from './SynthesisPanel.module.css'

const MIN_THRESHOLD = 10
const MAX_RECORDS = 100
const SYNTHESIS_MIN_ZOOM = 14

interface MapBounds {
  north: number
  south: number
  east: number
  west: number
}

interface SynthesisPanelProps {
  onClose: () => void
  currentZoom?: number
  bounds?: MapBounds | null
}

type PanelState = 'idle' | 'generating' | 'done' | 'error'

export default function SynthesisPanel({ onClose, currentZoom = 14, bounds }: SynthesisPanelProps) {
  const { isAuthenticated } = useAuth()
  const { language } = useLanguage()
  const navigate = useNavigate()
  const [count, setCount] = useState(0)
  const [format, setFormat] = useState<SynthesisFormat>('relato')
  const [result, setResult] = useState<string | null>(null)
  const [resultMeta, setResultMeta] = useState<{ total: number; included: number; verified: number; unverified: number } | null>(null)
  const [state, setState] = useState<PanelState>('idle')
  const [error, setError] = useState<string | null>(null)

  const es = language === 'es'
  const zoomOk = currentZoom >= SYNTHESIS_MIN_ZOOM

  // Count experiences within current map bounds
  const countInBounds = useCallback(async () => {
    if (!bounds) {
      const total = await db.experiences.filter((e) => !e.deletedAt).count()
      setCount(total)
      return
    }
    const { north, south, east, west } = bounds
    const total = await db.experiences
      .filter((e) =>
        !e.deletedAt &&
        e.latitude >= south && e.latitude <= north &&
        e.longitude >= west && e.longitude <= east
      )
      .count()
    setCount(total)
  }, [bounds])

  useEffect(() => {
    countInBounds()
  }, [countInBounds])

  const formatOptions: Array<{ id: SynthesisFormat; label: string; desc: string }> = es
    ? [
      { id: 'relato', label: 'Relato comunitario', desc: 'Para la radio, el boletín, la asamblea' },
      { id: 'informe', label: 'Informe técnico', desc: 'Para organizaciones, municipio, academia' },
      { id: 'carta', label: 'Carta al territorio', desc: 'Para leer en público, mural, acto' },
      { id: 'visual', label: 'Síntesis visual', desc: 'Para proyectar en pantalla grande' }
    ]
    : [
      { id: 'relato', label: 'Community narrative', desc: 'For radio, newsletter, assembly' },
      { id: 'informe', label: 'Technical report', desc: 'For organizations, institutions' },
      { id: 'carta', label: 'Letter to this place', desc: 'To read aloud, mural, public act' },
      { id: 'visual', label: 'Visual synthesis', desc: 'For projection on a large screen' }
    ]

  const readinessLabel = () => {
    if (!zoomOk) return es ? 'Acércate al mapa para resumir este lugar' : 'Zoom in to summarize this area'
    if (count === 0) return es ? 'Sin registros en esta área' : 'No records in this area'
    if (count < MIN_THRESHOLD) return es
      ? `${count} registros — se necesitan al menos ${MIN_THRESHOLD} para resumir`
      : `${count} records — at least ${MIN_THRESHOLD} needed to summarize`
    return es ? `✓ ${count} registros en esta área` : `✓ ${count} records in this area`
  }

  const readinessColor = !zoomOk ? '#9e9e9e' : count >= MIN_THRESHOLD ? '#4caf7d' : '#ef5350'

  const handleGenerate = async () => {
    setError(null)
    setState('generating')
    try {
      // Fetch experiences in current map bounds
      let allInBounds
      if (bounds) {
        const { north, south, east, west } = bounds
        allInBounds = await db.experiences
          .filter((e) =>
            !e.deletedAt &&
            e.latitude >= south && e.latitude <= north &&
            e.longitude >= west && e.longitude <= east
          )
          .toArray()
      } else {
        allInBounds = await db.experiences.filter((e) => !e.deletedAt).toArray()
      }

      if (allInBounds.length < MIN_THRESHOLD) {
        throw new Error(es
          ? `Se necesitan al menos ${MIN_THRESHOLD} registros para resumir`
          : `At least ${MIN_THRESHOLD} records needed to summarize`
        )
      }

      const totalInArea = allInBounds.length

      // Sort by most recent, cap at MAX_RECORDS
      const sorted = allInBounds.sort((a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      )
      const capped = sorted.slice(0, MAX_RECORDS)

      const verified = capped.filter(e => e.sourceType === 'registered').length
      const unverified = capped.length - verified

      // Prefer serverId for DB audit trail, fall back to localId
      const mapped = capped.map((e) => ({
        id: e.serverId ?? e.localId,
        userId: e.userId,
        description: e.description,
        category: e.category,
        emotion: e.emotion,
        temporalityType: e.temporalityType,
        temporalityDate: e.temporalityDate,
        temporalityEpoch: e.temporalityEpoch,
        comparisonText: e.comparisonText,
        latitude: e.latitude,
        longitude: e.longitude,
        isPublic: e.isPublic,
        createdAt: e.createdAt,
        updatedAt: e.updatedAt
      }))

      const stats = calculateStats(mapped)
      const areaBounds = calculateAreaBounds(mapped)
      const prepared = prepareExperiencesForSynthesis(mapped)

      const response = await generateSynthesis({
        experiences: prepared,
        area: areaBounds,
        stats,
        locale: language as 'es' | 'en',
        format
      })

      setResult(response.synthesis)
      setResultMeta({ total: totalInArea, included: capped.length, verified, unverified })
      setState('done')
    } catch (err) {
      setError(err instanceof Error ? err.message : (es ? 'Error al generar la síntesis' : 'Error generating synthesis'))
      setState('error')
    }
  }

  const handleCopy = () => {
    if (result) navigator.clipboard.writeText(result)
  }

  const handleShare = () => {
    if (result && navigator.share) {
      navigator.share({ text: result })
    } else if (result) {
      navigator.clipboard.writeText(result)
    }
  }

  const handleReset = () => {
    setResult(null)
    setResultMeta(null)
    setState('idle')
    setError(null)
  }

  // Guard: authentication required to generate synthesis
  if (!isAuthenticated) {
    return (
      <div className={styles.overlay} onClick={(e) => e.target === e.currentTarget && onClose()}>
        <div className={styles.panel}>
          <div className={styles.header}>
            <h2 className={styles.title}>
              {es ? 'Resumen del área' : 'Area summary'}
            </h2>
            <button className={styles.closeBtn} onClick={onClose} aria-label={es ? 'Cerrar' : 'Close'}>×</button>
          </div>
          <div className={styles.authGuard}>
            <p className={styles.authGuardText}>
              {es
                ? 'Para generar un resumen necesitas una cuenta. Tus registros ya aparecen en el mapa y forman parte del corpus.'
                : 'To generate a summary you need an account. Your records already appear on the map and are part of the corpus.'}
            </p>
            <button
              className={styles.generateBtn}
              onClick={() => { onClose(); navigate('/settings') }}
            >
              {es ? 'Vincular mi email' : 'Link my email'}
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className={styles.overlay} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className={styles.panel}>
        <div className={styles.header}>
          <h2 className={styles.title}>
            {es ? 'Resumen del área' : 'Area summary'}
          </h2>
          <button className={styles.closeBtn} onClick={onClose} aria-label={es ? 'Cerrar' : 'Close'}>×</button>
        </div>

        {state !== 'done' && (
          <>
            <div className={styles.readiness} style={{ borderColor: readinessColor }}>
              <span style={{ color: readinessColor }}>{readinessLabel()}</span>
            </div>

            {!zoomOk && (
              <p className={styles.zoomHint}>
                {es
                  ? 'Usa el zoom del mapa para acercarte a un barrio, humedal o caleta antes de sintetizar.'
                  : 'Use the map zoom to get closer to a neighborhood, wetland or cove before synthesizing.'}
              </p>
            )}

            {zoomOk && count >= MIN_THRESHOLD && (
              <div className={styles.privacyNote}>
                <span className={styles.infoIcon}>ⓘ</span>
                <span>
                  {es
                    ? 'Para generar el resumen, enviaremos las descripciones de los registros a un servidor externo. No se enviarán fotos ni coordenadas exactas.'
                    : 'To generate the summary, we will send record descriptions to an external server. No photos or exact coordinates will be sent.'}
                </span>
              </div>
            )}

            {zoomOk && (
              <div className={styles.formatSection}>
                <p className={styles.formatLabel}>{es ? '¿Qué tipo de resumen quieres?' : 'What type of summary?'}</p>
                <div className={styles.formatGrid}>
                  {formatOptions.map((opt) => (
                    <button
                      key={opt.id}
                      className={`${styles.formatButton} ${format === opt.id ? styles.selected : ''}`}
                      onClick={() => setFormat(opt.id)}
                    >
                      <span className={styles.formatName}>{opt.label}</span>
                      <span className={styles.formatDesc}>{opt.desc}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {error && <p className={styles.error}>{error}</p>}

            <button
              className={styles.generateBtn}
              onClick={handleGenerate}
              disabled={state === 'generating' || count < MIN_THRESHOLD || !zoomOk}
            >
              {state === 'generating'
                ? (es ? 'Generando...' : 'Generating...')
                : (es ? 'Generar resumen' : 'Generate summary')}
            </button>
          </>
        )}

        {state === 'generating' && (
          <div className={styles.generatingFeedback}>
            <div className={styles.pulseRing} />
            <p>{es ? 'Tejiendo las voces de este lugar...' : 'Weaving the voices of this place...'}</p>
          </div>
        )}

        {state === 'done' && result && (
          <div className={styles.resultSection}>
            <div className={styles.formatBadge}>{formatOptions.find((f) => f.id === format)?.label}</div>
            <div className={styles.resultText}>{result}</div>
            {resultMeta && (
              <p className={styles.resultMeta}>
                {es
                  ? `Basada en ${resultMeta.included}${resultMeta.total > resultMeta.included ? ` de ${resultMeta.total}` : ''} registros en esta área (${resultMeta.verified} verificados, ${resultMeta.unverified} no verificados).`
                  : `Based on ${resultMeta.included}${resultMeta.total > resultMeta.included ? ` of ${resultMeta.total}` : ''} records in this area (${resultMeta.verified} verified, ${resultMeta.unverified} unverified).`}
              </p>
            )}
            <div className={styles.resultActions}>
              <button className={styles.actionBtn} onClick={handleCopy}>
                {es ? 'Copiar texto' : 'Copy text'}
              </button>
              <button className={styles.actionBtn} onClick={handleShare}>
                {es ? 'Compartir' : 'Share'}
              </button>
              <button className={styles.actionBtnSecondary} onClick={handleReset}>
                {es ? 'Otro formato' : 'Another format'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
