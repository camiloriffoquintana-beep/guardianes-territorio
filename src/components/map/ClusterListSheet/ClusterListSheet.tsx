import { useMemo } from 'react'
import type { LocalExperienceRecord } from '../../../services/offline/db'
import { CATEGORIES } from '../../../types/category'
import { TEMPORALITIES } from '../../../types/temporality'
import eyesSvg from '../../../assets/icons/nodes/eyes.svg?raw'
import arrowsClockwiseSvg from '../../../assets/icons/nodes/arrows-clockwise.svg?raw'
import armFlexSvg from '../../../assets/icons/nodes/arm-flex.svg?raw'
import warningTriangleSvg from '../../../assets/icons/nodes/warning-triangle.svg?raw'
import heartSvg from '../../../assets/icons/nodes/heart.svg?raw'
import { useLanguage } from '../../../context/LanguageContext'
import styles from './ClusterListSheet.module.css'

interface ClusterListSheetProps {
  open: boolean
  items: LocalExperienceRecord[]
  onClose: () => void
  onSelect: (item: LocalExperienceRecord) => void
}

const ICONS: Record<string, string> = {
  encuentro_ser_vivo: eyesSvg,
  cambio: arrowsClockwiseSvg,
  practica_cuidado: armFlexSvg,
  amenaza: warningTriangleSvg,
  momento_especial: heartSvg
}

function extractSvgBody(raw: string) {
  const match = raw.match(/<svg[^>]*>([\s\S]*?)<\/svg>/i)
  return (match ? match[1] : raw).trim()
}

function extractViewBox(raw: string) {
  const match = raw.match(/viewBox\s*=\s*["']([^"']+)["']/i)
  if (!match) {
    return { minX: 0, minY: 0, width: 24, height: 24 }
  }
  const parts = match[1].split(/[\s,]+/).map((value) => Number.parseFloat(value))
  if (parts.length !== 4 || parts.some((value) => Number.isNaN(value))) {
    return { minX: 0, minY: 0, width: 24, height: 24 }
  }
  return {
    minX: parts[0],
    minY: parts[1],
    width: parts[2],
    height: parts[3]
  }
}

function MiniNode({ categoryId, color }: { categoryId: string; color: string }) {
  const raw = ICONS[categoryId] || heartSvg
  const body = extractSvgBody(raw)
  const viewBox = extractViewBox(raw)
  const viewBoxSize = Math.max(viewBox.width, viewBox.height)
  const scale = 12 / viewBoxSize
  const center = 12

  return (
    <svg className={styles.miniNode} viewBox="0 0 24 24" aria-hidden="true">
      <rect
        x="5.5"
        y="5.5"
        width="13"
        height="13"
        rx="3"
        ry="3"
        transform="rotate(45 12 12)"
        fill={color}
        opacity="0.9"
      />
      <g
        transform={`translate(${center} ${center}) scale(${scale}) translate(-${viewBox.minX + viewBox.width / 2} -${viewBox.minY + viewBox.height / 2})`}
        fill="#fff"
        color="#fff"
        dangerouslySetInnerHTML={{ __html: body }}
      />
    </svg>
  )
}

export default function ClusterListSheet({ open, items, onClose, onSelect }: ClusterListSheetProps) {
  const { language } = useLanguage()
  const sorted = useMemo(() => {
    return [...items].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  }, [items])

  if (!open) return null

  const labels = language === 'es'
    ? {
      title: 'memorias aquí',
      subtitle: 'Selecciona una para ver detalles',
      fallback: 'Memoria registrada'
    }
    : {
      title: 'memories here',
      subtitle: 'Select one to see details',
      fallback: 'Memory recorded'
    }

  return (
    <div className={styles.overlay}>
      <div className={styles.sheet}>
        <header className={styles.header}>
          <div>
            <p className={styles.title}>{items.length} {labels.title}</p>
            <p className={styles.subtitle}>{labels.subtitle}</p>
          </div>
          <button type="button" className={styles.closeButton} onClick={onClose} aria-label="Cerrar">
            ✕
          </button>
        </header>

        <div className={styles.list}>
          {sorted.map((item) => {
            const category = CATEGORIES[item.category]
            const temporality = TEMPORALITIES[item.temporalityType]
            const date = new Date(item.createdAt)
            const dateLabel = date.toLocaleDateString(language === 'es' ? 'es-CL' : 'en-US', { day: 'numeric', month: 'short' })

            return (
              <button
                type="button"
                key={item.localId}
                className={styles.item}
                onClick={() => onSelect(item)}
              >
                <MiniNode categoryId={item.category} color={category?.color || '#5C7A4A'} />
                <div className={styles.itemContent}>
                  <div className={styles.itemRow}>
                    <span className={styles.itemCategory}>{language === 'es' ? category?.label : category?.labelEn}</span>
                    <span className={styles.itemDate}>{dateLabel}</span>
                  </div>
                  <p className={styles.itemText}>
                    {item.description || (language === 'es' ? temporality?.label : temporality?.labelEn) || labels.fallback}
                  </p>
                </div>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
