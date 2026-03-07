import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useExperiences } from '../../hooks/useExperiences'
import { useLanguage } from '../../hooks/useLanguage'
import { useAuth } from '../../hooks/useAuth'
import { CATEGORIES, type ExperienceCategory } from '../../types/category'
import { EMOTIONS, type ExperienceEmotion } from '../../types/emotion'
import { TEMPORALITIES, type TemporalityType } from '../../types/temporality'
import LanguageToggle from '../../components/LanguageToggle/LanguageToggle'
import styles from './ExplorePage.module.css'

type RecordFilter = 'all' | 'community' | 'researcher'
type SortMode = 'recent' | 'oldest'

function formatDate(date: string, locale: 'es' | 'en') {
  return new Intl.DateTimeFormat(locale === 'es' ? 'es-CL' : 'en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  }).format(new Date(date))
}

export default function ExplorePage() {
  const { loadExperiences, experiences, isLoading } = useExperiences()
  const { language } = useLanguage()
  const { user } = useAuth()
  const [categoryFilter, setCategoryFilter] = useState<ExperienceCategory | 'all'>('all')
  const [emotionFilter, setEmotionFilter] = useState<ExperienceEmotion | 'all'>('all')
  const [temporalityFilter, setTemporalityFilter] = useState<TemporalityType | 'all'>('all')
  const [recordFilter, setRecordFilter] = useState<RecordFilter>('all')
  const [sortMode, setSortMode] = useState<SortMode>('recent')

  useEffect(() => {
    void loadExperiences({ isPublic: true })
  }, [loadExperiences])

  const labels = language === 'es'
    ? {
      back: 'Inicio',
      title: 'Explorar el territorio',
      subtitle: 'Lee las experiencias compartidas por la comunidad y revisa cómo se teje el corpus.',
      category: 'Categoría',
      emotion: 'Emoción',
      temporality: 'Temporalidad',
      recordType: 'Tipo',
      sort: 'Orden',
      all: 'Todos',
      community: 'Comunitarios',
      researcher: 'Investigador/a',
      recent: 'Más recientes',
      oldest: 'Más antiguos',
      anonymous: 'Anónimo',
      loading: 'Cargando relatos del territorio...',
      empty: 'Todavía no hay registros para este filtro.',
      researcherBadge: 'Nota de investigación',
      validation: { new: 'Nuevo', reviewed: 'Revisado', validated: 'Validado' },
      by: 'por',
      mine: 'Tú',
      map: 'Ver mapa',
      add: 'Registrar'
    }
    : {
      back: 'Home',
      title: 'Explore the territory',
      subtitle: 'Read the experiences shared by the community and see how the corpus grows.',
      category: 'Category',
      emotion: 'Emotion',
      temporality: 'Temporality',
      recordType: 'Type',
      sort: 'Sort',
      all: 'All',
      community: 'Community',
      researcher: 'Researcher',
      recent: 'Most recent',
      oldest: 'Oldest',
      anonymous: 'Anonymous',
      loading: 'Loading stories from the territory...',
      empty: 'No records match this filter yet.',
      researcherBadge: 'Research note',
      validation: { new: 'New', reviewed: 'Reviewed', validated: 'Validated' },
      by: 'by',
      mine: 'You',
      map: 'View map',
      add: 'Add record'
    }

  const filtered = useMemo(() => {
    const next = experiences.filter((item) => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false
      if (emotionFilter !== 'all' && item.emotion !== emotionFilter) return false
      if (temporalityFilter !== 'all' && item.temporalityType !== temporalityFilter) return false
      if (recordFilter !== 'all' && (item.recordType ?? 'community') !== recordFilter) return false
      return !item.deletedAt && item.isPublic
    })

    next.sort((a, b) => {
      const delta = new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      return sortMode === 'recent' ? delta : -delta
    })

    return next
  }, [categoryFilter, emotionFilter, experiences, recordFilter, sortMode, temporalityFilter])

  return (
    <div className="page">
      <LanguageToggle />
      <header className={styles.header}>
        <Link to="/" className={styles.backLink}>← {labels.back}</Link>
        <div>
          <h1>{labels.title}</h1>
          <p className={styles.subtitle}>{labels.subtitle}</p>
        </div>
        <div className={styles.quickLinks}>
          <Link to="/map">{labels.map}</Link>
          <Link to="/new-experience">{labels.add}</Link>
        </div>
      </header>

      <main className={styles.main}>
        <section className={styles.filters}>
          <label>
            <span>{labels.category}</span>
            <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value as ExperienceCategory | 'all')}>
              <option value="all">{labels.all}</option>
              {Object.values(CATEGORIES).map((category) => (
                <option key={category.id} value={category.id}>
                  {language === 'es' ? category.colloquialLabel : category.colloquialLabelEn}
                </option>
              ))}
            </select>
          </label>

          <label>
            <span>{labels.emotion}</span>
            <select value={emotionFilter} onChange={(e) => setEmotionFilter(e.target.value as ExperienceEmotion | 'all')}>
              <option value="all">{labels.all}</option>
              {Object.values(EMOTIONS).map((emotion) => (
                <option key={emotion.id} value={emotion.id}>
                  {language === 'es' ? emotion.label : emotion.labelEn}
                </option>
              ))}
            </select>
          </label>

          <label>
            <span>{labels.temporality}</span>
            <select value={temporalityFilter} onChange={(e) => setTemporalityFilter(e.target.value as TemporalityType | 'all')}>
              <option value="all">{labels.all}</option>
              {Object.values(TEMPORALITIES).map((temporality) => (
                <option key={temporality.id} value={temporality.id}>
                  {language === 'es' ? temporality.label : temporality.labelEn}
                </option>
              ))}
            </select>
          </label>

          <label>
            <span>{labels.recordType}</span>
            <select value={recordFilter} onChange={(e) => setRecordFilter(e.target.value as RecordFilter)}>
              <option value="all">{labels.all}</option>
              <option value="community">{labels.community}</option>
              <option value="researcher">{labels.researcher}</option>
            </select>
          </label>

          <label>
            <span>{labels.sort}</span>
            <select value={sortMode} onChange={(e) => setSortMode(e.target.value as SortMode)}>
              <option value="recent">{labels.recent}</option>
              <option value="oldest">{labels.oldest}</option>
            </select>
          </label>
        </section>

        <section className={styles.feed}>
          {isLoading && <p className={styles.state}>{labels.loading}</p>}
          {!isLoading && filtered.length === 0 && <p className={styles.state}>{labels.empty}</p>}

          {filtered.map((item) => {
            const author = item.apodo
              ?? (item.userId && item.userId === user?.id ? labels.mine : item.userId ? labels.mine : labels.anonymous)
            const category = CATEGORIES[item.category]
            const emotion = EMOTIONS[item.emotion]
            const temporality = TEMPORALITIES[item.temporalityType]
            const description = item.description?.trim() || item.narrativeObservation?.trim() || item.narrativeImportance?.trim() || '—'

            return (
              <article
                key={item.localId}
                className={`${styles.card} ${(item.recordType ?? 'community') === 'researcher' ? styles.researcherCard : ''}`}
              >
                <header className={styles.cardHeader}>
                  <div>
                    <span className={styles.author}>{author}</span>
                    <span className={styles.meta}>{labels.by} {formatDate(item.createdAt, language)}</span>
                  </div>
                  <div className={styles.badges}>
                    {(item.recordType ?? 'community') === 'researcher' && (
                      <span className={styles.researcherBadge}>{labels.researcherBadge}</span>
                    )}
                    <span className={styles.validationBadge} data-status={item.validationStatus ?? 'new'}>
                      {labels.validation[item.validationStatus ?? 'new']}
                    </span>
                  </div>
                </header>

                <p className={styles.description}>{description}</p>

                {item.narrativeImportance && item.narrativeImportance.trim() && item.narrativeImportance.trim() !== description && (
                  <p className={styles.importance}>{item.narrativeImportance}</p>
                )}

                <footer className={styles.cardFooter}>
                  <span style={{ '--tag-color': category.color } as React.CSSProperties}>{language === 'es' ? category.colloquialLabel : category.colloquialLabelEn}</span>
                  <span>{language === 'es' ? emotion.label : emotion.labelEn}</span>
                  <span>{language === 'es' ? temporality.label : temporality.labelEn}</span>
                  {item.locationName && <span>{item.locationName}</span>}
                </footer>
              </article>
            )
          })}
        </section>
      </main>
    </div>
  )
}
