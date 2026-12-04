'use client'
// (2026-12-04) Κουμπί αντιγραφής (π.χ. IBAN) — χωρίς alert, δείχνει «Αντιγράφηκε» για 2″
import { useState } from 'react'

export default function CopyButton({ text, label = 'Αντιγραφή', className = '' }: { text: string; label?: string; className?: string }) {
    const [state, setState] = useState<'idle' | 'ok' | 'fail'>('idle')
    const copy = async () => {
        try {
            await navigator.clipboard.writeText(text)
            setState('ok')
        } catch {
            setState('fail')
        }
        setTimeout(() => setState('idle'), 2000)
    }
    return (
        <button
            type="button"
            onClick={copy}
            aria-live="polite"
            className={`shrink-0 rounded px-3 py-1.5 text-xs font-medium transition-colors ${state === 'ok'
                ? 'bg-green-100 text-green-800'
                : state === 'fail'
                    ? 'bg-red-100 text-red-700'
                    : 'bg-blue-100 text-blue-700 hover:bg-blue-200'} ${className}`}
        >
            {state === 'ok' ? '✓ Αντιγράφηκε' : state === 'fail' ? 'Επιλέξτε και αντιγράψτε' : label}
        </button>
    )
}
