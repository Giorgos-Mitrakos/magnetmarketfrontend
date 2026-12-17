// (2026-12-17) Σημεία ACS για το checkout (μέσω του server του Next.js — το Strapi ρωτά την ACS):
//   ?type=lockers&zip=&state=&q=  → ACS Smartpoint lockers
//   ?type=store&zip=              → το κατάστημα ACS που εξυπηρετεί τον Τ.Κ.
import { NextRequest, NextResponse } from 'next/server'
import { publicErrorMessage, storefrontFetch, StorefrontApiError } from '@/lib/helpers/storefrontApi'

export const dynamic = 'force-dynamic'

const clip = (v: string | null, max: number) => (v ?? '').slice(0, max)

export async function GET(req: NextRequest) {
    const sp = req.nextUrl.searchParams
    const type = sp.get('type')
    try {
        if (type === 'store') {
            const zip = clip(sp.get('zip'), 10).replace(/\D/g, '')
            const data = await storefrontFetch(`/storefront/acs/store?zip=${encodeURIComponent(zip)}`)
            return NextResponse.json(data, { headers: { 'Cache-Control': 'private, max-age=3600' } })
        }
        if (type === 'lockers') {
            const p = new URLSearchParams({
                zip: clip(sp.get('zip'), 10).replace(/\D/g, ''),
                state: clip(sp.get('state'), 60),
                q: clip(sp.get('q'), 60),
            })
            const data = await storefrontFetch(`/storefront/acs/lockers?${p.toString()}`)
            return NextResponse.json(data, { headers: { 'Cache-Control': 'private, max-age=600' } })
        }
        return NextResponse.json({ message: 'Μη έγκυρο αίτημα' }, { status: 400 })
    } catch (error) {
        const status = error instanceof StorefrontApiError && error.status < 500 ? error.status : 502
        return NextResponse.json(
            { message: publicErrorMessage(error, 'Τα σημεία της ACS δεν είναι διαθέσιμα αυτή τη στιγμή.') },
            { status }
        )
    }
}
