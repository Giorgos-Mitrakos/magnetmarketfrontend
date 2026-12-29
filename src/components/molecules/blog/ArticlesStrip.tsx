// components/molecules/blog/ArticlesStrip.tsx — (2026-12-29) «Χρήσιμα άρθρα» (σελίδα προϊόντος / κατηγορίας)
// Δεν εμφανίζεται αν δεν υπάρχουν άρθρα.
import Link from 'next/link'
import ArticleCard from './ArticleCard'
import { IArticleCard } from '@/lib/queries/blogQuery'

interface Props {
  articles: IArticleCard[]
  title?: string
  id?: string
  className?: string
}

export default function ArticlesStrip({ articles, title = 'Χρήσιμα άρθρα', id = 'useful-articles', className = '' }: Props) {
  if (!articles.length) return null
  return (
    <section aria-labelledby={`${id}-title`} className={className}>
      <div className="mb-4 flex items-baseline justify-between gap-4">
        <h2 id={`${id}-title`} className="text-xl font-bold text-slate-900 dark:text-white">
          {title}
        </h2>
        <Link href="/blog" className="text-sm font-medium text-siteColors-purple hover:underline dark:text-purple-300">
          Όλα τα άρθρα
        </Link>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {articles.slice(0, 4).map((a) => (
          <ArticleCard key={a.slug} article={a} />
        ))}
      </div>
    </section>
  )
}
