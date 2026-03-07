import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { useLanguage } from '../../hooks/useLanguage'
import { useOnline } from '../../hooks/useOnline'
import LanguageToggle from '../../components/LanguageToggle/LanguageToggle'
import { clearActiveSession, getActiveSession, setActiveSession } from '../../services/offline/sessionState'
import { createSession, listFacilitatorSessions, updateSessionActivity } from '../../services/supabase/sessions'
import type { ActiveSession, FacilitatorSession } from '../../types/session'
import styles from './FacilitatorPage.module.css'

function formatDate(value: string, locale: 'es' | 'en') {
  return new Intl.DateTimeFormat(locale === 'es' ? 'es-CL' : 'en-US', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit'
  }).format(new Date(value))
}

export default function FacilitatorPage() {
  const { user, isAuthenticated } = useAuth()
  const { language } = useLanguage()
  const { isOnline } = useOnline()
  const [name, setName] = useState('')
  const [sessions, setSessions] = useState<FacilitatorSession[]>([])
  const [activeSession, setActiveSessionState] = useState<ActiveSession | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const labels = language === 'es'
    ? {
      back: 'Inicio',
      title: 'Modo facilitación',
      subtitle: 'Crea sesiones de taller y activa una en este dispositivo para agrupar registros del grupo.',
      needsAccount: 'Necesitas una cuenta para crear sesiones de facilitación.',
      goSettings: 'Ir a configuración',
      offline: 'Necesitas conexión para crear o actualizar sesiones.',
      sessionName: 'Nombre de la sesión',
      sessionPlaceholder: 'Ej: Caminata humedal Las Salinas · 6 mar',
      create: 'Crear sesión',
      creating: 'Creando...',
      activeTitle: 'Sesión activa en este dispositivo',
      noneActive: 'No hay una sesión activa en este dispositivo.',
      useThis: 'Activar aquí',
      deactivate: 'Cerrar sesión',
      deactivateLocal: 'Quitar de este dispositivo',
      expires: 'Expira',
      history: 'Sesiones recientes',
      empty: 'Aún no tienes sesiones creadas.',
      active: 'Activa',
      inactive: 'Cerrada'
    }
    : {
      back: 'Home',
      title: 'Facilitator mode',
      subtitle: 'Create workshop sessions and activate one on this device to group the field records.',
      needsAccount: 'You need an account to create facilitator sessions.',
      goSettings: 'Go to settings',
      offline: 'You need to be online to create or update sessions.',
      sessionName: 'Session name',
      sessionPlaceholder: 'E.g. Las Salinas wetland walk · Mar 6',
      create: 'Create session',
      creating: 'Creating...',
      activeTitle: 'Active session on this device',
      noneActive: 'There is no active session on this device.',
      useThis: 'Use on this device',
      deactivate: 'Close session',
      deactivateLocal: 'Remove from this device',
      expires: 'Expires',
      history: 'Recent sessions',
      empty: 'You have not created sessions yet.',
      active: 'Active',
      inactive: 'Closed'
    }

  const loadState = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const localActive = await getActiveSession()
      setActiveSessionState(localActive)

      if (user?.id && isOnline) {
        const { data, error: sessionsError } = await listFacilitatorSessions(user.id)
        if (sessionsError) {
          setError(sessionsError.message)
        } else {
          setSessions(data)
        }
      }
    } finally {
      setIsLoading(false)
    }
  }, [isOnline, user?.id])

  useEffect(() => {
    void loadState()
  }, [loadState])

  const handleCreateSession = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!user?.id || !isOnline || name.trim().length < 4) return
    setIsSubmitting(true)
    setError(null)

    try {
      const { data, error: createError } = await createSession({ facilitatorId: user.id, name: name.trim() })
      if (createError || !data) {
        setError(createError?.message ?? 'Could not create session')
        return
      }

      const nextActive: ActiveSession = {
        id: data.id,
        code: data.code,
        name: data.name,
        expiresAt: data.expiresAt
      }
      await setActiveSession(nextActive)
      setActiveSessionState(nextActive)
      setName('')
      await loadState()
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleActivate = async (session: FacilitatorSession) => {
    const nextActive: ActiveSession = {
      id: session.id,
      code: session.code,
      name: session.name,
      expiresAt: session.expiresAt
    }
    await setActiveSession(nextActive)
    setActiveSessionState(nextActive)
  }

  const handleDeactivateLocal = async () => {
    await clearActiveSession()
    setActiveSessionState(null)
  }

  const handleCloseSession = async (session: FacilitatorSession) => {
    const { error: closeError } = await updateSessionActivity(session.id, false)
    if (closeError) {
      setError(closeError.message)
      return
    }

    if (activeSession?.id === session.id) {
      await clearActiveSession()
      setActiveSessionState(null)
    }
    await loadState()
  }

  if (!isAuthenticated) {
    return (
      <div className="page">
        <LanguageToggle />
        <main className={styles.guard}>
          <p>{labels.needsAccount}</p>
          <Link to="/settings" className="btn btn-primary">{labels.goSettings}</Link>
        </main>
      </div>
    )
  }

  return (
    <div className="page">
      <LanguageToggle />
      <header className={styles.header}>
        <Link to="/" className={styles.backLink}>← {labels.back}</Link>
        <h1>{labels.title}</h1>
        <p className={styles.subtitle}>{labels.subtitle}</p>
      </header>

      <main className={styles.main}>
        {!isOnline && <p className={styles.offline}>{labels.offline}</p>}
        {error && <p className={styles.error}>{error}</p>}

        <section className={styles.panel}>
          <form onSubmit={handleCreateSession} className={styles.form}>
            <label htmlFor="session-name">{labels.sessionName}</label>
            <input
              id="session-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder={labels.sessionPlaceholder}
              minLength={4}
            />
            <button type="submit" className="btn btn-primary" disabled={!isOnline || isSubmitting || name.trim().length < 4}>
              {isSubmitting ? labels.creating : labels.create}
            </button>
          </form>
        </section>

        <section className={styles.panel}>
          <h2>{labels.activeTitle}</h2>
          {activeSession ? (
            <div className={styles.activeCard}>
              <div>
                <strong>{activeSession.name}</strong>
                <p>Código {activeSession.code}</p>
                <p>{labels.expires}: {formatDate(activeSession.expiresAt, language)}</p>
              </div>
              <button type="button" className="btn btn-secondary" onClick={handleDeactivateLocal}>
                {labels.deactivateLocal}
              </button>
            </div>
          ) : (
            <p className={styles.empty}>{labels.noneActive}</p>
          )}
        </section>

        <section className={styles.panel}>
          <div className={styles.sectionHeader}>
            <h2>{labels.history}</h2>
            {!isLoading && <button type="button" className={styles.refreshBtn} onClick={() => void loadState()}>↻</button>}
          </div>
          {isLoading && <p className={styles.empty}>...</p>}
          {!isLoading && sessions.length === 0 && <p className={styles.empty}>{labels.empty}</p>}
          <div className={styles.sessionList}>
            {sessions.map((session) => {
              const isLocalActive = activeSession?.id === session.id
              return (
                <article key={session.id} className={styles.sessionCard}>
                  <div>
                    <strong>{session.name}</strong>
                    <p>Código {session.code}</p>
                    <p>{labels.expires}: {formatDate(session.expiresAt, language)}</p>
                    <span className={styles.status} data-active={session.isActive}>{session.isActive ? labels.active : labels.inactive}</span>
                  </div>
                  <div className={styles.cardActions}>
                    <button type="button" className="btn btn-secondary" disabled={isLocalActive} onClick={() => void handleActivate(session)}>
                      {labels.useThis}
                    </button>
                    {session.isActive && (
                      <button type="button" className="btn btn-ghost" disabled={!isOnline} onClick={() => void handleCloseSession(session)}>
                        {labels.deactivate}
                      </button>
                    )}
                  </div>
                </article>
              )
            })}
          </div>
        </section>
      </main>
    </div>
  )
}
