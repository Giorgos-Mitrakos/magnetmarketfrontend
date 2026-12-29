// app/meleti/protasi/[token]/page.tsx — (2026-12-28) προσωπική πρόταση μελέτης
// Μόνο με τον μοναδικό σύνδεσμο, εκτός Google (noindex + robots). Οι τιμές που ο
// κατασκευαστής δεν επιτρέπει να φαίνονται δημόσια εμφανίζονται μόνο στο σύνολο.
import { Metadata } from 'next'
import Link from 'next/link'
import { MdOutlineBuild, MdOutlineCheckCircle, MdOutlineInventory2, MdOutlinePlace } from 'react-icons/md'
import { notFound } from 'next/navigation'
import { storefrontFetch } from '@/lib/helpers/storefrontApi'
import { getStrapiMedia } from '@/repositories/medias'
import AcceptProposal from './AcceptProposal'

export const dynamic = 'force-dynamic'

interface IProposal {
  reference: string
  firstName: string
  message: string | null
  items: { kind: 'product' | 'service'; name: string; qty: number; location: string | null; unitPrice: number | null; lineTotal: number | null; slug: string | null; image: string | null }[]
  total: number
  hasHiddenPrices: boolean
  sentAt: string
  expiresAt: string | null
  expired: boolean
  accepted: boolean
  acceptedAt: string | null
  closed: boolean
}

type Props = { params: Promise<{ token: string }> }

const eur = (n: number) => `${n.toLocaleString('el-GR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`
const day = (s?: string | null) => (s ? new Date(s).toLocaleDateString('el-GR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Athens' }) : '')

async function getProposal(token: string): Promise<IProposal | null> {
  if (!/^[A-Za-z0-9_-]{20,60}$/.test(token)) return null
  try {
    return await storefrontFetch<IProposal>(`/study/proposal/${encodeURIComponent(token)}`)
  } catch {
    return null
  }
}

export default async function ProposalPage(props: Props) {
  const { token } = await props.params
  const p = await getProposal(token)
  if (!p) notFound()

  return (
    <section className="mx-4 my-8 rounded-xl bg-slate-50 px-4 py-8 sm:px-8 dark:bg-slate-700">
      <div className="mx-auto max-w-3xl">
        <p className="text-sm text-slate-500 dark:text-slate-400">Πρόταση {p.reference} · {day(p.sentAt)}</p>
        <h1 className="mt-1 text-2xl font-bold text-gray-900 sm:text-3xl dark:text-white">
          {p.firstName ? `${p.firstName}, η` : 'Η'} πρόταση για τον χώρο σας
        </h1>
        {p.message && <p className="mt-4 whitespace-pre-line text-slate-700 dark:text-slate-200">{p.message}</p>}

        <div className="mt-6 overflow-hidden rounded-xl bg-white ring-1 ring-slate-200 dark:bg-slate-800 dark:ring-slate-600">
          <ul className="divide-y divide-slate-100 dark:divide-slate-700">
            {p.items.map((it, i) => {
              const img = it.image ? getStrapiMedia(it.image) : null
              return (
                <li key={i} className="flex gap-3 p-3 sm:p-4">
                  <div className="h-14 w-14 flex-none overflow-hidden rounded bg-slate-100 dark:bg-slate-700">
                    {img ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={img} alt="" width={56} height={56} className="h-full w-full object-contain" loading="lazy" />
                    ) : (
                      <span className="flex h-full items-center justify-center text-slate-400" aria-hidden>
                        {it.kind === 'service' ? <MdOutlineBuild className="h-6 w-6" /> : <MdOutlineInventory2 className="h-6 w-6" />}
                      </span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-slate-900 dark:text-white">
                      {it.qty > 1 ? `${it.qty} × ` : ''}
                      {it.slug ? (
                        <Link href={`/product/${it.slug}`} className="hover:underline" target="_blank">
                          {it.name}
                        </Link>
                      ) : (
                        it.name
                      )}
                    </p>
                    {it.location && (
                      <p className="flex items-center gap-1 text-sm text-slate-600 dark:text-slate-300">
                        <MdOutlinePlace className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" /> {it.location}
                      </p>
                    )}
                  </div>
                  <div className="text-right text-sm">
                    {it.lineTotal !== null ? (
                      <>
                        <p className="font-semibold text-slate-900 dark:text-white">{eur(it.lineTotal)}</p>
                        {it.qty > 1 && it.unitPrice !== null && <p className="text-slate-500">{eur(it.unitPrice)} / τεμ.</p>}
                      </>
                    ) : (
                      <p className="text-slate-500">στο σύνολο</p>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
          <div className="flex items-center justify-between bg-slate-100 px-4 py-3 dark:bg-slate-700">
            <span className="font-semibold text-slate-800 dark:text-slate-100">Σύνολο (με ΦΠΑ)</span>
            <span className="text-xl font-bold text-slate-900 dark:text-white">{eur(p.total)}</span>
          </div>
        </div>
        {p.hasHiddenPrices && (
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            Για κάποια προϊόντα ο κατασκευαστής δεν επιτρέπει να φαίνεται η τιμή τους ξεχωριστά. Περιλαμβάνονται στο σύνολο.
          </p>
        )}

        <div className="mt-8">
          {p.accepted ? (
            <div className="flex items-start gap-2 rounded-lg border border-green-200 bg-green-50 p-4 text-green-800 dark:border-green-800 dark:bg-green-900/30 dark:text-green-100">
              <MdOutlineCheckCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" /> Αποδεχτήκατε την πρόταση στις {day(p.acceptedAt)}. Θα επικοινωνήσουμε μαζί σας για τα επόμενα βήματα.
            </div>
          ) : p.closed ? (
            <p className="text-slate-700 dark:text-slate-200">Η πρόταση δεν είναι πλέον ενεργή. Επικοινωνήστε μαζί μας αν θέλετε να τη δούμε ξανά.</p>
          ) : p.expired ? (
            <p className="text-slate-700 dark:text-slate-200">Η πρόταση έληξε στις {day(p.expiresAt)}. Απαντήστε στο email μας για να σας στείλουμε ενημερωμένη.</p>
          ) : (
            <>
              {p.expiresAt && <p className="mb-3 text-sm text-slate-600 dark:text-slate-300">Ισχύει έως {day(p.expiresAt)}.</p>}
              <AcceptProposal token={token} />
            </>
          )}
        </div>
        <p className="mt-6 text-sm text-slate-600 dark:text-slate-300">
          Τα υλικά τα ρυθμίζουμε εμείς πριν την αποστολή, ώστε απλώς να τα τοποθετήσετε. Όπου χρειάζεται ηλεκτρολογική σύνδεση (π.χ. ρεύμα σε
          κάμερα ή κουδούνι), καλό είναι να την κάνει ηλεκτρολόγος.
        </p>
      </div>
    </section>
  )
}

export const metadata: Metadata = {
  title: 'Η πρότασή σας | Magnet Market',
  robots: { index: false, follow: false },
}
