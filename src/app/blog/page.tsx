// app/blog/page.tsx — (2026-12-28) λίστα άρθρων του blog
import { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getBlogList } from '@/lib/queries/blogQuery'
import BlogListView from '@/components/molecules/blog/BlogListView'
import { jsonLd } from '@/lib/helpers/jsonLd'

const BASE_URL = process.env.NEXT_URL || 'https://magnetmarket.gr'
const TITLE = 'Blog — οδηγοί, συμβουλές και συγκρίσεις | Magnet Market'
const DESCRIPTION = 'Οδηγοί αγοράς, συμβουλές εγκατάστασης και συγκρίσεις για κάμερες, συναγερμούς, smart home και τεχνολογία από την ομάδα του Magnet Market.'

type Props = { searchParams: Promise<{ page?: string }> }

const pageOf = (v?: string) => Math.max(1, parseInt(String(v ?? '1'), 10) || 1)

export default async function BlogPage(props: Props) {
  const page = pageOf((await props.searchParams).page)
  const data = await getBlogList({ page })
  if (!data || (page > 1 && page > data.pagination.pageCount)) notFound()

  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Blog',
        '@id': `${BASE_URL}/blog#blog`,
        url: `${BASE_URL}/blog`,
        name: 'Magnet Market Blog',
        description: DESCRIPTION,
        inLanguage: 'el-GR',
        publisher: { '@id': `${BASE_URL}/#organization` },
        blogPost: data.articles.map((a) => ({ '@type': 'BlogPosting', headline: a.title, url: `${BASE_URL}/blog/${a.slug}`, datePublished: a.date ?? undefined })),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Αρχική', item: BASE_URL },
          { '@type': 'ListItem', position: 2, name: 'Blog', item: `${BASE_URL}/blog` },
        ],
      },
    ],
  }

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(structuredData) }} suppressHydrationWarning />
      <BlogListView data={data} basePath="/blog" title="Blog" intro="Οδηγοί αγοράς, συμβουλές εγκατάστασης και συγκρίσεις για να διαλέξεις σωστά." />
    </>
  )
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const page = pageOf((await props.searchParams).page)
  const url = page > 1 ? `${BASE_URL}/blog?page=${page}` : `${BASE_URL}/blog`
  const title = page > 1 ? `${TITLE} — σελίδα ${page}` : TITLE
  return {
    title,
    description: DESCRIPTION,
    alternates: { canonical: url, types: { 'application/rss+xml': `${BASE_URL}/blog/rss.xml` } },
    openGraph: { title, description: DESCRIPTION, url, siteName: 'Magnet Market', type: 'website', locale: 'el_GR' },
  }
}
