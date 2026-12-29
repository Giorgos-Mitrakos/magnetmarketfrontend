// components/organisms/study/StudyIcon.tsx — (2026-12-29) εικονίδια της «Μελέτης»
// Ίδιο σετ με το υπόλοιπο site (react-icons / Material) αντί για emoji.
// Δέχεται κλειδί (π.χ. «wifi») ή — για τύπους που αποθηκεύτηκαν πριν — το παλιό emoji.
import type { IconType } from 'react-icons'
import {
  MdOutlineShield, MdOutlineHome, MdOutlineNotificationsActive, MdOutlineVideocam, MdOutlineDoorbell, MdOutlineLock,
  MdOutlineElderly, MdOutlinePets, MdOutlineLocalFireDepartment, MdOutlineWaterDrop, MdOutlineLightbulb, MdOutlineThermostat,
  MdOutlineBlinds, MdOutlineBolt, MdOutlinePhoneIphone, MdOutlineHelpOutline, MdOutlineSportsEsports, MdOutlineDesktopWindows,
  MdOutlineLaptop, MdOutlineTv, MdOutlineSpeaker, MdOutlinePrint, MdOutlineWifi, MdOutlineCreditCard, MdOutlineCloud,
  MdOutlineBatteryChargingFull, MdOutlineBusiness, MdOutlineMovie, MdOutlinePhotoCamera, MdOutlineMic, MdOutlineKey,
  MdOutlinePower, MdOutlineBarChart, MdOutlineBuild, MdOutlineEco, MdOutlinePhone, MdOutlineBadge, MdOutlineCottage,
  MdOutlineStorage, MdOutlineDesignServices,
} from 'react-icons/md'

const BY_KEY: Record<string, IconType> = {
  home: MdOutlineHome,
  bell: MdOutlineNotificationsActive,
  camera: MdOutlineVideocam,
  doorbell: MdOutlineDoorbell,
  lock: MdOutlineLock,
  elder: MdOutlineElderly,
  pet: MdOutlinePets,
  fire: MdOutlineLocalFireDepartment,
  water: MdOutlineWaterDrop,
  light: MdOutlineLightbulb,
  thermostat: MdOutlineThermostat,
  blinds: MdOutlineBlinds,
  energy: MdOutlineBolt,
  shield: MdOutlineShield,
  phone: MdOutlinePhoneIphone,
  question: MdOutlineHelpOutline,
  game: MdOutlineSportsEsports,
  pc: MdOutlineDesktopWindows,
  laptop: MdOutlineLaptop,
  tv: MdOutlineTv,
  sound: MdOutlineSpeaker,
  printer: MdOutlinePrint,
  wifi: MdOutlineWifi,
  card: MdOutlineCreditCard,
  cloud: MdOutlineCloud,
  battery: MdOutlineBatteryChargingFull,
  building: MdOutlineBusiness,
  video: MdOutlineMovie,
  photo: MdOutlinePhotoCamera,
  mic: MdOutlineMic,
  key: MdOutlineKey,
  plug: MdOutlinePower,
  chart: MdOutlineBarChart,
  tools: MdOutlineBuild,
  leaf: MdOutlineEco,
  telephone: MdOutlinePhone,
  badge: MdOutlineBadge,
  cottage: MdOutlineCottage,
  storage: MdOutlineStorage,
}

/** Τα emoji των αρχικών τύπων (πριν γίνουν κλειδιά) */
const BY_EMOJI: Record<string, string> = {
  '🛡️': 'shield', '🛡': 'shield', '🖥️': 'pc', '🖥': 'pc', '📶': 'wifi', '🏢': 'building', '📺': 'tv', '🖨️': 'printer', '🖨': 'printer',
  '☎️': 'telephone', '☎': 'telephone', '🪪': 'badge', '🏡': 'cottage', '💾': 'storage', '🔋': 'battery', '💻': 'laptop', '🔊': 'sound',
  '🏠': 'home', '🚨': 'bell', '📹': 'camera', '🔔': 'doorbell', '🔐': 'lock', '💡': 'light', '📱': 'phone', '⚡': 'energy',
}

export function studyIcon(key: string | null | undefined): IconType {
  const k = String(key ?? '').trim()
  return BY_KEY[k] ?? BY_KEY[BY_EMOJI[k] ?? ''] ?? MdOutlineDesignServices
}

export default function StudyIcon({ name, className = 'h-6 w-6' }: { name: string | null | undefined; className?: string }) {
  const Icon = studyIcon(name)
  return <Icon className={className} aria-hidden="true" />
}
