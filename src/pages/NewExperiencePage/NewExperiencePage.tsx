import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { v4 as uuidv4 } from 'uuid'
import { useAuth } from '../../context/AuthContext'
import { useOnline } from '../../context/OnlineContext'
import { useLanguage } from '../../context/LanguageContext'
import { useGeolocation } from '../../hooks/useGeolocation'
import { useCamera } from '../../hooks/useCamera'
import { useExperiences } from '../../hooks/useExperiences'
import { db } from '../../services/offline/db'
import LocationPicker from '../../components/experience/LocationPicker'
import LanguageToggle from '../../components/LanguageToggle/LanguageToggle'
import { AppIcon, experienceIconMap, feelingIconMap } from '../../ui/icons'
import type { CaptureMode, ValidationStatus } from '../../types/experience'
import { CATEGORIES, type ExperienceCategory } from '../../types/category'
import { EMOTIONS, type ExperienceEmotion } from '../../types/emotion'
import { TEMPORALITIES, DECADES, type TemporalityType } from '../../types/temporality'
import styles from './NewExperiencePage.module.css'

export default function NewExperiencePage() {
  const navigate = useNavigate()
  const { user, isAuthenticated } = useAuth()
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
  const [validationStatus, setValidationStatus] = useState<ValidationStatus>('new')
  const [validationNote, setValidationNote] = useState('')
  const [locationName, setLocationName] = useState('')
  const [customLatitude, setCustomLatitude] = useState<number | null>(null)
  const [customLongitude, setCustomLongitude] = useState<number | null>(null)
  const [showLocationPicker, setShowLocationPicker] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [walkSavedCount, setWalkSavedCount] = useState(0)

  const labels = language === 'es'
    ? {
      offline: 'Sin conexión — tu registro se guardará localmente',
      back: '← Volver',
      title: 'Nueva experiencia',
      demoTitle: 'Estás en modo demo. Tu experiencia se guardará solo en este dispositivo.',
      demoLink: 'Crea una cuenta',
      demoFooter: 'para sincronizar entre dispositivos.',
      observationTitle: '¿Qué observaste o viviste?',
      observationSubtitle: 'Describe lo que viste, sentiste o hiciste en este lugar',
      observationPlaceholder: 'Hoy vi un grupo de aves cerca del agua...',
      importanceTitle: '¿Por qué importa aquí?',
      importanceSubtitle: 'Conecta tu observación con el territorio y la comunidad',
      importancePlaceholder: 'Importa porque este humedal protege de inundaciones y es hábitat de aves...',
      captureModeTitle: 'Modo de captura',
      captureModePoint: 'Punto único',
      captureModeWalk: 'Modo recorrido',
      captureModeHint: 'En recorrido podrás guardar varios hitos seguidos con una misma ruta.',
      categoryTitle: '¿Qué tipo de experiencia fue?',
      emotionTitle: '¿Cómo te sentiste?',
      temporalityTitle: '¿Cuándo pasó esto?',
      validationTitle: 'Estado de validación',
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
      errorDescription: 'Por favor, escribe una descripción de tu experiencia',
      errorCategory: 'Por favor, selecciona un tipo de experiencia',
      errorEmotion: 'Por favor, selecciona cómo te sentiste',
      errorLocation: 'Por favor, obtén tu ubicación antes de continuar',
      errorSubmit: 'Error al guardar la experiencia. Intenta de nuevo.'
    }
    : {
      offline: 'Offline — your record will be saved locally',
      back: '← Back',
      title: 'New experience',
      demoTitle: 'You are in demo mode. Your experience will be saved only on this device.',
      demoLink: 'Create an account',
      demoFooter: 'to sync across devices.',
      observationTitle: 'What did you observe or experience?',
      observationSubtitle: 'Describe what you saw, felt, or did in this place',
      observationPlaceholder: 'Today I saw a group of birds near the water...',
      importanceTitle: 'Why does it matter here?',
      importanceSubtitle: 'Connect your observation with this territory and community',
      importancePlaceholder: 'It matters because this wetland buffers floods and shelters birds...',
      captureModeTitle: 'Capture mode',
      captureModePoint: 'Single point',
      captureModeWalk: 'Walk mode',
      captureModeHint: 'Walk mode lets you save multiple consecutive points in one route.',
      categoryTitle: 'What type of experience was it?',
      emotionTitle: 'How did you feel?',
      temporalityTitle: 'When did this happen?',
      validationTitle: 'Validation status',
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
      errorDescription: 'Please write a description of your experience',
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
      setWalkId((current) => current ?? uuidv4())
      return
    }
    setWalkId(null)
    setWalkSavedCount(0)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setNotice(null)

    const narrativeObservation = description.trim()
    const narrativeImportanceText = narrativeImportance.trim()

    if (!narrativeObservation) {
      setError(labels.errorDescription)
      return
    }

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

    const activeWalkId = captureMode === 'walk' ? (walkId ?? uuidv4()) : undefined
    const walkStep = activeWalkId
      ? (await db.experiences.where('walkId').equals(activeWalkId).count()) + 1
      : undefined
    if (activeWalkId && !walkId) {
      setWalkId(activeWalkId)
    }

    const composedDescription = narrativeImportanceText
      ? `${narrativeObservation}\n\n${language === 'es' ? 'Por qué importa aquí' : 'Why this matters here'}: ${narrativeImportanceText}`
      : narrativeObservation

    setIsSubmitting(true)

    try {
      if (isDemoMode) {
        const localId = uuidv4()
        const now = new Date().toISOString()

        await db.experiences.add({
          localId,
          userId: 'demo-user',
          description: composedDescription,
          category,
          emotion,
          captureMode,
          walkId: activeWalkId,
          walkStep,
          narrativeObservation,
          narrativeImportance: narrativeImportanceText || undefined,
          validationStatus,
          validationNote: validationNote.trim() || undefined,
          temporalityType,
          temporalityEpoch: (temporalityType === 'pasado_lejano' || temporalityType === 'comparacion') ? temporalityEpoch : undefined,
          comparisonText: temporalityType === 'comparacion' ? comparisonText.trim() : undefined,
          latitude: finalLatitude,
          longitude: finalLongitude,
          locationName: locationName.trim() || undefined,
          isPublic: true,
          syncStatus: 'local-only',
          createdAt: now,
          updatedAt: now
        })

        if (photo) {
          await db.photos.add({
            localId,
            blob: photo,
            mimeType: photo.type || 'image/jpeg'
          })
        }
      } else {
        await createExperience(
          {
            description: composedDescription,
            category,
            emotion,
            captureMode,
            walkId: activeWalkId,
            walkStep,
            narrativeObservation,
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

      navigate('/map')
    } catch (err) {
      setError(labels.errorSubmit)
      console.error('Submit error:', err)
    } finally {
      setIsSubmitting(false)
    }
  }

  const showDecadeSelector = temporalityType === 'pasado_lejano' || temporalityType === 'comparacion'
  const showComparisonText = temporalityType === 'comparacion'

  const handleBack = (event: React.MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault()
    if (window.history.length > 1) {
      navigate(-1)
      return
    }
    navigate('/map')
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

          {isDemoMode && (
            <div className={styles.demoNotice}>
              <p>
                {labels.demoTitle}
                <br />
                <Link to="/settings">{labels.demoLink}</Link> {labels.demoFooter}
              </p>
            </div>
          )}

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
          </section>

          <div className={styles.divider} />

          <section className={styles.section}>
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
            <label className={`${styles.label} ${styles.inlineLabel}`}>
              {labels.importanceTitle}
              <span className={styles.sublabel}>{labels.importanceSubtitle}</span>
            </label>
            <textarea
              value={narrativeImportance}
              onChange={(e) => setNarrativeImportance(e.target.value)}
              placeholder={labels.importancePlaceholder}
              className={`${styles.textarea} ${styles.importanceTextarea}`}
            />
          </section>

          <div className={styles.divider} />

          <section className={styles.section}>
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
                  <span className={styles.categoryLabel}>{language === 'es' ? cat.label : cat.labelEn}</span>
                  <span className={styles.categoryDescription}>{language === 'es' ? cat.description : cat.descriptionEn}</span>
                </button>
              ))}
            </div>
          </section>

          <section className={styles.section}>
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

          <section className={styles.section}>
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
            disabled={isSubmitting}
            className={`btn btn-primary ${styles.submitButton}`}
          >
            {isSubmitting ? labels.saving : (captureMode === 'walk' ? labels.saveAndContinue : labels.save)}
          </button>
        </form>
      </main>
    </div>
  )
}
