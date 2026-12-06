import { getStrapiMedia } from "@/repositories/medias"
import Image from "next/image"
import { FaRegImage, FaCheck, FaXmark } from "react-icons/fa6"
import Link from "next/link"
import { toast } from "sonner"
import { ICartItem } from "../interfaces/cart"
import { FaShoppingBag } from "react-icons/fa"

/**
 * (2026-12-06) «Προστέθηκε στο καλάθι»: καθαρή λευκή κάρτα (toast.custom — χωρίς το πράσινο
 * φόντο των success toasts) με εικόνα, όνομα, ποσότητα, σύνολο και κουμπιά «Καλάθι» / «Συνέχεια αγορών».
 */
export const addToCartToast = (item: ICartItem) => {
    const itemPrice = item.is_sale && item.sale_price ? item.sale_price : item.price
    // (2026-10-28) Η ποσότητα που προστέθηκε (πριν έγραφε πάντα «1» και την τιμή ενός τεμαχίου)
    const qty = Math.max(1, Number(item.quantity) || 1)
    const thumbUrl = item.image ? getStrapiMedia(item.image.formats?.thumbnail?.url || item.image.url) : null
    const money = (n: number) => `${n.toFixed(2)} €`

    toast.custom((id) => (
        <div
            role="status"
            className="w-[356px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl bg-white shadow-xl ring-1 ring-black/5 dark:bg-gray-900 dark:ring-white/10"
        >
            {/* Επικεφαλίδα */}
            <div className="flex items-center gap-2 border-b border-emerald-100 bg-emerald-50 px-4 py-2.5 dark:border-emerald-900/40 dark:bg-emerald-900/20">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white">
                    <FaCheck className="h-3 w-3" aria-hidden="true" />
                </span>
                <p className="text-sm font-semibold text-emerald-800 dark:text-emerald-300">Προστέθηκε στο καλάθι</p>
                <button
                    type="button"
                    onClick={() => toast.dismiss(id)}
                    aria-label="Κλείσιμο"
                    className="ml-auto rounded p-1 text-slate-500 transition hover:bg-emerald-100 hover:text-slate-600 dark:hover:bg-emerald-900/40 dark:text-slate-400"
                >
                    <FaXmark className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
            </div>

            {/* Προϊόν */}
            <div className="flex items-center gap-3 px-4 py-3">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-gray-100 bg-white">
                    {thumbUrl ? (
                        <Image
                            width={64}
                            height={64}
                            src={thumbUrl}
                            alt={item.name || ""}
                            className="h-full w-full object-contain p-1"
                        />
                    ) : (
                        <FaRegImage className="h-6 w-6 text-gray-300" aria-hidden="true" />
                    )}
                </div>
                <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-sm font-medium leading-snug text-slate-800 dark:text-slate-100">
                        {item.name}
                    </p>
                    <div className="mt-1 flex items-baseline justify-between gap-2">
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                            {qty > 1 ? `${qty} × ${money(itemPrice)}` : 'Ποσότητα: 1'}
                        </span>
                        <span className="whitespace-nowrap text-base font-bold text-siteColors-purple dark:text-slate-100">
                            {money(itemPrice * qty)}
                        </span>
                    </div>
                </div>
            </div>

            {/* Ενέργειες */}
            <div className="flex gap-2 px-4 pb-4">
                <button
                    type="button"
                    onClick={() => toast.dismiss(id)}
                    className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-gray-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                    Συνέχεια αγορών
                </button>
                <Link
                    href="/shopping-cart"
                    onClick={() => toast.dismiss(id)}
                    className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-siteColors-blue px-3 py-2 text-sm font-semibold text-white transition hover:opacity-90"
                >
                    <FaShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
                    Καλάθι
                </Link>
            </div>
        </div>
    ), {
        position: 'top-right',
        duration: 4000,
    })
}

export const removeItemToast = (item: ICartItem) => {
    toast.success(() => (
        <div className="flex items-start gap-4 p-2">
            <div className="flex-1">
                <p className="font-semibold text-gray-900 dark:text-white text-base">
                    Αφαιρέθηκε από το καλάθι
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-300 mt-1 line-clamp-2">
                    {item.name}
                </p>
            </div>
        </div>
    ), {
        position: 'top-right',
        duration: 2000,
        className: '!bg-white dark:!bg-gray-900 !shadow-lg !rounded-xl !border !border-gray-200 dark:!border-gray-700 !p-4',
        style: {
            borderLeft: '4px solid #EF4444'
        }
    })
}