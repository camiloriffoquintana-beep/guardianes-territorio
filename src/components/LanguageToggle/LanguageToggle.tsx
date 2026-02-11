import { useLanguage } from '../../context/LanguageContext'
import styles from './LanguageToggle.module.css'

export default function LanguageToggle({ className }: { className?: string }) {
  const { language, toggleLanguage } = useLanguage()

  return (
    <div className={`${styles.wrapper}${className ? ` ${className}` : ''}`}>
      <button
        type="button"
        className={styles.button}
        onClick={toggleLanguage}
        aria-label={language === 'es' ? 'Switch language to English' : 'Cambiar idioma a español'}
      >
        {language === 'es' ? 'ES' : 'EN'}
      </button>
    </div>
  )
}
