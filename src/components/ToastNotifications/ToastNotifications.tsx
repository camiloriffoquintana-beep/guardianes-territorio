import { useEffect } from 'react'
import { useNotificationsStore } from '../../store/notificationsStore'
import { useLanguage } from '../../hooks/useLanguage'
import styles from './ToastNotifications.module.css'

export default function ToastNotifications() {
  const { queue, markRead } = useNotificationsStore()
  const { language } = useLanguage()

  // Show only the most recent unread notification
  const recent = queue.filter((n) => !n.read).slice(-1)[0]

  useEffect(() => {
    if (!recent) return
    const timer = setTimeout(() => {
      markRead(recent.id)
    }, 4000)
    return () => clearTimeout(timer)
  }, [recent, markRead])

  if (!recent) return null

  const typeStyles: Record<string, string> = {
    saved_local: styles.success,
    sync_success: styles.success,
    sync_error: styles.error,
    sync_resumed: styles.info,
    validation_updated: styles.info
  }

  return (
    <div className={`${styles.toast} ${typeStyles[recent.type] ?? styles.info}`}>
      <span className={styles.message}>{recent.message}</span>
      <button className={styles.close} onClick={() => markRead(recent.id)} aria-label={language === 'es' ? 'Cerrar' : 'Close'}>×</button>
    </div>
  )
}
