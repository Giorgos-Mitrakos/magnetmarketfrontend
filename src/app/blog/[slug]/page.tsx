// app/blog/[slug]/page.tsx — (2026-12-28) άρθρο του blog
// Η εμφάνιση: components/organisms/blog/ArticleView.tsx (κοινή με την προεπισκόπηση).
import { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getArticle } from '@/lib/queries/blogQuery'
import ArticleView from '@/components/organisms/blog/ArticleView'
import { contentText } from '@/lib/helpers/contentHtml'
import { getStrapiMedia } from '@/repositories/medias'

const BASE_URL = process.env.NEXT_URL || 'https://magnetmarket.gr'

type Props = { params: Promise<{ slug: string }> }

export default async function ArticlePage(props: Props) {
  const { slug } = await props.params
  const data = await getArticle(slug)
  if (!data) notFound()
  return <ArticleView data={data} />
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { slug } = await props.params
  const data = await getArticle(slug)
  if (!data) return { title: 'Το άρθρο δεν βρέθηκε | Magnet Market', robots: { index: false, follow: true } }
  const a = data.article
  const url = `${BASE_URL}/blog/${a.slug}`
  const title = a.seo?.metaTitle?.trim() || `${a.title} | Magnet Market`
  const description = (a.seo?.metaDescription?.trim() || a.excerpt || contentText(a.content, 160) || a.title).slice(0, 160)
  const imageUrl = a.seo?.metaImage?.url ?? a.cover?.url ?? null
  const image = imageUrl ? getStrapiMedia(imageUrl) : null
  return {
    title,
    description,
    robots: a.noindex ? { index: false, follow: true } : { index: true, follow: true },
    alternates: { canonical: a.seo?.canonicalURL?.trim() || url },
    openGraph: {
      title,
      description,
      url,
      siteName: 'Magnet Market',
      type: 'article',
      locale: 'el_GR',
      publishedTime: a.date ?? a.publishedAt,
      modifiedTime: a.updatedAt,
      ...(a.author ? { authors: [a.author] } : {}),
      ...(image ? { images: [{ url: image }] } : {}),
    },
    twitter: { card: image ? 'summary_large_image' : 'summary', title, description, ...(image ? { images: [image] } : {}) },
  }
}
