'use client'
// Καλάθι: «Μην ξεχάσετε» — προτάσεις για τα προϊόντα του καλαθιού
// (χειροκίνητα «Ταιριάζει με» + συμπληρωματικές κατηγορίες, από το Strapi).
// (2026-12-30) Όταν λείπουν έως 40€ για δωρεάν μεταφορικά, πρώτα όσα τα
// συμπληρώνουν (fills_free_shipping) — ένα μπλοκ, όχι δύο.
import { useEffect, useMemo, useState } from 'react'
import Carousel from '@/components/atoms/carousel'
import { useCheckout } from '@/context/checkout'
import { IProductCard } from '@/lib/interfaces/product'
import { freeShippingInfo } from '@/components/atoms/FreeShippingBar'

const FILL_MAX = 40
const money = (n: number) => n.toLocaleString('el-GR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '€'

export default function CartCrossSell() {
  const { checkout } = useCheckout()
  const [products, setProducts] = useState<IProductCard[]>([])
  const info = freeShippingInfo(checkout)
  const remaining = info && info.remaining > 0 && info.remaining <= FILL_MAX ? info.remaining : 0
  // Στρογγυλό ποσό: νέα αναζήτηση μόνο όταν αλλάζει ουσιαστικά
  const fill = remaining ? Math.ceil(remaining) : 0

  // Αλλάζει μόνο όταν αλλάζουν τα προϊόντα (όχι οι ποσότητες)
  const key = useMemo(
    () =>
      Array.from(new Set((checkout.cart ?? []).map((i) => i.documentId).filter(Boolean) as string[])).sort().join(','),
    [checkout.cart]
  )

  useEffect(() => {
    const ids = key ? key.split(',') : []
    if (!ids.length) {
      setProducts([])
      return
    }
    const ctrl = new AbortController()
    const t = setTimeout(async () => {
      try {
        const res = await fetch('/api/cross-sell', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ documentIds: ids, exclude: ids, limit: 8, ...(fill ? { fill } : {}) }),
          signal: ctrl.signal,
        })
        const data = res.ok ? await res.json() : null
        setProducts(data?.products ?? [])
      } catch {
        // σιωπηλά
      }
    }, 300)
    return () => {
      clearTimeout(t)
      ctrl.abort()
    }
  }, [key, fill])

  if (!products.length) return null
  const fillCount = remaining ? products.filter((p) => p.fills_free_shipping).length : 0
  return (
    <section className="mt-8" aria-label="Μην ξεχάσετε">
      <h2 className="text-xl font-bold text-siteColors-purple dark:text-slate-200">Μην ξεχάσετε</h2>
      {fillCount > 0 ? (
        <p className="mb-4 mt-1 text-sm text-slate-600 dark:text-slate-300">
          Σου λείπουν <strong>{money(remaining)}</strong> για δωρεάν μεταφορικά.{' '}
          {fillCount === 1 ? 'Το πρώτο προϊόν τα καλύπτει.' : `Τα ${fillCount} πρώτα προϊόντα τα καλύπτουν.`}
        </p>
      ) : (
        <div className="mb-4" />
      )}
      <Carousel products={products} listName="Καλάθι: προτάσεις" listId="cart_cross_sell" />
    </section>
  )
}
