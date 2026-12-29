// app/blog/rss.xml/route.ts — (2026-12-28) RSS των τελευταίων άρθρων
import { getBlogList } from '@/lib/queries/blogQuery'

const BASE_URL = process.env.NEXT_URL || 'https://magnetmarket.gr'
export const revalidate = 3600

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

export async function GET() {
  const data = await getBlogList({ page: 1 })
  const items = (data?.articles ?? [])
    .map(
      (a) => `<item><title>${esc(a.title)}</title><link>${BASE_URL}/blog/${esc(a.slug)}</link><guid>${BASE_URL}/blog/${esc(a.slug)}</guid>${
        a.date ? `<pubDate>${new Date(a.date).toUTCString()}</pubDate>` : ''
      }${a.excerpt ? `<description>${esc(a.excerpt)}</description>` : ''}${a.category ? `<category>${esc(a.category.name)}</category>` : ''}</item>`
    )
    .join('')
  const xml = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>Magnet Market Blog</title><link>${BASE_URL}/blog</link><description>Οδηγοί αγοράς, συμβουλές και συγκρίσεις</description><language>el</language>${items}</channel></rss>`
  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } })
}
