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
  colloquialLabel: string
  colloquialLabelEn: string
  icon: string
  color: string
  description: string
  descriptionEn: string
  explanationButton: string
  explanationButtonEn: string
  explanation: string
  explanationEn: string
}

export const CATEGORIES: Record<ExperienceCategory, CategoryConfig> = {
  encuentro_ser_vivo: {
    id: 'encuentro_ser_vivo',
    label: 'Vi un ser vivo',
    labelEn: 'Wildlife encounter',
    colloquialLabel: 'Vi un ser vivo',
    colloquialLabelEn: 'I saw a living being',
    icon: 'bird',
    color: '#26A69A',
    description: 'Un ave, peces, plantas floreciendo, un animal',
    descriptionEn: 'A bird, fish, plants blooming, an animal',
    explanationButton: '¿Qué entra aquí?',
    explanationButtonEn: 'What fits here?',
    explanation: 'Usa esta categoría cuando viste animales, aves, insectos, peces o plantas que te hicieron notar la vida del lugar.',
    explanationEn: 'Use this category when you noticed animals, birds, insects, fish or plants that made the life of this place visible.'
  },
  cambio: {
    id: 'cambio',
    label: 'Noté un cambio',
    labelEn: 'Noticed a change',
    colloquialLabel: 'Noté un cambio',
    colloquialLabelEn: 'I noticed a change',
    icon: 'refresh',
    color: '#FFA726',
    description: 'El agua bajó, hay más basura, creció vegetación',
    descriptionEn: 'Water level changed, more trash, vegetation grew',
    explanationButton: '¿Qué entra aquí?',
    explanationButtonEn: 'What fits here?',
    explanation: 'Sirve para registrar que el lugar está distinto a como lo recuerdas: más seco, más lleno, más limpio o más dañado.',
    explanationEn: 'Use it when the place feels different from before: drier, fuller, cleaner, or more damaged.'
  },
  practica_cuidado: {
    id: 'practica_cuidado',
    label: 'Hice algo por el lugar',
    labelEn: 'Did something for the place',
    colloquialLabel: 'Alguien cuida este lugar',
    colloquialLabelEn: 'Someone cares for this place',
    icon: 'hands',
    color: '#42A5F5',
    description: 'Limpié, regué, saqué basura, planté',
    descriptionEn: 'Cleaned, watered, removed trash, planted',
    explanationButton: '¿Qué entra aquí?',
    explanationButtonEn: 'What fits here?',
    explanation: 'Marca acciones de cuidado: limpiar, proteger, enseñar, regar o cualquier gesto que sostenga este territorio.',
    explanationEn: 'Choose this for care actions: cleaning, protecting, teaching, watering, or any gesture that sustains this territory.'
  },
  amenaza: {
    id: 'amenaza',
    label: 'Vi una amenaza',
    labelEn: 'Saw a threat',
    colloquialLabel: 'Vi algo que lo daña',
    colloquialLabelEn: 'I saw something harming it',
    icon: 'alert',
    color: '#EF5350',
    description: 'Construcción, contaminación, relleno, daño',
    descriptionEn: 'Construction, pollution, filling, damage',
    explanationButton: '¿Qué entra aquí?',
    explanationButtonEn: 'What fits here?',
    explanation: 'Úsala cuando viste algo que deteriora el lugar o pone en riesgo a quienes lo habitan: contaminación, relleno, extracción o destrucción.',
    explanationEn: 'Use it when something is damaging the place or putting its inhabitants at risk: pollution, filling, extraction, or destruction.'
  },
  momento_especial: {
    id: 'momento_especial',
    label: 'Viví un momento especial',
    labelEn: 'Had a special moment',
    colloquialLabel: 'Viví algo especial aquí',
    colloquialLabelEn: 'I experienced something special here',
    icon: 'sparkle',
    color: '#66BB6A',
    description: 'Me sentí en paz, conectado, parte del lugar',
    descriptionEn: 'I felt at peace, connected, part of the place',
    explanationButton: '¿Qué entra aquí?',
    explanationButtonEn: 'What fits here?',
    explanation: 'Para registrar momentos de vínculo, belleza, calma o pertenencia que ayudan a entender por qué este lugar importa.',
    explanationEn: 'For moments of connection, beauty, calm, or belonging that help explain why this place matters.'
  }
}
