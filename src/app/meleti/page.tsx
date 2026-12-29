// app/meleti/page.tsx — (2026-12-28) «Μελέτη»
// (2026-12-29) Σελίδα με ΟΛΕΣ τις μελέτες — λιτή λίστα (όχι κάρτες με emoji) (τύποι από το admin: «Μελέτες → Τύποι μελέτης»).
// Κάθε τύπος έχει τη δική του σελίδα /meleti/{slug} με τον οδηγό.
import { Metadata } from 'next'
import Link from 'next/link'
import Breadcrumb from '@/components/molecules/breadcrumb'
import { getStudyTypes } from '@/lib/queries/studyQuery'
import { jsonLd } from '@/lib/helpers/jsonLd'
import { MdChevronRight } from 'react-icons/md'
import StudyIcon from '@/components/organisms/study/StudyIcon'

const BASE_URL = process.env.NEXT_URL || 'https://magnetmarket.gr'
const TITLE = 'Δωρεάν μελέτη και πρόταση εξοπλισμού | Magnet Market'
const DESCRIPTION =
  'Ασφάλεια και smart home, Wi-Fi, υπολογιστές, εξοπλισμός γραφείου, ήχος και εικόνα. Πείτε μας τι χρειάζεστε και σας στέλνουμε πρόταση με τιμές, χωρίς χρέωση.'

export const revalidate = 300

export default async function StudyHubPage() {
  const types = await getStudyTypes()
  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'ItemList',
        name: 'Δωρεάν μελέτες',
        itemListElement: types.map((t, i) => ({ '@type': 'ListItem', position: i + 1, name: t.name, url: `${BASE_URL}/meleti/${t.slug}` })),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Αρχική', item: BASE_URL },
          { '@type': 'ListItem', position: 2, name: 'Δωρεάν μελέτη', item: `${BASE_URL}/meleti` },
        ],
      },
    ],
  }
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(structuredData) }} suppressHydrationWarning />
      <div className="mx-4">
        <Breadcrumb breadcrumbs={[{ title: 'Home', slug: '/' }, { title: 'Δωρεάν μελέτη', slug: '/meleti' }]} />
      </div>
      <section className="mx-4 mb-10">
        <div className="mx-auto max-w-5xl">
          <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl dark:text-white">Ζητήστε μας πρόταση</h1>
          <p className="mt-2 max-w-3xl text-slate-700 dark:text-slate-200">
            Πείτε μας τι θέλετε να κάνετε και σας προτείνουμε τι να πάρετε, με τιμές. Την πρόταση την ετοιμάζουμε εμείς, χωρίς χρέωση και χωρίς
            υποχρέωση αγοράς.
          </p>

          <ul className="mt-6 grid gap-x-8 border-t border-slate-200 sm:grid-cols-2 dark:border-slate-600">
            {types.map((t) => (
              <li key={t.slug} className="border-b border-slate-200 dark:border-slate-600">
                <Link href={`/meleti/${t.slug}`} className="group flex items-center gap-4 py-4">
                  <StudyIcon name={t.icon} className="h-7 w-7 shrink-0 text-slate-500 group-hover:text-siteColors-purple dark:text-slate-400" />
                  <span className="flex-1">
                    <span className="block font-semibold text-slate-900 group-hover:text-siteColors-purple dark:text-white">{t.name}</span>
                    {(t.cta || t.intro) && <span className="mt-0.5 line-clamp-2 block text-sm text-slate-600 dark:text-slate-300">{t.cta || t.intro}</span>}
                  </span>
                  <MdChevronRight className="h-5 w-5 shrink-0 text-slate-400 group-hover:text-siteColors-purple" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
          {types.length === 0 && <p className="mt-6 text-slate-600 dark:text-slate-300">Αυτή τη στιγμή δεν υπάρχουν διαθέσιμες μελέτες. Καλέστε μας και τα λέμε στο τηλέφωνο.</p>}

          <h2 className="mt-10 text-lg font-bold text-gray-900 dark:text-white">Πώς γίνεται</h2>
          <ol className="mt-3 grid gap-4 text-sm text-slate-700 sm:grid-cols-3 dark:text-slate-200">
            <li>
              <span className="block font-semibold text-slate-900 dark:text-white">1. Μας λέτε τι χρειάζεστε</span>
              Συμπληρώνετε μια σύντομη φόρμα ή ζητάτε να σας πάρουμε τηλέφωνο.
            </li>
            <li>
              <span className="block font-semibold text-slate-900 dark:text-white">2. Σας στέλνουμε πρόταση</span>
              Με τα προϊόντα και την τιμή, σε προσωπική σελίδα που ανοίγετε όποτε θέλετε.
            </li>
            <li>
              <span className="block font-semibold text-slate-900 dark:text-white">3. Αποφασίζετε εσείς</span>
              Αν σας κάνει, την αποδέχεστε και τα ετοιμάζουμε. Αν όχι, δεν χρωστάτε τίποτα.
            </li>
          </ol>
        </div>
      </section>
    </>
  )
}

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: `${BASE_URL}/meleti` },
  openGraph: { title: TITLE, description: DESCRIPTION, url: `${BASE_URL}/meleti`, siteName: 'Magnet Market', type: 'website', locale: 'el_GR' },
}
