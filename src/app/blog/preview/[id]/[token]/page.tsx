// app/blog/preview/[id]/[token]/page.tsx — (2026-12-29) προεπισκόπηση άρθρου (πρόχειρο / αδημοσίευτες αλλαγές)
// Ανοίγει από το κουμπί «Προεπισκόπηση» του Strapi· μυστικό link, ποτέ σε cache ή στο Google.
import { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getArticlePreview } from '@/lib/queries/blogQuery'
import ArticleView from '@/components/organisms/blog/ArticleView'

export const dynamic = 'force-dynamic'

type Props = { params: Promise<{ id: string; token: string }> }

export default async function ArticlePreviewPage({ params }: Props) {
  const { id, token } = await params
  const data = await getArticlePreview(id, token)
  if (!data) notFound()
  return <ArticleView data={data} preview />
}

export const metadata: Metadata = {
  title: 'Προεπισκόπηση άρθρου | Magnet Market',
  robots: { index: false, follow: false },
}
