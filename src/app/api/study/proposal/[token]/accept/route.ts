// app/api/study/proposal/[token]/accept/route.ts — (2026-12-28) αποδοχή πρότασης μελέτης
import { NextRequest, NextResponse } from 'next/server'
import { publicErrorMessage, storefrontFetch, StorefrontApiError } from '@/lib/helpers/storefrontApi'

export async function POST(request: NextRequest, ctx: { params: Promise<{ token: string }> }) {
    try {
        const { token } = await ctx.params
        const body = await request.json().catch(() => ({}))
        const data = await storefrontFetch(`/study/proposal/${encodeURIComponent(token)}/accept`, { body: { note: String(body?.note ?? '').slice(0, 2000) } })
        return NextResponse.json(data)
    } catch (error) {
        const status = error instanceof StorefrontApiError && error.status < 500 ? error.status : 500
        return NextResponse.json({ error: publicErrorMessage(error) }, { status })
    }
}
