// components/molecules/study/StudyCta.tsx
// (2026-12-29) Banner «Ζητήστε δωρεάν μελέτη / προσωπική πρόταση» — σε κατηγορίες, προϊόντα,
// αναζήτηση χωρίς αποτελέσματα και άρθρα. Server component: φέρνει μόνο του τους τύπους
// που ταιριάζουν στις κατηγορίες (ορίζονται από το admin, «Μελέτες → Τύποι μελέτης»).
import Link from 'next/link'
import { IStudyTypeCard } from '@/components/organisms/study/studyShared'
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

export default async function StudyCta({ categorySlugs, types, fallbackToHub = false, compact = false, className = '' }: Props) {
  const list = types ?? (categorySlugs ? await getStudyTypesForCategories(categorySlugs) : [])

  if (!list.length) {
    if (!fallbackToHub) return null
    return (
      <aside className={`rounded-xl bg-siteColors-purple/5 p-4 ring-1 ring-siteColors-purple/20 sm:p-5 ${className}`}>
        <p className="font-semibold text-slate-900 dark:text-white">💡 Δεν ξέρετε τι ακριβώς χρειάζεστε;</p>
        <p className="mt-1 text-sm text-slate-700 dark:text-slate-200">
          Πείτε μας τι θέλετε να πετύχετε και σας ετοιμάζουμε δωρεάν προσωπική πρόταση — χωρίς τεχνικούς όρους.
        </p>
        <Link href="/meleti" className="mt-3 inline-block rounded-lg bg-siteColors-purple px-4 py-2 text-sm font-semibold text-white hover:opacity-90">
          Δείτε τις δωρεάν μελέτες →
        </Link>
      </aside>
    )
  }

  return (
    <div className={`grid gap-3 ${list.length > 1 ? 'md:grid-cols-2' : ''} ${className}`}>
      {list.map((t) => (
        <aside key={t.slug} className="flex flex-col gap-3 rounded-xl bg-siteColors-purple/5 p-4 ring-1 ring-siteColors-purple/20 sm:flex-row sm:items-center sm:p-5">
          <span className="text-3xl" aria-hidden>
            {t.icon}
          </span>
          <div className="flex-1">
            <p className="font-semibold text-slate-900 dark:text-white">{t.name}: δωρεάν προσωπική πρόταση</p>
            {!compact && <p className="mt-1 text-sm text-slate-700 dark:text-slate-200">{t.cta || t.intro}</p>}
          </div>
          <Link
            href={`/meleti/${t.slug}`}
            className="shrink-0 rounded-lg bg-siteColors-purple px-4 py-2 text-center text-sm font-semibold text-white hover:opacity-90"
          >
            Ζητήστε πρόταση →
          </Link>
        </aside>
      ))}
    </div>
  )
}
