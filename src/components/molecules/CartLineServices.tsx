'use client'
// components/molecules/CartLineServices.tsx
// (2026-12-30) Οι υπηρεσίες μιας γραμμής του καλαθιού, κάτω από το προϊόν.
// editable: ποσότητα («για Χ από Ν τεμάχια», μόνο ανά τεμάχιο) και αφαίρεση.
// Το ποσό που χρεώνεται το υπολογίζει πάντα το Strapi (quote / παραγγελία).
import { useCheckout } from '@/context/checkout'
import type { ICartItem, ICartService } from '@/lib/interfaces/cart'

const euro = (n: number) => `${n.toFixed(2)} €`

export default function CartLineServices({ item, editable = false }: { item: ICartItem; editable?: boolean }) {
    const { dispatch } = useCheckout()
    const services = item.services ?? []
    if (!services.length) return null

    const update = (next: ICartService[]) =>
        dispatch({ type: 'SET_ITEM_SERVICES', payload: { id: item.id, services: next } })
    const qtyOf = (s: ICartService) => (s.pricing === 'per_item' ? Math.min(Math.max(1, s.quantity), item.quantity) : 1)

    return (
        <ul className="mt-1 space-y-1">
            {services.map((s) => {
                const q = qtyOf(s)
                return (
                    <li key={s.documentId} className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-700 dark:text-slate-300">
                        <span className="min-w-0 flex-1">
                            ↳ {s.name}
                            {s.pricing === 'per_order' && (
                                <span className="ml-1 text-xs text-slate-500 dark:text-slate-400">(ανά παραγγελία)</span>
                            )}
                        </span>
                        {editable && s.pricing === 'per_item' && item.quantity > 1 ? (
                            <label className="flex items-center gap-1 text-xs text-slate-600 dark:text-slate-400">
                                για
                                <select
                                    value={q}
                                    onChange={(e) =>
                                        update(services.map((x) => (x.documentId === s.documentId ? { ...x, quantity: Number(e.target.value) } : x)))
                                    }
                                    className="rounded border border-slate-300 bg-white px-1 py-0.5 text-xs dark:border-slate-600 dark:bg-slate-800"
                                    aria-label={`Τεμάχια για «${s.name}»`}
                                >
                                    {Array.from({ length: item.quantity }, (_, i) => i + 1).map((n) => (
                                        <option key={n} value={n}>
                                            {n}
                                        </option>
                                    ))}
                                </select>
                                από {item.quantity} τεμ.
                            </label>
                        ) : (
                            s.pricing === 'per_item' && q > 1 && <span className="text-xs text-slate-500 dark:text-slate-400">× {q}</span>
                        )}
                        <span className="whitespace-nowrap font-medium">{euro(s.price * q)}</span>
                        {editable && (
                            <button
                                type="button"
                                onClick={() => update(services.filter((x) => x.documentId !== s.documentId))}
                                className="text-xs text-red-600 hover:underline dark:text-red-400"
                                aria-label={`Αφαίρεση υπηρεσίας: ${s.name}`}
                            >
                                Αφαίρεση
                            </button>
                        )}
                    </li>
                )
            })}
        </ul>
    )
}
