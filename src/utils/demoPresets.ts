import type { LocalExperienceRecord } from '../services/offline/db'
import type { ExperienceCategory } from '../types/category'
import type { ExperienceEmotion } from '../types/emotion'
import type { TemporalityType } from '../types/temporality'

export type DemoPresetKey = 'concepcion' | 'iquique' | 'vancouver'

interface DemoExperienceInput {
  localId: string
  category: ExperienceCategory
  description: string
  latitude: number
  longitude: number
  locationName?: string
  emotion?: ExperienceEmotion
  temporalityType?: TemporalityType
  temporalityEpoch?: string
  comparisonText?: string
  createdAt: string
  userId?: string
}

const now = new Date()
const daysAgo = (days: number) => new Date(now.getTime() - days * 24 * 60 * 60 * 1000).toISOString()

function buildRecord(input: DemoExperienceInput): LocalExperienceRecord {
  return {
    localId: input.localId,
    userId: input.userId ?? 'demo-user',
    description: input.description,
    category: input.category,
    emotion: input.emotion ?? 'conectado',
    temporalityType: input.temporalityType ?? 'presente',
    temporalityEpoch: input.temporalityEpoch,
    comparisonText: input.comparisonText,
    latitude: input.latitude,
    longitude: input.longitude,
    locationName: input.locationName,
    isPublic: true,
    syncStatus: 'local-only',
    createdAt: input.createdAt,
    updatedAt: input.createdAt
  }
}

const concepcionInputs: DemoExperienceInput[] = [
  {
    localId: 'cc-01',
    category: 'encuentro_ser_vivo',
    description: 'Esta mañana vi una bandada de taguas cruzando el humedal. Se movían juntas. [demo: entrevista cc-01]',
    emotion: 'conectado',
    temporalityType: 'presente',
    locationName: 'Humedal Rocuant-Andalien',
    latitude: -36.8127,
    longitude: -73.0712,
    createdAt: daysAgo(7)
  },
  {
    localId: 'cc-02',
    category: 'amenaza',
    description: 'Camión botando escombros en el borde del humedal. Ya van tres veces esta semana. [demo: entrevista cc-02]',
    emotion: 'preocupado',
    temporalityType: 'presente',
    locationName: 'Humedal Rocuant sector norte',
    latitude: -36.8089,
    longitude: -73.0734,
    createdAt: daysAgo(12)
  },
  {
    localId: 'cc-03',
    category: 'practica_cuidado',
    description: 'Salimos con vecinos a limpiar la orilla. Sacamos varias bolsas. [demo: entrevista cc-03]',
    emotion: 'esperanzado',
    temporalityType: 'pasado_reciente',
    locationName: 'Laguna Lo Méndez',
    latitude: -36.8298,
    longitude: -73.0445,
    createdAt: daysAgo(18)
  },
  {
    localId: 'cc-04',
    category: 'momento_especial',
    description: 'Me senté a mirar el agua. No había nadie, solo viento y juncos. [demo: entrevista cc-04]',
    emotion: 'conectado',
    temporalityType: 'presente',
    locationName: 'Humedal Paicavi',
    latitude: -36.8234,
    longitude: -73.0567,
    createdAt: daysAgo(4)
  },
  {
    localId: 'cc-05',
    category: 'cambio',
    description: 'El nivel del agua está más bajo que el año pasado. [demo: entrevista cc-05]',
    emotion: 'preocupado',
    temporalityType: 'comparacion',
    comparisonText: 'Antes el agua llegaba hasta los arboles del borde. Ahora hay barro expuesto.',
    locationName: 'Humedal Los Batros',
    latitude: -36.8456,
    longitude: -73.1123,
    createdAt: daysAgo(30)
  },
  {
    localId: 'cc-06',
    category: 'encuentro_ser_vivo',
    description: 'Mis hijos vieron su primera garza aquí. Ahora quieren volver. [demo: entrevista cc-06]',
    emotion: 'agradecido',
    temporalityType: 'pasado_reciente',
    locationName: 'Desembocadura río Andalien',
    latitude: -36.8034,
    longitude: -73.0823,
    createdAt: daysAgo(22)
  },
  {
    localId: 'cc-07',
    category: 'amenaza',
    description: 'Pusieron un cerco y dicen que van a construir. Era el único acceso. [demo: entrevista cc-07]',
    emotion: 'triste',
    temporalityType: 'presente',
    locationName: 'Sector Michaihue',
    latitude: -36.8312,
    longitude: -73.0678,
    createdAt: daysAgo(15)
  },
  {
    localId: 'cc-08',
    category: 'momento_especial',
    description: 'aquí jugaba cuando niña. Hacíamos balsas con juncos. [demo: entrevista cc-08]',
    emotion: 'agradecido',
    temporalityType: 'pasado_lejano',
    temporalityEpoch: '1980s',
    locationName: 'Humedal Rocuant-Andalien',
    latitude: -36.8145,
    longitude: -73.0698,
    createdAt: daysAgo(120)
  },
  {
    localId: 'cc-09',
    category: 'practica_cuidado',
    description: 'Llevamos años cuidando este espacio. Ahora más gente se suma. [demo: entrevista cc-09]',
    emotion: 'esperanzado',
    temporalityType: 'comparacion',
    comparisonText: 'Antes tiraban basura. Ahora nos preguntan como ayudar.',
    locationName: 'Humedal Rocuant-Andalien',
    latitude: -36.8156,
    longitude: -73.0723,
    createdAt: daysAgo(60)
  },
  {
    localId: 'cc-10',
    category: 'cambio',
    description: 'Volvieron los cisnes de cuello negro. No los veía hace años. [demo: entrevista cc-10]',
    emotion: 'esperanzado',
    temporalityType: 'presente',
    locationName: 'Laguna Precio de Chile',
    latitude: -36.8267,
    longitude: -73.0534,
    createdAt: daysAgo(9)
  }
]

const iquiqueInputs: DemoExperienceInput[] = [
  {
    localId: 'iq-01',
    category: 'encuentro_ser_vivo',
    description: 'En la costanera vi pelicaños planeando muy bajo. [demo: entrevista iq-01]',
    emotion: 'conectado',
    temporalityType: 'presente',
    locationName: 'Costanera de Iquique',
    latitude: -20.2206,
    longitude: -70.1518,
    createdAt: daysAgo(6)
  },
  {
    localId: 'iq-02',
    category: 'cambio',
    description: 'La marea subió y cubrío la escalinata donde siempre nos sentamos. [demo: entrevista iq-02]',
    emotion: 'preocupado',
    temporalityType: 'comparacion',
    comparisonText: 'Antes la marea no llegaba hasta aquí.',
    locationName: 'Playa Cavancha',
    latitude: -20.2204,
    longitude: -70.1453,
    createdAt: daysAgo(28)
  },
  {
    localId: 'iq-03',
    category: 'practica_cuidado',
    description: 'Hicimos limpieza comunitaria en la playa. [demo: entrevista iq-03]',
    emotion: 'esperanzado',
    temporalityType: 'pasado_reciente',
    locationName: 'Playa Brava',
    latitude: -20.2324,
    longitude: -70.1329,
    createdAt: daysAgo(19)
  },
  {
    localId: 'iq-04',
    category: 'amenaza',
    description: 'Olor fuerte a combustible cerca del muelle. [demo: entrevista iq-04]',
    emotion: 'preocupado',
    temporalityType: 'presente',
    locationName: 'Muelle Prat',
    latitude: -20.2134,
    longitude: -70.1496,
    createdAt: daysAgo(10)
  },
  {
    localId: 'iq-05',
    category: 'momento_especial',
    description: 'Atardecer naranja con la ciudad en silencio. [demo: entrevista iq-05]',
    emotion: 'agradecido',
    temporalityType: 'presente',
    locationName: 'Mirador de Iquique',
    latitude: -20.2249,
    longitude: -70.1402,
    createdAt: daysAgo(3)
  },
  {
    localId: 'iq-06',
    category: 'encuentro_ser_vivo',
    description: 'Vi pequeños peces cerca de las rocas después de la lluvia. [demo: entrevista iq-06]',
    emotion: 'conectado',
    temporalityType: 'pasado_reciente',
    locationName: 'Punta Gruesa',
    latitude: -20.2128,
    longitude: -70.1468,
    createdAt: daysAgo(24)
  },
  {
    localId: 'iq-07',
    category: 'amenaza',
    description: 'Basura acumulada en una quebrada que baja a la costa. [demo: entrevista iq-07]',
    emotion: 'triste',
    temporalityType: 'presente',
    locationName: 'Quebrada cercana a Zofri',
    latitude: -20.2355,
    longitude: -70.1322,
    createdAt: daysAgo(14)
  },
  {
    localId: 'iq-08',
    category: 'practica_cuidado',
    description: 'Una agrupación hizo taller de cuidado del borde costero. [demo: entrevista iq-08]',
    emotion: 'esperanzado',
    temporalityType: 'pasado_reciente',
    locationName: 'Centro Cultural',
    latitude: -20.2201,
    longitude: -70.1441,
    createdAt: daysAgo(36)
  },
  {
    localId: 'iq-09',
    category: 'cambio',
    description: 'El aire se sentía más cargado esta semana. [demo: entrevista iq-09]',
    emotion: 'preocupado',
    temporalityType: 'presente',
    locationName: 'Alto Hospicio',
    latitude: -20.2636,
    longitude: -70.1037,
    createdAt: daysAgo(11)
  },
  {
    localId: 'iq-10',
    category: 'momento_especial',
    description: 'Recuerdo de infancia: salir a caminar con mi abuelo al amanecer. [demo: entrevista iq-10]',
    emotion: 'agradecido',
    temporalityType: 'pasado_lejano',
    temporalityEpoch: '1990s',
    locationName: 'Playa Huayquique',
    latitude: -20.2563,
    longitude: -70.1326,
    createdAt: daysAgo(260)
  }
]

const vancouverInputs: DemoExperienceInput[] = [
  {
    localId: 'va-01',
    category: 'encuentro_ser_vivo',
    description: 'Seagulls and herons around the lagoon. [demo: public-placeholder]',
    emotion: 'conectado',
    temporalityType: 'presente',
    locationName: 'Stanley Park',
    latitude: 49.3043,
    longitude: -123.1443,
    createdAt: daysAgo(5)
  },
  {
    localId: 'va-02',
    category: 'cambio',
    description: 'Higher tide reached the seawall steps this week. [demo: public-placeholder]',
    emotion: 'preocupado',
    temporalityType: 'comparacion',
    comparisonText: 'It used to stay below the lower steps.',
    locationName: 'Coal Harbour',
    latitude: 49.2929,
    longitude: -123.1223,
    createdAt: daysAgo(20)
  },
  {
    localId: 'va-03',
    category: 'practica_cuidado',
    description: 'Volunteer cleanup along the shoreline. [demo: public-placeholder]',
    emotion: 'esperanzado',
    temporalityType: 'pasado_reciente',
    locationName: 'Kitsilaño Beach',
    latitude: 49.2732,
    longitude: -123.1555,
    createdAt: daysAgo(32)
  },
  {
    localId: 'va-04',
    category: 'amenaza',
    description: 'Smoky air drifting in from nearby fires. [demo: public-placeholder]',
    emotion: 'preocupado',
    temporalityType: 'presente',
    locationName: 'Downtown Vancouver',
    latitude: 49.2827,
    longitude: -123.1207,
    createdAt: daysAgo(9)
  },
  {
    localId: 'va-05',
    category: 'momento_especial',
    description: 'Quiet sunset walk with the city lights reflecting on the water. [demo: public-placeholder]',
    emotion: 'agradecido',
    temporalityType: 'presente',
    locationName: 'False Creek',
    latitude: 49.2722,
    longitude: -123.1076,
    createdAt: daysAgo(3)
  },
  {
    localId: 'va-06',
    category: 'encuentro_ser_vivo',
    description: 'Spotted a seal near the bridge. [demo: public-placeholder]',
    emotion: 'conectado',
    temporalityType: 'pasado_reciente',
    locationName: 'Second Beach',
    latitude: 49.2923,
    longitude: -123.1492,
    createdAt: daysAgo(16)
  },
  {
    localId: 'va-07',
    category: 'cambio',
    description: 'Construction near the creek changed the flow. [demo: public-placeholder]',
    emotion: 'preocupado',
    temporalityType: 'presente',
    locationName: 'False Creek Flats',
    latitude: 49.2778,
    longitude: -123.0957,
    createdAt: daysAgo(14)
  },
  {
    localId: 'va-08',
    category: 'practica_cuidado',
    description: 'Community planting along the path. [demo: public-placeholder]',
    emotion: 'esperanzado',
    temporalityType: 'pasado_reciente',
    locationName: 'Jericho Beach',
    latitude: 49.2714,
    longitude: -123.2052,
    createdAt: daysAgo(40)
  },
  {
    localId: 'va-09',
    category: 'amenaza',
    description: 'Oil sheen spotted near the marina. [demo: public-placeholder]',
    emotion: 'preocupado',
    temporalityType: 'presente',
    locationName: 'Granville Island',
    latitude: 49.2719,
    longitude: -123.1340,
    createdAt: daysAgo(13)
  },
  {
    localId: 'va-10',
    category: 'momento_especial',
    description: 'First snow on the seawall felt magical. [demo: public-placeholder]',
    emotion: 'agradecido',
    temporalityType: 'pasado_lejano',
    temporalityEpoch: '2010s',
    locationName: 'Seawall',
    latitude: 49.2896,
    longitude: -123.1324,
    createdAt: daysAgo(420)
  }
]

export const DEMO_PRESETS: Record<DemoPresetKey, LocalExperienceRecord[]> = {
  concepcion: concepcionInputs.map(buildRecord),
  iquique: iquiqueInputs.map(buildRecord),
  vancouver: vancouverInputs.map(buildRecord)
}


