import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useOnline } from '../../context/OnlineContext'
import { useLanguage } from '../../context/LanguageContext'
import LanguageToggle from '../../components/LanguageToggle/LanguageToggle'
import styles from './SettingsPage.module.css'

export default function SettingsPage() {
  const { user, isAuthenticated, signIn, signUp, signOut, isLoading } = useAuth()
  const { isOnline, pendingSync, isSyncing, triggerSync } = useOnline()
  const { language } = useLanguage()

  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [username, setUsername] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const labels = language === 'es'
    ? {
      loading: 'Cargando...',
      back: 'Inicio',
      title: 'Configuración',
      account: 'Tu cuenta',
      email: 'Email',
      signOut: 'Cerrar sesión',
      sync: 'Sincronización',
      status: 'Estado',
      online: 'Conectado',
      offline: 'Sin conexión',
      pending: (count: number) => `${count} registro${count === 1 ? '' : 's'} pendiente${count === 1 ? '' : 's'} de sincronizar`,
      syncNow: 'Sincronizar ahora',
      syncing: 'Sincronizando...',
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
      sync: 'Sync',
      status: 'Status',
      online: 'Online',
      offline: 'Offline',
      pending: (count: number) => `${count} record${count === 1 ? '' : 's'} pending sync`,
      syncNow: 'Sync now',
      syncing: 'Syncing...',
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
              <button
                onClick={handleSignOut}
                className="btn btn-secondary"
              >
                {labels.signOut}
              </button>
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
