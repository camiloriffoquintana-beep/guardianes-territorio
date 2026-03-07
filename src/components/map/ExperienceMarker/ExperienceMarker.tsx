import { Marker, Popup } from 'react-leaflet'
import type { LocalExperienceRecord } from '../../../services/offline/db'
import { CATEGORIES } from '../../../types/category'
import { EMOTIONS } from '../../../types/emotion'
import { TEMPORALITIES } from '../../../types/temporality'
import { createNodeIcon } from '../NodeMarker/createNodeIcon'
import nodeMarkerStyles from '../NodeMarker/NodeMarker.module.css'
import { useLanguage } from '../../../hooks/useLanguage'
import styles from './ExperienceMarker.module.css'

interface ExperienceMarkerProps {
  experience: LocalExperienceRecord
  onClick?: () => void
  zoom: number
  isPulsing?: boolean
}

export default function ExperienceMarker({ experience, onClick, zoom, isPulsing = false }: ExperienceMarkerProps) {
  const { language } = useLanguage()
  const category = CATEGORIES[experience.category]
  const emotion = EMOTIONS[experience.emotion]
  const temporality = TEMPORALITIES[experience.temporalityType]
  const validationLabels = language === 'es'
    ? { new: 'Nuevo', reviewed: 'Revisado', validated: 'Validado' }
    : { new: 'New', reviewed: 'Reviewed', validated: 'Validated' }
  const researcherLabel = language === 'es' ? 'Investigación' : 'Research'
  const validationStatus = experience.validationStatus ?? 'new'
  const color = category?.color || '#666666'
  const isGhost = experience.temporalityType === 'pasado_lejano' || experience.temporalityType === 'comparacion'

  const icon = createNodeIcon({
    localId: experience.localId,
    categoryId: experience.category,
    zoom,
    variant: isGhost ? 'ghost' : 'normal',
    className: isPulsing ? nodeMarkerStyles.isPulsing : undefined
  })

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString(language === 'es' ? 'es-CL' : 'en-US', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    })
  }

  return (
    <Marker
      position={[experience.latitude, experience.longitude]}
      icon={icon}
      eventHandlers={onClick ? { click: onClick } : undefined}
    >
      <Popup className={styles.popup}>
        <article className={styles.popupContent}>
          {/* Encabezado con categoría y emoción */}
          <header className={styles.popupHeader}>
            <span
              className={styles.categoryTag}
              style={{ backgroundColor: color }}
            >
              {language === 'es' ? category?.colloquialLabel : category?.colloquialLabelEn}
            </span>
            <span className={styles.emotionTag}>
              {language === 'es' ? emotion?.label : emotion?.labelEn}
            </span>
            {(experience.recordType ?? 'community') === 'researcher' && (
              <span className={styles.researcherTag}>{researcherLabel}</span>
            )}
            <span className={`${styles.validationTag} ${styles[`validation_${validationStatus}`]}`}>
              {validationLabels[validationStatus]}
            </span>
          </header>

          {/* Descripción */}
          <p className={styles.description}>
            {experience.description || experience.narrativeObservation || experience.narrativeImportance || '—'}
          </p>

          {/* Texto de comparación si existe */}
          {experience.comparisonText && (
            <blockquote className={styles.comparison}>
              <span className={styles.comparisonLabel}>Antes era así:</span>
              {experience.comparisonText}
            </blockquote>
          )}

          {/* Nombre del lugar */}
          {experience.locationName && (
            <p className={styles.locationName}>
              📍 {experience.locationName}
            </p>
          )}

          {/* Pie con temporalidad y fecha */}
          <footer className={styles.popupFooter}>
            <span className={styles.temporality}>
              {language === 'es' ? temporality?.label : temporality?.labelEn}
              {experience.temporalityEpoch && ` · ${experience.temporalityEpoch}`}
            </span>
            <span className={styles.date}>
              {formatDate(experience.createdAt)}
            </span>
          </footer>
        </article>
      </Popup>
    </Marker>
  )
}
