export type ExperienceCategory =
  | 'encuentro_ser_vivo'
  | 'cambio'
  | 'practica_cuidado'
  | 'amenaza'
  | 'momento_especial'

export interface CategoryConfig {
  id: ExperienceCategory
  label: string
  labelEn: string
  icon: string
  color: string
  description: string
  descriptionEn: string
}

export const CATEGORIES: Record<ExperienceCategory, CategoryConfig> = {
  encuentro_ser_vivo: {
    id: 'encuentro_ser_vivo',
    label: 'Vi un ser vivo',
    labelEn: 'Wildlife encounter',
    icon: 'bird',
    color: '#26A69A',
    description: 'Un ave, peces, plantas floreciendo, un animal',
    descriptionEn: 'A bird, fish, plants blooming, an animal'
  },
  cambio: {
    id: 'cambio',
    label: 'Noté un cambio',
    labelEn: 'Noticed a change',
    icon: 'refresh',
    color: '#FFA726',
    description: 'El agua bajó, hay más basura, creció vegetación',
    descriptionEn: 'Water level changed, more trash, vegetation grew'
  },
  practica_cuidado: {
    id: 'practica_cuidado',
    label: 'Hice algo por el lugar',
    labelEn: 'Did something for the place',
    icon: 'hands',
    color: '#42A5F5',
    description: 'Limpié, regué, saqué basura, planté',
    descriptionEn: 'Cleaned, watered, removed trash, planted'
  },
  amenaza: {
    id: 'amenaza',
    label: 'Vi una amenaza',
    labelEn: 'Saw a threat',
    icon: 'alert',
    color: '#EF5350',
    description: 'Construcción, contaminación, relleno, daño',
    descriptionEn: 'Construction, pollution, filling, damage'
  },
  momento_especial: {
    id: 'momento_especial',
    label: 'Viví un momento especial',
    labelEn: 'Had a special moment',
    icon: 'sparkle',
    color: '#66BB6A',
    description: 'Me sentí en paz, conectado, parte del lugar',
    descriptionEn: 'I felt at peace, connected, part of the place'
  }
}
