// app/meleti/[slug]/page.tsx — (2026-12-29) Μία μελέτη (π.χ. /meleti/asfaleia-smart-home)
// Κείμενα, επιλογές και ερωτήσεις από το admin («Μελέτες → Τύποι μελέτης»). Μόνο ενεργοί τύποι —
// οι ανενεργοί φαίνονται στην προεπισκόπηση: ./preview/[token]/page.tsx
import { Metadata } from 'next'
import { notFound } from 'next/navigation'
import StudyTypeView from '@/components/organisms/study/StudyTypeView'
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
      <StudyTypeView type={type} />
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
