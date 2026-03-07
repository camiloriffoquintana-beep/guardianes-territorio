import { useEffect } from 'react'
import styles from './SaveConfirmation.module.css'

interface SaveConfirmationProps {
  onDone: () => void
  language?: 'es' | 'en'
}

export default function SaveConfirmation({ onDone, language = 'es' }: SaveConfirmationProps) {
  const message = language === 'es'
    ? 'Guardado. Ahora es parte del mapa.'
    : 'Saved. Now part of the map.'

  useEffect(() => {
    const timer = setTimeout(onDone, 2200)
    return () => clearTimeout(timer)
  }, [onDone])

  return (
    <div className={styles.overlay}>
      <div className={styles.content}>
        <div className={styles.ripple} />
        <div className={styles.ripple2} />
        <div className={styles.dot} />
        <p className={styles.message}>{message}</p>
      </div>
    </div>
  )
}
