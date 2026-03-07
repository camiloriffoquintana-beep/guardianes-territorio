import { useState } from 'react'
import { useLanguage } from '../../hooks/useLanguage'
import styles from './WelcomeScreen.module.css'

interface WelcomeScreenProps {
  onChoose: (mode: 'facilitator' | 'solo') => void
}

export default function WelcomeScreen({ onChoose }: WelcomeScreenProps) {
  const { language } = useLanguage()
  const es = language === 'es'
  const [showFacilitatorMessage, setShowFacilitatorMessage] = useState(false)

  if (showFacilitatorMessage) {
    return (
      <div className={styles.overlay}>
        <div className={styles.card}>
          <div className={styles.logo}>🌿</div>
          <h2 className={styles.title}>{es ? 'Listo' : 'Ready'}</h2>
          <p className={styles.message}>
            {es
              ? 'Dile al facilitador que ya tienes la app abierta.'
              : 'Tell the facilitator you have the app open.'}
          </p>
          <p className={styles.sub}>
            {es
              ? 'Cuando el facilitador te indique, continúa.'
              : 'When the facilitator tells you, continue.'}
          </p>
          <button
            className={styles.continueBtn}
            onClick={() => onChoose('facilitator')}
          >
            {es ? 'Continuar' : 'Continue'}
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className={styles.overlay}>
      <div className={styles.card}>
        <div className={styles.logo}>🌿</div>
        <h1 className={styles.title}>Guardianes del Territorio</h1>
        <p className={styles.question}>
          {es ? '¿Cómo quieres comenzar?' : 'How do you want to start?'}
        </p>

        <div className={styles.choices}>
          <button
            className={styles.choiceBtn}
            onClick={() => setShowFacilitatorMessage(true)}
          >
            <span className={styles.choiceIcon}>🤝</span>
            <span className={styles.choiceLabel}>
              {es ? 'Con un facilitador' : 'With a facilitator'}
            </span>
            <span className={styles.choiceDesc}>
              {es ? 'Alguien me va a ayudar a empezar' : 'Someone will help me get started'}
            </span>
          </button>

          <button
            className={styles.choiceBtn}
            onClick={() => onChoose('solo')}
          >
            <span className={styles.choiceIcon}>👤</span>
            <span className={styles.choiceLabel}>
              {es ? 'Solo/a' : 'On my own'}
            </span>
            <span className={styles.choiceDesc}>
              {es ? 'Puedo empezar por mi cuenta' : 'I can get started on my own'}
            </span>
          </button>
        </div>
      </div>
    </div>
  )
}
