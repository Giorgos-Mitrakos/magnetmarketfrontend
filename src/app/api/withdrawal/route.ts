// (2026-12-13) Κουμπί υπαναχώρησης — Strapi /storefront/withdrawals/{lookup,submit}
// lookup: προαιρετική αναζήτηση της παραγγελίας (αριθμός + email ή σύνδεση) για να
//         διαλέξει ο πελάτης προϊόντα.
// submit: η «Επιβεβαίωση υπαναχώρησης» — καταγραφή + email βεβαίωσης παραλαβής.
import { NextRequest, NextResponse } from 'next/server'
import { publicErrorMessage, storefrontFetch, StorefrontApiError } from '@/lib/helpers/storefrontApi'
import { sessionJwt } from '@/lib/helpers/accountSession'

export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
    try {
        const body = await request.json().catch(() => ({}))
        const jwt = await sessionJwt()

        if (body?.action === 'lookup') {
            const data = await storefrontFetch('/storefront/withdrawals/lookup', {
                jwt,
                body: { orderNumber: body.orderNumber, email: body.email },
            })
            return NextResponse.json(data)
        }

        if (body?.action === 'submit') {
            const data = await storefrontFetch('/storefront/withdrawals/submit', {
                jwt,
                body: {
                    fullName: body.fullName,
                    email: body.email,
                    phone: body.phone || undefined,
                    orderNumber: body.orderNumber,
                    items: Array.isArray(body.items) ? body.items : undefined,
                    itemsText: body.itemsText || undefined,
                    reason: body.reason || undefined,
                    website: body.website,
                },
            })
            return NextResponse.json(data)
        }

        return NextResponse.json({ error: 'Μη έγκυρο αίτημα' }, { status: 400 })
    } catch (error) {
        const status = error instanceof StorefrontApiError && error.status < 500 ? error.status : 500
        return NextResponse.json(
            { error: publicErrorMessage(error, 'Δεν ήταν δυνατή η υποβολή. Δοκιμάστε ξανά ή στείλτε μας τη δήλωση με email.') },
            { status }
        )
    }
}
