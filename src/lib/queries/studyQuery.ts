// lib/queries/studyQuery.ts
// (2026-12-29) Τύποι μελέτης — δημόσια endpoints του Strapi (/api/study/types…).
// Cache 5′ (οι αλλαγές από το admin φαίνονται σε λίγα λεπτά) + tag 'study'.
import { contentCache } from '../helpers/contentCache'
import { IStudyType, IStudyTypeCard } from '@/components/organisms/study/studyShared'

const API = process.env.NEXT_PUBLIC_API_URL
const TAGS = ['study']

async function getJson<T>(path: string, seconds = 300): Promise<T | null> {
  try {
    const res = await fetch(`${API}${path}`, { headers: { 'Content-Type': 'application/json' }, next: contentCache(seconds, TAGS) })
    if (!res.ok) return null
    return (await res.json()) as T
  } catch {
    return null
  }
}

export async function getStudyTypes(): Promise<IStudyTypeCard[]> {
  return (await getJson<{ types: IStudyTypeCard[] }>('/api/study/types'))?.types ?? []
}

export async function getStudyType(slug: string): Promise<IStudyType | null> {
  return (await getJson<{ type: IStudyType }>(`/api/study/types/${encodeURIComponent(slug)}`))?.type ?? null
}

/** (2026-12-29) Προεπισκόπηση ανενεργού τύπου — με το μυστικό κλειδί από το admin, χωρίς cache */
export async function getStudyTypePreview(slug: string, token: string): Promise<IStudyType | null> {
  if (!/^[a-f0-9]{32}$/.test(token)) return null
  try {
    const res = await fetch(`${API}/api/study/types/${encodeURIComponent(slug)}?preview=${token}`, { cache: 'no-store' })
    if (!res.ok) return null
    return ((await res.json()) as { type: IStudyType })?.type ?? null
  } catch {
    return null
  }
}

/** Τύποι για μια διαδρομή κατηγοριών (από τη γενική προς την πιο ειδική) */
export async function getStudyTypesForCategories(slugs: (string | null | undefined)[]): Promise<IStudyTypeCard[]> {
  const list = slugs.filter((s): s is string => !!s)
  if (!list.length) return []
  return (await getJson<{ types: IStudyTypeCard[] }>(`/api/study/for-categories?slugs=${encodeURIComponent(list.join(','))}`))?.types ?? []
}
