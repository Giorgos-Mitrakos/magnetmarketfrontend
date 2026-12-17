// (2026-12-17) Παραλαβή από σημείο ACS — κάτω από τον τρόπο αποστολής ACS, με την ίδια χρέωση:
//  - «Στη διεύθυνσή μου» (προεπιλογή)
//  - «Από κατάστημα ACS»: το κατάστημα που εξυπηρετεί τον Τ.Κ. παράδοσης (η ACS το ορίζει)
//  - «ACS Smartpoint locker»: αναζήτηση / λίστα με τα lockers του νομού· χωρίς αντικαταβολή, 1 δέμα
// Οι λίστες έρχονται από το Strapi (που ρωτά την ACS) μέσω του /api/storefront/acs-points.
"use client"
import { useEffect, useMemo, useState } from "react"
import useSWR from "swr"
import { useFormikContext, FormikValues } from "formik"
import { useCheckout } from "@/context/checkout"
import { AcsPoint, AcsPointChoice } from "@/lib/interfaces/shipping"

const fetcher = async (url: string) => {
    const res = await fetch(url)
    const json = await res.json().catch(() => null)
    if (!res.ok) throw new Error(json?.message || `Σφάλμα ${res.status}`)
    return json
}

const hoursText = (p: Pick<AcsPoint, "hours" | "hoursSaturday">) =>
    [p.hours && `Δευ–Παρ ${p.hours}`, p.hoursSaturday && `Σάβ ${p.hoursSaturday}`].filter(Boolean).join(" · ")

const Option = ({ id, checked, onSelect, title, subtitle }: {
    id: string
    checked: boolean
    onSelect: () => void
    title: string
    subtitle?: string
}) => (
    <label
        htmlFor={id}
        className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors ${
            checked
                ? "border-siteColors-purple bg-white dark:bg-slate-800"
                : "border-gray-200 bg-white hover:border-gray-300 dark:border-slate-600 dark:bg-slate-800"
        }`}
    >
        <input
            type="radio"
            name="acs-point-kind"
            id={id}
            checked={checked}
            onChange={onSelect}
            className="mt-0.5 h-4 w-4 shrink-0 accent-siteColors-purple"
        />
        <span>
            <span className="block text-sm font-medium text-gray-900 dark:text-white">{title}</span>
            {subtitle && <span className="block text-xs text-gray-600 dark:text-gray-300">{subtitle}</span>}
        </span>
    </label>
)

const AcsPointPicker = ({ kinds = ["store", "locker"] }: { kinds?: ("store" | "locker")[] }) => {
    const { checkout, dispatch } = useCheckout()
    const { setFieldValue } = useFormikContext<FormikValues>()
    const a = checkout.addresses
    const delivery = a?.different_shipping ? a.shipping : a?.billing
    const zip = String(delivery?.zipCode ?? "").replace(/\D/g, "")
    const state = String(delivery?.state ?? "")
    // Επιλογή που δεν επιτρέπεται πια (π.χ. κλειστά lockers) → παράδοση στη διεύθυνση
    const point = checkout.acsPoint && kinds.includes(checkout.acsPoint.kind) ? checkout.acsPoint : null
    const kind: "address" | "store" | "locker" = point?.kind ?? "address"

    const choose = (next: AcsPointChoice | null) => {
        // Locker χωρίς αντικαταβολή: ο reducer αφαιρεί την αντικαταβολή — και η φόρμα μαζί
        if (next?.kind === "locker" && checkout.paymentMethod?.attributes?.method === "cash_on_delivery") {
            setFieldValue("paymentMethod", "")
            setFieldValue("paymentMethodId", null)
            setFieldValue("installments", 1)
        }
        dispatch({ type: "SET_ACS_POINT", payload: next })
    }

    // Κατάστημα ACS του Τ.Κ. παράδοσης
    const { data: storeData, isLoading: storeLoading } = useSWR(
        kind === "store" && /^\d{5}$/.test(zip) ? `/api/storefront/acs-points?type=store&zip=${zip}` : null,
        fetcher,
        { revalidateOnFocus: false }
    )
    const store: AcsPoint | null = storeData?.store ?? null
    useEffect(() => {
        if (kind !== "store" || !store) return
        if (point?.id === store.id) return
        dispatch({ type: "SET_ACS_POINT", payload: { kind: "store", id: store.id, name: store.name, address: store.address, zip: store.zip, city: store.city } })
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [kind, store?.id])

    // Lockers: αναζήτηση με καθυστέρηση 300ms
    const [q, setQ] = useState("")
    const [debounced, setDebounced] = useState("")
    useEffect(() => {
        const t = setTimeout(() => setDebounced(q.trim()), 300)
        return () => clearTimeout(t)
    }, [q])
    const lockersUrl = useMemo(() => {
        if (kind !== "locker") return null
        const p = new URLSearchParams({ type: "lockers", zip, state })
        if (debounced) p.set("q", debounced)
        return `/api/storefront/acs-points?${p.toString()}`
    }, [kind, zip, state, debounced])
    const { data: lockersData, error: lockersError, isLoading: lockersLoading } = useSWR(lockersUrl, fetcher, {
        revalidateOnFocus: false,
        keepPreviousData: true,
    })
    const lockers: AcsPoint[] = lockersData?.points ?? []

    return (
        <div className="mt-3 space-y-2 rounded-lg border border-gray-200 bg-gray-50 p-3 dark:border-slate-600 dark:bg-slate-900/40">
            <div className="text-sm font-semibold text-gray-900 dark:text-white">Πού θα την παραλάβετε;</div>

            <Option
                id="acs-point-address"
                checked={kind === "address"}
                onSelect={() => choose(null)}
                title="Στη διεύθυνσή μου"
                subtitle={delivery?.street ? `${delivery.street}, ${delivery.zipCode ?? ""} ${delivery.city ?? ""}` : undefined}
            />

            {kinds.includes("store") && <>
            <Option
                id="acs-point-store"
                checked={kind === "store"}
                onSelect={() => choose({ kind: "store", id: null })}
                title="Από κατάστημα ACS"
                subtitle="Από το κατάστημα ACS της περιοχής σας — σας ειδοποιεί η ACS όταν φτάσει"
            />
            {kind === "store" && (
                <div className="ml-7 rounded-md bg-white p-3 text-sm text-gray-700 dark:bg-slate-800 dark:text-gray-200">
                    {!/^\d{5}$/.test(zip) ? (
                        <span>Συμπληρώστε Τ.Κ. στη διεύθυνση για να δείτε το κατάστημα.</span>
                    ) : storeLoading ? (
                        <span>Αναζήτηση καταστήματος…</span>
                    ) : store ? (
                        <>
                            <div className="font-medium text-gray-900 dark:text-white">{/^acs\b/i.test(store.name) ? store.name : `ACS ${store.name}`}</div>
                            {store.address && <div>{store.address}</div>}
                            {hoursText(store) && <div className="text-xs text-gray-500 dark:text-gray-400">{hoursText(store)}</div>}
                        </>
                    ) : (
                        <span>Η αποστολή θα παραδοθεί στο κατάστημα ACS που εξυπηρετεί τον Τ.Κ. {zip}.</span>
                    )}
                </div>
            )}
            </>}

            {kinds.includes("locker") && <>
            <Option
                id="acs-point-locker"
                checked={kind === "locker"}
                onSelect={() => choose({ kind: "locker", id: null })}
                title="ACS Smartpoint locker"
                subtitle="Παραλαβή όποτε θέλετε με κωδικό στο κινητό · χωρίς αντικαταβολή · για δέματα που χωρούν σε θυρίδα"
            />
            {kind === "locker" && (
                <div className="ml-7 space-y-2">
                    <input
                        type="search"
                        value={q}
                        onChange={(e) => setQ(e.target.value)}
                        placeholder="Αναζήτηση: περιοχή, οδός ή Τ.Κ."
                        aria-label="Αναζήτηση ACS Smartpoint locker"
                        className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-siteColors-purple focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-white"
                    />
                    {point?.kind === "locker" && point.id && (
                        <div className="rounded-md border border-siteColors-purple bg-purple-50 p-2 text-sm dark:bg-slate-700">
                            <span className="font-medium text-gray-900 dark:text-white">Επιλέξατε: {point.name}</span>
                            {point.address && <span className="block text-gray-700 dark:text-gray-200">{point.address}</span>}
                        </div>
                    )}
                    {point?.kind === "locker" && !point.id && (
                        <div className="text-sm font-medium text-red-600 dark:text-red-400" role="alert">Επιλέξτε locker από τη λίστα.</div>
                    )}
                    {lockersError ? (
                        <div className="text-sm text-red-600 dark:text-red-400">{lockersError.message}</div>
                    ) : lockersLoading && !lockers.length ? (
                        <div className="text-sm text-gray-600 dark:text-gray-300">Φόρτωση lockers…</div>
                    ) : !lockers.length ? (
                        <div className="text-sm text-gray-600 dark:text-gray-300">Δεν βρέθηκαν lockers — δοκιμάστε άλλη αναζήτηση.</div>
                    ) : (
                        <ul className="max-h-72 divide-y divide-gray-200 overflow-y-auto rounded-md border border-gray-200 bg-white dark:divide-slate-700 dark:border-slate-600 dark:bg-slate-800">
                            {lockers.map((l) => {
                                const selected = point?.kind === "locker" && point.id === l.id
                                return (
                                    <li key={l.id}>
                                        <button
                                            type="button"
                                            onClick={() => choose({ kind: "locker", id: l.id, name: l.name, address: l.address, zip: l.zip, city: l.city })}
                                            aria-pressed={selected}
                                            className={`block w-full px-3 py-2 text-left text-sm transition-colors ${
                                                selected ? "bg-purple-50 dark:bg-slate-700" : "hover:bg-gray-50 dark:hover:bg-slate-700"
                                            }`}
                                        >
                                            <span className="block font-medium text-gray-900 dark:text-white">
                                                {selected ? "✓ " : ""}{l.name}
                                            </span>
                                            <span className="block text-gray-600 dark:text-gray-300">
                                                {[l.address, l.city].filter(Boolean).join(" · ")}
                                            </span>
                                            {hoursText(l) && <span className="block text-xs text-gray-500 dark:text-gray-400">{hoursText(l)}</span>}
                                        </button>
                                    </li>
                                )
                            })}
                        </ul>
                    )}
                    {lockersData?.total > lockers.length && (
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                            Εμφανίζονται {lockers.length} από {lockersData.total} — γράψτε περιοχή ή Τ.Κ. για να βρείτε άλλο.
                        </div>
                    )}
                </div>
            )}
            </>}
        </div>
    )
}

export default AcsPointPicker
