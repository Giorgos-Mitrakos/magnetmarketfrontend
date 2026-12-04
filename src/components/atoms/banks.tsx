import Image, { StaticImageData } from "next/image";
import PiraeusLogo from "../../../public/piraeus-logo-2024.png"
import NbgLogo from "../../../public/nbg-logo.svg"
import EurobankLogo from "../../../public/eurobank_logo.svg"
import AlphaBankLogo from "../../../public/alphaBank_logo.svg"
import CopyButton from "./CopyButton"

/**
 * Λογαριασμοί για τραπεζική κατάθεση.
 * (2026-12-04) Αντιγραφή IBAN με ένα κλικ, IBAN σε ομάδες των 4, δικαιούχος.
 * Χρησιμοποιείται στη σελίδα «Ευχαριστούμε» και στις σελίδες περιεχομένου με το [[bank-accounts]].
 */
const HOLDER = "ΨΗΦΙΑΚΟΙ ΟΡΙΖΟΝΤΕΣ Ο.Ε."

const ACCOUNTS: { image: StaticImageData; alt: string; name: string; iban: string }[] = [
    { image: PiraeusLogo, alt: "Τράπεζα Πειραιώς", name: "Τράπεζα Πειραιώς", iban: "GR3701715790006579154658301" },
    { image: NbgLogo, alt: "Εθνική Τράπεζα", name: "Εθνική Τράπεζα", iban: "GR7601102660000026600449974" },
    { image: EurobankLogo, alt: "Eurobank", name: "Eurobank", iban: "GR1302604580000460200699254" },
    { image: AlphaBankLogo, alt: "Alpha Bank", name: "Alpha Bank", iban: "GR7701402330233002002027191" },
]

const groupIban = (iban: string) => iban.replace(/(.{4})/g, "$1 ").trim()

const Banks = ({ showHolder = true }: { showHolder?: boolean }) => {
    return (
        <div className="w-full space-y-3 not-prose">
            {showHolder && (
                <p className="text-sm text-gray-600 dark:text-gray-300">
                    Δικαιούχος: <strong>{HOLDER}</strong>
                </p>
            )}
            {ACCOUNTS.map((a) => (
                <div
                    key={a.iban}
                    className="flex flex-col gap-2 rounded-lg border border-gray-200 bg-white p-3 sm:flex-row sm:items-center sm:gap-4 dark:border-slate-600 dark:bg-slate-800"
                >
                    <div className="flex h-8 w-28 shrink-0 items-center justify-center rounded bg-white p-1">
                        <Image src={a.image} alt={a.alt} className="h-6 w-auto max-w-full object-contain" />
                    </div>
                    <div className="min-w-0 flex-1">
                        <div className="text-xs text-gray-500 dark:text-gray-400">{a.name}</div>
                        <div className="break-all font-mono text-sm font-semibold text-gray-900 dark:text-white select-all">
                            {groupIban(a.iban)}
                        </div>
                    </div>
                    <CopyButton text={a.iban} label="Αντιγραφή IBAN" />
                </div>
            ))}
        </div>
    )
}

export default Banks;
