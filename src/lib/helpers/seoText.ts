// lib/helpers/seoText.ts
// (2026-12-19) Ελάχιστο μήκος meta description: το Bing (Webmaster Tools) σημειώνει ως
// «too short» περιγραφές κάτω από ~120 χαρακτήρες. Συμπληρώνουμε με αληθινές, γενικές
// πληροφορίες του καταστήματος (όχι υποσχέσεις τιμής) μέχρι να φτάσει το ελάχιστο,
// και κόβουμε σε κενό στους 160.

export const DESC_MIN = 120
export const DESC_MAX = 160

const clean = (s: string | null | undefined) => String(s ?? '').replace(/\s+/g, ' ').trim()

function cut(text: string, max: number): string {
    if (text.length <= max) return text
    const part = text.slice(0, max - 1)
    const space = part.lastIndexOf(' ')
    return `${(space > max * 0.6 ? part.slice(0, space) : part).replace(/[\s,.;:–-]+$/, '')}…`
}

/** Γενικές φράσεις καταστήματος, με σειρά προτίμησης */
export const STORE_FILLERS = [
    'Αγοράστε online από το Magnet Market.',
    'Αποστολή με courier σε όλη την Ελλάδα ή παραλαβή από το κατάστημα στη Νέα Αρτάκη.',
    'Ασφαλείς πληρωμές με κάρτα, αντικαταβολή ή τραπεζική κατάθεση.',
]

/**
 * Συμπληρώνει την περιγραφή με φράσεις μέχρι το ελάχιστο μήκος (και δεν ξαναγράφει
 * φράση που ήδη υπάρχει). Μεγάλες περιγραφές μένουν ως έχουν (μόνο κόψιμο στους 160).
 */
export function padDescription(text: string | null | undefined, fillers: string[] = STORE_FILLERS, min = DESC_MIN, max = DESC_MAX): string {
    let out = clean(text)
    if (out && !/[.!;…]$/.test(out)) out = `${out}.`
    for (const f of fillers) {
        if (out.length >= min) break
        const phrase = clean(f)
        if (!phrase || out.toLowerCase().includes(phrase.toLowerCase().slice(0, 25))) continue
        out = out ? `${out} ${phrase}` : phrase
    }
    return cut(out, max)
}
