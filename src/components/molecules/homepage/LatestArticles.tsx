// components/molecules/homepage/LatestArticles.tsx — (2026-12-29) block «Από το blog» της αρχικής
// Τα άρθρα τα φέρνει το backend μαζί με την αρχική (τελευταία δημοσιευμένα, όλα ή μιας κατηγορίας).
import Link from 'next/link'
import ArticleCard from '@/components/molecules/blog/ArticleCard'
import { ILatestArticlesBlock } from '@/lib/queries/homepage'

export default function LatestArticles({ id, block }: { id: string; block: ILatestArticlesBlock }) {
  if (!block.articles?.length) return null
  const allHref = block.category ? `/blog/category/${block.category.slug}` : '/blog'
  return (
    <section id={id} aria-labelledby={`${id}-title`}>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 id={`${id}-title`} className="text-2xl font-bold text-siteColors-purple dark:text-slate-200 md:text-3xl">
            {block.title}
          </h2>
          {block.subtitle && <p className="mt-1 text-gray-600 dark:text-gray-400">{block.subtitle}</p>}
        </div>
        {block.show_all_link && (
          <Link href={allHref} className="text-sm font-semibold text-siteColors-purple hover:underline dark:text-purple-300">
            Όλα τα άρθρα
          </Link>
        )}
      </div>
      <div className={`grid grid-cols-1 gap-4 sm:grid-cols-2 ${block.articles.length >= 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'}`}>
        {block.articles.map((a) => (
          <ArticleCard key={a.slug} article={a} />
        ))}
      </div>
    </section>
  )
}
