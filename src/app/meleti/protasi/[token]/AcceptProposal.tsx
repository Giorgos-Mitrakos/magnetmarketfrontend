'use client'
// (2026-12-28) Κουμπί αποδοχής της πρότασης (με προαιρετική σημείωση)
import { useState } from 'react'

export default function AcceptProposal({ token }: { token: string }) {
  const [note, setNote] = useState('')
  const [state, setState] = useState<'idle' | 'sending' | 'done'>('idle')
  const [error, setError] = useState<string | null>(null)

  if (state === 'done') {
    return (
      <div className="rounded-xl bg-green-50 p-4 text-green-800 ring-1 ring-green-200 dark:bg-green-900/30 dark:text-green-100 dark:ring-green-800">
        ✅ Ευχαριστούμε! Λάβαμε την αποδοχή σας και θα επικοινωνήσουμε σύντομα για την πληρωμή, την προρύθμιση και την αποστολή.
      </div>
    )
  }

  const accept = async () => {
    setError(null)
    setState('sending')
    try {
      const res = await fetch(`/api/study/proposal/${encodeURIComponent(token)}/accept`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ note }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data?.error || 'Κάτι πήγε στραβά.')
      setState('done')
    } catch (e: any) {
      setError(e?.message || 'Κάτι πήγε στραβά.')
      setState('idle')
    }
  }

  return (
    <div className="rounded-xl bg-white p-4 ring-1 ring-slate-200 dark:bg-slate-800 dark:ring-slate-600">
      <label htmlFor="pr-note" className="mb-1 block text-sm font-semibold text-slate-800 dark:text-slate-100">
        Θέλετε να μας πείτε κάτι; (προαιρετικά)
      </label>
      <textarea id="pr-note" className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 dark:border-slate-600 dark:bg-slate-900 dark:text-white" rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
      <button type="button" disabled={state === 'sending'} onClick={accept} className="mt-3 w-full rounded-lg bg-siteColors-purple px-5 py-3 text-lg font-bold text-white hover:opacity-90 disabled:opacity-50 sm:w-auto">
        {state === 'sending' ? 'Αποστολή…' : 'Αποδέχομαι την πρόταση'}
      </button>
      <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">Δεν χρεώνεστε τώρα — θα επικοινωνήσουμε μαζί σας για την πληρωμή.</p>
    </div>
  )
}
