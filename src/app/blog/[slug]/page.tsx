// app/blog/[slug]/page.tsx — (2026-12-28) άρθρο του blog
// Κείμενο Markdown/HTML από το admin (contentHtml, καθαρισμένο στον server).
// [[products]] μέσα στο κείμενο = θέση των συνδεδεμένων προϊόντων· αλλιώς μπαίνουν στο τέλος.
import { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getArticle, blogDate } from '@/lib/queries/blogQuery'
import Breadcrumb from '@/components/molecules/breadcrumb'
import ArticleCard from '@/components/molecules/blog/ArticleCard'
import ListProductsBanner from '@/components/molecules/homepage/listProductsBanner'
import StudyCta from '@/components/molecules/study/StudyCta'
import { contentHtml, contentText } from '@/lib/helpers/contentHtml'
import { jsonLd } from '@/lib/helpers/jsonLd'
import { getStrapiMedia } from '@/repositories/medias'

const BASE_URL = process.env.NEXT_URL || 'https://magnetmarket.gr'
const PRODUCTS_TOKEN = /(?:<p>\s*)?\[\[products\]\](?:\s*<\/p>)?/

type Props = { params: Promise<{ slug: string }> }

export default async function ArticlePage(props: Props) {
  const { slug } = await props.params
  const data = await getArticle(slug)
  if (!data) notFound()
  const { article, products, related } = data
  const studyTypes = data.studyTypes ?? []
  const url = `${BASE_URL}/blog/${article.slug}`
  const cover = article.cover ? getStrapiMedia(article.cover.formats?.large?.url ?? article.cover.url) : null
  const html = contentHtml(article.content)
  const [before, after] = PRODUCTS_TOKEN.test(html) ? html.split(PRODUCTS_TOKEN) : [html, null]
  const productsBlock = products.length ? <ListProductsBanner id="article-products" title="Τα προϊόντα του άρθρου" products={products} /> : null
  const faq = article.faq.filter((f) => f.question && f.answer)

  const crumbs = [{ title: 'Home', slug: '/' }, { title: 'Blog', slug: '/blog' }]
  if (article.category) crumbs.push({ title: article.category.name, slug: `/blog/category/${article.category.slug}` })
  crumbs.push({ title: article.title, slug: `/blog/${article.slug}` })

  const graph: any[] = [
    {
      '@type': 'BlogPosting',
      '@id': `${url}#article`,
      mainEntityOfPage: url,
      headline: article.title,
      description: article.seo?.metaDescription || article.excerpt || undefined,
      ...(cover ? { image: [cover] } : {}),
      datePublished: article.date ?? article.publishedAt,
      dateModified: article.updatedAt,
      author: article.author ? { '@type': 'Person', name: article.author } : { '@id': `${BASE_URL}/#organization` },
      publisher: { '@id': `${BASE_URL}/#organization` },
      inLanguage: 'el-GR',
      isPartOf: { '@id': `${BASE_URL}/blog#blog` },
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: i === 0 ? 'Αρχική' : c.title, item: `${BASE_URL}${c.slug === '/' ? '' : c.slug}` })),
    },
  ]
  if (faq.length) {
    graph.push({
      '@type': 'FAQPage',
      mainEntity: faq.map((f) => ({ '@type': 'Question', name: f.question, acceptedAnswer: { '@type': 'Answer', text: contentText(f.answer, 1000) } })),
    })
  }

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd({ '@context': 'https://schema.org', '@graph': graph }) }} suppressHydrationWarning />
      <div className="mx-4">
        <Breadcrumb breadcrumbs={crumbs} />
      </div>
      <article className="mx-4 rounded bg-slate-50 px-4 py-8 sm:py-12 dark:bg-slate-700">
        <div className="mx-auto max-w-3xl">
          {article.category && (
            <Link href={`/blog/category/${article.category.slug}`} className="text-sm font-semibold uppercase tracking-wide text-siteColors-purple dark:text-siteColors-lightblue">
              {article.category.name}
            </Link>
          )}
          <h1 className="mt-1 text-2xl font-bold text-gray-900 sm:text-4xl dark:text-white">{article.title}</h1>
          <p className="mt-3 text-sm text-gray-500 dark:text-gray-400">
            {article.author ? `${article.author} · ` : ''}
            {blogDate(article.date ?? article.publishedAt)}
            {article.updatedAt && blogDate(article.updatedAt) !== blogDate(article.date ?? article.publishedAt) ? ` · ενημέρωση ${blogDate(article.updatedAt)}` : ''}
            {` · ${article.readingMinutes}′ ανάγνωση`}
          </p>
          {article.excerpt && <p className="mt-4 text-lg text-slate-700 dark:text-slate-200">{article.excerpt}</p>}
          {cover && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={cover}
              alt={article.cover?.alternativeText || article.title}
              width={article.cover?.formats?.large?.width ?? article.cover?.width ?? 1000}
              height={article.cover?.formats?.large?.height ?? article.cover?.height ?? 563}
              loading="eager"
              fetchPriority="high"
              className="mt-6 w-full rounded-xl object-cover"
            />
          )}
          {before?.trim() && <div className="prose-content mt-8" dangerouslySetInnerHTML={{ __html: before }} />}
        </div>
        {after !== null && productsBlock}
        {after?.trim() && (
          <div className="mx-auto max-w-3xl">
            <div className="prose-content mt-8" dangerouslySetInnerHTML={{ __html: after }} />
          </div>
        )}
        {faq.length > 0 && (
          <section className="mx-auto mt-10 max-w-3xl" aria-labelledby="faq-title">
            <h2 id="faq-title" className="mb-4 text-xl font-bold text-gray-900 dark:text-white">
              Συχνές ερωτήσεις
            </h2>
            <div className="divide-y divide-slate-200 rounded-xl bg-white ring-1 ring-slate-200 dark:divide-slate-600 dark:bg-slate-800 dark:ring-slate-600">
              {faq.map((f, i) => (
                <details key={i} className="group p-4">
                  <summary className="cursor-pointer list-none font-semibold text-slate-900 dark:text-white">{f.question}</summary>
                  <div className="prose-content mt-3" dangerouslySetInnerHTML={{ __html: contentHtml(f.answer) }} />
                </details>
              ))}
            </div>
          </section>
        )}
        {article.productCategories.length > 0 && (
          <p className="mx-auto mt-8 max-w-3xl text-sm text-slate-600 dark:text-slate-300">
            Δες ακόμα:{' '}
            {article.productCategories.map((c, i) => (
              <span key={c.link}>
                {i > 0 && ' · '}
                <Link href={c.link} className="underline hover:no-underline">
                  {c.name}
                </Link>
              </span>
            ))}
          </p>
        )}
        {/* (2026-12-29) «Δωρεάν μελέτη» (τύπος του άρθρου ή των κατηγοριών του) */}
        {studyTypes.length > 0 && <StudyCta types={studyTypes} className="mx-auto mt-8 max-w-3xl" />}
      </article>
      {after === null && productsBlock && <div className="mx-4">{productsBlock}</div>}
      {related.length > 0 && (
        <section className="mx-4 my-10" aria-labelledby="related-title">
          <h2 id="related-title" className="mb-4 text-xl font-bold text-slate-900 dark:text-white">
            Διάβασε ακόμα
          </h2>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((a) => (
              <ArticleCard key={a.slug} article={a} />
            ))}
          </div>
        </section>
      )}
    </>
  )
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
