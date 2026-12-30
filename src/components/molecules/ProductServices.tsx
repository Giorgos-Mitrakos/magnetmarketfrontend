'use client'
// components/molecules/ProductServices.tsx
// (2026-12-30) «Προσθέστε υπηρεσία» κάτω από το κουμπί αγοράς. Οι υπηρεσίες
// ορίζονται στον Product Manager → Υπηρεσίες (ανά κατηγορία).
//  - Αν το προϊόν είναι ήδη στο καλάθι, η επιλογή αλλάζει τη γραμμή του καλαθιού.
//  - Αλλιώς κρατιέται μέχρι το «Προσθήκη στο καλάθι» (pendingServices).
import { useCheckout } from '@/context/checkout'
import type { ICartService } from '@/lib/interfaces/cart'
import type { IProductService } from '@/lib/interfaces/product'
import { setPending, usePendingServices } from '@/lib/helpers/pendingServices'

const euro = (n: number) => `${n.toFixed(2)} €`

export default function ProductServices({ productId, services }: { productId: number; services: IProductService[] }) {
    const { checkout, dispatch } = useCheckout()
    const pending = usePendingServices(productId)
    if (!services?.length) return null

    const cartItem = checkout.cart.find((c) => c.id === productId)
    const selected: ICartService[] = cartItem ? cartItem.services ?? [] : pending
    const isOn = (id: string) => selected.some((s) => s.documentId === id)

    const toggle = (svc: IProductService, on: boolean) => {
        const next = on
            ? [
                  ...selected.filter((s) => s.documentId !== svc.documentId),
                  {
                      documentId: svc.documentId,
                      name: svc.name,
                      price: svc.price,
                      pricing: svc.pricing,
                      // ανά τεμάχιο: όλα τα τεμάχια της γραμμής (αλλάζει στο καλάθι)
                      quantity: svc.pricing === 'per_item' ? cartItem?.quantity ?? 1 : 1,
                      extraDays: svc.extraDays,
                  },
              ]
            : selected.filter((s) => s.documentId !== svc.documentId)
        if (cartItem) dispatch({ type: 'SET_ITEM_SERVICES', payload: { id: productId, services: next } })
        else setPending(productId, next)
    }

    return (
        <section aria-label="Υπηρεσίες" className="rounded-lg border border-slate-200 p-4 dark:border-slate-700">
            <h2 className="text-base font-semibold text-siteColors-purple dark:text-slate-200">Προσθέστε υπηρεσία</h2>
            <ul className="mt-2 space-y-2">
                {services.map((svc) => (
                    <li key={svc.documentId}>
                        <label className="flex cursor-pointer items-start gap-3">
                            <input
                                type="checkbox"
                                checked={isOn(svc.documentId)}
                                onChange={(e) => toggle(svc, e.target.checked)}
                                className="mt-0.5 h-5 w-5 rounded border-gray-300 text-siteColors-purple focus:ring-siteColors-purple"
                            />
                            <span className="min-w-0 flex-1">
                                <span className="flex flex-wrap items-baseline justify-between gap-x-3">
                                    <span className="text-sm font-medium text-slate-800 dark:text-slate-100">{svc.name}</span>
                                    <span className="text-sm font-semibold text-slate-800 dark:text-slate-100 whitespace-nowrap">
                                        +{euro(svc.price)}
                                        <span className="ml-1 text-xs font-normal text-slate-500 dark:text-slate-400">
                                            {svc.pricing === 'per_item' ? '/ τεμ.' : '/ παραγγελία'}
                                        </span>
                                    </span>
                                </span>
                                {svc.description && (
                                    <span className="block text-xs text-slate-500 dark:text-slate-400">{svc.description}</span>
                                )}
                                {svc.extraDays > 0 && (
                                    <span className="block text-xs text-amber-700 dark:text-amber-300">
                                        +{svc.extraDays} {svc.extraDays === 1 ? 'εργάσιμη' : 'εργάσιμες'} για την προετοιμασία
                                    </span>
                                )}
                            </span>
                        </label>
                    </li>
                ))}
            </ul>
            {!cartItem && pending.length > 0 && (
                <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">Θα μπει στο καλάθι μαζί με το προϊόν.</p>
            )}
        </section>
    )
}
