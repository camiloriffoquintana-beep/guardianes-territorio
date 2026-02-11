export type TemporalityType = 'presente' | 'pasado_reciente' | 'pasado_lejano' | 'comparacion'

export interface TemporalityConfig {
  id: TemporalityType
  label: string
  labelEn: string
  opacity: number
  showPulse: boolean
  description: string
  descriptionEn: string
}

export const TEMPORALITIES: Record<TemporalityType, TemporalityConfig> = {
  presente: {
    id: 'presente',
    label: 'Hoy o estos días',
    labelEn: 'Today or these days',
    opacity: 1.0,
    showPulse: true,
    description: 'Algo que acaba de pasar o está pasando',
    descriptionEn: 'Something that just happened or is happening'
  },
  pasado_reciente: {
    id: 'pasado_reciente',
    label: 'Hace algunos meses',
    labelEn: 'A few months ago',
    opacity: 0.7,
    showPulse: false,
    description: 'Algo de este año o el año pasado',
    descriptionEn: 'Something from this year or last year'
  },
  pasado_lejano: {
    id: 'pasado_lejano',
    label: 'Hace años',
    labelEn: 'Years ago',
    opacity: 0.4,
    showPulse: false,
    description: 'Un recuerdo de antes',
    descriptionEn: 'A memory from before'
  },
  comparacion: {
    id: 'comparacion',
    label: 'Antes era diferente',
    labelEn: 'It used to be different',
    opacity: 0.5,
    showPulse: false,
    description: 'Quiero contar cómo era antes este lugar',
    descriptionEn: 'I want to tell how this place used to be'
  }
}

export interface DecadeOption {
  value: string
  label: string
  labelEn: string
}

export const DECADES: DecadeOption[] = [
  { value: '2010s', label: 'Años 2010', labelEn: '2010s' },
  { value: '2000s', label: 'Años 2000', labelEn: '2000s' },
  { value: '1990s', label: 'Años 90', labelEn: '1990s' },
  { value: '1980s', label: 'Años 80', labelEn: '1980s' },
  { value: '1970s', label: 'Años 70', labelEn: '1970s' },
  { value: 'antes_1970', label: 'Antes de 1970', labelEn: 'Before 1970' },
  { value: 'infancia', label: 'Mi infancia', labelEn: 'My childhood' }
]

// Mantenemos EPOCHS como alias por compatibilidad
export const EPOCHS = DECADES
