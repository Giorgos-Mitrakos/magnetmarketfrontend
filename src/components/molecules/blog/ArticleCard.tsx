// components/molecules/blog/ArticleCard.tsx — (2026-12-28) κάρτα άρθρου (λίστα blog, σχετικά άρθρα, σελίδα προϊόντος)
import Link from 'next/link'
import { getStrapiMedia } from '@/repositories/medias'
import { IArticleCard, blogDate } from '@/lib/queries/blogQuery'

export default function ArticleCard({ article, priority = false }: { article: IArticleCard; priority?: boolean }) {
  const img = article.cover ? getStrapiMedia(article.cover.formats?.medium?.url ?? article.cover.url) : null
  return (
    <article className="group flex flex-col overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-slate-200 transition hover:shadow-md dark:bg-slate-800 dark:ring-slate-700">
      <Link href={`/blog/${article.slug}`} className="block aspect-[16/9] overflow-hidden bg-slate-100 dark:bg-slate-700">
        {img ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={img}
            alt={article.cover?.alternativeText || article.title}
            width={article.cover?.formats?.medium?.width ?? article.cover?.width ?? 750}
            height={article.cover?.formats?.medium?.height ?? article.cover?.height ?? 422}
            loading={priority ? 'eager' : 'lazy'}
            className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
          />
        ) : null}
      </Link>
      <div className="flex flex-1 flex-col p-4">
        {article.category && (
          <Link href={`/blog/category/${article.category.slug}`} className="mb-1 text-xs font-semibold uppercase tracking-wide text-siteColors-purple dark:text-siteColors-lightblue">
            {article.category.name}
          </Link>
        )}
        <h2 className="text-lg font-bold leading-snug text-slate-900 dark:text-white">
          <Link href={`/blog/${article.slug}`} className="hover:underline">
            {article.title}
          </Link>
        </h2>
        {article.excerpt && <p className="mt-2 line-clamp-3 text-sm text-slate-600 dark:text-slate-300">{article.excerpt}</p>}
        <p className="mt-auto pt-3 text-xs text-slate-500 dark:text-slate-400">
          {blogDate(article.date)}
          {article.readingMinutes ? ` · ${article.readingMinutes}′ ανάγνωση` : ''}
        </p>
      </div>
    </article>
  )
}
