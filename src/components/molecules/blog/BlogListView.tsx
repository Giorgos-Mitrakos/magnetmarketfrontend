// components/molecules/blog/BlogListView.tsx — (2026-12-28) λίστα άρθρων + κατηγορίες + σελιδοποίηση
import Link from 'next/link'
import ArticleCard from './ArticleCard'
import Breadcrumb from '@/components/molecules/breadcrumb'
import { IBlogList } from '@/lib/queries/blogQuery'

export default function BlogListView({ data, basePath, title, intro }: { data: IBlogList; basePath: string; title: string; intro?: string | null }) {
  const { articles, pagination, categories, category } = data
  const crumbs = [{ title: 'Home', slug: '/' }, { title: 'Blog', slug: '/blog' }]
  if (category) crumbs.push({ title: category.name, slug: basePath })
  const pageHref = (p: number) => (p <= 1 ? basePath : `${basePath}?page=${p}`)

  return (
    <div className="mx-4">
      <Breadcrumb breadcrumbs={crumbs} />
      <header className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl dark:text-white">{title}</h1>
        {intro && <p className="mt-2 max-w-3xl text-slate-600 dark:text-slate-300">{intro}</p>}
      </header>

      {categories.length > 0 && (
        <nav aria-label="Κατηγορίες blog" className="mb-6 flex flex-wrap gap-2">
          <Link
            href="/blog"
            className={`rounded-full px-3 py-1 text-sm ring-1 ${!category ? 'bg-slate-900 text-white ring-slate-900 dark:bg-white dark:text-slate-900' : 'text-slate-700 ring-slate-300 hover:bg-slate-100 dark:text-slate-200 dark:ring-slate-600 dark:hover:bg-slate-700'}`}
          >
            Όλα
          </Link>
          {categories.map((c) => (
            <Link
              key={c.slug}
              href={`/blog/category/${c.slug}`}
              className={`rounded-full px-3 py-1 text-sm ring-1 ${category?.slug === c.slug ? 'bg-slate-900 text-white ring-slate-900 dark:bg-white dark:text-slate-900' : 'text-slate-700 ring-slate-300 hover:bg-slate-100 dark:text-slate-200 dark:ring-slate-600 dark:hover:bg-slate-700'}`}
            >
              {c.name} <span className="opacity-60">({c.count})</span>
            </Link>
          ))}
        </nav>
      )}

      {articles.length === 0 ? (
        <p className="py-12 text-center text-slate-500">Δεν υπάρχουν ακόμα άρθρα εδώ.</p>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {articles.map((a, i) => (
            <ArticleCard key={a.slug} article={a} priority={i < 3 && pagination.page === 1} />
          ))}
        </div>
      )}

      {pagination.pageCount > 1 && (
        <nav aria-label="Σελίδες" className="my-8 flex items-center justify-center gap-4">
          {pagination.page > 1 ? (
            <Link href={pageHref(pagination.page - 1)} rel="prev" className="rounded px-3 py-1.5 ring-1 ring-slate-300 hover:bg-slate-100 dark:ring-slate-600 dark:hover:bg-slate-700">
              ← Νεότερα
            </Link>
          ) : (
            <span />
          )}
          <span className="text-sm text-slate-500">
            Σελίδα {pagination.page} από {pagination.pageCount}
          </span>
          {pagination.page < pagination.pageCount ? (
            <Link href={pageHref(pagination.page + 1)} rel="next" className="rounded px-3 py-1.5 ring-1 ring-slate-300 hover:bg-slate-100 dark:ring-slate-600 dark:hover:bg-slate-700">
              Παλαιότερα →
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </div>
  )
}
