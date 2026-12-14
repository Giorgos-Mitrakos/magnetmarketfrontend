// lib/helpers/accountSession.ts
// JWT του συνδεδεμένου πελάτη (Strapi) — ΜΟΝΟ στον server.
// (2026-12-14) Διαβάζεται απευθείας από το κρυπτογραφημένο httpOnly cookie του
// next-auth (getToken). Το session που βλέπει ο browser δεν περιέχει πια το JWT
// (βλ. callbacks.session στο app/api/auth/[...nextauth]/options.ts).
import { cookies } from "next/headers";
import { getToken } from "next-auth/jwt";

export async function sessionJwt(): Promise<string | null> {
    try {
        const store = await cookies()
        const all: Record<string, string> = Object.fromEntries(store.getAll().map((c) => [c.name, c.value]))
        // Σε https το cookie λέγεται __Secure-next-auth.session-token (ίσως σε κομμάτια .0, .1)
        const secureCookie = Object.keys(all).some((n) => n.startsWith('__Secure-next-auth.session-token'))
        const token: any = await getToken({
            req: { cookies: all, headers: {} } as any,
            secret: process.env.NEXTAUTH_SECRET,
            secureCookie,
        })
        return typeof token?.jwt === 'string' && token.jwt ? token.jwt : null
    } catch {
        return null
    }
}
