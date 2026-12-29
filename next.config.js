const withBundleAnalyzer = require('@next/bundle-analyzer')({
  enabled: process.env.ANALYZE === 'true',
})

// Οι διευθύνσεις έρχονται ΜΟΝΟ από το .env (.env.local στην ανάπτυξη,
// .env.production / μεταβλητές του server στην παραγωγή):
//   NEXT_PUBLIC_API_URL, NEXT_URL, NEXTAUTH_URL
// Προσοχή: οι NEXT_PUBLIC_* «ψήνονται» στο build — αλλαγή τους θέλει νέο build.
const apiUrl = (() => {
  try {
    return new URL(process.env.NEXT_PUBLIC_API_URL || 'http://localhost:1337')
  } catch {
    return new URL('http://localhost:1337')
  }
})()

// Strapi σε τοπική διεύθυνση (localhost / 127.0.0.1 / ιδιωτικό δίκτυο) — συνήθως στην ανάπτυξη
const isLocalApi = /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|\[?::1\]?$)/.test(apiUrl.hostname)

/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    // (2026-10-28) Next.js 16: επιτρέπονται μόνο οι ποιότητες που δηλώνονται εδώ
    // (όσες χρησιμοποιούμε σε quality={…}). Άλλη τιμή → στρογγυλεύει στην πλησιέστερη.
    qualities: [60, 75, 80, 85, 90],
    // (2026-11-26) AVIF όπου το υποστηρίζει ο browser (σχεδόν όλοι σήμερα), αλλιώς WebP. Το AVIF είναι
    // ~30–50% μικρότερο — στο κινητό το κεντρικό banner (LCP) κατεβαίνει πιο γρήγορα. Η πρώτη μετατροπή
    // κάθε εικόνας θέλει λίγο περισσότερο χρόνο στον server· μετά σερβίρεται από την cache.
    formats: ['image/avif', 'image/webp'],
    // (2026-11-25) Οι βελτιστοποιημένες εικόνες μένουν 30 ημέρες στην cache του browser (ήταν λίγες ώρες —
    // WebPageTest «Cache Static Content: D»). Τα αρχεία του Strapi έχουν μοναδικό όνομα, άρα μια νέα εικόνα
    // παίρνει νέο URL και δεν κινδυνεύουμε να βλέπει ο επισκέπτης την παλιά.
    minimumCacheTTL: 2592000,
    // (2026-10-28) Next.js 16: μπλοκάρει εικόνες από τοπικές IP. Τις επιτρέπουμε μόνο
    // όταν το Strapi είναι τοπικό (ανάπτυξη) — στην παραγωγή μένει κλειστό.
    dangerouslyAllowLocalIP: isLocalApi,
    // Εικόνες από το Strapi (ό,τι ορίζει το NEXT_PUBLIC_API_URL)
    remotePatterns: [
      {
        protocol: apiUrl.protocol.replace(':', ''),
        hostname: apiUrl.hostname,
        ...(apiUrl.port ? { port: apiUrl.port } : {}),
        pathname: '/uploads/**',
      },
    ],
  },

  // Αφαίρεσε console.logs από production — (2026-11-23) ΚΡΑΤΑ τα console.error/warn,
  // αλλιώς στην παραγωγή δεν γράφεται κανένα σφάλμα στο log (π.χ. αποτυχίες πληρωμών)
  compiler: {
    removeConsole: process.env.NODE_ENV === 'production' ? { exclude: ['error', 'warn'] } : false,
  },
  // (2026-11-26) inlineCss: δοκιμάστηκε και ΑΠΕΝΕΡΓΟΠΟΙΗΘΗΚΕ. Το Next βάζει το CSS ΔΥΟ φορές
  // στη σελίδα (<style> + δεδομένα του React): +~40 KB συμπιεσμένα σε ΚΑΘΕ σελίδα, ενώ ως αρχείο
  // (~23 KB) κατεβαίνει μία φορά και μένει στην cache για τις επόμενες σελίδες.
  experimental: {
    inlineCss: false,
  },

  // (2026-11-18) Δοκιμαστικό site (π.χ. test.magnetmarket.gr): SITE_NOINDEX=true στο .env
  // → καμία σελίδα στο Google (X-Robots-Tag σε όλες τις απαντήσεις + robots.txt «Disallow: /»).
  async headers() {
    // (2026-11-25) Headers ασφαλείας σε όλες τις σελίδες (securityheaders.com).
    // - X-Frame-Options: το site δεν ανοίγει μέσα σε <iframe> άλλου site (clickjacking)
    // - X-Content-Type-Options: ο browser δεν «μαντεύει» τύπο αρχείου
    // - Referrer-Policy: σε άλλα sites πηγαίνει μόνο το https://magnetmarket.gr, όχι ολόκληρη η διεύθυνση
    // - Permissions-Policy: κλειστά κάμερα / μικρόφωνο / τοποθεσία (δεν τα χρησιμοποιεί το site)
    // - Content-Security-Policy: ποια scripts/εικόνες/συνδέσεις επιτρέπονται (βλ. παρακάτω) —
    //   αν προστεθεί νέο εξωτερικό script (π.χ. νέα τράπεζα), πρέπει να μπει στη λίστα.
    const security = [
      { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      // (2026-12-07) Χωρίς browsing-topics: ο Chrome το έχει καταργήσει και έβγαζε προειδοποίηση στην κονσόλα
      { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
    ]
    // (2026-12-13) Content-Security-Policy ΕΝΕΡΓΟ (ήταν «μόνο αναφορά» από 25/11).
    // Η λίστα συμπληρώθηκε από τις αναφορές 2,5 εβδομάδων (csp-reports.log):
    // - Google Analytics 4 / Google signals: stats.g.doubleclick.net, analytics.google.com,
    //   www.google.com / .gr / .com.cy (pixel κοινού — οι άλλες χώρες σπάνιες, απλώς δεν μετρώνται)
    // - Meta: εικόνες από connect.facebook.net, φόρμα fallback προς www.facebook.com,
    //   «API μετατροπών με το Meta» σε Google Cloud Run (*.a.run.app — αλλάζει όνομα, π.χ. mpc-prod-23 / mpc2-prod-26)
    // - Εικόνες μέσα στις περιγραφές προϊόντων από τους προμηθευτές (δεκάδες sites) → img-src https:
    // ΔΕΝ προστέθηκαν (επεκτάσεις browser / σκουπίδια): eval, wasm-eval, *.on.aws, simplycodes,
    //   aitopia, «https://category».
    // Οι παραβιάσεις συνεχίζουν να γράφονται στο csp-reports.log (report-uri).
    const csp = [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' https://www.googletagmanager.com https://www.google-analytics.com https://connect.facebook.net https://scripts.bestprice.gr https://360.bestprice.gr https://apis.google.com https://www.clarity.ms https://*.clarity.ms",
      "style-src 'self' 'unsafe-inline'",
      `img-src 'self' data: blob: https: ${apiUrl.origin}`,
      "font-src 'self' data: https://fonts.gstatic.com",
      `connect-src 'self' data: ${apiUrl.origin} https://*.google-analytics.com https://*.analytics.google.com https://analytics.google.com https://stats.g.doubleclick.net https://www.google.com https://www.google.gr https://www.google.com.cy https://www.googletagmanager.com https://www.facebook.com https://connect.facebook.net https://*.a.run.app https://*.bestprice.gr https://*.clarity.ms`,
      "frame-src 'self' https://www.youtube-nocookie.com https://www.youtube.com https://www.facebook.com https://www.googletagmanager.com https://*.google.com https://*.bestprice.gr",
      "form-action 'self' https://paycenter.piraeusbank.gr https://www.facebook.com",
      "frame-ancestors 'self' https://magnetmarket.gr https://www.magnetmarket.gr",
      "base-uri 'self'",
      "object-src 'none'",
      'report-uri /api/csp-report',
    ].join('; ')
    security.push({ key: 'Content-Security-Policy', value: csp })

    const noindex = process.env.SITE_NOINDEX === 'true'
      ? [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }]
      : []
    // (2026-12-29) Η προεπισκόπηση άρθρων ανοίγει μέσα στο admin του Strapi (iframe) → μόνο εκεί
    // επιτρέπεται και το origin του backend στο frame-ancestors (οι browsers αγνοούν τότε το X-Frame-Options).
    const cspPreview = csp.replace(
      "frame-ancestors 'self' https://magnetmarket.gr https://www.magnetmarket.gr",
      `frame-ancestors 'self' https://magnetmarket.gr https://www.magnetmarket.gr ${apiUrl.origin}`
    )
    return [
      { source: '/:path*', headers: [...security, ...noindex] },
      { source: '/blog/preview/:path*', headers: [{ key: 'Content-Security-Policy', value: cspPreview }] },
    ]
  },
}

module.exports = withBundleAnalyzer(nextConfig)
