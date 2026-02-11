import { Link, useNavigate } from 'react-router-dom'
import { useOnline } from '../../context/OnlineContext'
import { useLanguage } from '../../context/LanguageContext'
import MapContainer from '../../components/map/MapContainer'
import '../../assets/styles/map.css'
import styles from './MapPage.module.css'

export default function MapPage() {
  const { isOnline } = useOnline()
  const { language } = useLanguage()
  const navigate = useNavigate()

  const handleAddExperience = () => {
    navigate('/new-experience')
  }

  return (
    <div className={styles.page}>
      {!isOnline && (
        <div className="offline-banner">
          {language === 'es'
            ? 'Sin conexión — mostrando registros guardados localmente'
            : 'Offline — showing locally saved records'}
        </div>
      )}

      <div className={styles.mapWrapper}>
        <MapContainer onAddExperience={handleAddExperience} />

        <Link to="/new-experience" className={styles.fab}>
          <svg
            className={styles.fabIcon}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 4v16m8-8H4"
            />
          </svg>
        </Link>

        <Link to="/" className={styles.backButton}>
          <svg
            width="24"
            height="24"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M10 19l-7-7m0 0l7-7m-7 7h18"
            />
          </svg>
        </Link>
      </div>
    </div>
  )
}
