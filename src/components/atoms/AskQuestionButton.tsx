'use client'
/**
 * (2026-12-06) «Έχετε απορία; Ρωτήστε μας» δίπλα στα κουμπιά αγοράς: ανοίγει την καρτέλα
 * «Ερωτήσεις», κάνει scroll εκεί και ανοίγει τη φόρμα (πριν η φόρμα ήταν κρυμμένη στη
 * δεύτερη καρτέλα, κάτω από την περιγραφή).
 */
import { FaRegCircleQuestion } from 'react-icons/fa6'

export const ASK_QUESTION_EVENT = 'mm:ask-question'

/** (2026-12-30) Ο χρόνος απάντησης που γράφουμε στη φόρμα ερώτησης — πρέπει να ισχύει */
export const QUESTION_REPLY_TIME = 'Απαντάμε συνήθως μέσα στην ημέρα.'

export default function AskQuestionButton({ className = '' }: { className?: string }) {
    return (
        <button
            type="button"
            onClick={() => window.dispatchEvent(new Event(ASK_QUESTION_EVENT))}
            className={`inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-siteColors-purple transition hover:border-siteColors-purple hover:bg-siteColors-purple/5 dark:border-slate-600 dark:bg-transparent dark:text-slate-100 ${className}`}
        >
            <FaRegCircleQuestion aria-hidden="true" />
            <span>Έχετε απορία; Ρωτήστε μας</span>
        </button>
    )
}
