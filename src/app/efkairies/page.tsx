// app/efkairies/page.tsx
// (2026-12-30) «Ευκαιρίες»: προϊόντα που ΤΩΡΑ έχουν τη χαμηλότερη τιμή των 90
// ημερών (ιστορικό τιμών του site, price-tracking.ts στο Strapi). Ίδιο στήσιμο
// με τη σελίδα προσφορών: φίλτρα κατασκευαστών / κατηγοριών / τιμής, σειρά,
// noindex στα φιλτραρισμένα. Χωρίς ποσοστά και διαγραμμένες τιμές.
// Άδεια λίστα (π.χ. κλειστός διακόπτης στον Product Manager) → noindex.

import { cache } from 'react'
import Link from 'next/link'
import { Metadata } from 'next'
import Breadcrumb from '@/components/molecules/breadcrumb'
import PaginationBar from '@/components/molecules/pagination'
import CategoryFilters from '@/components/organisms/categoryFilters'
import CategoryPageHeader from '@/components/organisms/categoryPageHeader'
import MobileFilters from '@/components/organisms/mobileFilters'
import ProductCard from '@/components/organisms/productCard'
import ActiveFilters from '@/components/molecules/ActiveFilters'
import EmptyResults from '@/components/molecules/EmptyResults'
import { organizationStructuredData, storeStructuredData } from '@/lib/helpers/structureData'
import { IProductCard } from '@/lib/interfaces/product'
import { jsonLd } from '@/lib/helpers/jsonLd'
import { getStrapiMedia } from '@/repositories/medias'
import type { BreadcrumbList, CollectionPage, ItemList, Offer as SchemaOffer, Product as SchemaProduct } from 'schema-dts'

export const revalidate = 300

const BASE_URL = process.env.NEXT_URL || 'https://magnetmarket.gr'
const PAGE_URL = `${BASE_URL}/efkairies`

type SearchParamsProps = { [key: string]: string | string[] | undefined }
type PageProps = { searchParams: Promise<SearchParamsProps> }
type FilterGroup = { title: string; filterBy: string; filterValues: Array<{ name: string; slug: string; numberOfItems: number }> }

interface GoodPricesResponse {
  products: IProductCard[]
  meta: { pagination: { total: number; page: number; pageSize: number; pageCount: number } }
  priceRange?: { min: number; max: number } | null
  filters: FilterGroup[]
}

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)

/** Παράμετροι λίστας που στέλνονται στο Strapi (μονές τιμές) */
const LIST_PARAMS = ['sort', 'page', 'pageSize', 'price_min', 'price_max']
/** Φίλτρα με πολλές τιμές (filterBy των ομάδων φίλτρων) */
const MULTI_PARAMS = ['brands', 'Κατηγορίες', 'Κατασκευαστές'] // «Κατασκευαστές»: παλιοί σύνδεσμοι

/** Ίδιο αίτημα για σελίδα και metadata → μία κλήση στο Strapi */
const getGoodPrices = cache(async (query: string): Promise<GoodPricesResponse> => {
  const qs = new URLSearchParams(query)
  const body: Record<string, unknown> = {}
  for (const k of LIST_PARAMS) {
    const v = qs.get(k)
    if (v) body[k] = v
  }
  for (const k of MULTI_PARAMS) {
    const v = qs.getAll(k)
    if (v.length) body[k] = v
  }
  const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/product/getGoodPrices`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    next: { revalidate: 300 },
  })
  if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`)
  return (await response.json()) as GoodPricesResponse
})

function load(sp: SearchParamsProps) {
  const qs = new URLSearchParams()
  for (const k of [...LIST_PARAMS, ...MULTI_PARAMS]) {
    const v = sp[k]
    for (const x of Array.isArray(v) ? v : v != null ? [v] : []) qs.append(k, x)
  }
  qs.sort()
  return getGoodPrices(qs.toString())
}

/** Διεύθυνση με αλλαγμένη μία παράμετρο (χωρίς σελίδα) — για τα κουμπιά πάνω από τη λίστα */
function hrefWith(sp: SearchParamsProps, key: string, value: string | null) {
  const qs = new URLSearchParams()
  for (const [k, v] of Object.entries(sp)) {
    if (k === 'page' || k === key || v == null) continue
    for (const x of Array.isArray(v) ? v : [v]) qs.append(k, x)
  }
  if (value) qs.set(key, value)
  const q = qs.toString()
  return `/efkairies${q ? `?${q}` : ''}`
}

function schemaAvailability(status: string) {
  if (status === 'InStock' || status === 'MediumStock' || status === 'LowStock') return 'https://schema.org/InStock'
  if (status === 'Backorder' || status === 'IsExpected') return 'https://schema.org/BackOrder'
  return 'https://schema.org/OutOfStock'
}

function structuredData(products: IProductCard[], currentPage: number, pageSize: number) {
  const fullUrl = currentPage > 1 ? `${PAGE_URL}?page=${currentPage}` : PAGE_URL

  const breadcrumbList: BreadcrumbList = {
    '@type': 'BreadcrumbList',
    '@id': `${fullUrl}#breadcrumb`,
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Αρχική', item: BASE_URL },
      { '@type': 'ListItem', position: 2, name: 'Ευκαιρίες', item: PAGE_URL },
    ],
  }

  const collectionPage: CollectionPage = {
    '@type': 'CollectionPage',
    '@id': `${fullUrl}#webpage`,
    url: fullUrl,
    name: currentPage > 1 ? `Ευκαιρίες — Σελίδα ${currentPage}` : 'Ευκαιρίες',
    isPartOf: { '@id': `${BASE_URL}/#website` },
    breadcrumb: { '@id': `${fullUrl}#breadcrumb` },
    inLanguage: 'el-GR',
  }

  const itemList: ItemList = {
    '@type': 'ItemList',
    '@id': `${fullUrl}#itemlist`,
    numberOfItems: products.length,
    itemListElement: products.map((product, index) => {
      const url = `${BASE_URL}/product/${product.slug}`
      const offer: SchemaOffer = {
        '@type': 'Offer',
        price: product.is_sale && product.sale_price ? product.sale_price : product.price,
        priceCurrency: 'EUR',
        availability: schemaAvailability(product.status),
        url,
        itemCondition: 'https://schema.org/NewCondition',
      }
      const node: SchemaProduct = {
        '@type': 'Product',
        name: product.name,
        url,
        ...(product.image?.url ? { image: getStrapiMedia(product.image.url) ?? undefined } : {}),
        ...(product.brand ? { brand: { '@type': 'Brand', name: product.brand.name } } : {}),
        ...(product.mpn ? { mpn: product.mpn } : {}),
        ...(product.barcode ? { gtin13: product.barcode } : {}),
        offers: offer,
      }
      return { '@type': 'ListItem' as const, position: (currentPage - 1) * pageSize + index + 1, item: node }
    }),
  }

  return {
    '@context': 'https://schema.org',
    '@graph': [organizationStructuredData, storeStructuredData, breadcrumbList, collectionPage, itemList],
  }
}

export default async function GoodPricesPage({ searchParams }: PageProps) {
  const sp = await searchParams
  const response = await load(sp)
  const currentPage = Number(one(sp.page)) || 1
  const { total, pageSize, pageCount, page } = response.meta.pagination

  // Κουμπιά κατηγοριών: οι 12 με τις περισσότερες ευκαιρίες
  const categoryChips = [...(response.filters.find((f) => f.filterBy === 'Κατηγορίες')?.filterValues ?? [])]
    .filter((c) => c.slug)
    .sort((a, b) => b.numberOfItems - a.numberOfItems)
    .slice(0, 12)
  const rawCats = sp['Κατηγορίες']
  const activeCategories = (Array.isArray(rawCats) ? rawCats : rawCats ? [rawCats] : []).map((c) => c.toLowerCase())
  const chipClass = 'shrink-0 whitespace-nowrap rounded-full border px-3 py-1.5 text-sm font-medium transition'
  const chipActive = 'border-siteColors-purple bg-siteColors-purple text-white'
  const chipIdle =
    'border-slate-200 bg-white text-slate-700 hover:border-siteColors-purple hover:text-siteColors-purple dark:border-slate-600 dark:bg-slate-700 dark:text-slate-200'

  const breadcrumbs = [
    { title: 'Αρχική', slug: '/' },
    { title: 'Ευκαιρίες', slug: '/efkairies' },
  ]

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(structuredData(response.products, currentPage, pageSize)) }}
        suppressHydrationWarning
      />
      <div className="min-h-screen">
        <Breadcrumb breadcrumbs={breadcrumbs} />

        <header className="mb-6 mt-6 flex flex-col items-center gap-2 text-center">
          <h1 className="text-3xl font-bold text-siteColors-purple dark:text-siteColors-pink-light md:text-4xl">Ευκαιρίες</h1>
          <p className="max-w-2xl text-gray-600 dark:text-gray-300">
            Προϊόντα που αυτή τη στιγμή έχουν τη χαμηλότερη τιμή τους των τελευταίων 90 ημερών στο magnetmarket.gr,
            όλα άμεσα διαθέσιμα. Τις τιμές τις καταγράφουμε εμείς, κάθε μέρα.
          </p>
          {total > 0 && (
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {total} {total === 1 ? 'προϊόν' : 'προϊόντα'}
            </p>
          )}
        </header>

        {/* Γρήγορες επιλογές: κατηγορίες */}
        {categoryChips.length > 1 && (
          <nav aria-label="Γρήγορα φίλτρα ευκαιριών" className="mb-4 flex gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:justify-center">
            <>
                <Link
                  href={hrefWith(sp, 'Κατηγορίες', null)}
                  scroll={false}
                  aria-current={!activeCategories.length ? 'page' : undefined}
                  className={`${chipClass} ${!activeCategories.length ? chipActive : chipIdle}`}
                >
                  Όλες οι κατηγορίες
                </Link>
                {categoryChips.map((c) => {
                  const active = activeCategories.includes(c.slug.toLowerCase())
                  return (
                    <Link
                      key={c.slug}
                      href={hrefWith(sp, 'Κατηγορίες', active ? null : c.slug)}
                      scroll={false}
                      aria-current={active ? 'page' : undefined}
                      className={`${chipClass} ${active ? chipActive : chipIdle}`}
                    >
                      {c.name} <span className="opacity-70">({c.numberOfItems})</span>
                    </Link>
                  )
                })}
            </>
          </nav>
        )}

        <div className="mb-8 grid w-full bg-white pt-4 dark:bg-slate-800">
          <div className="grid gap-4 lg:grid-cols-4">
            <aside
              className="hidden rounded-lg border border-gray-100 bg-slate-50 p-5 shadow-sm dark:border-slate-700 dark:bg-slate-800 lg:flex lg:flex-col"
              aria-label="Φίλτρα προϊόντων"
            >
              <CategoryFilters availableFilters={response.filters} priceRange={response.priceRange ?? null} idPrefix="d" />
            </aside>

            <div className="col-span-3 flex w-full min-w-0 flex-col px-2 lg:pl-0 lg:pr-4">
              <CategoryPageHeader
                totalItems={total}
                extraSorts={[{ title: 'ΠΙΟ ΠΡΟΣΦΑΤΕΣ', route: 'recent:desc' }]}
              />
              <ActiveFilters availableFilters={response.filters} />

              {response.products.length > 0 ? (
                <section className="grid grid-cols-1 place-content-center gap-1 sm:grid-cols-2 md:grid-cols-3" aria-label="Προϊόντα στη χαμηλότερη τιμή 90 ημερών">
                  {response.products.map((product) => (
                    <article key={product.id}>
                      <ProductCard product={product} />
                    </article>
                  ))}
                </section>
              ) : Object.keys(sp).some((k) => k !== 'page') ? (
                <EmptyResults />
              ) : (
                <div className="mx-auto my-12 max-w-xl text-center text-gray-600 dark:text-gray-300">
                  <p>Αυτή τη στιγμή δεν υπάρχει προϊόν στη χαμηλότερη τιμή των 90 ημερών.</p>
                  <Link href="/offers" className="mt-3 inline-block font-medium text-siteColors-blue hover:underline dark:text-siteColors-lightblue">
                    Δείτε τις προσφορές
                  </Link>
                </div>
              )}

              <MobileFilters availableFilters={response.filters} priceRange={response.priceRange ?? null} totalItems={total} />

              {pageCount > 1 && <PaginationBar totalItems={total} currentPage={page} itemsPerPage={pageSize} />}
            </div>
          </div>
        </div>
      </div>
    </>
  )
}

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const sp = await searchParams
  const response = await load(sp)
  const currentPage = Number(one(sp.page)) || 1
  const fullUrl = currentPage > 1 ? `${PAGE_URL}?page=${currentPage}` : PAGE_URL
  const total = response.meta.pagination.total

  const baseTitle = 'Ευκαιρίες: χαμηλότερη τιμή 90 ημερών | Magnet Market'
  const title = currentPage > 1 ? `Ευκαιρίες — Σελίδα ${currentPage} | Magnet Market` : baseTitle
  const description =
    (total > 0 ? `${total} προϊόντα` : 'Προϊόντα') +
    ' στη χαμηλότερη τιμή των τελευταίων 90 ημερών στο Magnet Market, όλα άμεσα διαθέσιμα.' +
    ' Οι τιμές προέρχονται από την καταγραφή τιμών του καταστήματος.'

  // Φίλτρα / ταξινόμηση ή άδεια λίστα → όχι στη Google (canonical: η καθαρή σελίδα)
  const hasFilters = Object.keys(sp).some((k) => k !== 'page')
  const index = !hasFilters && total > 0

  return {
    title,
    description,
    robots: {
      index,
      follow: true,
      googleBot: { index, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 },
    },
    alternates: { canonical: fullUrl },
    openGraph: { title, description, url: fullUrl, siteName: 'Magnet Market', locale: 'el_GR', type: 'website' },
    twitter: { card: 'summary_large_image', title, description },
  }
}
