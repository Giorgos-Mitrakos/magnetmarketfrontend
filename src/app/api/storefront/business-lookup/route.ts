// (2026-11-26) Άντληση στοιχείων επιχείρησης από την ΑΑΔΕ (RgWsPublic2) για τη φόρμα τιμολογίου.
// (2026-12-14) + status (ok / inactive / not_found / unavailable) και Νομός / Πόλη / Τ.Κ. των λιστών μας.
// Μέσω του server του Next (storefrontFetch): το Strapi βλέπει την πραγματική IP του πελάτη για το
// όριο ελέγχων ΑΦΜ. Επιστρέφουμε ΜΟΝΟ τα πεδία της φόρμας (όχι την πλήρη απάντηση της ΑΑΔΕ).
import { NextRequest, NextResponse } from "next/server";
import { storefrontFetch, StorefrontApiError, publicErrorMessage } from "@/lib/helpers/storefrontApi";

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
    const afm = String(req.nextUrl.searchParams.get('afm') ?? '').replace(/\D/g, '')
    if (!/^\d{9}$/.test(afm)) {
        return NextResponse.json({ found: false, message: 'Μη έγκυρο Α.Φ.Μ.' }, { status: 400 })
    }
    try {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const { data } = await storefrontFetch<{ data: any }>(`/business-lookup/${afm}`)
        if (data?.status === 'unavailable') {
            return NextResponse.json({ found: false, status: 'unavailable', message: 'Η ΑΑΔΕ δεν απαντά αυτή τη στιγμή. Συμπληρώστε τα στοιχεία χειροκίνητα — θα τα ελέγξουμε πριν την έκδοση του τιμολογίου.' })
        }
        if (!data?.found) {
            return NextResponse.json({ found: false, status: 'not_found', message: 'Δεν βρέθηκαν στοιχεία για αυτό το Α.Φ.Μ. στην ΑΑΔΕ. Ελέγξτε το Α.Φ.Μ. ή συμπληρώστε τα στοιχεία χειροκίνητα — θα τα ελέγξουμε πριν την έκδοση του τιμολογίου.' })
        }
        return NextResponse.json({
            found: true,
            status: data.status === 'inactive' ? 'inactive' : 'ok',
            afm: data.afm,
            name: data.name ?? null,
            doy: data.doy ?? null,
            isActive: data.isActive !== false,
            businessActivity: data.businessActivity ?? null,
            street: data.street ?? null,
            city: data.city ?? null,
            zipCode: data.zipCode ?? null,
            // (2026-12-14) Νομός / Πόλη / Τ.Κ. από τις λίστες μας (null = ο Τ.Κ. δεν υπάρχει στη βάση)
            address: data.address ?? null,
        })
    } catch (error) {
        const status = error instanceof StorefrontApiError ? error.status : 502
        // 429 (πολλοί έλεγχοι) → μήνυμα του Strapi· αλλιώς «δεν απαντά» → χειροκίνητη συμπλήρωση
        return NextResponse.json(
            { found: false, status: status === 429 ? 'limited' : 'unavailable', message: publicErrorMessage(error, 'Η ΑΑΔΕ δεν απαντά αυτή τη στιγμή. Συμπληρώστε τα στοιχεία χειροκίνητα — θα τα ελέγξουμε πριν την έκδοση του τιμολογίου.') },
            { status }
        )
    }
}
