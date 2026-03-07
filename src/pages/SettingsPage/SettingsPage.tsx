import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { useOnline } from '../../hooks/useOnline'
import { useLanguage } from '../../hooks/useLanguage'
import LanguageToggle from '../../components/LanguageToggle/LanguageToggle'
import { exportUserData } from '../../services/offline/export'
import { clearActiveSession, getActiveSession, setActiveSession as persistActiveSession } from '../../services/offline/sessionState'
import { getSessionByCode, incrementSessionParticipants } from '../../services/supabase/sessions'
import type { ActiveSession } from '../../types/session'
import styles from './SettingsPage.module.css'

export default function SettingsPage() {
  const { user, isAuthenticated, signIn, signUp, signOut, isLoading, apodo } = useAuth()
  const { isOnline, pendingSync, isSyncing, triggerSync } = useOnline()
  const { language } = useLanguage()

  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [username, setUsername] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [sessionCode, setSessionCode] = useState('')
  const [activeSession, setActiveSessionState] = useState<ActiveSession | null>(null)
  const [isJoiningSession, setIsJoiningSession] = useState(false)

  const labels = language === 'es'
    ? {
      loading: 'Cargando...',
      back: 'Inicio',
      title: 'Configuración',
      account: 'Tu cuenta',
      email: 'Email',
      signOut: 'Cerrar sesión',
      facilitator: 'Facilitación',
      openFacilitator: 'Abrir modo facilitación',
      joinSession: 'Sesión grupal',
      joinSessionDesc: 'Únete con un código de 6 dígitos para agrupar tus registros con un taller o caminata.',
      sessionCode: 'Código de sesión',
      sessionPlaceholder: '123456',
      join: 'Unirme',
      joining: 'Uniéndome...',
      activeSession: 'Sesión activa',
      leaveSession: 'Salir de esta sesión',
      expires: 'Expira',
      sync: 'Sincronización',
      status: 'Estado',
      online: 'Conectado',
      offline: 'Sin conexión',
      pending: (count: number) => `${count} registro${count === 1 ? '' : 's'} pendiente${count === 1 ? '' : 's'} de sincronizar`,
      syncNow: 'Sincronizar ahora',
      syncing: 'Sincronizando...',
      myData: 'Mis datos',
      myDataDesc: 'Descarga todos tus registros en el formato que prefieras.',
      exportJson: 'Exportar JSON',
      exportGeoJson: 'Exportar GeoJSON',
      exportCsv: 'Exportar CSV',
      about: 'Acerca de',
      aboutText1: 'es una herramienta de investigación participativa para documentar la relación entre las personas y la naturaleza en territorios costeros.',
      aboutText2: 'Desarrollado como parte de una tesis doctoral sobre Urbanismo Relacional.',
      login: 'Iniciar sesión',
      register: 'Crear cuenta',
      username: 'Nombre de usuario (opcional)',
      usernamePlaceholder: 'Tu nombre o apodo',
      emailLabel: 'Correo electrónico',
      emailPlaceholder: 'tu@email.com',
      passwordLabel: 'Contraseña',
      submitLogin: 'Iniciar sesión',
      submitRegister: 'Crear cuenta',
      processing: 'Procesando...',
      noAccount: '¿No tienes cuenta?',
      haveAccount: '¿Ya tienes cuenta?',
      createOne: 'Crear una',
      signIn: 'Iniciar sesión',
      why: '¿Por qué crear cuenta?',
      benefits: [
        'Sincroniza tus registros entre dispositivos',
        'Accede a tu historial completo',
        'Recibe alertas de tu zona',
        'Genera evidencia para defensa territorial'
      ]
    }
    : {
      loading: 'Loading...',
      back: 'Home',
      title: 'Settings',
      account: 'Your account',
      email: 'Email',
      signOut: 'Sign out',
      facilitator: 'Facilitation',
      openFacilitator: 'Open facilitator mode',
      joinSession: 'Group session',
      joinSessionDesc: 'Join with a 6-digit code to group your records under a workshop or walk.',
      sessionCode: 'Session code',
      sessionPlaceholder: '123456',
      join: 'Join',
      joining: 'Joining...',
      activeSession: 'Active session',
      leaveSession: 'Leave this session',
      expires: 'Expires',
      sync: 'Sync',
      status: 'Status',
      online: 'Online',
      offline: 'Offline',
      pending: (count: number) => `${count} record${count === 1 ? '' : 's'} pending sync`,
      syncNow: 'Sync now',
      syncing: 'Syncing...',
      myData: 'My data',
      myDataDesc: 'Download all your records in your preferred format.',
      exportJson: 'Export JSON',
      exportGeoJson: 'Export GeoJSON',
      exportCsv: 'Export CSV',
      about: 'About',
      aboutText1: 'is a participatory research tool to document the relationship between people and nature in coastal territories.',
      aboutText2: 'Developed as part of a doctoral thesis on Relational Urbanism.',
      login: 'Sign in',
      register: 'Create account',
      username: 'Username (optional)',
      usernamePlaceholder: 'Your name or nickname',
      emailLabel: 'Email',
      emailPlaceholder: 'you@email.com',
      passwordLabel: 'Password',
      submitLogin: 'Sign in',
      submitRegister: 'Create account',
      processing: 'Processing...',
      noAccount: 'No account yet?',
      haveAccount: 'Already have an account?',
      createOne: 'Create one',
      signIn: 'Sign in',
      why: 'Why create an account?',
      benefits: [
        'Sync your records across devices',
        'Access your full history',
        'Receive alerts in your area',
        'Create evidence for territorial defense'
      ]
    }

  useEffect(() => {
    getActiveSession().then(setActiveSessionState).catch(() => undefined)
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setIsSubmitting(true)

    try {
      if (mode === 'login') {
        const { error } = await signIn(email, password)
        if (error) {
          setError(error.message)
        }
      } else {
        const { error } = await signUp(email, password, username || undefined)
        if (error) {
          setError(error.message)
        }
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleSignOut = async () => {
    await signOut()
  }

  const handleSync = async () => {
    await triggerSync()
  }

  const handleExport = async (format: 'json' | 'geojson' | 'csv') => {
    if (!user && !apodo) return
    await exportUserData(user?.id ?? null, format, apodo)
  }

  const handleJoinSession = async () => {
    if (!isOnline || sessionCode.trim().length !== 6) return
    setIsJoiningSession(true)
    setError(null)

    try {
      const code = sessionCode.trim()
      const { data, error: sessionError } = await getSessionByCode(code)
      if (sessionError || !data) {
        setError(sessionError?.message ?? 'No se pudo encontrar la sesión')
        return
      }

      if (activeSession?.id !== data.id) {
        await incrementSessionParticipants(data.id, data.participantCount)
      }

      const nextSession: ActiveSession = {
        id: data.id,
        code: data.code,
        name: data.name,
        expiresAt: data.expiresAt
      }

      await persistActiveSession(nextSession)
      setActiveSessionState(nextSession)
      setSessionCode('')
    } finally {
      setIsJoiningSession(false)
    }
  }

  const handleLeaveSession = async () => {
    await clearActiveSession()
    setActiveSessionState(null)
  }

  if (isLoading) {
    return (
      <div className="page">
        <div className={styles.loading}>
          <div className="spinner" />
          <p>{labels.loading}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="page">
      <LanguageToggle />
      <header className={styles.header}>
        <Link to="/" className={styles.backLink}>
          ← {labels.back}
        </Link>
        <h1>{labels.title}</h1>
      </header>

      <main className={styles.main}>
        {isAuthenticated ? (
          <div className={styles.content}>
            <section className={styles.section}>
              <h2>{labels.account}</h2>
              <div className={styles.userInfo}>
                <p><strong>{labels.email}:</strong> {user?.email}</p>
              </div>
              <Link to="/facilitator" className={`btn btn-ghost ${styles.inlineLink}`}>
                {labels.openFacilitator}
              </Link>
              <button
                onClick={handleSignOut}
                className="btn btn-secondary"
              >
                {labels.signOut}
              </button>
            </section>

            <section className={styles.section}>
              <h2>{labels.joinSession}</h2>
              <p className={styles.about}>{labels.joinSessionDesc}</p>
              {activeSession ? (
                <div className={styles.sessionCard}>
                  <div>
                    <strong>{labels.activeSession}: {activeSession.name}</strong>
                    <p>{labels.sessionCode}: {activeSession.code}</p>
                    <p>{labels.expires}: {new Date(activeSession.expiresAt).toLocaleString(language === 'es' ? 'es-CL' : 'en-US')}</p>
                  </div>
                  <button type="button" className="btn btn-secondary" onClick={handleLeaveSession}>
                    {labels.leaveSession}
                  </button>
                </div>
              ) : (
                <div className={styles.sessionJoinRow}>
                  <input
                    type="text"
                    value={sessionCode}
                    onChange={(e) => setSessionCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder={labels.sessionPlaceholder}
                    className={styles.sessionInput}
                  />
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={handleJoinSession}
                    disabled={!isOnline || isJoiningSession || sessionCode.trim().length !== 6}
                  >
                    {isJoiningSession ? labels.joining : labels.join}
                  </button>
                </div>
              )}
            </section>

            <section className={styles.section}>
              <h2>{labels.sync}</h2>
              <div className={styles.syncStatus}>
                <p>
                  {labels.status}: {isOnline ? (
                    <span className={styles.online}>{labels.online}</span>
                  ) : (
                    <span className={styles.offline}>{labels.offline}</span>
                  )}
                </p>
                {pendingSync > 0 && (
                  <p className={styles.pending}>
                    {labels.pending(pendingSync)}
                  </p>
                )}
              </div>
              <button
                onClick={handleSync}
                disabled={!isOnline || isSyncing || pendingSync === 0}
                className="btn btn-primary"
              >
                {isSyncing ? labels.syncing : labels.syncNow}
              </button>
            </section>

            <section className={styles.section}>
              <h2>{labels.myData}</h2>
              <p className={styles.about}>{labels.myDataDesc}</p>
              <div className={styles.exportButtons}>
                <button onClick={() => handleExport('json')} className="btn btn-ghost">
                  {labels.exportJson}
                </button>
                <button onClick={() => handleExport('geojson')} className="btn btn-ghost">
                  {labels.exportGeoJson}
                </button>
                <button onClick={() => handleExport('csv')} className="btn btn-secondary">
                  {labels.exportCsv}
                </button>
              </div>
            </section>

            <section className={styles.section}>
              <h2>{labels.about}</h2>
              <p className={styles.about}>
                <strong>Guardianes del Territorio</strong> {labels.aboutText1}
              </p>
              <p className={styles.about}>
                {labels.aboutText2}
              </p>
            </section>
          </div>
        ) : (
          <div className={styles.content}>
            <section className={styles.section}>
              <h2>{mode === 'login' ? labels.login : labels.register}</h2>

              {error && (
                <div className={styles.error}>{error}</div>
              )}

              <form onSubmit={handleSubmit} className={styles.form}>
                {mode === 'register' && (
                  <div className={styles.field}>
                    <label htmlFor="username">{labels.username}</label>
                    <input
                      id="username"
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder={labels.usernamePlaceholder}
                    />
                  </div>
                )}

                <div className={styles.field}>
                  <label htmlFor="email">{labels.emailLabel}</label>
                  <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={labels.emailPlaceholder}
                    required
                  />
                </div>

                <div className={styles.field}>
                  <label htmlFor="password">{labels.passwordLabel}</label>
                  <input
                    id="password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="********"
                    required
                    minLength={6}
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="btn btn-primary"
                >
                  {isSubmitting
                    ? labels.processing
                    : mode === 'login'
                      ? labels.submitLogin
                      : labels.submitRegister}
                </button>
              </form>

              <p className={styles.switchMode}>
                {mode === 'login' ? (
                  <>
                    {labels.noAccount}{' '}
                    <button
                      type="button"
                      onClick={() => setMode('register')}
                      className={styles.linkButton}
                    >
                      {labels.createOne}
                    </button>
                  </>
                ) : (
                  <>
                    {labels.haveAccount}{' '}
                    <button
                      type="button"
                      onClick={() => setMode('login')}
                      className={styles.linkButton}
                    >
                      {labels.signIn}
                    </button>
                  </>
                )}
              </p>
            </section>

            {apodo && (
              <section className={styles.section}>
                <h2>{labels.myData}</h2>
                <p className={styles.about}>{labels.myDataDesc}</p>
                <div className={styles.exportButtons}>
                  <button onClick={() => handleExport('json')} className="btn btn-ghost">
                    {labels.exportJson}
                  </button>
                  <button onClick={() => handleExport('geojson')} className="btn btn-ghost">
                    {labels.exportGeoJson}
                  </button>
                  <button onClick={() => handleExport('csv')} className="btn btn-secondary">
                    {labels.exportCsv}
                  </button>
                </div>
              </section>
            )}

            <section className={styles.section}>
              <h2>{labels.joinSession}</h2>
              <p className={styles.about}>{labels.joinSessionDesc}</p>
              {activeSession ? (
                <div className={styles.sessionCard}>
                  <div>
                    <strong>{labels.activeSession}: {activeSession.name}</strong>
                    <p>{labels.sessionCode}: {activeSession.code}</p>
                    <p>{labels.expires}: {new Date(activeSession.expiresAt).toLocaleString(language === 'es' ? 'es-CL' : 'en-US')}</p>
                  </div>
                  <button type="button" className="btn btn-secondary" onClick={handleLeaveSession}>
                    {labels.leaveSession}
                  </button>
                </div>
              ) : (
                <div className={styles.sessionJoinRow}>
                  <input
                    type="text"
                    value={sessionCode}
                    onChange={(e) => setSessionCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder={labels.sessionPlaceholder}
                    className={styles.sessionInput}
                  />
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={handleJoinSession}
                    disabled={!isOnline || isJoiningSession || sessionCode.trim().length !== 6}
                  >
                    {isJoiningSession ? labels.joining : labels.join}
                  </button>
                </div>
              )}
            </section>

            <section className={styles.section}>
              <h2>{labels.why}</h2>
              <ul className={styles.benefits}>
                {labels.benefits.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </section>
          </div>
        )}
      </main>
    </div>
  )
}
