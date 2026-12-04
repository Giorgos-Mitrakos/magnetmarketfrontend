import { useCheckout } from "@/context/checkout";
import { FormikValues, useFormikContext } from "formik";
import { IInstallmentsArray } from "@/lib/interfaces/shipping";

/**
 * Επιλογή δόσεων στο ταμείο.
 * (2026-12-04)
 *  - Κάρτα: «Εφάπαξ», «6 άτοκες δόσεις × 33,33 €», «12 δόσεις × 9,10 € (σύνολο 109,20 €)».
 *  - tbi bank: «24 δόσεις» — επιθυμητές, χωρίς ποσό (το επιτόκιο το ορίζει η tbi).
 */
const euro = (v: number | string) => `${(Number(v) || 0).toFixed(2).replace(".", ",")} €`

const optionLabel = (x: IInstallmentsArray) => {
    if (x.financing) return `${x.installments} δόσεις`
    if (x.installments === 1) return "Εφάπαξ πληρωμή"
    return x.interestFree
        ? `${x.installments} άτοκες δόσεις × ${euro(x.monthlyInstallment)}`
        : `${x.installments} δόσεις × ${euro(x.monthlyInstallment)} (σύνολο ${euro(x.totalCost)})`
}

const Installments = () => {
    const { values, setFieldValue } = useFormikContext<FormikValues>();
    const { checkout, dispatch } = useCheckout();

    const options = checkout.installmentsArray ?? []
    if (options.length === 0) return null;

    const financing = options[0]?.financing === true
    const current = Number(checkout.installments) || Number(values.installments) || 1
    const selected = options.find((x) => x.installments === current) ?? null

    const handleSelectChange = (value: string) => {
        const n = Number(value)
        const option = options.find((x) => x.installments === n)
        if (!option) return
        setFieldValue("installments", option.installments);
        setFieldValue("totalCost", option.totalCost);
        dispatch({ type: "SAVE_INSTALLMENTS", payload: option.installments });
    };

    return (
        <div className="mt-4">
            <label htmlFor="installments" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                {financing ? "Επιθυμητός αριθμός δόσεων" : "Επιλογή δόσεων"}
            </label>

            <div className="relative inline-block">
                <select
                    name="installments"
                    id="installments"
                    value={selected ? String(selected.installments) : ""}
                    onChange={(e) => handleSelectChange(e.target.value)}
                    className="w-full py-2.5 px-3 pr-8 border border-gray-300 dark:border-slate-600 rounded-md 
                             bg-white dark:bg-slate-800 text-gray-900 dark:text-white text-sm
                             focus:outline-none focus:ring-2 focus:ring-siteColors-purple focus:border-transparent
                             appearance-none cursor-pointer transition-colors duration-200"
                >
                    {!selected && <option value="">Επιλέξτε</option>}
                    {options.map((x) => (
                        <option key={x.installments} value={String(x.installments)}>
                            {optionLabel(x)}
                        </option>
                    ))}
                </select>

                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-700 dark:text-gray-300">
                    <svg className="h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
                    </svg>
                </div>
            </div>

            {financing ? (
                <p className="mt-2 text-xs text-gray-600 dark:text-gray-300">
                    Μπορείτε να το αλλάξετε και στην αίτηση της tbi bank. Το επιτόκιο και η τελική δόση καθορίζονται από την τράπεζα.
                </p>
            ) : selected && selected.installments > 1 ? (
                <div className="ml-2 p-2 bg-blue-50 dark:bg-blue-900/20 rounded-md inline-block align-middle">
                    <p className="text-xs text-blue-800 dark:text-blue-200">
                        <strong>Σύνολο:</strong> {euro(selected.totalCost)}
                    </p>
                    <p className="text-xs text-blue-600 dark:text-blue-300 mt-0.5">
                        {selected.installments}{selected.interestFree ? " άτοκες" : ""} δόσεις × {euro(selected.monthlyInstallment)}
                    </p>
                </div>
            ) : null}
        </div>
    );
};

export default Installments;
