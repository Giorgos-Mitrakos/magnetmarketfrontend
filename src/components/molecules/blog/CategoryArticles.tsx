// components/molecules/blog/CategoryArticles.tsx — (2026-12-29) άρθρα στη σελίδα κατηγορίας
// Όσα έχουν μία από τις κατηγορίες της διαδρομής στις «Κατηγορίες προϊόντων» τους.
import ArticlesStrip from './ArticlesStrip'
import { getArticlesForCategory } from '@/lib/queries/blogQuery'

export default async function CategoryArticles({ slugs, title, className = '' }: { slugs: string[]; title?: string; className?: string }) {
  const articles = await getArticlesForCategory(slugs)
  return <ArticlesStrip articles={articles} title={title ?? 'Οδηγοί και άρθρα'} id="category-articles" className={className} />
}
