// lib/helpers/pendingServices.ts
// (2026-12-30) Υπηρεσίες που διάλεξε ο πελάτης στη σελίδα προϊόντος ΠΡΙΝ το
// βάλει στο καλάθι. Το «Προσθήκη στο καλάθι» τις παίρνει από εδώ (takePending).
// Μόνο στη μνήμη της σελίδας — όχι localStorage.
import { useSyncExternalStore } from 'react'
import type { ICartService } from '@/lib/interfaces/cart'

const pending = new Map<number, ICartService[]>()
const listeners = new Set<() => void>()
const EMPTY: ICartService[] = []

function emit() {
    listeners.forEach((l) => l())
}

export function getPending(productId: number): ICartService[] {
    return pending.get(productId) ?? EMPTY
}

export function setPending(productId: number, services: ICartService[]) {
    if (services.length) pending.set(productId, services)
    else pending.delete(productId)
    emit()
}

/** Οι επιλεγμένες υπηρεσίες για την προσθήκη στο καλάθι (και καθάρισμα) */
export function takePending(productId: number): ICartService[] {
    const list = pending.get(productId) ?? EMPTY
    if (list.length) {
        pending.delete(productId)
        emit()
    }
    return list
}

export function usePendingServices(productId: number): ICartService[] {
    return useSyncExternalStore(
        (cb) => {
            listeners.add(cb)
            return () => listeners.delete(cb)
        },
        () => getPending(productId),
        () => EMPTY
    )
}
