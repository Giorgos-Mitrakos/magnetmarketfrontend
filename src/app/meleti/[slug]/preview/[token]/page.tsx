// app/meleti/[slug]/preview/[token]/page.tsx — (2026-12-29) προεπισκόπηση ανενεργού τύπου μελέτης
// Μυστικό link από το admin («Προεπισκόπηση»)· ποτέ σε cache / ευρετήριο.
import { Metadata } from 'next'
import { notFound } from 'next/navigation'
import StudyTypeView from '@/components/organisms/study/StudyTypeView'
import { getStudyTypePreview } from '@/lib/queries/studyQuery'

export const dynamic = 'force-dynamic'

type Props = { params: Promise<{ slug: string; token: string }> }

export default async function StudyTypePreviewPage({ params }: Props) {
  const { slug, token } = await params
  const type = await getStudyTypePreview(slug, token)
  if (!type) notFound()
  return <StudyTypeView type={type} preview={token} />
}

export const metadata: Metadata = {
  title: 'Προεπισκόπηση μελέτης | Magnet Market',
  robots: { index: false, follow: false },
}
