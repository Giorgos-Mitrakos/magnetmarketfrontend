'use client'
// (2026-11-26) «Άντληση από ΑΑΔΕ»: στοιχεία επιχείρησης από το μητρώο της ΑΑΔΕ (RgWsPublic2).
// (2026-12-14) Ο πελάτης γράφει ΜΟΝΟ το Α.Φ.Μ.: ο έλεγχος γίνεται μόνος του μόλις το Α.Φ.Μ. είναι
// έγκυρο, και επωνυμία / Δ.Ο.Υ. / δραστηριότητα / διεύθυνση (με Νομό / Πόλη / Τ.Κ. από τις λίστες
// μας) μπαίνουν κλειδωμένα στη φόρμα. Ανενεργό Α.Φ.Μ. → όχι τιμολόγιο. Αν η ΑΑΔΕ δεν απαντά ή δεν
// βρει το Α.Φ.Μ., ο πελάτης τα συμπληρώνει χειροκίνητα (τα ελέγχουμε εμείς πριν την έκδοση).
// Ο server ξαναρωτά την ΑΑΔΕ στην παραγγελία — ό,τι κι αν σταλεί, γράφονται τα στοιχεία της ΑΑΔΕ.
import { useCallback, useEffect, useRef, useState } from 'react'

export type AadeStatus = 'idle' | 'loading' | 'ok' | 'inactive' | 'not_found' | 'unavailable' | 'limited'

export interface AadeBusiness {
    status: AadeStatus
    afm: string
    name: string | null
    doy: string | null
    isActive: boolean
    businessActivity: string | null
    street: string | null
    city: string | null
    zipCode: string | null
    /** Νομός / Πόλη / Τ.Κ. από τις λίστες του site (null = ο Τ.Κ. της ΑΑΔΕ δεν βρέθηκε) */
    address: { state: string; city: string; zipCode: string } | null
}

type Props = {
    /** Το ΑΦΜ της φόρμας (κανονικοποιημένο) */
    afm: string
    /** true όταν το ΑΦΜ έχει σωστό ψηφίο ελέγχου */
    valid: boolean
    onResult: (b: AadeBusiness) => void
}

const emptyResult = (afm: string, status: AadeStatus): AadeBusiness => ({
    status, afm, name: null, doy: null, isActive: true, businessActivity: null,
    street: null, city: null, zipCode: null, address: null,
})

export default function AadeLookupButton({ afm, valid, onResult }: Props) {
    const [loading, setLoading] = useState(false)
    const [message, setMessage] = useState<{ type: 'ok' | 'warn' | 'error'; text: string } | null>(null)
    const [canRetry, setCanRetry] = useState(false)
    const lastAfm = useRef<string | null>(null)
    const onResultRef = useRef(onResult)
    useEffect(() => { onResultRef.current = onResult }, [onResult])

    const lookup = useCallback(async (value: string) => {
        lastAfm.current = value
        setLoading(true)
        setMessage(null)
        setCanRetry(false)
        onResultRef.current(emptyResult(value, 'loading'))
        try {
            const res = await fetch(`/api/storefront/business-lookup?afm=${encodeURIComponent(value)}`)
            const data = await res.json().catch(() => ({}))
            if (lastAfm.current !== value) return // άλλαξε το ΑΦΜ στο μεταξύ
            if (data?.found) {
                const b = { ...emptyResult(value, data.status === 'inactive' ? 'inactive' : 'ok'), ...data, afm: value } as AadeBusiness
                b.status = data.status === 'inactive' || data.isActive === false ? 'inactive' : 'ok'
                onResultRef.current(b)
                if (b.status === 'inactive') {
                    setMessage({ type: 'error', text: 'Η ΑΑΔΕ εμφανίζει το Α.Φ.Μ. ως ανενεργό (διακοπή εργασιών), οπότε δεν μπορεί να εκδοθεί τιμολόγιο. Επιλέξτε απόδειξη ή άλλο Α.Φ.Μ.' })
                } else {
                    const where = [b.zipCode, b.city].filter(Boolean).join(' ')
                    setMessage({
                        type: 'ok',
                        text: b.address || !where
                            ? 'Τα στοιχεία του τιμολογίου συμπληρώθηκαν από την ΑΑΔΕ.'
                            : `Τα στοιχεία συμπληρώθηκαν από την ΑΑΔΕ. Επιλέξτε Νομό / Πόλη / Τ.Κ. (ΑΑΔΕ: ${where}).`,
                    })
                }
                return
            }
            const status: AadeStatus = data?.status === 'not_found' ? 'not_found' : data?.status === 'limited' ? 'limited' : 'unavailable'
            onResultRef.current(emptyResult(value, status))
            setCanRetry(status !== 'not_found')
            setMessage({
                type: status === 'not_found' ? 'error' : 'warn',
                text: data?.message || 'Η ΑΑΔΕ δεν απαντά αυτή τη στιγμή. Συμπληρώστε τα στοιχεία χειροκίνητα — θα τα ελέγξουμε πριν την έκδοση του τιμολογίου.',
            })
        } catch {
            if (lastAfm.current !== value) return
            onResultRef.current(emptyResult(value, 'unavailable'))
            setCanRetry(true)
            setMessage({ type: 'warn', text: 'Η ΑΑΔΕ δεν απαντά αυτή τη στιγμή. Συμπληρώστε τα στοιχεία χειροκίνητα — θα τα ελέγξουμε πριν την έκδοση του τιμολογίου.' })
        } finally {
            if (lastAfm.current === value) setLoading(false)
        }
    }, [])

    // Αυτόματος έλεγχος μόλις το ΑΦΜ γίνει έγκυρο (και σε κάθε αλλαγή του)
    useEffect(() => {
        if (!valid) {
            if (lastAfm.current !== null) {
                lastAfm.current = null
                setLoading(false)
                setMessage(null)
                setCanRetry(false)
            }
            return
        }
        if (lastAfm.current === afm) return
        const t = setTimeout(() => lookup(afm), 300)
        return () => clearTimeout(t)
    }, [afm, valid, lookup])

    return (
        <div>
            {!valid && (
                <small className="text-xs text-slate-500 dark:text-slate-400">
                    Γράψτε το Α.Φ.Μ. — τα υπόλοιπα στοιχεία του τιμολογίου συμπληρώνονται αυτόματα από την ΑΑΔΕ.
                </small>
            )}
            {loading && (
                <p role="status" className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
                    <span className="h-4 w-4 animate-spin rounded-full border-b-2 border-siteColors-purple" aria-hidden="true" />
                    Αναζήτηση στην ΑΑΔΕ…
                </p>
            )}
            {message && !loading && (
                <p
                    role="status"
                    className={`text-sm ${message.type === 'ok' ? 'text-green-700 dark:text-green-300' : message.type === 'warn' ? 'text-amber-700 dark:text-amber-300' : 'text-red-600 dark:text-red-400'}`}
                >
                    {message.text}
                </p>
            )}
            {canRetry && !loading && valid && (
                <button
                    type="button"
                    onClick={() => lookup(afm)}
                    className="mt-2 inline-flex items-center gap-2 rounded-lg border border-siteColors-purple px-4 py-2 text-sm font-semibold text-siteColors-purple hover:bg-siteColors-purple hover:text-white dark:border-slate-300 dark:text-slate-200"
                >
                    Δοκιμή ξανά στην ΑΑΔΕ
                </button>
            )}
        </div>
    )
}
