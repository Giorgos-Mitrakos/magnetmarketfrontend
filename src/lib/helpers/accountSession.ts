// lib/helpers/accountSession.ts
// JWT του συνδεδεμένου πελάτη (Strapi) — ΜΟΝΟ στον server.
// (2026-12-14) Διαβάζεται απευθείας από το κρυπτογραφημένο httpOnly cookie του
// next-auth. Το session που βλέπει ο browser δεν περιέχει πια το JWT
// (βλ. callbacks.session στο app/api/auth/[...nextauth]/options.ts).
// (2026-12-15) Χωρίς getToken: μαζεύουμε μόνοι μας το cookie (και τα δύο ονόματα,
// με ή χωρίς __Secure-, και τα κομμάτια .0 .1 …) και το αποκρυπτογραφούμε με decode.
// Όταν δεν βγαίνει JWT γράφεται ο λόγος στο log [accountSession] (ΜΟΝΟ ονόματα cookies,
// ποτέ τιμές).
import { cookies } from "next/headers";
import { decode } from "next-auth/jwt";

const NAMES = ['__Secure-next-auth.session-token', 'next-auth.session-token']

function collect(all: { name: string; value: string }[], base: string): string | null {
    const whole = all.find((c) => c.name === base)
    if (whole?.value) return whole.value
    const chunks = all
        .filter((c) => c.name.startsWith(`${base}.`) && /^\d+$/.test(c.name.slice(base.length + 1)))
        .sort((a, b) => Number(a.name.slice(base.length + 1)) - Number(b.name.slice(base.length + 1)))
    return chunks.length ? chunks.map((c) => c.value).join('') : null
}

export async function sessionJwt(): Promise<string | null> {
    let all: { name: string; value: string }[] = []
    try {
        all = (await cookies()).getAll()
    } catch (err: any) {
        console.warn('[accountSession] cookies() απέτυχε:', err?.message ?? err)
        return null
    }

    const secret = process.env.NEXTAUTH_SECRET
    if (!secret) {
        console.warn('[accountSession] Λείπει το NEXTAUTH_SECRET στο περιβάλλον του server')
        return null
    }

    const reasons: string[] = []
    for (const name of NAMES) {
        const raw = collect(all, name)
        if (!raw) continue
        try {
            const token: any = await decode({ token: raw, secret })
            if (typeof token?.jwt === 'string' && token.jwt) return token.jwt
            reasons.push(`${name}: χωρίς jwt (κλειδιά: ${Object.keys(token ?? {}).join(',') || '—'})`)
        } catch (err: any) {
            reasons.push(`${name}: αποτυχία αποκρυπτογράφησης (${err?.message ?? err})`)
        }
    }

    const names = all.map((c) => c.name).filter((n) => n.includes('next-auth'))
    console.warn(
        '[accountSession] Δεν βρέθηκε JWT.',
        reasons.length ? reasons.join(' | ') : `Κανένα cookie session (cookies next-auth: ${names.join(', ') || 'κανένα'})`
    )
    return null
}
