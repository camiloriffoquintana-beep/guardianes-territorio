import { useState, useEffect } from 'react'
import { db } from '../services/offline/db'

const CONSENT_KEY = 'consent_accepted'
const ONBOARDING_KEY = 'onboarding_completed'

export function useConsent() {
  const [consentAccepted, setConsentAccepted] = useState<boolean>(false)
  const [consentAnswered, setConsentAnswered] = useState<boolean>(false)
  const [onboardingDone, setOnboardingDone] = useState<boolean>(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function loadSettings() {
      const [consent, onboarding] = await Promise.all([
        db.settings.get(CONSENT_KEY),
        db.settings.get(ONBOARDING_KEY)
      ])
      setConsentAccepted(consent?.value === 'true')
      setConsentAnswered(consent?.value !== undefined)
      setOnboardingDone(onboarding?.value === 'true')
      setLoading(false)
    }
    loadSettings()
  }, [])

  const acceptConsent = async () => {
    await db.settings.put({ key: CONSENT_KEY, value: 'true' })
    setConsentAccepted(true)
    setConsentAnswered(true)
  }

  const declineConsent = async () => {
    await db.settings.put({ key: CONSENT_KEY, value: 'view-only' })
    setConsentAccepted(false)
    setConsentAnswered(true)
  }

  const completeOnboarding = async () => {
    await db.settings.put({ key: ONBOARDING_KEY, value: 'true' })
    setOnboardingDone(true)
  }

  return {
    loading,
    consentAccepted,
    consentAnswered,
    onboardingDone,
    acceptConsent,
    declineConsent,
    completeOnboarding
  }
}
