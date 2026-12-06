"use client";
import { useEffect, useState } from "react";
import { getCookie, setCookie } from "cookies-next";
import { FaCookieBite, FaTimes } from "react-icons/fa";
import { IoMdInformationCircleOutline } from "react-icons/io";
import { COOKIE_SETTINGS_EVENT } from "@/components/atoms/CookieSettingsLink";

/**
 * (2026-12-06) Όταν ο επισκέπτης ανακαλεί τη συγκατάθεση: σβήνουμε τα cookies στατιστικών /
 * διαφήμισης που έχουν ήδη μπει (Google Analytics, Facebook, Microsoft Clarity).
 */
const TRACKING_COOKIE = /^(_ga|_gid|_gat|_gcl|_fbp|_fbc|_clck|_clsk)/;
function clearTrackingCookies() {
  const host = window.location.hostname;
  const domains = ["", host, "." + host, "." + host.replace(/^www\./, "")];
  document.cookie.split(";").forEach((c) => {
    const name = c.split("=")[0].trim();
    if (!TRACKING_COOKIE.test(name)) return;
    domains.forEach((d) => {
      document.cookie = `${name}=; Max-Age=0; path=/${d ? `; domain=${d}` : ""}`;
    });
  });
}

export default function CookieBannerClient() {
  // (2026-11-25) Εμφανίζεται ΑΜΕΣΩΣ από το HTML (χωρίς αναμονή JavaScript / fade-in — ως το μεγαλύτερο
  // στοιχείο στην οθόνη του κινητού, η καθυστέρηση έσπρωχνε το LCP του PageSpeed στα ~4″).
  // (2026-11-26) Ο server δεν διαβάζει πλέον το cookie: όποιος έχει ήδη απαντήσει δεν βλέπει το banner
  // χάρη στο data-cc του <html> (inline script του layout) + CSS, και εδώ απλώς αφαιρείται.
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    if (getCookie("cookie_consent") !== undefined) setHidden(true);
  }, []);
  // Μόνο για το κλείσιμο (fade-out)
  const [animate, setAnimate] = useState(true);

  // (2026-12-06) «Ρυθμίσεις cookies» (footer): ξανανοίγει το banner για αλλαγή της επιλογής
  useEffect(() => {
    const open = () => {
      document.documentElement.removeAttribute("data-cc");
      setAnimate(true);
      setHidden(false);
    };
    window.addEventListener(COOKIE_SETTINGS_EVENT, open);
    return () => window.removeEventListener(COOKIE_SETTINGS_EVENT, open);
  }, []);

  const updateConsent = (allowed: boolean) => {
    // Facebook Pixel: ξεκινά σε «revoke» (layout.tsx) αν δεν υπάρχει συγκατάθεση
    if (typeof window.fbq !== 'undefined') {
      window.fbq('consent', allowed ? 'grant' : 'revoke');
    }

    // Check if gtag exists
    if (typeof window.gtag === 'undefined') {
      return;
    }

    // Google Consent Mode v2 update
    window.gtag("consent", "update", {
      ad_storage: allowed ? "granted" : "denied",
      analytics_storage: allowed ? "granted" : "denied",
      ad_personalization: allowed ? "granted" : "denied",
      ad_user_data: allowed ? "granted" : "denied",
    });

  };

  const handleConsent = (allowed: boolean) => {
    const previous = getCookie("cookie_consent");
    // 1. Set cookie
    setCookie("cookie_consent", String(allowed), {
      maxAge: 60 * 60 * 24 * 365,
      path: "/",
    });

    // 2. Update consent mode
    updateConsent(allowed);

    // 3. Hide banner
    setAnimate(false);
    setTimeout(() => setHidden(true), 350);

    // 4. Reload page to re-track with new consent (optional but recommended)
    // (2026-12-06) Ανάκληση (από «Ρυθμίσεις cookies»): σβήνουμε τα cookies στατιστικών και
    // ξαναφορτώνουμε, ώστε GA / Facebook / Clarity να σταματήσουν αμέσως.
    if (!allowed && String(previous) === "true") {
      clearTrackingCookies();
      setTimeout(() => window.location.reload(), 500);
    }
    if (allowed) {
      setTimeout(() => {
        window.location.reload();
      }, 500);
    }
  };

  if (hidden) return null;

  return (
    <div
      id="mm-cookie-banner"
      className={`
        fixed bottom-4 left-4 right-4 max-w-md mx-auto z-50
        bg-white p-5 rounded-xl shadow-lg border border-gray-200
        transition-all duration-300 transform
        ${animate ? "translate-y-0 opacity-100" : "translate-y-10 opacity-0"} dark:bg-slate-800 dark:border-slate-700`}
    >
      <div className="flex items-start mb-3">
        <div className="bg-blue-600 p-2 rounded-lg mr-3 flex items-center justify-center">
          <FaCookieBite className="h-5 w-5 text-white" />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-blue-800 dark:text-blue-300">
            Ρυθμίσεις Cookies
          </h2>
          <div className="flex items-center text-xs mt-1 text-blue-600 dark:text-blue-300">
            <IoMdInformationCircleOutline className="mr-1" />
            Επιλέξτε προτιμήσεις cookies.
          </div>
        </div>
      </div>

      <p className="text-sm text-gray-600 mb-4 dark:text-slate-300">
        Χρησιμοποιούμε cookies για να βελτιώσουμε την εμπειρία σας. 
        Διαβάστε την{" "}
        <a
          href="/pages/politiki-aporritoy"
          className="text-blue-700 hover:underline font-medium dark:text-blue-300"
        >
          Πολιτική Απορρήτου
        </a>.
      </p>

      <div className="flex flex-col sm:flex-row gap-3">
        <button
          onClick={() => handleConsent(false)}
          className="flex-1 px-4 py-2.5 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50 dark:text-slate-200 dark:border-slate-600 dark:hover:bg-slate-700"
        >
          Απόρριψη
        </button>
        <button
          onClick={() => handleConsent(true)}
          className="flex-1 px-4 py-2.5 rounded-lg bg-gradient-to-r from-blue-700 to-pink-600 text-white"
        >
          Αποδοχή όλων
        </button>
      </div>
    </div>
  );
}