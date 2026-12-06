'use client'
/**
 * (2026-12-06) Σύνδεσμος «Ρυθμίσεις cookies» (footer): ξανανοίγει το banner συγκατάθεσης,
 * ώστε ο επισκέπτης να αλλάξει ή να ανακαλέσει την επιλογή του οποτεδήποτε (απαίτηση GDPR:
 * η ανάκληση να είναι εξίσου εύκολη με την αποδοχή).
 */
export const COOKIE_SETTINGS_EVENT = 'mm:cookie-settings'

export default function CookieSettingsLink({ className = '' }: { className?: string }) {
    return (
        <button
            type="button"
            onClick={() => window.dispatchEvent(new Event(COOKIE_SETTINGS_EVENT))}
            className={`underline-offset-2 hover:underline ${className}`}
        >
            Ρυθμίσεις cookies
        </button>
    )
}
