// (2026-12-13) «Πατήστε εδώ για υπαναχώρηση» — άρθρο 3ζα ν. 2251/1994
// (ν. 5317/2026 · άρθρο 11α Οδηγίας 2011/83/ΕΕ). Διαθέσιμη πάντα, για επισκέπτες
// και συνδεδεμένους πελάτες. Δύο βήματα: δήλωση → «Επιβεβαίωση υπαναχώρησης».
import type { Metadata } from 'next'
import { Suspense } from 'react'
import { getSession } from '@/app/api/auth/[...nextauth]/options'
import WithdrawalClient from './withdrawalClient'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
    title: 'Υπαναχώρηση από αγορά',
    description: 'Υποβάλετε ηλεκτρονικά τη δήλωση υπαναχώρησης για μια παραγγελία σας στο Magnet Market.',
    alternates: { canonical: '/withdrawal' },
}

export default async function WithdrawalPage() {
    let email: string | null = null
    try {
        const session: any = await getSession()
        email = session?.user?.email ?? null
    } catch {
        email = null
    }

    return (
        <main className="mx-auto max-w-3xl px-4 py-8 sm:py-12">
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">Υπαναχώρηση από αγορά</h1>
            <div className="mt-3 space-y-2 text-gray-700 dark:text-slate-300">
                <p>
                    Μπορείτε να υπαναχωρήσετε από την αγορά σας μέσα σε 14 ημέρες από την παραλαβή των προϊόντων,
                    χωρίς να δώσετε αιτιολογία. Συμπληρώστε τη δήλωση παρακάτω — θα λάβετε αμέσως βεβαίωση παραλαβής με email.
                </p>
                <p className="text-sm text-gray-500 dark:text-slate-400">
                    Δεν χρειάζεται λογαριασμός. Αρκούν ο αριθμός της παραγγελίας και το email που δώσατε σε αυτήν.
                </p>
            </div>
            <Suspense fallback={<div className="py-12 text-center text-gray-500">Φόρτωση…</div>}>
                <WithdrawalClient sessionEmail={email} />
            </Suspense>
        </main>
    )
}
