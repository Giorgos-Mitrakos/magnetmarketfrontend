// app/blog/category/[slug]/page.tsx — (2026-12-28) άρθρα μιας κατηγορίας του blog
import { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getBlogList } from '@/lib/queries/blogQuery'
import BlogListView from '@/components/molecules/blog/BlogListView'
import { jsonLd } from '@/lib/helpers/jsonLd'
import { getStrapiMedia } from '@/repositories/medias'

const BASE_URL = process.env.NEXT_URL || 'https://magnetmarket.gr'

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ page?: string }> }

const pageOf = (v?: string) => Math.max(1, parseInt(String(v ?? '1'), 10) || 1)

export default async function BlogCategoryPage(props: Props) {
  const { slug } = await props.params
  const page = pageOf((await props.searchParams).page)
  const data = await getBlogList({ page, category: slug })
  if (!data?.category || (page > 1 && page > data.pagination.pageCount)) notFound()
  const base = `/blog/category/${slug}`

  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': `${BASE_URL}${base}#webpage`,
        url: `${BASE_URL}${base}`,
        name: data.category.name,
        description: data.category.description ?? undefined,
        inLanguage: 'el-GR',
        isPartOf: { '@id': `${BASE_URL}/blog#blog` },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Αρχική', item: BASE_URL },
          { '@type': 'ListItem', position: 2, name: 'Blog', item: `${BASE_URL}/blog` },
          { '@type': 'ListItem', position: 3, name: data.category.name, item: `${BASE_URL}${base}` },
        ],
      },
    ],
  }

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(structuredData) }} suppressHydrationWarning />
      <BlogListView data={data} basePath={base} title={data.category.name} intro={data.category.description} />
    </>
  )
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { slug } = await props.params
  const page = pageOf((await props.searchParams).page)
  const data = await getBlogList({ page, category: slug })
  if (!data?.category) return { title: 'Η κατηγορία δεν βρέθηκε | Magnet Market', robots: { index: false, follow: true } }
  const c = data.category
  const base = `${BASE_URL}/blog/category/${slug}`
  const url = page > 1 ? `${base}?page=${page}` : base
  const title = c.seo?.metaTitle?.trim() || `${c.name} — Blog${page > 1 ? ` (σελίδα ${page})` : ''} | Magnet Market`
  const description = (c.seo?.metaDescription?.trim() || c.description || `Άρθρα για ${c.name} από το Magnet Market.`).slice(0, 160)
  const image = c.seo?.metaImage?.url ? getStrapiMedia(c.seo.metaImage.url) : null
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, siteName: 'Magnet Market', type: 'website', locale: 'el_GR', ...(image ? { images: [{ url: image }] } : {}) },
  }
}
