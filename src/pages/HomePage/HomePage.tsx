import { Link } from 'react-router-dom'
import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../../hooks/useAuth'
import { useOnline } from '../../hooks/useOnline'
import { useLanguage } from '../../hooks/useLanguage'
import LanguageToggle from '../../components/LanguageToggle/LanguageToggle'
import { AppIcon, landingIconMap } from '../../ui/icons'
import { CLIMATE_COLORS, climateFromLatLng, readableTextColor, type ClimateZone } from '../../utils/climate'
import styles from './HomePage.module.css'

export default function HomePage() {
  const { user, isAuthenticated } = useAuth()
  const { isOnline, pendingSync } = useOnline()
  const { language } = useLanguage()
  const [climateZone, setClimateZone] = useState<ClimateZone>('temperate')

  useEffect(() => {
    if (!navigator.geolocation) return
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const zone = climateFromLatLng(position.coords.latitude, position.coords.longitude)
        setClimateZone(zone)
      },
      () => undefined,
      { enableHighAccuracy: false, timeout: 2500, maximumAge: 60000 }
    )
  }, [])

  const labels = language === 'es'
    ? {
      offline: 'Sin conexión — tus registros se guardarán localmente',
      subtitle: 'Registra tus experiencias con la naturaleza y ayuda a proteger tu territorio',
      map: 'Ver el mapa',
      explore: 'Explorar relatos',
      add: 'Registrar experiencia',
      facilitator: 'Modo facilitación',
      features: [
        {
          title: 'Mapa colectivo',
          text: 'Explora las experiencias de tu comunidad con la naturaleza',
          icon: landingIconMap.community
        },
        {
          title: 'Registra lo que ves',
          text: 'Aves, cambios en el agua, amenazas, momentos de conexión',
          icon: landingIconMap.record
        },
        {
          title: 'Comparte memorias',
          text: 'Recuerdos de cómo era antes, lo que hemos perdido y ganado',
          icon: landingIconMap.share
        },
        {
          title: 'Defiende tu territorio',
          text: 'Genera evidencia útil para proteger los espacios que amas',
          icon: landingIconMap.defend
        }
      ],
      pending: (count: number) => `${count} registro${count === 1 ? '' : 's'} pendiente${count === 1 ? '' : 's'} de sincronizar`,
      signedInAs: 'Conectado como',
      signIn: 'Iniciar sesión para sincronizar entre dispositivos'
    }
    : {
      offline: 'Offline — your records will be saved locally',
      subtitle: 'Record your experiences with nature and help protect your territory',
      map: 'View map',
      explore: 'Explore stories',
      add: 'Add experience',
      facilitator: 'Facilitator mode',
      features: [
        {
          title: 'Community map',
          text: 'Explore your community experiences with nature',
          icon: landingIconMap.community
        },
        {
          title: 'Record what you see',
          text: 'Birds, water changes, threats, moments of connection',
          icon: landingIconMap.record
        },
        {
          title: 'Share memories',
          text: 'Memories of how it used to be, what we have lost and gained',
          icon: landingIconMap.share
        },
        {
          title: 'Defend your territory',
          text: 'Create useful evidence to protect the places you love',
          icon: landingIconMap.defend
        }
      ],
      pending: (count: number) => `${count} record${count === 1 ? '' : 's'} pending sync`,
      signedInAs: 'Signed in as',
      signIn: 'Sign in to sync across devices'
    }

  const ctaColor = CLIMATE_COLORS[climateZone]
  const ctaText = useMemo(() => readableTextColor(ctaColor), [ctaColor])

  return (
    <div className="page">
      <LanguageToggle />
      {!isOnline && (
        <div className="offline-banner">
          {labels.offline}
        </div>
      )}

      <main className={styles.main}>
        <header className={styles.header}>
          <h1 className={styles.title}>Guardianes del Territorio</h1>
          <p className={styles.subtitle}>{labels.subtitle}</p>
        </header>

        <div className={styles.actions}>
          <Link
            to="/map"
            className={`btn btn-primary ${styles.primaryAction}`}
            style={{ '--cta-bg': ctaColor, '--cta-text': ctaText } as React.CSSProperties}
          >
            {labels.map}
          </Link>

          <Link to="/explore" className={`btn btn-secondary ${styles.secondaryAction}`}>
            {labels.explore}
          </Link>

          <Link to="/new-experience" className={`btn btn-secondary ${styles.secondaryAction}`}>
            {labels.add}
          </Link>

          {isAuthenticated && (
            <Link to="/facilitator" className={`btn btn-ghost ${styles.secondaryAction}`}>
              {labels.facilitator}
            </Link>
          )}
        </div>

        <section className={styles.features}>
          {labels.features.map((feature) => (
            <div key={feature.title} className={styles.feature}>
              <AppIcon name={feature.icon} size={28} className={styles.featureIcon} />
              <div>
                <h3>{feature.title}</h3>
                <p>{feature.text}</p>
              </div>
            </div>
          ))}
        </section>

        {pendingSync > 0 && (
          <div className={styles.syncNotice}>
            {labels.pending(pendingSync)}
          </div>
        )}

        <footer className={styles.footer}>
          {isAuthenticated ? (
            <p className={styles.userInfo}>
              {labels.signedInAs} <strong>{user?.email}</strong>
            </p>
          ) : (
            <Link to="/settings" className={styles.loginLink}>
              {labels.signIn}
            </Link>
          )}
        </footer>
      </main>
    </div>
  )
}
