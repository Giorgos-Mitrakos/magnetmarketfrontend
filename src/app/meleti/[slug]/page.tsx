// app/meleti/[slug]/page.tsx — (2026-12-29) Μία μελέτη (π.χ. /meleti/asfaleia-smart-home)
// Κείμενα, επιλογές και ερωτήσεις από το admin («Μελέτες → Τύποι μελέτης»).
import { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import Breadcrumb from '@/components/molecules/breadcrumb'
import StudyWizard from '@/components/organisms/study/StudyWizard'
import { getStudyType } from '@/lib/queries/studyQuery'
import { jsonLd } from '@/lib/helpers/jsonLd'

const BASE_URL = process.env.NEXT_URL || 'https://magnetmarket.gr'

export const revalidate = 300

type Props = { params: Promise<{ slug: string }> }

export default async function StudyTypePage({ params }: Props) {
  const { slug } = await params
  const type = await getStudyType(slug)
  if (!type) notFound()
  const url = `${BASE_URL}/meleti/${type.slug}`
  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Service',
        name: type.title,
        description: type.metaDescription || type.intro || undefined,
        provider: { '@id': `${BASE_URL}/#organization` },
        areaServed: { '@type': 'Country', name: 'Ελλάδα' },
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR', description: 'Δωρεάν μελέτη και πρόταση' },
        url,
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Αρχική', item: BASE_URL },
          { '@type': 'ListItem', position: 2, name: 'Δωρεάν μελέτη', item: `${BASE_URL}/meleti` },
          { '@type': 'ListItem', position: 3, name: type.name, item: url },
        ],
      },
    ],
  }
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(structuredData) }} suppressHydrationWarning />
      <div className="mx-4">
        <Breadcrumb
          breadcrumbs={[
            { title: 'Home', slug: '/' },
            { title: 'Δωρεάν μελέτη', slug: '/meleti' },
            { title: type.name, slug: `/meleti/${type.slug}` },
          ]}
        />
      </div>
      <section className="mx-4 mb-10 rounded-xl bg-slate-50 px-4 py-8 sm:px-8 sm:py-12 dark:bg-slate-700">
        <div className="mx-auto max-w-3xl">
          <p className="text-4xl" aria-hidden>
            {type.icon}
          </p>
          <h1 className="mt-2 text-2xl font-bold text-gray-900 sm:text-4xl dark:text-white">{type.title}</h1>
          {type.intro && <p className="mt-3 whitespace-pre-line text-lg text-slate-700 dark:text-slate-200">{type.intro}</p>}
          {type.bullets.length > 0 && (
            <ul className="mt-4 grid gap-2 text-sm text-slate-700 sm:grid-cols-3 dark:text-slate-300">
              {type.bullets.map((b) => (
                <li key={b}>✔ {b}</li>
              ))}
            </ul>
          )}
          <div className="mt-8">
            <StudyWizard type={type} />
          </div>
          <p className="mt-6 text-sm text-slate-600 dark:text-slate-300">
            Ψάχνετε κάτι άλλο;{' '}
            <Link href="/meleti" className="font-semibold text-siteColors-purple hover:underline">
              Δείτε όλες τις δωρεάν μελέτες
            </Link>
          </p>
        </div>
      </section>
    </>
  )
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const type = await getStudyType(slug)
  if (!type) return { title: 'Η σελίδα δεν βρέθηκε', robots: { index: false } }
  const title = type.metaTitle || `${type.title} | Magnet Market`
  const description = type.metaDescription || type.intro?.slice(0, 160) || undefined
  const url = `${BASE_URL}/meleti/${type.slug}`
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, siteName: 'Magnet Market', type: 'website', locale: 'el_GR' },
  }
}
