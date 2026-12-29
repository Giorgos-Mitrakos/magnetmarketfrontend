// app/api/study/route.ts — (2026-12-28) «Μελέτη»: προώθηση του αιτήματος (με αρχεία) στο Strapi
// POST /api/study/requests με το STOREFRONT_SECRET και την IP του πελάτη (όριο αιτημάτων ανά IP).
import { NextRequest, NextResponse } from 'next/server'
import { requestClientIp } from '@/lib/helpers/storefrontApi'

export const runtime = 'nodejs'
const MAX_TOTAL = 65 * 1024 * 1024

export async function POST(request: NextRequest) {
    try {
        const len = Number(request.headers.get('content-length') || 0)
        if (len > MAX_TOTAL) return NextResponse.json({ error: 'Τα αρχεία είναι πολύ μεγάλα (έως 60 MB συνολικά).' }, { status: 413 })
        const incoming = await request.formData()
        const form = new FormData()
        const payload = incoming.get('payload')
        form.append('payload', typeof payload === 'string' ? payload : '{}')
        for (const f of incoming.getAll('files')) {
            if (f instanceof File && f.size > 0) form.append('files', f, f.name)
        }
        const headers: Record<string, string> = {}
        const secret = process.env.STOREFRONT_SECRET
        if (secret) headers['x-storefront-secret'] = secret
        const ip = await requestClientIp()
        if (ip) headers['x-forwarded-for'] = ip

        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/study/requests`, { method: 'POST', headers, body: form, cache: 'no-store' })
        const data = await res.json().catch(() => null)
        if (!res.ok) {
            const message = res.status < 500 ? data?.error?.message || 'Το αίτημα δεν στάλθηκε.' : 'Προέκυψε σφάλμα. Παρακαλώ δοκιμάστε ξανά ή καλέστε μας.'
            return NextResponse.json({ error: message }, { status: res.status < 500 ? res.status : 500 })
        }
        return NextResponse.json({ ok: true, reference: data?.reference ?? null })
    } catch {
        return NextResponse.json({ error: 'Προέκυψε σφάλμα. Παρακαλώ δοκιμάστε ξανά ή καλέστε μας.' }, { status: 500 })
    }
}
