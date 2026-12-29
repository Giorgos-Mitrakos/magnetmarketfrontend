// app/meleti/page.tsx — (2026-12-28) «Μελέτη»
// (2026-12-29) Σελίδα με ΟΛΕΣ τις μελέτες (τύποι από το admin: «Μελέτες → Τύποι μελέτης»).
// Κάθε τύπος έχει τη δική του σελίδα /meleti/{slug} με τον οδηγό.
import { Metadata } from 'next'
import Link from 'next/link'
import Breadcrumb from '@/components/molecules/breadcrumb'
import { getStudyTypes } from '@/lib/queries/studyQuery'
import { jsonLd } from '@/lib/helpers/jsonLd'

const BASE_URL = process.env.NEXT_URL || 'https://magnetmarket.gr'
const TITLE = 'Δωρεάν μελέτη & προσωπική πρόταση για ό,τι χρειάζεστε | Magnet Market'
const DESCRIPTION =
  'Ασφάλεια & smart home, Wi-Fi, υπολογιστές, γραφεία, ήχος & εικόνα και άλλα: πείτε μας τι θέλετε να πετύχετε και σας ετοιμάζουμε δωρεάν προσωπική πρόταση, με τα υλικά έτοιμα.'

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
      <section className="mx-4 mb-10 rounded-xl bg-slate-50 px-4 py-8 sm:px-8 sm:py-12 dark:bg-slate-700">
        <div className="mx-auto max-w-5xl">
          <h1 className="text-2xl font-bold text-gray-900 sm:text-4xl dark:text-white">Δωρεάν μελέτη & προσωπική πρόταση</h1>
          <p className="mt-3 max-w-3xl text-lg text-slate-700 dark:text-slate-200">
            Δεν χρειάζεται να ξέρετε τεχνικά. Διαλέξτε τι σας ενδιαφέρει, πείτε μας τι θέλετε να πετύχετε και σας στέλνουμε πρόταση φτιαγμένη για εσάς —
            με τα υλικά ρυθμισμένα πριν σας τα στείλουμε.
          </p>
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {types.map((t) => (
              <li key={t.slug}>
                <Link
                  href={`/meleti/${t.slug}`}
                  className="flex h-full flex-col rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200 transition hover:ring-2 hover:ring-siteColors-purple dark:bg-slate-800 dark:ring-slate-600"
                >
                  <span className="text-3xl" aria-hidden>
                    {t.icon}
                  </span>
                  <span className="mt-2 text-lg font-bold text-slate-900 dark:text-white">{t.name}</span>
                  {(t.cta || t.intro) && <span className="mt-1 line-clamp-3 text-sm text-slate-600 dark:text-slate-300">{t.cta || t.intro}</span>}
                  <span className="mt-auto pt-3 text-sm font-semibold text-siteColors-purple">Ζητήστε πρόταση →</span>
                </Link>
              </li>
            ))}
          </ul>
          {types.length === 0 && <p className="mt-8 text-slate-600 dark:text-slate-300">Οι μελέτες θα είναι διαθέσιμες σύντομα. Μέχρι τότε, καλέστε μας!</p>}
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
