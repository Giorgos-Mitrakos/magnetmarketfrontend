// components/molecules/blog/ProductArticles.tsx — (2026-12-29) άρθρα στη σελίδα προϊόντος
// Όσα έχουν το προϊόν στα «Προϊόντα» τους ή την κατηγορία του (ή γονική της) στις «Κατηγορίες προϊόντων».
import ArticlesStrip from './ArticlesStrip'
import { getArticlesForProduct } from '@/lib/queries/blogQuery'

export default async function ProductArticles({ documentId, className = '' }: { documentId?: string | null; className?: string }) {
  if (!documentId) return null
  const articles = await getArticlesForProduct(documentId)
  return <ArticlesStrip articles={articles} id="product-articles" className={className} />
}
