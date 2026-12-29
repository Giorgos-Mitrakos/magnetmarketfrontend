// lib/queries/blogQuery.ts
// (2026-12-28) Blog — δημόσια endpoints του Strapi (/api/blog/*), μόνο δημοσιευμένα άρθρα.
import { contentCache } from '../helpers/contentCache'
import { IMedia, ISeoData } from './homepage'
import { IProductCard } from '@/lib/interfaces/product'
import { IStudyTypeCard } from '@/components/organisms/study/studyShared'

export interface IArticleCard {
  title: string
  slug: string
  excerpt: string | null
  cover: IMedia | null
  category: { name: string; slug: string } | null
  author: string | null
  date: string | null
  updatedAt: string
  featured: boolean
  readingMinutes: number
}

export interface IBlogCategory {
  name: string
  slug: string
  description: string | null
  count: number
  updatedAt: string
}

export interface IBlogList {
  articles: IArticleCard[]
  pagination: { page: number; pageSize: number; total: number; pageCount: number }
  category: { name: string; slug: string; description: string | null; seo: ISeoData | null } | null
  categories: IBlogCategory[]
}

export interface IArticle extends IArticleCard {
  content: string | null
  publishedAt: string
  noindex: boolean
  faq: { question: string; answer: string }[]
  productCategories: { name: string; link: string }[]
  seo: ISeoData | null
}

export interface IArticlePage {
  article: IArticle
  products: IProductCard[]
  related: IArticleCard[]
  /** (2026-12-29) Banner «Δωρεάν μελέτη» */
  studyTypes?: IStudyTypeCard[]
  /** (2026-12-29) Μόνο στην προεπισκόπηση: αν το άρθρο έχει ήδη δημοσιευτεί */
  preview?: { published: boolean }
}

const API = process.env.NEXT_PUBLIC_API_URL
const TAGS = ['blog']

async function getJson<T>(path: string, seconds = 600): Promise<T | null> {
  try {
    const res = await fetch(`${API}${path}`, { headers: { 'Content-Type': 'application/json' }, next: contentCache(seconds, TAGS) })
    if (!res.ok) return null
    return (await res.json()) as T
  } catch {
    return null
  }
}

export async function getBlogList(opts: { page?: number; category?: string } = {}): Promise<IBlogList | null> {
  const qs = new URLSearchParams({ page: String(opts.page ?? 1), pageSize: '12' })
  if (opts.category) qs.set('category', opts.category)
  return getJson<IBlogList>(`/api/blog?${qs.toString()}`)
}

export async function getArticle(slug: string): Promise<IArticlePage | null> {
  return getJson<IArticlePage>(`/api/blog/${encodeURIComponent(slug)}`)
}

export async function getArticlesForProduct(documentId: string): Promise<IArticleCard[]> {
  const data = await getJson<{ articles: IArticleCard[] }>(`/api/blog/for-product/${encodeURIComponent(documentId)}`, 1800)
  return data?.articles ?? []
}

/** (2026-12-29) Άρθρα για σελίδα κατηγορίας (slugs της διαδρομής) */
export async function getArticlesForCategory(slugs: (string | null | undefined)[]): Promise<IArticleCard[]> {
  const list = slugs.filter((s): s is string => !!s)
  if (!list.length) return []
  const data = await getJson<{ articles: IArticleCard[] }>(`/api/blog/for-category?slugs=${encodeURIComponent(list.join(','))}`, 1800)
  return data?.articles ?? []
}

/** (2026-12-29) Προεπισκόπηση πρόχειρου άρθρου — μυστικό link από το admin, χωρίς cache */
export async function getArticlePreview(documentId: string, token: string): Promise<IArticlePage | null> {
  if (!/^[a-f0-9]{32}$/.test(token) || !/^[a-z0-9]+$/i.test(documentId)) return null
  try {
    const res = await fetch(`${API}/api/blog/preview/${documentId}?token=${token}`, { cache: 'no-store' })
    if (!res.ok) return null
    return (await res.json()) as IArticlePage
  } catch {
    return null
  }
}

export async function getBlogSitemap(): Promise<{ articles: { slug: string; updatedAt: string; image: string | null }[]; categories: { slug: string; updatedAt: string }[] }> {
  return (await getJson(`/api/blog/sitemap`, 3600)) ?? { articles: [], categories: [] }
}

/** «28 Δεκεμβρίου 2026» */
export const blogDate = (s?: string | null) =>
  s ? new Intl.DateTimeFormat('el-GR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Athens' }).format(new Date(s)) : ''
