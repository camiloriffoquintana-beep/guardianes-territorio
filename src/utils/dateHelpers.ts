import { format, formatDistanceToNow, isToday, isThisWeek, parseISO } from 'date-fns'
import { es, enUS } from 'date-fns/locale'

type Locale = 'es' | 'en'

const locales = {
  es,
  en: enUS
}

export function formatDate(date: string | Date, locale: Locale = 'es'): string {
  const d = typeof date === 'string' ? parseISO(date) : date
  return format(d, 'dd MMM yyyy', { locale: locales[locale] })
}

export function formatDateTime(date: string | Date, locale: Locale = 'es'): string {
  const d = typeof date === 'string' ? parseISO(date) : date
  return format(d, 'dd MMM yyyy, HH:mm', { locale: locales[locale] })
}

export function formatRelativeTime(date: string | Date, locale: Locale = 'es'): string {
  const d = typeof date === 'string' ? parseISO(date) : date
  return formatDistanceToNow(d, { addSuffix: true, locale: locales[locale] })
}

export function getTemporalityLabel(
  temporalityType: string,
  temporalityDate?: string,
  temporalityEpoch?: string,
  locale: Locale = 'es'
): string {
  switch (temporalityType) {
    case 'hoy':
      return locale === 'es' ? 'Hoy' : 'Today'
    case 'hace_meses':
      if (temporalityDate) {
        return formatDate(temporalityDate, locale)
      }
      return locale === 'es' ? 'Hace algunos meses' : 'A few months ago'
    case 'recuerdo_antiguo':
      if (temporalityEpoch) {
        const epochLabels: Record<string, { es: string; en: string }> = {
          infancia: { es: 'Mi infancia', en: 'My childhood' },
          '1990s': { es: 'Años 90', en: '1990s' },
          '2000s': { es: 'Años 2000', en: '2000s' },
          '2010s': { es: 'Años 2010', en: '2010s' },
          antes: { es: 'Antes', en: 'Before' }
        }
        return epochLabels[temporalityEpoch]?.[locale] ?? temporalityEpoch
      }
      return locale === 'es' ? 'Recuerdo antiguo' : 'Old memory'
    default:
      return ''
  }
}

export function isRecentExperience(createdAt: string): boolean {
  const date = parseISO(createdAt)
  return isToday(date) || isThisWeek(date)
}

export function getDateRangeForFilter(
  range: 'week' | 'month' | 'year' | 'all'
): { start: Date; end: Date } {
  const end = new Date()
  const start = new Date()

  switch (range) {
    case 'week':
      start.setDate(start.getDate() - 7)
      break
    case 'month':
      start.setMonth(start.getMonth() - 1)
      break
    case 'year':
      start.setFullYear(start.getFullYear() - 1)
      break
    case 'all':
      start.setFullYear(2020)
      break
  }

  return { start, end }
}
