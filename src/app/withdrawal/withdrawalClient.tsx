'use client'
// (2026-12-13) Φόρμα δήλωσης υπαναχώρησης σε δύο βήματα:
//   1. Δήλωση: ονοματεπώνυμο, email, αριθμός παραγγελίας, (προαιρετικά) προϊόντα,
//      τηλέφωνο, αιτία. Με αριθμό + email φέρνουμε τα προϊόντα της παραγγελίας.
//   2. Έλεγχος στοιχείων → κουμπί «Επιβεβαίωση υπαναχώρησης».
// Η υποβολή δεν μπλοκάρεται ποτέ: αν η παραγγελία δεν βρεθεί, ο πελάτης γράφει
// ελεύθερα τα προϊόντα και η δήλωση καταγράφεται κανονικά.
import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { FaCheckCircle, FaPrint } from 'react-icons/fa'
import { AiOutlineLoading3Quarters } from 'react-icons/ai'

interface OrderItem {
    key: string
    name: string
    mpn: string | null
    quantity: number
}

interface LookupResult {
    found: boolean
    orderNumber?: string
    orderDate?: string
    deliveredAt?: string | null
    customerName?: string | null
    items?: OrderItem[]
    previousRequests?: number
}

interface SubmitResult {
    ok: boolean
    reference: string
    submittedAt: string
    emailed: boolean
    matched: boolean
    statement: string
}

type Step = 'form' | 'review' | 'done'

const inputCls =
    'w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-gray-900 focus:border-siteColors-purple focus:outline-none focus:ring-2 focus:ring-siteColors-purple/30 dark:border-slate-600 dark:bg-slate-800 dark:text-white'
const labelCls = 'block text-sm font-semibold text-gray-800 dark:text-slate-200 mb-1'

const fmtDate = (s?: string | null, withTime = false) =>
    s
        ? new Intl.DateTimeFormat('el-GR', {
              day: 'numeric',
              month: 'long',
              year: 'numeric',
              ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
              timeZone: 'Europe/Athens',
          }).format(new Date(s))
        : ''

const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim())

export default function WithdrawalClient({ sessionEmail }: { sessionEmail: string | null }) {
    const params = useSearchParams()
    const [step, setStep] = useState<Step>('form')

    const [orderNumber, setOrderNumber] = useState(() => (params.get('order') ?? '').replace(/^#/, ''))
    const [email, setEmail] = useState(sessionEmail ?? '')
    const [fullName, setFullName] = useState('')
    const [phone, setPhone] = useState('')
    const [reason, setReason] = useState('')
    const [itemsText, setItemsText] = useState('')
    const [website, setWebsite] = useState('') // honeypot

    const [lookup, setLookup] = useState<LookupResult | null>(null)
    const [lookupBusy, setLookupBusy] = useState(false)
    const [selected, setSelected] = useState<Record<string, number>>({})

    const [error, setError] = useState<string | null>(null)
    const [busy, setBusy] = useState(false)
    const [result, setResult] = useState<SubmitResult | null>(null)
    const topRef = useRef<HTMLDivElement>(null)

    const items = lookup?.found ? lookup.items ?? [] : []
    const chosen = useMemo(
        () => items.filter((i) => (selected[i.key] ?? 0) > 0).map((i) => ({ ...i, quantity: selected[i.key] })),
        [items, selected]
    )
    const wholeOrder = items.length > 0 && items.every((i) => (selected[i.key] ?? 0) >= i.quantity)

    const scrollTop = () => topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })

    async function doLookup(silent = false) {
        setError(null)
        if (!orderNumber.trim() || (!isEmail(email) && !sessionEmail)) {
            if (!silent) setError('Συμπληρώστε τον αριθμό της παραγγελίας και το email της παραγγελίας.')
            return
        }
        setLookupBusy(true)
        try {
            const res = await fetch('/api/withdrawal', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'lookup', orderNumber, email }),
            })
            const data = await res.json().catch(() => ({}))
            if (!res.ok) {
                if (!silent) setError(data?.error || 'Η αναζήτηση απέτυχε. Μπορείτε να συνεχίσετε συμπληρώνοντας τα προϊόντα.')
                setLookup({ found: false })
                return
            }
            setLookup(data)
            if (data?.found) {
                setSelected(Object.fromEntries((data.items ?? []).map((i: OrderItem) => [i.key, i.quantity])))
                if (!fullName && data.customerName) setFullName(data.customerName)
            }
        } catch {
            if (!silent) setError('Η αναζήτηση απέτυχε. Μπορείτε να συνεχίσετε συμπληρώνοντας τα προϊόντα.')
            setLookup({ found: false })
        } finally {
            setLookupBusy(false)
        }
    }

    // Από «Οι παραγγελίες μου» (?order=…) με σύνδεση: φέρνουμε αμέσως τα προϊόντα
    useEffect(() => {
        if (orderNumber && (sessionEmail || isEmail(email))) doLookup(true)
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    // Αλλαγή αριθμού/email → η προηγούμενη αναζήτηση δεν ισχύει
    const resetLookup = () => {
        if (lookup) {
            setLookup(null)
            setSelected({})
        }
    }

    function goReview(e: React.FormEvent) {
        e.preventDefault()
        setError(null)
        if (fullName.trim().length < 3) return setError('Συμπληρώστε το ονοματεπώνυμό σας.')
        if (!isEmail(email)) return setError('Συμπληρώστε ένα έγκυρο email — εκεί θα λάβετε τη βεβαίωση.')
        if (!orderNumber.trim()) return setError('Συμπληρώστε τον αριθμό της παραγγελίας.')
        if (lookup?.found && chosen.length === 0) return setError('Επιλέξτε τουλάχιστον ένα προϊόν.')
        setStep('review')
        scrollTop()
    }

    async function confirm() {
        setBusy(true)
        setError(null)
        try {
            const res = await fetch('/api/withdrawal', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'submit',
                    fullName,
                    email,
                    phone,
                    orderNumber,
                    items: lookup?.found ? chosen.map((i) => ({ key: i.key, quantity: i.quantity })) : undefined,
                    itemsText: lookup?.found ? undefined : itemsText,
                    reason,
                    website,
                }),
            })
            const data = await res.json().catch(() => ({}))
            if (!res.ok || !data?.ok) {
                setError(data?.error || 'Η υποβολή απέτυχε. Δοκιμάστε ξανά ή στείλτε μας τη δήλωση με email.')
                return
            }
            setResult(data)
            setStep('done')
            scrollTop()
        } catch {
            setError('Η υποβολή απέτυχε. Ελέγξτε τη σύνδεσή σας και δοκιμάστε ξανά.')
        } finally {
            setBusy(false)
        }
    }

    const errorBox = error && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-800 dark:bg-red-900/20 dark:text-red-300">
            {error}
        </div>
    )

    // ── 3. Ολοκληρώθηκε ──────────────────────────────────────────────────
    if (step === 'done' && result) {
        return (
            <div ref={topRef} className="mt-8 rounded-xl border border-green-200 bg-white p-5 sm:p-6 dark:border-green-800 dark:bg-slate-900">
                <div className="flex items-start gap-3">
                    <FaCheckCircle className="mt-1 h-6 w-6 shrink-0 text-green-600 dark:text-green-400" aria-hidden />
                    <div>
                        <h2 className="text-xl font-bold text-gray-900 dark:text-white">Η δήλωση υπαναχώρησης καταχωρήθηκε</h2>
                        <p className="mt-1 text-gray-700 dark:text-slate-300">
                            Ημερομηνία και ώρα υποβολής: <strong>{fmtDate(result.submittedAt, true)}</strong>
                        </p>
                        <p className="text-gray-700 dark:text-slate-300">
                            Κωδικός δήλωσης: <strong className="font-mono">{result.reference}</strong>
                        </p>
                    </div>
                </div>
                <p className="mt-4 text-sm text-gray-700 dark:text-slate-300">
                    {result.emailed
                        ? <>Σας στείλαμε βεβαίωση παραλαβής στο <strong>{email}</strong>. Αν δεν τη βλέπετε, ελέγξτε και τα ανεπιθύμητα.</>
                        : <>Η δήλωσή σας καταχωρήθηκε, αλλά το email βεβαίωσης δεν στάλθηκε αυτή τη στιγμή — θα σας το στείλουμε σύντομα. Μπορείτε να εκτυπώσετε ή να αποθηκεύσετε αυτή τη σελίδα ως αποδεικτικό.</>}
                </p>
                <pre className="mt-4 whitespace-pre-wrap rounded-lg border border-gray-200 bg-gray-50 p-4 font-sans text-sm text-gray-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                    {result.statement}
                </pre>
                <p className="mt-4 text-sm text-gray-600 dark:text-slate-400">
                    Η ομάδα μας θα επικοινωνήσει μαζί σας με οδηγίες για την επιστροφή των προϊόντων.
                </p>
                <div className="mt-5 flex flex-wrap gap-3">
                    <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-2 rounded-lg border border-gray-300 px-4 py-2 font-semibold text-gray-800 hover:bg-gray-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800">
                        <FaPrint aria-hidden /> Εκτύπωση
                    </button>
                    <Link href="/" className="rounded-lg bg-siteColors-purple px-4 py-2 font-semibold text-white hover:opacity-90">
                        Αρχική σελίδα
                    </Link>
                </div>
            </div>
        )
    }

    // ── 2. Έλεγχος & επιβεβαίωση ─────────────────────────────────────────
    if (step === 'review') {
        return (
            <div ref={topRef} className="mt-8 space-y-5 rounded-xl border border-gray-200 bg-white p-5 sm:p-6 dark:border-slate-700 dark:bg-slate-900">
                <div>
                    <p className="text-sm font-semibold uppercase tracking-wide text-siteColors-purple dark:text-siteColors-lightblue-light">Βήμα 2 από 2</p>
                    <h2 className="text-xl font-bold text-gray-900 dark:text-white">Ελέγξτε τη δήλωσή σας</h2>
                </div>
                <dl className="grid gap-3 text-sm sm:grid-cols-[180px_1fr]">
                    <dt className="font-semibold text-gray-600 dark:text-slate-400">Ονοματεπώνυμο</dt>
                    <dd className="text-gray-900 dark:text-white">{fullName}</dd>
                    <dt className="font-semibold text-gray-600 dark:text-slate-400">Email για τη βεβαίωση</dt>
                    <dd className="text-gray-900 dark:text-white break-all">{email}</dd>
                    {phone && (
                        <>
                            <dt className="font-semibold text-gray-600 dark:text-slate-400">Τηλέφωνο</dt>
                            <dd className="text-gray-900 dark:text-white">{phone}</dd>
                        </>
                    )}
                    <dt className="font-semibold text-gray-600 dark:text-slate-400">Παραγγελία</dt>
                    <dd className="text-gray-900 dark:text-white">
                        #{lookup?.orderNumber ?? orderNumber.replace(/^#/, '')}
                        {lookup?.orderDate ? ` · ${fmtDate(lookup.orderDate)}` : ''}
                    </dd>
                    <dt className="font-semibold text-gray-600 dark:text-slate-400">Προϊόντα</dt>
                    <dd className="text-gray-900 dark:text-white">
                        {lookup?.found ? (
                            wholeOrder ? (
                                <>Όλη η παραγγελία
                                    <ul className="mt-1 list-disc pl-5 text-gray-700 dark:text-slate-300">
                                        {chosen.map((i) => <li key={i.key}>{i.quantity} × {i.name}</li>)}
                                    </ul>
                                </>
                            ) : (
                                <ul className="list-disc pl-5">
                                    {chosen.map((i) => <li key={i.key}>{i.quantity} × {i.name}</li>)}
                                </ul>
                            )
                        ) : (
                            itemsText || 'Όλα τα προϊόντα της παραγγελίας'
                        )}
                    </dd>
                    {reason && (
                        <>
                            <dt className="font-semibold text-gray-600 dark:text-slate-400">Αιτία</dt>
                            <dd className="text-gray-900 dark:text-white whitespace-pre-wrap">{reason}</dd>
                        </>
                    )}
                </dl>
                <p className="text-sm text-gray-600 dark:text-slate-400">
                    Με το πάτημα του κουμπιού υποβάλλετε τη δήλωση υπαναχώρησης. Θα λάβετε αμέσως βεβαίωση παραλαβής με email.
                </p>
                {errorBox}
                <div className="flex flex-wrap items-center gap-3">
                    <button
                        type="button"
                        onClick={confirm}
                        disabled={busy}
                        className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-6 py-3 text-base font-bold text-white shadow hover:bg-red-700 disabled:opacity-60"
                    >
                        {busy && <AiOutlineLoading3Quarters className="animate-spin" aria-hidden />}
                        Επιβεβαίωση υπαναχώρησης
                    </button>
                    <button type="button" onClick={() => { setStep('form'); setError(null) }} disabled={busy} className="rounded-lg px-4 py-3 font-semibold text-gray-700 underline hover:text-gray-900 dark:text-slate-300 dark:hover:text-white">
                        Πίσω για διόρθωση
                    </button>
                </div>
            </div>
        )
    }

    // ── 1. Δήλωση ────────────────────────────────────────────────────────
    return (
        <form ref={topRef as any} onSubmit={goReview} noValidate className="mt-8 space-y-6 rounded-xl border border-gray-200 bg-white p-5 sm:p-6 dark:border-slate-700 dark:bg-slate-900">
            <div>
                <p className="text-sm font-semibold uppercase tracking-wide text-siteColors-purple dark:text-siteColors-lightblue-light">Βήμα 1 από 2</p>
                <h2 className="text-xl font-bold text-gray-900 dark:text-white">Δήλωση υπαναχώρησης</h2>
            </div>

            <fieldset className="space-y-4">
                <legend className="sr-only">Στοιχεία παραγγελίας</legend>
                <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                        <label htmlFor="wd-order" className={labelCls}>Αριθμός παραγγελίας *</label>
                        <input id="wd-order" className={inputCls} inputMode="numeric" autoComplete="off" value={orderNumber}
                            onChange={(e) => { setOrderNumber(e.target.value); resetLookup() }} placeholder="π.χ. 512" />
                    </div>
                    <div>
                        <label htmlFor="wd-email" className={labelCls}>Email της παραγγελίας *</label>
                        <input id="wd-email" type="email" className={inputCls} autoComplete="email" value={email}
                            onChange={(e) => { setEmail(e.target.value); resetLookup() }} placeholder="το email που δώσατε στην παραγγελία" />
                        <p className="mt-1 text-xs text-gray-500 dark:text-slate-400">Εδώ θα σας στείλουμε τη βεβαίωση παραλαβής.</p>
                    </div>
                </div>

                {!lookup?.found && (
                    <button type="button" onClick={() => doLookup()} disabled={lookupBusy}
                        className="inline-flex items-center gap-2 rounded-lg border border-siteColors-purple px-4 py-2 text-sm font-semibold text-siteColors-purple hover:bg-siteColors-purple hover:text-white disabled:opacity-60 dark:border-siteColors-lightblue-light dark:text-siteColors-lightblue-light">
                        {lookupBusy && <AiOutlineLoading3Quarters className="animate-spin" aria-hidden />}
                        Εμφάνιση προϊόντων της παραγγελίας
                    </button>
                )}

                {lookup?.found && (
                    <div className="rounded-lg border border-gray-200 p-4 dark:border-slate-700">
                        <p className="text-sm text-gray-700 dark:text-slate-300">
                            Παραγγελία <strong>#{lookup.orderNumber}</strong>
                            {lookup.orderDate ? ` · ${fmtDate(lookup.orderDate)}` : ''}
                            {lookup.deliveredAt ? ` · παραδόθηκε ${fmtDate(lookup.deliveredAt)}` : ''}
                        </p>
                        {!!lookup.previousRequests && (
                            <p className="mt-1 text-sm text-amber-700 dark:text-amber-300">
                                Έχετε ήδη υποβάλει δήλωση για αυτή την παραγγελία. Υποβάλετε νέα μόνο αν αφορά άλλα προϊόντα.
                            </p>
                        )}
                        <p className="mt-3 text-sm font-semibold text-gray-800 dark:text-slate-200">Ποια προϊόντα αφορά η υπαναχώρηση;</p>
                        <ul className="mt-2 divide-y divide-gray-100 dark:divide-slate-700">
                            {items.map((i) => {
                                const qty = selected[i.key] ?? 0
                                return (
                                    <li key={i.key} className="flex flex-wrap items-center gap-3 py-2">
                                        <label className="flex min-w-0 flex-1 items-center gap-3 text-sm text-gray-900 dark:text-white">
                                            <input type="checkbox" className="h-5 w-5 accent-siteColors-purple" checked={qty > 0}
                                                onChange={(e) => setSelected((s) => ({ ...s, [i.key]: e.target.checked ? i.quantity : 0 }))} />
                                            <span className="min-w-0">{i.name}</span>
                                        </label>
                                        {i.quantity > 1 && qty > 0 && (
                                            <label className="flex items-center gap-2 text-sm text-gray-600 dark:text-slate-300">
                                                Τεμάχια
                                                <select className="rounded border border-gray-300 bg-white px-2 py-1 dark:border-slate-600 dark:bg-slate-800" value={qty}
                                                    onChange={(e) => setSelected((s) => ({ ...s, [i.key]: Number(e.target.value) }))}>
                                                    {Array.from({ length: i.quantity }, (_, n) => n + 1).map((n) => (
                                                        <option key={n} value={n}>{n} από {i.quantity}</option>
                                                    ))}
                                                </select>
                                            </label>
                                        )}
                                    </li>
                                )
                            })}
                        </ul>
                    </div>
                )}

                {lookup && !lookup.found && (
                    <div className="space-y-3">
                        <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-900/20 dark:text-amber-200">
                            Δεν βρήκαμε παραγγελία με αυτόν τον αριθμό και αυτό το email. Ελέγξτε τα στοιχεία — ή συνεχίστε
                            γράφοντας ποια προϊόντα αφορά η δήλωση· θα την καταχωρήσουμε κανονικά.
                        </p>
                        <div>
                            <label htmlFor="wd-items" className={labelCls}>Προϊόντα (αν δεν γράψετε, η δήλωση αφορά όλη την παραγγελία)</label>
                            <textarea id="wd-items" rows={2} className={inputCls} value={itemsText} maxLength={1000}
                                onChange={(e) => setItemsText(e.target.value)} />
                        </div>
                    </div>
                )}
            </fieldset>

            <fieldset className="space-y-4">
                <legend className="sr-only">Στοιχεία επικοινωνίας</legend>
                <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                        <label htmlFor="wd-name" className={labelCls}>Ονοματεπώνυμο *</label>
                        <input id="wd-name" className={inputCls} autoComplete="name" value={fullName} maxLength={120}
                            onChange={(e) => setFullName(e.target.value)} />
                    </div>
                    <div>
                        <label htmlFor="wd-phone" className={labelCls}>Τηλέφωνο (προαιρετικό)</label>
                        <input id="wd-phone" type="tel" className={inputCls} autoComplete="tel" value={phone} maxLength={30}
                            onChange={(e) => setPhone(e.target.value)} />
                    </div>
                </div>
                <div>
                    <label htmlFor="wd-reason" className={labelCls}>Αιτία (προαιρετικό — δεν είστε υποχρεωμένοι να τη δηλώσετε)</label>
                    <textarea id="wd-reason" rows={3} className={inputCls} value={reason} maxLength={2000}
                        onChange={(e) => setReason(e.target.value)} />
                </div>
                {/* Honeypot — κρυφό για τους ανθρώπους */}
                <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
                    <label>Website<input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} /></label>
                </div>
            </fieldset>

            {errorBox}

            <button type="submit" className="rounded-lg bg-siteColors-purple px-6 py-3 text-base font-bold text-white shadow hover:opacity-90">
                Συνέχεια
            </button>
        </form>
    )
}
