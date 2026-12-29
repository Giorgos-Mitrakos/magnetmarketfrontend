// components/organisms/study/studyShared.ts — (2026-12-28) κοινά της «Μελέτης» (2026-12-29: τύποι μελέτης)
export interface IStudyOption {
  id: string
  label: string
  description: string | null
  icon: string
}

export interface IStudyField {
  key: string
  label: string
  type: 'text' | 'textarea' | 'number' | 'select' | 'checkbox'
  options?: string[]
  help?: string | null
  required?: boolean
}

/** Τύπος μελέτης όπως φαίνεται σε λίστες / banner */
export interface IStudyTypeCard {
  slug: string
  name: string
  icon: string
  title: string
  intro: string | null
  bullets: string[]
  cta: string | null
}

/** Τύπος μελέτης με όλα όσα χρειάζεται ο οδηγός (σελίδα /meleti/{slug}) */
export interface IStudyType extends IStudyTypeCard {
  step1Title: string
  descriptionHint: string | null
  showSpace: boolean
  filesEnabled: boolean
  filesHint: string | null
  fields: IStudyField[]
  options: IStudyOption[]
  metaTitle: string | null
  metaDescription: string | null
}

export const STUDY_ICONS: Record<string, string> = {
  home: '🏠',
  bell: '🚨',
  camera: '📹',
  doorbell: '🔔',
  lock: '🔐',
  elder: '👵',
  pet: '🐾',
  fire: '🔥',
  water: '💧',
  light: '💡',
  thermostat: '🌡️',
  blinds: '🪟',
  energy: '⚡',
  shield: '🛡️',
  phone: '📱',
  question: '❓',
  game: '🎮',
  pc: '🖥️',
  laptop: '💻',
  tv: '📺',
  sound: '🔊',
  printer: '🖨️',
  wifi: '📶',
  card: '💳',
  cloud: '☁️',
  battery: '🔋',
  building: '🏢',
  video: '🎬',
  photo: '📷',
  mic: '🎙️',
  key: '🔑',
  plug: '🔌',
  chart: '📊',
  tools: '🛠️',
  leaf: '🌿',
}

export const SPACE_TYPES: [string, string][] = [
  ['apartment', 'Διαμέρισμα'],
  ['house', 'Μονοκατοικία / μεζονέτα'],
  ['shop', 'Κατάστημα / γραφείο'],
  ['warehouse', 'Αποθήκη / επαγγελματικός χώρος'],
  ['vacation', 'Εξοχικό'],
  ['other', 'Άλλο'],
]

export const BUDGETS: [string, string][] = [
  ['unknown', 'Δεν ξέρω ακόμα'],
  ['lt500', 'Έως 500 €'],
  ['500_1000', '500 – 1.000 €'],
  ['1000_2500', '1.000 – 2.500 €'],
  ['2500_5000', '2.500 – 5.000 €'],
  ['gt5000', 'Πάνω από 5.000 €'],
]
