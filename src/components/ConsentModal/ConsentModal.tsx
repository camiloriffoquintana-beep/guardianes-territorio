import { useLanguage } from '../../hooks/useLanguage'
import styles from './ConsentModal.module.css'

interface ConsentModalProps {
  onAccept: () => void
  onDecline: () => void
}

export default function ConsentModal({ onAccept, onDecline }: ConsentModalProps) {
  const { language } = useLanguage()
  const es = language === 'es'

  return (
    <div className={styles.overlay}>
      <div className={styles.modal}>
        <div className={styles.header}>
          <div className={styles.logo}>🌿</div>
          <h1 className={styles.title}>Guardianes del Territorio</h1>
        </div>

        <p className={styles.intro}>
          {es
            ? 'Antes de empezar, quiero contarte qué hacemos con lo que registres:'
            : 'Before we begin, here is what we do with what you record:'}
        </p>

        <ul className={styles.list}>
          <li>
            <span className={styles.icon}>📍</span>
            <span>{es
              ? <>Guardamos <strong>dónde estás</strong> cuando registras algo — para ponerlo en el mapa.</>
              : <>We store <strong>your location</strong> when you register something — to place it on the map.</>
            }</span>
          </li>
          <li>
            <span className={styles.icon}>📝</span>
            <span>{es
              ? <>Guardamos <strong>lo que describes o fotografías</strong> — para generar resúmenes del área con tu comunidad.</>
              : <>We store <strong>your descriptions and photos</strong> — to generate area summaries with your community.</>
            }</span>
          </li>
          <li>
            <span className={styles.icon}>👁️</span>
            <span>{es
              ? <>Por defecto, <strong>tus registros son visibles en el mapa comunitario</strong> — forman parte del registro colectivo.</>
              : <>By default, <strong>your records are visible on the community map</strong> — they are part of the collective record.</>
            }</span>
          </li>
          <li>
            <span className={styles.icon}>📤</span>
            <span>{es
              ? <><strong>Tus datos son tuyos</strong> — puedes descargarlos o borrarlos cuando quieras desde Configuración.</>
              : <><strong>Your data is yours</strong> — you can download or delete it anytime from Settings.</>
            }</span>
          </li>
        </ul>

        <p className={styles.contact}>
          {es
            ? <>¿Tienes preguntas? Escríbenos a <strong>camiloriffo@udec.cl</strong></>
            : <>Questions? Write to <strong>camiloriffo@udec.cl</strong></>}
        </p>

        <div className={styles.buttons}>
          <button
            onClick={onAccept}
            className={styles.acceptButton}
          >
            {es ? 'Entiendo y acepto participar' : 'I understand and agree to participate'}
          </button>
          <button
            onClick={onDecline}
            className={styles.declineButton}
          >
            {es ? 'Solo quiero ver el mapa' : 'I just want to see the map'}
          </button>
        </div>
      </div>
    </div>
  )
}
