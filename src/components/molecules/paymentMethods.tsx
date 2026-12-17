// (2026-10-24) Τρόποι πληρωμής: φαίνεται το όνομα (έλειπε — έμενε μόνο η περιγραφή),
// το επιπλέον κόστος (π.χ. αντικαταβολή) και όλη η κάρτα πατιέται.
import { useFormikContext, FormikValues } from "formik";
import Image from "next/image";
import TbiLogo from "../../../public/tbi-bank-logo.png";
import { useCheckout } from "@/context/checkout";
import Installments from "./installments";
import { IPaymentMethod } from "@/lib/interfaces/shipping";
import { defaultInstallmentsFor, isFinancingMethod } from "@/lib/helpers/checkout";

const euro = (v: number) => `${v.toFixed(2).replace(".", ",")} €`

const PaymentMethods = () => {
    const { values, setFieldValue, errors, touched } = useFormikContext<FormikValues>();
    const { checkout, dispatch } = useCheckout();

    const handleSelect = (method: IPaymentMethod) => {
        setFieldValue("paymentMethod", method.attributes.name);
        setFieldValue("paymentMethodId", method.id);
        // (2026-12-04) tbi bank: προεπιλογή επιθυμητών δόσεων (ίδια με τον reducer)
        setFieldValue("installments", defaultInstallmentsFor(method));
        dispatch({ type: "SAVE_PAYMENT_METHOD", payload: method });
    };

    const availableMethods = checkout.availablePaymentMethods?.data.filter(method => {
        // (2026-12-17) Τα ACS Smartpoint lockers δεν δέχονται αντικαταβολή
        if (checkout.acsPoint?.kind === 'locker' && method.attributes.method === 'cash_on_delivery') return false;
        if (!method.attributes.range) return true;

        const minPrice = method.attributes.range.minimum !== null ? method.attributes.range.minimum : 0;
        const maxPrice = method.attributes.range.maximum !== null ? method.attributes.range.maximum : Infinity;

        return checkout.totals.subtotal >= minPrice && checkout.totals.subtotal <= maxPrice;
    });

    if (!availableMethods || availableMethods.length === 0) return null;

    return (
        <fieldset className="space-y-6 mt-8">
            <legend className="w-full border-b border-gray-200 dark:border-slate-600 pb-4 text-lg font-semibold text-siteColors-purple dark:text-white">
                Τρόπος πληρωμής
                {errors.paymentMethod && touched.paymentMethod && (
                    <span className="ml-2 text-sm font-normal text-red-600 dark:text-red-400" role="alert">
                        Επιλέξτε τρόπο πληρωμής
                    </span>
                )}
            </legend>

            <div className="space-y-3">
                {availableMethods.map((method) => {
                    const checked = values.paymentMethodId === method.id
                    const inputId = `payment-${method.id}`
                    const price = Number(method.attributes.price) || 0
                    return (
                        <div
                            key={method.id}
                            className={`rounded-lg border-2 transition-all duration-200 ${
                                checked
                                    ? "border-siteColors-purple bg-purple-50 dark:bg-slate-700"
                                    : "border-gray-200 dark:border-slate-600 bg-white dark:bg-slate-800 hover:border-gray-300"
                            }`}
                        >
                            <label htmlFor={inputId} className="flex cursor-pointer items-start gap-3 p-4">
                                <input
                                    type="radio"
                                    name="payment"
                                    id={inputId}
                                    value={method.id}
                                    checked={checked}
                                    onChange={() => handleSelect(method)}
                                    className="mt-1 h-5 w-5 shrink-0 accent-siteColors-purple"
                                />
                                <span className="flex-1">
                                    <span className="flex flex-wrap items-baseline justify-between gap-2">
                                        <span className="flex items-center gap-2 font-medium text-gray-900 dark:text-white">
                                            {/* (2026-12-04) Λογότυπο tbi bank */}
                                            {isFinancingMethod(method) && (
                                                <span className="inline-flex rounded bg-white px-1 py-0.5">
                                                    <Image src={TbiLogo} alt="tbi bank" height={20} className="h-5 w-auto" />
                                                </span>
                                            )}
                                            {method.attributes.name}
                                        </span>
                                        {price > 0 && (
                                            <span className="text-sm font-semibold text-siteColors-purple dark:text-slate-100">+{euro(price)}</span>
                                        )}
                                    </span>
                                    {method.attributes.description && (
                                        <span className="mt-1 block text-sm text-gray-600 dark:text-gray-300">
                                            {method.attributes.description}
                                        </span>
                                    )}
                                </span>
                            </label>

                            {/* (2026-12-04) tbi bank: τι γίνεται μετά την παραγγελία */}
                            {checked && isFinancingMethod(method) && (
                                <div className="px-4 pl-12 text-sm text-gray-700 dark:text-gray-300">
                                    <p>
                                        Μετά την παραγγελία θα λάβετε από την <strong>tbi bank</strong> μήνυμα με την αίτηση χρηματοδότησης,
                                        για να την ολοκληρώσετε online.
                                    </p>
                                    <p className="mt-1 text-xs text-gray-600 dark:text-gray-400">
                                        Η έγκριση και το επιτόκιο καθορίζονται από την tbi bank, που σας ενημερώνει πριν δεσμευτείτε.
                                        Η παραγγελία αποστέλλεται μετά την έγκριση.
                                    </p>
                                </div>
                            )}

                            {method.attributes.installments && checked && (
                                <div className="px-4 pb-4 pl-12">
                                    <Installments />
                                </div>
                            )}
                            {checked && isFinancingMethod(method) && !method.attributes.installments && <div className="pb-4" />}
                        </div>
                    )
                })}
            </div>
        </fieldset>
    );
};

export default PaymentMethods;
