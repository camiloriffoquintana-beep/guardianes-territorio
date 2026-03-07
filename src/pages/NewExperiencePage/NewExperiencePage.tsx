import { useEffect, useRef, useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { v4 as uuidv4 } from 'uuid'
import { useAuth } from '../../hooks/useAuth'
import { useOnline } from '../../hooks/useOnline'
import { useLanguage } from '../../hooks/useLanguage'
import { useGeolocation } from '../../hooks/useGeolocation'
import { useCamera } from '../../hooks/useCamera'
import { useExperiences } from '../../hooks/useExperiences'
import { db } from '../../services/offline/db'
import { clearActiveWalk, getActiveSession, getActiveWalk, setActiveWalk } from '../../services/offline/sessionState'
import LocationPicker from '../../components/experience/LocationPicker'
import LanguageToggle from '../../components/LanguageToggle/LanguageToggle'
import { AppIcon, experienceIconMap, feelingIconMap } from '../../ui/icons'
import type { CaptureMode, RecordType, ValidationStatus } from '../../types/experience'
import type { ActiveSession } from '../../types/session'
import { CATEGORIES, type ExperienceCategory } from '../../types/category'
import { EMOTIONS, type ExperienceEmotion } from '../../types/emotion'
import { TEMPORALITIES, DECADES, type TemporalityType } from '../../types/temporality'
import SaveConfirmation from '../../components/SaveConfirmation/SaveConfirmation'
import styles from './NewExperiencePage.module.css'

type EntryPoint = 'photo' | 'emotion' | 'text'

export default function NewExperiencePage() {
  const navigate = useNavigate()
  const { user, isAuthenticated, apodo, setApodo, isIdentityLoading } = useAuth()
  const { isOnline } = useOnline()
  const { language } = useLanguage()
  const { latitude, longitude, getCurrentPosition, isLoading: isGettingLocation } = useGeolocation()
  const { photo, photoPreview, captureFromCamera, selectFromGallery, clearPhoto } = useCamera()
  const { createExperience } = useExperiences()

  const [description, setDescription] = useState('')
  const [narrativeImportance, setNarrativeImportance] = useState('')
  const [category, setCategory] = useState<ExperienceCategory | ''>('')
  const [emotion, setEmotion] = useState<ExperienceEmotion | ''>('')
  const [captureMode, setCaptureMode] = useState<CaptureMode>('point')
  const [walkId, setWalkId] = useState<string | null>(null)
  const [temporalityType, setTemporalityType] = useState<TemporalityType>('presente')
  const [temporalityEpoch, setTemporalityEpoch] = useState('')
  const [comparisonText, setComparisonText] = useState('')
  const [recordType, setRecordType] = useState<RecordType>('community')
  const [validationStatus, setValidationStatus] = useState<ValidationStatus>('new')
  const [validationNote, setValidationNote] = useState('')
  const [locationName, setLocationName] = useState('')
  const [customLatitude, setCustomLatitude] = useState<number | null>(null)
  const [customLongitude, setCustomLongitude] = useState<number | null>(null)
  const [showLocationPicker, setShowLocationPicker] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [showSaveConfirmation, setShowSaveConfirmation] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [walkSavedCount, setWalkSavedCount] = useState(0)
  const [apodoInput, setApodoInput] = useState('')
  const [activeEntry, setActiveEntry] = useState<EntryPoint>('text')
  const [activeSession, setActiveSession] = useState<ActiveSession | null>(null)
  const [sharedWalkInput, setSharedWalkInput] = useState('')

  const photoSectionRef = useRef<HTMLElement>(null)
  const emotionSectionRef = useRef<HTMLElement>(null)
  const textSectionRef = useRef<HTMLElement>(null)

  const scrollToEntry = (entry: EntryPoint) => {
    setActiveEntry(entry)
    const ref = entry === 'photo' ? photoSectionRef : entry === 'emotion' ? emotionSectionRef : textSectionRef
    ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const labels = language === 'es'
    ? {
      offline: 'Sin conexión — tu registro se guardará localmente',
      back: '← Volver',
      title: 'Nueva experiencia',
      entryQuestion: '¿Por dónde quieres empezar?',
      entryPhoto: '📷 Con una foto',
      entryEmotion: '❤️ Con lo que sentí',
      entryText: '📝 Describiendo',
      recordTypeTitle: 'Tipo de registro',
      recordTypeCommunity: 'Registro comunitario',
      recordTypeResearcher: 'Mi nota como investigador/a',
      recordTypeCommunityDesc: 'Lo que viví o observé en este lugar',
      recordTypeResearcherDesc: 'Mi posición como investigador/a en el campo',
      demoTitle: 'Registras con apodo. Tu experiencia aparecerá en el mapa compartido.',
      demoLink: 'Crea una cuenta',
      demoFooter: 'para validar registros y generar resúmenes.',
      apodoLabel: '¿Cómo te llamas?',
      apodoPlaceholder: 'Ej: vecina_del_faro, pescador_tumbes…',
      apodoHint: 'Así aparecerán tus registros en el mapa.',
      apodoContinue: 'Continuar',
      errorApodo: 'Por favor, escribe un apodo para guardar tu registro',
      activeSessionTitle: 'Sesión activa',
      activeSessionHint: 'Este registro quedará agrupado con el taller o caminata en curso.',
      activeWalkTitle: 'Caminata compartida',
      activeWalkHint: 'Usa el código o link para que otras personas sigan el mismo recorrido.',
      walkCodeLabel: 'Código de caminata',
      walkCodePlaceholder: 'Pega un código existente',
      joinWalk: 'Usar este código',
      copyWalkLink: 'Copiar link',
      walkReady: 'Recorrido compartido listo.',
      walkLinkCopied: 'Link de caminata copiado.',
      observationTitle: '¿Qué observaste o viviste?',
      observationSubtitle: 'Opcional. Puedes describir lo que viste, sentiste o hiciste en este lugar',
      observationPlaceholder: 'Si quieres, cuenta aquí lo que pasó...',
      importanceTitle: '¿Por qué importa aquí?',
      importanceSubtitle: 'Conecta tu observación con este lugar y la comunidad',
      importancePlaceholder: 'Importa porque este humedal protege de inundaciones y es hábitat de aves...',
      captureModeTitle: 'Modo de captura',
      captureModePoint: 'Punto único',
      captureModeWalk: 'Modo recorrido',
      captureModeHint: 'En recorrido podrás guardar varios hitos seguidos con una misma ruta.',
      categoryTitle: '¿Qué tipo de experiencia fue?',
      emotionTitle: '¿Cómo te sentiste?',
      temporalityTitle: '¿Cuándo pasó esto?',
      validationTitle: 'Revisión',
      validationHint: 'Útil para organizaciones: marca si el registro ya fue revisado.',
      validationNew: 'Nuevo',
      validationReviewed: 'Revisado',
      validationValidated: 'Validado',
      validationNotePlaceholder: 'Nota breve de validación (opcional)',
      decadePlaceholder: '¿De qué época es este recuerdo?',
      comparisonPlaceholder: 'Antes este lugar era así... había más agua, se veían más aves, la gente venía a...',
      whereTitle: '¿Dónde fue?',
      locationObtained: 'Ubicación obtenida',
      adjustLocation: 'Ajustar ubicación en el mapa',
      done: 'Listo',
      useLocation: 'Usar mi ubicación actual',
      gettingLocation: 'Obteniendo ubicación...',
      searchMap: 'Buscar lugar en el mapa',
      photoTitle: 'Foto',
      photoSubtitle: 'Opcional — una imagen del lugar o lo que viste',
      takePhoto: 'Tomar foto',
      choosePhoto: 'Elegir imagen',
      save: 'Guardar experiencia',
      saveAndContinue: 'Guardar y continuar recorrido',
      saving: 'Guardando...',
      walkSaved: 'Hito guardado. Puedes registrar el siguiente punto.',
      errorCategory: 'Por favor, selecciona un tipo de experiencia',
      errorEmotion: 'Por favor, selecciona cómo te sentiste',
      errorLocation: 'Por favor, obtén tu ubicación antes de continuar',
      errorSubmit: 'Error al guardar la experiencia. Intenta de nuevo.'
    }
    : {
      offline: 'Offline — your record will be saved locally',
      back: '← Back',
      title: 'New experience',
      entryQuestion: 'Where do you want to start?',
      entryPhoto: '📷 With a photo',
      entryEmotion: '❤️ With how I felt',
      entryText: '📝 By describing',
      recordTypeTitle: 'Record type',
      recordTypeCommunity: 'Community record',
      recordTypeResearcher: 'My researcher note',
      recordTypeCommunityDesc: 'What I experienced or observed in this place',
      recordTypeResearcherDesc: 'My position as a researcher in the field',
      demoTitle: 'You are registering with a nickname. Your experience will appear on the shared map.',
      demoLink: 'Create an account',
      demoFooter: 'to validate records and generate summaries.',
      apodoLabel: 'What is your name?',
      apodoPlaceholder: 'E.g.: lighthouse_neighbor, tumbes_fisherman…',
      apodoHint: 'This is how your records will appear on the map.',
      apodoContinue: 'Continue',
      errorApodo: 'Please enter a nickname before saving your record',
      activeSessionTitle: 'Active session',
      activeSessionHint: 'This record will be grouped with the current workshop or walk.',
      activeWalkTitle: 'Shared walk',
      activeWalkHint: 'Use the code or link so other people can follow the same route.',
      walkCodeLabel: 'Walk code',
      walkCodePlaceholder: 'Paste an existing code',
      joinWalk: 'Use this code',
      copyWalkLink: 'Copy link',
      walkReady: 'Shared walk ready.',
      walkLinkCopied: 'Walk link copied.',
      observationTitle: 'What did you observe or experience?',
      observationSubtitle: 'Optional. Describe what you saw, felt, or did in this place if you want.',
      observationPlaceholder: 'If you want, describe what happened here...',
      importanceTitle: 'Why does it matter here?',
      importanceSubtitle: 'Connect your observation with this place and community',
      importancePlaceholder: 'It matters because this wetland buffers floods and shelters birds...',
      captureModeTitle: 'Capture mode',
      captureModePoint: 'Single point',
      captureModeWalk: 'Walk mode',
      captureModeHint: 'Walk mode lets you save multiple consecutive points in one route.',
      categoryTitle: 'What type of experience was it?',
      emotionTitle: 'How did you feel?',
      temporalityTitle: 'When did this happen?',
      validationTitle: 'Review status',
      validationHint: 'Useful for organizations: mark whether this record has been reviewed.',
      validationNew: 'New',
      validationReviewed: 'Reviewed',
      validationValidated: 'Validated',
      validationNotePlaceholder: 'Short validation note (optional)',
      decadePlaceholder: 'What period is this memory from?',
      comparisonPlaceholder: 'Before this place was like this... there was more water, more birds, people used to...',
      whereTitle: 'Where was it?',
      locationObtained: 'Location obtained',
      adjustLocation: 'Adjust location on the map',
      done: 'Done',
      useLocation: 'Use my current location',
      gettingLocation: 'Getting location...',
      searchMap: 'Search on the map',
      photoTitle: 'Photo',
      photoSubtitle: 'Optional — an image of the place or what you saw',
      takePhoto: 'Take photo',
      choosePhoto: 'Choose image',
      save: 'Save experience',
      saveAndContinue: 'Save and continue walk',
      saving: 'Saving...',
      walkSaved: 'Point saved. You can record the next one.',
      errorCategory: 'Please select a type of experience',
      errorEmotion: 'Please select how you felt',
      errorLocation: 'Please get your location before continuing',
      errorSubmit: 'Error saving the experience. Please try again.'
    }

  const validationOptions: Array<{ id: ValidationStatus; label: string }> = [
    { id: 'new', label: labels.validationNew },
    { id: 'reviewed', label: labels.validationReviewed },
    { id: 'validated', label: labels.validationValidated }
  ]

  const isDemoMode = !isAuthenticated

  const finalLatitude = customLatitude ?? latitude
  const finalLongitude = customLongitude ?? longitude

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const walkParam = params.get('walk')
    const entryParam = params.get('entry')

    void (async () => {
      const [session, storedWalk] = await Promise.all([
        getActiveSession(),
        getActiveWalk()
      ])

      setActiveSession(session)

      if (walkParam) {
        setCaptureMode('walk')
        setWalkId(walkParam)
        setSharedWalkInput(walkParam)
        await setActiveWalk(walkParam)
      } else if (storedWalk) {
        setWalkId(storedWalk)
        setSharedWalkInput(storedWalk)
      }
    })()

    if (entryParam === 'photo' || entryParam === 'emotion' || entryParam === 'text') {
      setActiveEntry(entryParam)
    }
  }, [])

  const handleGetLocation = async () => {
    await getCurrentPosition()
  }

  const handleLocationChange = (lat: number, lng: number) => {
    setCustomLatitude(lat)
    setCustomLongitude(lng)
  }

  const handleLocationNameChange = (name: string) => {
    setLocationName(name)
  }

  const handleCaptureModeChange = (mode: CaptureMode) => {
    setCaptureMode(mode)
    if (mode === 'walk') {
      setWalkId((current) => {
        const nextWalk = current ?? uuidv4()
        setSharedWalkInput(nextWalk)
        void setActiveWalk(nextWalk)
        return nextWalk
      })
      return
    }
    void clearActiveWalk()
    setWalkId(null)
    setSharedWalkInput('')
    setWalkSavedCount(0)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setNotice(null)

    const narrativeObservation = description.trim()
    const narrativeImportanceText = narrativeImportance.trim()
    const proposedApodo = apodo ?? apodoInput.trim()

    if (!category) {
      setError(labels.errorCategory)
      return
    }

    if (!emotion) {
      setError(labels.errorEmotion)
      return
    }

    if (finalLatitude === null || finalLongitude === null) {
      setError(labels.errorLocation)
      return
    }

    if (isDemoMode && proposedApodo.length < 2) {
      setError(labels.errorApodo)
      return
    }

    const activeWalkId = captureMode === 'walk' ? (walkId ?? uuidv4()) : undefined
    const walkStep = activeWalkId
      ? (await db.experiences.where('walkId').equals(activeWalkId).count()) + 1
      : undefined
    if (activeWalkId && !walkId) {
      setWalkId(activeWalkId)
    }
    if (activeWalkId) {
      setSharedWalkInput(activeWalkId)
      await setActiveWalk(activeWalkId)
    }

    const composedDescription = narrativeObservation && narrativeImportanceText
      ? `${narrativeObservation}\n\n${language === 'es' ? 'Por qué importa aquí' : 'Why this matters here'}: ${narrativeImportanceText}`
      : narrativeObservation
        ? narrativeObservation
        : narrativeImportanceText
          ? `${language === 'es' ? 'Importa aquí' : 'It matters here'}: ${narrativeImportanceText}`
          : ''

    setIsSubmitting(true)

    try {
      if (isDemoMode) {
        if (!apodo && proposedApodo.length >= 2) {
          await setApodo(proposedApodo)
        }

        const deviceHash = localStorage.getItem('guardianes-device-hash')
          ?? (() => {
            const h = crypto.randomUUID()
            localStorage.setItem('guardianes-device-hash', h)
            return h
          })()

        await createExperience(
          {
            description: composedDescription,
            category,
            emotion,
            sessionId: activeSession?.id,
            captureMode,
            walkId: activeWalkId,
            walkStep,
            recordType,
            narrativeObservation: narrativeObservation || undefined,
            narrativeImportance: narrativeImportanceText || undefined,
            validationStatus,
            validationNote: validationNote.trim() || undefined,
            temporalityType,
            temporalityEpoch: (temporalityType === 'pasado_lejano' || temporalityType === 'comparacion') ? temporalityEpoch : undefined,
            comparisonText: temporalityType === 'comparacion' ? comparisonText.trim() : undefined,
            latitude: finalLatitude,
            longitude: finalLongitude,
            locationName: locationName.trim() || undefined,
            photo: photo || undefined,
            isPublic: true
          },
          null,
          proposedApodo,
          'anonymous',
          deviceHash
        )
      } else {
        await createExperience(
          {
            description: composedDescription,
            category,
            emotion,
            sessionId: activeSession?.id,
            captureMode,
            walkId: activeWalkId,
            walkStep,
            recordType,
            narrativeObservation: narrativeObservation || undefined,
            narrativeImportance: narrativeImportanceText || undefined,
            validationStatus,
            validationNote: validationNote.trim() || undefined,
            temporalityType,
            temporalityEpoch: (temporalityType === 'pasado_lejano' || temporalityType === 'comparacion') ? temporalityEpoch : undefined,
            comparisonText: temporalityType === 'comparacion' ? comparisonText.trim() : undefined,
            latitude: finalLatitude,
            longitude: finalLongitude,
            locationName: locationName.trim() || undefined,
            photo: photo || undefined,
            isPublic: true
          },
          user!.id
        )
      }

      if (captureMode === 'walk') {
        setWalkSavedCount((prev) => prev + 1)
        setDescription('')
        setNarrativeImportance('')
        setComparisonText('')
        clearPhoto()
        setNotice(labels.walkSaved)
        return
      }

      setShowSaveConfirmation(true)
    } catch (err) {
      setError(labels.errorSubmit)
      console.error('Submit error:', err)
    } finally {
      setIsSubmitting(false)
    }
  }

  const showDecadeSelector = temporalityType === 'pasado_lejano' || temporalityType === 'comparacion'
  const showComparisonText = temporalityType === 'comparacion'

  const handleUseSharedWalk = async () => {
    const nextWalkId = sharedWalkInput.trim()
    if (!nextWalkId) return
    setCaptureMode('walk')
    setWalkId(nextWalkId)
    await setActiveWalk(nextWalkId)
    setNotice(labels.walkReady)
  }

  const handleCopyWalkLink = async () => {
    const currentWalkId = walkId ?? sharedWalkInput.trim()
    if (!currentWalkId) return
    const url = new URL(window.location.href)
    url.searchParams.set('walk', currentWalkId)
    url.searchParams.set('entry', activeEntry)
    await navigator.clipboard.writeText(url.toString())
    setNotice(labels.walkLinkCopied)
  }

  const handleBack = (event: React.MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault()
    if (window.history.length > 1) {
      navigate(-1)
      return
    }
    navigate('/map')
  }

  if (showSaveConfirmation) {
    return <SaveConfirmation language={language} onDone={() => navigate('/map')} />
  }

  return (
    <div className="page">
      <LanguageToggle />
      {!isOnline && (
        <div className="offline-banner">
          {labels.offline}
        </div>
      )}

      <header className={styles.header}>
        <Link to="/map" className={styles.backLink} onClick={handleBack}>
          {labels.back}
        </Link>
        <h1>{labels.title}</h1>
      </header>

      <main className={styles.main}>
        <form onSubmit={handleSubmit} className={styles.form}>
          {error && (
            <div className={styles.error}>{error}</div>
          )}
          {notice && (
            <div className={styles.notice}>{notice}</div>
          )}

          {isDemoMode && !isIdentityLoading && (
            <div className={styles.demoNotice}>
              <p>
                {labels.demoTitle}
                <br />
                <Link to="/settings">{labels.demoLink}</Link> {labels.demoFooter}
              </p>
              {!apodo && (
                <div className={styles.apodoField}>
                  <label className={styles.apodoLabel}>{labels.apodoLabel}</label>
                  <p className={styles.apodoHint}>{labels.apodoHint}</p>
                  <div className={styles.apodoInputRow}>
                    <input
                      type="text"
                      value={apodoInput}
                      onChange={(e) => setApodoInput(e.target.value)}
                      onBlur={async () => {
                        const trimmed = apodoInput.trim()
                        if (trimmed.length >= 2) {
                          await setApodo(trimmed)
                        }
                      }}
                      placeholder={labels.apodoPlaceholder}
                      className={styles.apodoInput}
                      maxLength={50}
                    />
                    <button
                      type="button"
                      disabled={apodoInput.trim().length < 2}
                      onClick={async () => {
                        const trimmed = apodoInput.trim()
                        if (trimmed.length >= 2) {
                          await setApodo(trimmed)
                        }
                      }}
                      className="btn btn-secondary"
                    >
                      {labels.apodoContinue}
                    </button>
                  </div>
                </div>
              )}
              {apodo && (
                <p className={styles.apodoConfirmed}>
                  {language === 'es' ? `Registrando como: ${apodo}` : `Registering as: ${apodo}`}
                </p>
              )}
            </div>
          )}

          {activeSession && (
            <section className={styles.sessionBanner}>
              <div>
                <strong>{labels.activeSessionTitle}: {activeSession.name}</strong>
                <p>{labels.activeSessionHint}</p>
              </div>
              <span className={styles.sessionCode}>#{activeSession.code}</span>
            </section>
          )}

          {/* H2.1 Entry picker */}
          <div className={styles.entryPicker}>
            <p className={styles.entryQuestion}>{labels.entryQuestion}</p>
            <div className={styles.entryButtons}>
              <button type="button" className={`${styles.entryBtn} ${activeEntry === 'photo' ? styles.entryBtnActive : ''}`} onClick={() => scrollToEntry('photo')}>{labels.entryPhoto}</button>
              <button type="button" className={`${styles.entryBtn} ${activeEntry === 'emotion' ? styles.entryBtnActive : ''}`} onClick={() => scrollToEntry('emotion')}>{labels.entryEmotion}</button>
              <button type="button" className={`${styles.entryBtn} ${activeEntry === 'text' ? styles.entryBtnActive : ''}`} onClick={() => scrollToEntry('text')}>{labels.entryText}</button>
            </div>
          </div>

          {/* H2.9 Record type — only for authenticated users */}
          {isAuthenticated && (
            <>
              <section className={styles.section}>
                <label className={styles.label}>{labels.recordTypeTitle}</label>
                <div className={styles.recordTypeGroup}>
                  <button
                    type="button"
                    onClick={() => setRecordType('community')}
                    className={`${styles.recordTypeBtn} ${recordType === 'community' ? styles.selected : ''}`}
                  >
                    <span className={styles.recordTypeLabel}>{labels.recordTypeCommunity}</span>
                    <span className={styles.recordTypeDesc}>{labels.recordTypeCommunityDesc}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setRecordType('researcher')}
                    className={`${styles.recordTypeBtn} ${recordType === 'researcher' ? styles.selected : ''}`}
                  >
                    <span className={styles.recordTypeLabel}>{labels.recordTypeResearcher}</span>
                    <span className={styles.recordTypeDesc}>{labels.recordTypeResearcherDesc}</span>
                  </button>
                </div>
              </section>
            </>
          )}

          <div className={styles.divider} />

          <section className={styles.section}>
            <label className={styles.label}>{labels.captureModeTitle}</label>
            <div className={styles.captureModeGroup}>
              <button
                type="button"
                onClick={() => handleCaptureModeChange('point')}
                className={`${styles.captureModeButton} ${captureMode === 'point' ? styles.selected : ''}`}
              >
                {labels.captureModePoint}
              </button>
              <button
                type="button"
                onClick={() => handleCaptureModeChange('walk')}
                className={`${styles.captureModeButton} ${captureMode === 'walk' ? styles.selected : ''}`}
              >
                {labels.captureModeWalk}
              </button>
            </div>
            <p className={styles.captureModeHint}>
              {labels.captureModeHint}
              {captureMode === 'walk' && walkSavedCount > 0 ? ` (${walkSavedCount})` : ''}
            </p>

            {captureMode === 'walk' && (
              <div className={styles.walkPanel}>
                <div>
                  <strong>{labels.activeWalkTitle}</strong>
                  <p className={styles.walkHint}>{labels.activeWalkHint}</p>
                </div>
                <div className={styles.walkCodeBox}>
                  <span>{labels.walkCodeLabel}</span>
                  <code>{(walkId ?? sharedWalkInput) || '—'}</code>
                </div>
                <div className={styles.walkJoinRow}>
                  <input
                    type="text"
                    value={sharedWalkInput}
                    onChange={(event) => setSharedWalkInput(event.target.value.trim())}
                    placeholder={labels.walkCodePlaceholder}
                    className={styles.walkInput}
                  />
                  <button type="button" className="btn btn-secondary" onClick={() => void handleUseSharedWalk()} disabled={!sharedWalkInput.trim()}>
                    {labels.joinWalk}
                  </button>
                  <button type="button" className="btn btn-ghost" onClick={() => void handleCopyWalkLink()} disabled={!walkId && !sharedWalkInput.trim()}>
                    {labels.copyWalkLink}
                  </button>
                </div>
              </div>
            )}
          </section>

          <div className={styles.divider} />

          <section className={`${styles.section} ${activeEntry === 'text' ? styles.entrySectionActive : ''}`} ref={textSectionRef}>
            <label className={styles.label}>
              {labels.observationTitle}
              <span className={styles.sublabel}>{labels.observationSubtitle}</span>
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={labels.observationPlaceholder}
              className={styles.textarea}
            />
            <details className={styles.importanceDetails}>
              <summary className={`${styles.label} ${styles.inlineLabel}`}>
                {labels.importanceTitle}
                <span className={styles.sublabel}>{labels.importanceSubtitle}</span>
              </summary>
              <textarea
                value={narrativeImportance}
                onChange={(e) => setNarrativeImportance(e.target.value)}
                placeholder={labels.importancePlaceholder}
                className={`${styles.textarea} ${styles.importanceTextarea}`}
              />
            </details>
          </section>

          <div className={styles.divider} />

          <section className={`${styles.section} ${activeEntry === 'emotion' ? styles.entrySectionActive : ''}`}>
            <label className={styles.label}>{labels.categoryTitle}</label>
            <div className={styles.categoryGrid}>
              {Object.values(CATEGORIES).map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id)}
                  className={`${styles.categoryButton} ${category === cat.id ? styles.selected : ''}`}
                  style={{ '--category-color': cat.color } as React.CSSProperties}
                >
                  <AppIcon name={experienceIconMap[cat.id]} size={30} className={styles.categoryIcon} />
                  <span className={styles.categoryLabel}>{language === 'es' ? cat.colloquialLabel : cat.colloquialLabelEn}</span>
                  <span className={styles.categoryDescription}>{language === 'es' ? cat.description : cat.descriptionEn}</span>
                </button>
              ))}
            </div>
            {category && (
              <div className={styles.categoryExplanation}>
                <strong>{language === 'es' ? CATEGORIES[category].explanationButton : CATEGORIES[category].explanationButtonEn}</strong>
                <p>{language === 'es' ? CATEGORIES[category].explanation : CATEGORIES[category].explanationEn}</p>
              </div>
            )}
          </section>

          <section className={`${styles.section} ${activeEntry === 'emotion' ? styles.entrySectionActive : ''}`} ref={emotionSectionRef}>
            <label className={styles.label}>{labels.emotionTitle}</label>
            <div className={styles.emotionGrid}>
              {Object.values(EMOTIONS).map((emo) => (
                <button
                  key={emo.id}
                  type="button"
                  onClick={() => setEmotion(emo.id)}
                  className={`${styles.emotionButton} ${emotion === emo.id ? styles.selected : ''}`}
                >
                  <AppIcon name={feelingIconMap[emo.id]} size={20} className={styles.emotionIcon} />
                  <span>{language === 'es' ? emo.label : emo.labelEn}</span>
                </button>
              ))}
            </div>
          </section>

          <div className={styles.divider} />

          <section className={styles.section}>
            <label className={styles.label}>{labels.temporalityTitle}</label>
            <div className={styles.temporalityOptions}>
              {Object.values(TEMPORALITIES).map((temp) => (
                <label
                  key={temp.id}
                  className={`${styles.temporalityOption} ${temporalityType === temp.id ? styles.selected : ''}`}
                >
                  <input
                    type="radio"
                    name="temporality"
                    value={temp.id}
                    checked={temporalityType === temp.id}
                    onChange={() => setTemporalityType(temp.id)}
                  />
                  <div className={styles.temporalityContent}>
                    <span className={styles.temporalityLabel}>{language === 'es' ? temp.label : temp.labelEn}</span>
                    <span className={styles.temporalityDescription}>{language === 'es' ? temp.description : temp.descriptionEn}</span>
                  </div>
                </label>
              ))}
            </div>

            {showDecadeSelector && (
              <select
                value={temporalityEpoch}
                onChange={(e) => setTemporalityEpoch(e.target.value)}
                className={styles.decadeSelect}
              >
                <option value="">{labels.decadePlaceholder}</option>
                {DECADES.map((decade) => (
                  <option key={decade.value} value={decade.value}>
                    {language === 'es' ? decade.label : decade.labelEn}
                  </option>
                ))}
              </select>
            )}

            {showComparisonText && (
              <textarea
                value={comparisonText}
                onChange={(e) => setComparisonText(e.target.value)}
                placeholder={labels.comparisonPlaceholder}
                className={`${styles.textarea} ${styles.comparisonTextarea}`}
                rows={3}
              />
            )}
          </section>

          {isAuthenticated && (
            <>
              <div className={styles.divider} />

              <section className={styles.section}>
                <label className={styles.label}>
                  {labels.validationTitle}
                  <span className={styles.sublabel}>{labels.validationHint}</span>
                </label>
                <div className={styles.validationOptions}>
                  {validationOptions.map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => setValidationStatus(option.id)}
                      className={`${styles.validationButton} ${validationStatus === option.id ? styles.selected : ''}`}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  value={validationNote}
                  onChange={(e) => setValidationNote(e.target.value)}
                  placeholder={labels.validationNotePlaceholder}
                  className={styles.validationNoteInput}
                />
              </section>
            </>
          )}

          <div className={styles.divider} />

          <section className={styles.section}>
            <label className={styles.label}>{labels.whereTitle}</label>

            {finalLatitude !== null && finalLongitude !== null && !showLocationPicker ? (
              <div className={styles.locationSummary}>
                <p className={styles.locationInfo}>
                  {labels.locationObtained}
                </p>
                {locationName && (
                  <p className={styles.locationNameDisplay}>{locationName}</p>
                )}
                <button
                  type="button"
                  onClick={() => setShowLocationPicker(true)}
                  className="btn btn-ghost"
                >
                  {labels.adjustLocation}
                </button>
              </div>
            ) : showLocationPicker ? (
              <div className={styles.locationPickerWrapper}>
                <LocationPicker
                  latitude={finalLatitude}
                  longitude={finalLongitude}
                  onLocationChange={handleLocationChange}
                  onLocationNameChange={handleLocationNameChange}
                  locationName={locationName}
                />
                <button
                  type="button"
                  onClick={() => setShowLocationPicker(false)}
                  className={`btn btn-ghost ${styles.closePickerButton}`}
                >
                  {labels.done}
                </button>
              </div>
            ) : (
              <div className={styles.locationButtons}>
                <button
                  type="button"
                  onClick={handleGetLocation}
                  disabled={isGettingLocation}
                  className="btn btn-secondary"
                >
                  {isGettingLocation ? labels.gettingLocation : labels.useLocation}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCustomLatitude(-36.8270)
                    setCustomLongitude(-73.0503)
                    setShowLocationPicker(true)
                  }}
                  className="btn btn-ghost"
                >
                  {labels.searchMap}
                </button>
              </div>
            )}
          </section>

          <section className={`${styles.section} ${activeEntry === 'photo' ? styles.entrySectionActive : ''}`} ref={photoSectionRef}>
            <label className={styles.label}>
              {labels.photoTitle}
              <span className={styles.sublabel}>{labels.photoSubtitle}</span>
            </label>
            {photoPreview ? (
              <div className={styles.photoPreview}>
                <img src={photoPreview} alt="Preview" />
                <button
                  type="button"
                  onClick={clearPhoto}
                  className={styles.removePhoto}
                >
                  ×
                </button>
              </div>
            ) : (
              <div className={styles.photoButtons}>
                <button
                  type="button"
                  onClick={captureFromCamera}
                  className="btn btn-secondary"
                >
                  {labels.takePhoto}
                </button>
                <button
                  type="button"
                  onClick={selectFromGallery}
                  className="btn btn-secondary"
                >
                  {labels.choosePhoto}
                </button>
              </div>
            )}
          </section>

          <button
            type="submit"
            disabled={isSubmitting || (isDemoMode && !apodo)}
            className={`btn btn-primary ${styles.submitButton}`}
          >
            {isSubmitting ? labels.saving : (captureMode === 'walk' ? labels.saveAndContinue : labels.save)}
          </button>
        </form>
      </main>
    </div>
  )
}
