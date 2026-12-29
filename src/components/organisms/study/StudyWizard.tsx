'use client'
// components/organisms/study/StudyWizard.tsx — (2026-12-28) οδηγός της «Μελέτης»
// (2026-12-29) Γενικός για κάθε τύπο μελέτης: επιλογές, κείμενα, ερωτήσεις, χώρος και αρχεία από το admin.
// Το βήμα «Λεπτομέρειες» παραλείπεται αν ο τύπος δεν έχει τίποτα από αυτά.
// (2026-12-29) Πιο λιτή εμφάνιση: εικονίδια του site αντί για emoji, απλή πρόοδος «Βήμα Χ από Υ».
// Υποχρεωτικά: στοιχεία επικοινωνίας + συγκατάθεση + (μία επιλογή Ή περιγραφή) + οι υποχρεωτικές ερωτήσεις.
import { useMemo, useState } from 'react'
import { MdAttachFile, MdCheck, MdOutlineCheckCircle, MdOutlinePhone } from 'react-icons/md'
import { BUDGETS, IStudyType, SPACE_TYPES } from './studyShared'
import StudyIcon from './StudyIcon'

const MAX_FILES = 10
const MAX_FILE_MB = 15
const ACCEPT = '.pdf,.jpg,.jpeg,.png,.webp,.heic,.heif,.gif,.dwg,.dxf,image/*,application/pdf'
type StepKey = 'goals' | 'description' | 'details' | 'contact'

const input =
  'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 focus:border-siteColors-purple focus:outline-none focus:ring-2 focus:ring-siteColors-purple/30 dark:border-slate-600 dark:bg-slate-800 dark:text-white'
const label = 'mb-1 block text-sm font-semibold text-slate-800 dark:text-slate-100'

export default function StudyWizard({ type, preview }: { type: IStudyType; preview?: string }) {
  const options = type.options
  const hasDetails = type.showSpace || type.filesEnabled || type.fields.length > 0
  const steps = useMemo(() => {
    const list: { key: StepKey; title: string }[] = [
      { key: 'goals', title: 'Επιλογές' },
      { key: 'description', title: 'Περιγραφή' },
    ]
    if (hasDetails) list.push({ key: 'details', title: type.showSpace ? 'Ο χώρος' : 'Λεπτομέρειες' })
    list.push({ key: 'contact', title: 'Επικοινωνία' })
    return list
  }, [hasDetails, type.showSpace])
  const [step, setStep] = useState(0)
  const current = steps[step].key
  const [answers, setAnswers] = useState<Record<string, string | boolean>>({})
  const [goals, setGoals] = useState<string[]>([])
  const [description, setDescription] = useState('')
  const [space, setSpace] = useState({ type: '', sqm: '', floors: '', yard: '' as '' | 'yes' | 'no', existing: '' })
  const [files, setFiles] = useState<File[]>([])
  const [contact, setContact] = useState({ name: '', email: '', phone: '', area: '', budget: 'unknown', prefersCall: false, callTime: '', consent: false, website: '' })
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState<string | null>(null)

  const toggle = (id: string) => setGoals((g) => (g.includes(id) ? g.filter((x) => x !== id) : [...g, id]))
  const addFiles = (list: FileList | null) => {
    if (!list) return
    const next = [...files]
    for (const f of Array.from(list)) {
      if (next.length >= MAX_FILES) {
        setError(`Έως ${MAX_FILES} αρχεία`)
        break
      }
      if (f.size > MAX_FILE_MB * 1024 * 1024) {
        setError(`Το «${f.name}» ξεπερνά τα ${MAX_FILE_MB} MB`)
        continue
      }
      next.push(f)
    }
    setFiles(next)
  }

  const missingField = () => type.fields.find((f) => f.required && (f.type === 'checkbox' ? !answers[f.key] : !String(answers[f.key] ?? '').trim()))

  const goNext = () => {
    setError(null)
    if (current === 'description' && !goals.length && description.trim().length < 10) {
      setError('Διαλέξτε τουλάχιστον μία επιλογή στο 1ο βήμα ή γράψτε μας λίγα λόγια για το τι χρειάζεστε.')
      return
    }
    if (current === 'details') {
      const m = missingField()
      if (m) return setError(`Συμπληρώστε: «${m.label}»`)
    }
    setStep((s) => Math.min(steps.length - 1, s + 1))
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const submit = async () => {
    setError(null)
    if (!goals.length && description.trim().length < 10) {
      setError('Διαλέξτε τουλάχιστον μία επιλογή ή περιγράψτε τι χρειάζεστε.')
      setStep(1)
      return
    }
    const m = missingField()
    if (m) {
      setError(`Συμπληρώστε: «${m.label}»`)
      setStep(steps.findIndex((s) => s.key === 'details'))
      return
    }
    if (!contact.name.trim() || !contact.email.trim()) return setError('Συμπληρώστε όνομα και email.')
    if (contact.prefersCall && !contact.phone.trim()) return setError('Για να σας καλέσουμε χρειαζόμαστε τηλέφωνο.')
    if (!contact.consent) return setError('Χρειάζεται η συγκατάθεσή σας για να μελετήσουμε το αίτημα.')
    setSending(true)
    try {
      const form = new FormData()
      form.append(
        'payload',
        JSON.stringify({
          type: type.slug,
          ...(preview ? { preview } : {}),
          goals,
          description,
          answers,
          space: type.showSpace ? {
            type: space.type || null,
            sqm: space.sqm || null,
            floors: space.floors || null,
            yard: space.yard === 'yes' ? true : space.yard === 'no' ? false : null,
            existing: space.existing,
          } : null,
          name: contact.name,
          email: contact.email,
          phone: contact.phone,
          area: contact.area,
          budget: contact.budget,
          prefersCall: contact.prefersCall,
          callTime: contact.callTime,
          consent: contact.consent,
          website: contact.website,
        })
      )
      if (type.filesEnabled) files.forEach((f) => form.append('files', f, f.name))
      const res = await fetch('/api/study', { method: 'POST', body: form })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data?.error || 'Κάτι πήγε στραβά. Δοκιμάστε ξανά ή καλέστε μας.')
      setDone(data?.reference ?? '')
      if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (e: any) {
      setError(e?.message || 'Κάτι πήγε στραβά.')
    } finally {
      setSending(false)
    }
  }

  if (done !== null) {
    return (
      <div className="rounded-lg border border-slate-200 bg-white p-6 dark:border-slate-600 dark:bg-slate-800">
        <h2 className="flex items-center gap-2 text-xl font-bold text-slate-900 dark:text-white">
          <MdOutlineCheckCircle className="h-7 w-7 text-green-600" aria-hidden="true" /> Λάβαμε το αίτημά σας
        </h2>
        {done && <p className="mt-1 text-slate-600 dark:text-slate-300">Κωδικός αιτήματος: <b>{done}</b></p>}
        <p className="mt-3 text-slate-700 dark:text-slate-200">
          {contact.prefersCall ? 'Θα σας καλέσουμε σύντομα.' : 'Θα το μελετήσουμε και θα σας στείλουμε προσωπική πρόταση στο email σας.'} Σας στείλαμε και επιβεβαίωση στο email.
        </p>
      </div>
    )
  }

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4 sm:p-6 dark:border-slate-600 dark:bg-slate-800">
      {/* Πρόοδος */}
      <div className="mb-6">
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Βήμα {step + 1} από {steps.length}
          {step > 0 && (
            <>
              {' · '}
              <button type="button" className="underline hover:text-slate-800 dark:hover:text-white" onClick={() => { setError(null); setStep(step - 1) }}>
                πίσω στο «{steps[step - 1].title}»
              </button>
            </>
          )}
        </p>
        <div className="mt-2 h-1 w-full rounded bg-slate-100 dark:bg-slate-700" aria-hidden>
          <div className="h-1 rounded bg-siteColors-purple transition-all" style={{ width: `${((step + 1) / steps.length) * 100}%` }} />
        </div>
      </div>

      {current === 'goals' && (
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">{type.step1Title}</h2>
          <p className="mb-4 text-sm text-slate-600 dark:text-slate-300">Διαλέξτε όσα ισχύουν. Αν δεν βρίσκετε κάτι, προχωρήστε και γράψτε το στο επόμενο βήμα.</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {options.map((o) => {
              const on = goals.includes(o.id)
              return (
                <button
                  key={o.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggle(o.id)}
                  className={`flex items-start gap-3 rounded-lg border p-3 text-left transition ${on ? 'border-siteColors-purple bg-siteColors-purple/5' : 'border-slate-200 hover:border-slate-400 dark:border-slate-600 dark:hover:border-slate-400'}`}
                >
                  <span
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border ${on ? 'border-siteColors-purple bg-siteColors-purple text-white' : 'border-slate-400 dark:border-slate-500'}`}
                    aria-hidden
                  >
                    {on && <MdCheck className="h-4 w-4" />}
                  </span>
                  <span className="flex-1">
                    <span className="block font-medium text-slate-900 dark:text-white">{o.label}</span>
                    {o.description && <span className="block text-sm text-slate-600 dark:text-slate-300">{o.description}</span>}
                  </span>
                  <StudyIcon name={o.icon} className="mt-0.5 h-5 w-5 shrink-0 text-slate-400" />
                </button>
              )
            })}
          </div>
        </div>
      )}

      {current === 'description' && (
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Πείτε μας τι χρειάζεστε</h2>
          <p className="mb-3 text-sm text-slate-600 dark:text-slate-300">
            {type.descriptionHint || 'Γράψτε το όπως θα το λέγατε στο τηλέφωνο. Δεν χρειάζονται τεχνικοί όροι.'}
          </p>
          <textarea
            className={`${input} min-h-[180px]`}
            value={description}
            maxLength={5000}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Γράψτε ελεύθερα"
          />
        </div>
      )}

      {current === 'details' && (
        <div className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">{type.showSpace ? 'Ο χώρος' : 'Λίγες λεπτομέρειες'}</h2>
          <p className="text-sm text-slate-600 dark:text-slate-300">Όλα προαιρετικά, εκτός αν έχουν αστερίσκο.</p>
          {type.fields.map((f) => (
            <div key={f.key}>
              {f.type === 'checkbox' ? (
                <label className="flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-100">
                  <input type="checkbox" checked={!!answers[f.key]} onChange={(e) => setAnswers({ ...answers, [f.key]: e.target.checked })} />
                  {f.label}
                  {f.required ? ' *' : ''}
                </label>
              ) : (
                <>
                  <label className={label} htmlFor={`st-f-${f.key}`}>
                    {f.label}
                    {f.required ? ' *' : ''}
                  </label>
                  {f.type === 'select' ? (
                    <select id={`st-f-${f.key}`} className={input} value={String(answers[f.key] ?? '')} onChange={(e) => setAnswers({ ...answers, [f.key]: e.target.value })}>
                      <option value="">—</option>
                      {(f.options ?? []).map((o) => (
                        <option key={o} value={o}>{o}</option>
                      ))}
                    </select>
                  ) : f.type === 'textarea' ? (
                    <textarea id={`st-f-${f.key}`} className={`${input} min-h-[90px]`} maxLength={3000} value={String(answers[f.key] ?? '')} onChange={(e) => setAnswers({ ...answers, [f.key]: e.target.value })} />
                  ) : (
                    <input
                      id={`st-f-${f.key}`}
                      className={f.type === 'number' ? `${input} max-w-[10rem]` : input}
                      inputMode={f.type === 'number' ? 'numeric' : undefined}
                      maxLength={300}
                      value={String(answers[f.key] ?? '')}
                      onChange={(e) => setAnswers({ ...answers, [f.key]: e.target.value })}
                    />
                  )}
                </>
              )}
              {f.help && <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{f.help}</p>}
            </div>
          ))}
          {type.showSpace && (
          <>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={label} htmlFor="st-type">Τύπος χώρου</label>
              <select id="st-type" className={input} value={space.type} onChange={(e) => setSpace({ ...space, type: e.target.value })}>
                <option value="">—</option>
                {SPACE_TYPES.map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={label} htmlFor="st-sqm">Τετραγωνικά</label>
                <input id="st-sqm" className={input} inputMode="numeric" value={space.sqm} onChange={(e) => setSpace({ ...space, sqm: e.target.value })} />
              </div>
              <div>
                <label className={label} htmlFor="st-floors">Όροφοι</label>
                <input id="st-floors" className={input} inputMode="numeric" value={space.floors} onChange={(e) => setSpace({ ...space, floors: e.target.value })} />
              </div>
            </div>
          </div>
          <div>
            <span className={label}>Αυλή / εξωτερικός χώρος</span>
            <div className="flex gap-4 text-slate-800 dark:text-slate-100">
              {[['yes', 'Ναι'], ['no', 'Όχι'], ['', 'Δεν ισχύει']].map(([k, v]) => (
                <label key={k} className="flex items-center gap-2">
                  <input type="radio" name="st-yard" checked={space.yard === k} onChange={() => setSpace({ ...space, yard: k as any })} /> {v}
                </label>
              ))}
            </div>
          </div>
          <div>
            <label className={label} htmlFor="st-existing">Τι υπάρχει ήδη;</label>
            <input id="st-existing" className={input} value={space.existing} onChange={(e) => setSpace({ ...space, existing: e.target.value })} />
          </div>
          </>
          )}
          {type.filesEnabled && (
          <div>
            <span className={label}>Αρχεία (προαιρετικά)</span>
            <p className="mb-2 text-sm text-slate-600 dark:text-slate-300">
              {type.filesHint || 'Κάτοψη, φωτογραφίες ή ό,τι άλλο μας βοηθά.'} Έως {MAX_FILES} αρχεία, {MAX_FILE_MB} MB το καθένα.
            </p>
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 px-4 py-2 font-medium text-slate-800 hover:bg-slate-50 dark:border-slate-500 dark:text-white dark:hover:bg-slate-700">
              <MdAttachFile className="h-5 w-5" aria-hidden="true" /> Προσθήκη αρχείων
              <input type="file" multiple accept={ACCEPT} className="hidden" onChange={(e) => { addFiles(e.target.files); e.target.value = '' }} />
            </label>
            {files.length > 0 && (
              <ul className="mt-3 space-y-1 text-sm">
                {files.map((f, i) => (
                  <li key={`${f.name}-${i}`} className="flex items-center justify-between rounded bg-slate-50 px-3 py-1 dark:bg-slate-700">
                    <span className="truncate text-slate-800 dark:text-slate-100">{f.name}</span>
                    <button type="button" className="ml-3 text-red-600 hover:underline" onClick={() => setFiles(files.filter((_, j) => j !== i))}>
                      αφαίρεση
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
              Τα αρχεία τα βλέπει μόνο η ομάδα μας, δεν δημοσιεύονται πουθενά και διαγράφονται αυτόματα μετά από 6 μήνες.
            </p>
          </div>
          )}
        </div>
      )}

      {current === 'contact' && (
        <div className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Πώς να επικοινωνήσουμε μαζί σας</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={label} htmlFor="st-name">Ονοματεπώνυμο *</label>
              <input id="st-name" className={input} autoComplete="name" value={contact.name} onChange={(e) => setContact({ ...contact, name: e.target.value })} />
            </div>
            <div>
              <label className={label} htmlFor="st-email">Email *</label>
              <input id="st-email" type="email" className={input} autoComplete="email" value={contact.email} onChange={(e) => setContact({ ...contact, email: e.target.value })} />
            </div>
            <div>
              <label className={label} htmlFor="st-phone">Τηλέφωνο{contact.prefersCall ? ' *' : ''}</label>
              <input id="st-phone" type="tel" className={input} autoComplete="tel" value={contact.phone} onChange={(e) => setContact({ ...contact, phone: e.target.value })} />
            </div>
            <div>
              <label className={label} htmlFor="st-area">Περιοχή</label>
              <input id="st-area" className={input} value={contact.area} onChange={(e) => setContact({ ...contact, area: e.target.value })} placeholder="Π.χ. Γλυφάδα, Θεσσαλονίκη" />
            </div>
          </div>
          <div>
            <label className={label} htmlFor="st-budget">Ενδεικτικός προϋπολογισμός</label>
            <select id="st-budget" className={input} value={contact.budget} onChange={(e) => setContact({ ...contact, budget: e.target.value })}>
              {BUDGETS.map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
          </div>
          <label className="flex items-start gap-3 rounded-lg border border-slate-200 p-3 dark:border-slate-600">
            <input type="checkbox" className="mt-1" checked={contact.prefersCall} onChange={(e) => setContact({ ...contact, prefersCall: e.target.checked })} />
            <span>
              <span className="flex items-center gap-1.5 font-medium text-slate-900 dark:text-white">
                <MdOutlinePhone className="h-5 w-5 text-slate-500" aria-hidden="true" /> Προτιμώ να με πάρετε τηλέφωνο
              </span>
              <span className="block text-sm text-slate-600 dark:text-slate-300">Μιλάμε πρώτα και μετά σας στέλνουμε την πρόταση γραπτώς.</span>
            </span>
          </label>
          {contact.prefersCall && (
            <div>
              <label className={label} htmlFor="st-calltime">Πότε σας βολεύει;</label>
              <input id="st-calltime" className={input} value={contact.callTime} onChange={(e) => setContact({ ...contact, callTime: e.target.value })} placeholder="Π.χ. καθημερινές μετά τις 17:00" />
            </div>
          )}
          {/* honeypot */}
          <input type="text" name="website" tabIndex={-1} autoComplete="off" value={contact.website} onChange={(e) => setContact({ ...contact, website: e.target.value })} className="hidden" aria-hidden />
          <label className="flex items-start gap-3 text-sm text-slate-700 dark:text-slate-200">
            <input type="checkbox" className="mt-1" checked={contact.consent} onChange={(e) => setContact({ ...contact, consent: e.target.checked })} />
            <span>
              Συμφωνώ να χρησιμοποιηθούν τα στοιχεία{type.filesEnabled ? ' και τα αρχεία' : ''} που στέλνω μόνο για τη μελέτη του αιτήματός μου και την πρόταση.
              {type.filesEnabled ? ' Τα αρχεία διαγράφονται αυτόματα μετά από 6 μήνες.' : ''} *
            </span>
          </label>
        </div>
      )}

      {error && (
        <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-900/30 dark:text-red-200">
          {error}
        </p>
      )}

      <div className="mt-6 flex items-center justify-between gap-3">
        {step > 0 ? (
          <button type="button" onClick={() => { setError(null); setStep(step - 1) }} className="rounded-lg px-4 py-2 font-medium text-slate-700 ring-1 ring-slate-300 hover:bg-slate-50 dark:text-white dark:ring-slate-500 dark:hover:bg-slate-700">
            Πίσω
          </button>
        ) : (
          <span />
        )}
        {step < steps.length - 1 ? (
          <button type="button" onClick={goNext} className="rounded-lg bg-siteColors-purple px-5 py-2 font-semibold text-white hover:opacity-90 disabled:opacity-50">
            Συνέχεια
          </button>
        ) : (
          <button type="button" disabled={sending} onClick={submit} className="rounded-lg bg-siteColors-purple px-5 py-2 font-semibold text-white hover:opacity-90 disabled:opacity-50">
            {sending ? 'Αποστολή…' : 'Αποστολή αιτήματος'}
          </button>
        )}
      </div>
    </div>
  )
}
