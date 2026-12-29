// components/molecules/study/StudyCta.tsx
// (2026-12-29) «Ζητήστε πρόταση» — σε κατηγορίες, προϊόντα, αναζήτηση χωρίς αποτελέσματα και άρθρα.
// Server component: φέρνει μόνο του τους τύπους μελέτης που ταιριάζουν στις κατηγορίες
// (ορίζονται από το admin, «Μελέτες → Τύποι μελέτης»). Λιτή εμφάνιση, χωρίς emoji / χρωματιστά κουτιά.
import Link from 'next/link'
import { MdChevronRight, MdOutlineDesignServices } from 'react-icons/md'
import { IStudyTypeCard } from '@/components/organisms/study/studyShared'
import StudyIcon from '@/components/organisms/study/StudyIcon'
import { getStudyTypesForCategories } from '@/lib/queries/studyQuery'

interface Props {
  /** slugs της διαδρομής κατηγοριών (γενική → ειδική) */
  categorySlugs?: (string | null | undefined)[]
  /** ή συγκεκριμένοι τύποι (π.χ. από το άρθρο) */
  types?: IStudyTypeCard[]
  /** χωρίς ταίριασμα: δείξε link προς όλες τις μελέτες */
  fallbackToHub?: boolean
  compact?: boolean
  className?: string
}

const box = 'flex items-center gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3 dark:border-slate-600 dark:bg-slate-800'
const link = 'inline-flex shrink-0 items-center gap-0.5 text-sm font-semibold text-siteColors-purple hover:underline dark:text-purple-300'

export default async function StudyCta({ categorySlugs, types, fallbackToHub = false, compact = false, className = '' }: Props) {
  const list = types ?? (categorySlugs ? await getStudyTypesForCategories(categorySlugs) : [])

  if (!list.length) {
    if (!fallbackToHub) return null
    return (
      <aside className={`${box} ${className}`}>
        <MdOutlineDesignServices className="h-6 w-6 shrink-0 text-slate-500" aria-hidden="true" />
        <p className="flex-1 text-sm text-slate-700 dark:text-slate-200">
          <span className="font-semibold text-slate-900 dark:text-white">Δεν βρήκατε αυτό που ψάχνετε;</span> Πείτε μας τι χρειάζεστε και σας
          προτείνουμε εμείς.
        </p>
        <Link href="/meleti" className={link}>
          Ζητήστε πρόταση <MdChevronRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </aside>
    )
  }

  return (
    <div className={`grid gap-2 ${list.length > 1 ? 'md:grid-cols-2' : ''} ${className}`}>
      {list.map((t) => (
        <aside key={t.slug} className={box}>
          <StudyIcon name={t.icon} className="h-6 w-6 shrink-0 text-slate-500" />
          <p className="flex-1 text-sm text-slate-700 dark:text-slate-200">
            <span className="font-semibold text-slate-900 dark:text-white">{t.name}:</span>{' '}
            {compact ? 'σας προτείνουμε τι να πάρετε, χωρίς χρέωση.' : t.cta || 'Πείτε μας τι χρειάζεστε και σας στέλνουμε πρόταση με τιμές, χωρίς χρέωση.'}
          </p>
          <Link href={`/meleti/${t.slug}`} className={link}>
            Ζητήστε πρόταση <MdChevronRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </aside>
      ))}
    </div>
  )
}
