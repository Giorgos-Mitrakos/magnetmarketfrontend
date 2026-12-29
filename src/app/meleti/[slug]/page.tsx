// app/meleti/[slug]/page.tsx — (2026-12-29) Μία μελέτη (π.χ. /meleti/asfaleia-smart-home)
// Κείμενα, επιλογές και ερωτήσεις από το admin («Μελέτες → Τύποι μελέτης»).
import { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import Breadcrumb from '@/components/molecules/breadcrumb'
import StudyWizard from '@/components/organisms/study/StudyWizard'
import { getStudyType } from '@/lib/queries/studyQuery'
import { jsonLd } from '@/lib/helpers/jsonLd'
import { MdCheck } from 'react-icons/md'
import StudyIcon from '@/components/organisms/study/StudyIcon'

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
      <section className="mx-4 mb-10">
        <div className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <div>
            <p className="flex items-center gap-2 text-sm font-medium text-slate-500 dark:text-slate-400">
              <StudyIcon name={type.icon} className="h-5 w-5" /> Δωρεάν μελέτη
            </p>
            <h1 className="mt-1 text-2xl font-bold text-gray-900 sm:text-3xl dark:text-white">{type.title}</h1>
            {type.intro && <p className="mt-3 whitespace-pre-line text-slate-700 dark:text-slate-200">{type.intro}</p>}
            {type.bullets.length > 0 && (
              <ul className="mt-4 space-y-1.5 text-sm text-slate-700 dark:text-slate-300">
                {type.bullets.map((b) => (
                  <li key={b} className="flex gap-2">
                    <MdCheck className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
                    {b}
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-6 border-t border-slate-200 pt-4 text-sm text-slate-600 dark:border-slate-600 dark:text-slate-300">
              Χωρίς χρέωση και χωρίς υποχρέωση αγοράς. Ψάχνετε κάτι άλλο;{' '}
              <Link href="/meleti" className="font-medium text-siteColors-purple underline">
                Όλες οι μελέτες
              </Link>
            </p>
          </div>
          <div>
            <StudyWizard type={type} />
          </div>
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
