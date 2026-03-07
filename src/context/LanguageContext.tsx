import { useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  LanguageContext,
  type Language,
  type LanguageContextValue
} from './language-context'

const STORAGE_KEY = 'guardianes-language'

function detectLanguage(): Language {
  if (typeof window === 'undefined') return 'es'

  const stored = window.localStorage.getItem(STORAGE_KEY)
  if (stored === 'es' || stored === 'en') return stored

  const locale = navigator.language || Intl.DateTimeFormat().resolvedOptions().locale || 'en'
  const lower = locale.toLowerCase()
  if (lower.startsWith('es')) return 'es'

  const region = locale.split('-')[1]?.toUpperCase()
  const spanishRegions = new Set([
    'AR', 'BO', 'CL', 'CO', 'CR', 'CU', 'DO', 'EC', 'ES', 'GT', 'HN', 'MX', 'NI', 'PA', 'PE', 'PR', 'PY', 'SV', 'UY', 'VE'
  ])

  return region && spanishRegions.has(region) ? 'es' : 'en'
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>(() => detectLanguage())

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, language)
  }, [language])

  const value = useMemo<LanguageContextValue>(() => ({
    language,
    setLanguage,
    toggleLanguage: () => setLanguage((prev) => (prev === 'es' ? 'en' : 'es'))
  }), [language])

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  )
}
