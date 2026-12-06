// app/layout.tsx - OPTIMIZED VERSION

import './globals.css'
import { Inter } from 'next/font/google'
import type { Metadata, Viewport } from 'next'
import Header from '@/components/organisms/header'
import Footer from '@/components/organisms/footer'
import Αnnouncement from '@/components/atoms/announcement'
import MobileTabMenu from '@/components/organisms/mobileTabMenu'
import { CheckoutProvider } from '@/context/checkout'
import { WishlistProvider } from '@/context/wishlist'
import CrossSellDialog from '@/components/organisms/CrossSellDialog'
import { MenuProvider } from '@/context/menu'
import { Toaster } from 'sonner'
import SessionProviders from '@/components/molecules/sessionProvider'
import Script from 'next/script'
import BestPriceScript from '@/components/atoms/bestPrice360'
import BestPriceBadge from '@/components/atoms/bestPriceBadge'
import { getMenu } from '@/lib/queries/categoryQuery'
import CookieBannerWrapper from '@/components/molecules/homepage/cookieBannerWrapper'
import ScrollTracker from '@/components/molecules/ScrollTracker'
import CompareBar from '@/components/compare/CompareBar'

// (2026-10-28) Next.js 16: το dynamic(…, { ssr: false }) γίνεται πλέον μέσα σε Client Component
const inter = Inter({ subsets: ['greek', 'latin'], display: 'swap' })

/* ==================== Viewport Configuration ==================== */

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#1e293b' }, // slate-800
  ],
}

/* ==================== Root Metadata ==================== */

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_URL || 'https://magnetmarket.gr'),

  // Basic info
  title: {
    default: 'Magnet Market - Η τεχνολογία στο δικό σου πεδίο!',
    template: '%s | Magnet Market',
  },
  description: 'Ηλεκτρονικό κατάστημα τεχνολογίας με τις καλύτερες τιμές σε υπολογιστές, laptops, smartphones και άλλα προϊόντα.',

  // Application
  applicationName: 'Magnet Market',
  authors: [
    {
      name: 'Magnet Market Team',
      url: 'https://magnetmarket.gr',
    },
  ],
  generator: 'Next.js',
  keywords: [
    'ηλεκτρονικό κατάστημα',
    'τεχνολογία',
    'υπολογιστές',
    'laptops',
    'smartphones',
    'Χαλκίδα',
  ],

  // Category
  category: 'technology',

  // Referrer
  referrer: 'origin-when-cross-origin',

  // Manifest for PWA
  manifest: '/manifest.json',

  // Icons
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/web-app-manifest-192x192.png', sizes: '192x192', type: 'image/png' }, // Το εργαλείο το ονόμασε icon0
      { url: '/web-app-manifest-512x512.png', sizes: '512x512', type: 'image/png' }, // Το εργαλείο το ονόμασε icon1
    ],
    apple: [
      { url: '/apple-icon.png', sizes: '180x180', type: 'image/png' },
    ],
    other: [
      {
        rel: 'mask-icon',
        url: '/maskable_icon.png',
        // @ts-ignore
        color: '#6e276f', // purple
      },
    ],
  },

  // Apple Web App
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Magnet Market',
  },

  // Format detection
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },

  // OpenGraph defaults (pages can override)
  openGraph: {
    type: 'website',
    locale: 'el_GR',
    siteName: 'Magnet Market',
    images: [
      {
        url: '/MARKET MAGNET-LOGO.png',
        width: 1200,
        height: 630,
        alt: 'Magnet Market - Ηλεκτρονικό Κατάστημα Τεχνολογίας',
      },
    ],
  },

  // Twitter defaults
  twitter: {
    card: 'summary_large_image',
    site: '@magnetmarket',
    creator: '@magnetmarket',
  },

  // Verification
  verification: {
    // google: 'your-verification-code-here', // Προαιρετικό - έχεις DNS verification
    other: {
      'msvalidate.01': '0316C00C62960A7CD7E176FD68572160',
    },
  },

  // Robots
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  },
}

/* ==================== Root Layout Component ==================== */

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const menuData = await getMenu()
  const GA_MEASUREMENT_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID as string
  // (2026-12-06) Microsoft Clarity (heatmaps / καταγραφές συνεδριών): CLARITY_PROJECT_ID στο .env
  // (μπαίνει στο HTML κατά το build, όπως το FACEBOOK_PIXEL). Κενό/άκυρο → δεν φορτώνει τίποτα.
  const CLARITY_ID = /^[a-z0-9]{6,20}$/i.test(process.env.CLARITY_PROJECT_ID ?? '') ? process.env.CLARITY_PROJECT_ID : ''


  return (
    <html lang="el" suppressHydrationWarning>
      <head>
        {/* Preconnect to external domains */}
        {/* (2026-11-24) Χωρίς preconnect στο API: ο browser δεν το καλεί στην πρώτη φόρτωση (οι εικόνες
            περνούν από το /_next/image του site) — το PageSpeed το έβγαζε «Unused preconnect».
            Μένει μόνο το φθηνό dns-prefetch για όσες σελίδες το χρειαστούν αργότερα. */}
        <link rel="dns-prefetch" href={process.env.NEXT_PUBLIC_API_URL} />
        <link rel="preconnect" href="https://www.googletagmanager.com" />
        {/* (2026-11-24) crossorigin: το GA στέλνει τα δεδομένα με αίτημα CORS — χωρίς αυτό η σύνδεση δεν ξαναχρησιμοποιούνταν (PageSpeed) */}
        <link rel="preconnect" href="https://www.google-analytics.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://connect.facebook.net" />

        {/* Google Consent Mode v2. (2026-11-26) Η συγκατάθεση διαβάζεται ΕΔΩ, στον browser, και όχι
            στον server: έτσι η σελίδα δεν χρειάζεται cookies για να φτιαχτεί και μπορεί να σερβίρεται από
            cache. Απλό inline script στο <head> → τρέχει πριν από οτιδήποτε άλλο (και πριν το GA).
            Επίσης βάζει data-cc στο <html> όταν ο επισκέπτης έχει ήδη απαντήσει (Αποδοχή ή Απόρριψη),
            ώστε το banner cookies να μην εμφανίζεται ούτε για μια στιγμή (βλ. <style> από κάτω). */}
        <script
          id="google-consent-mode"
          dangerouslySetInnerHTML={{
            __html: `
              (function () {
                var m = document.cookie.match(/(?:^|;\\s*)cookie_consent=([^;]*)/);
                var choice = m ? decodeURIComponent(m[1]) : null;
                var granted = choice === 'true' ? 'granted' : 'denied';
                if (choice !== null) document.documentElement.setAttribute('data-cc', '1');
                window.dataLayer = window.dataLayer || [];
                window.gtag = window.gtag || function(){ dataLayer.push(arguments); };
                gtag('consent', 'default', {
                  'ad_storage': granted,
                  'analytics_storage': granted,
                  'ad_personalization': granted,
                  'ad_user_data': granted,
                  'wait_for_update': 500
                });
                gtag('set', 'ads_data_redaction', true);
                gtag('set', 'url_passthrough', true);
              })();
            `,
          }}
        />
        <style dangerouslySetInnerHTML={{ __html: 'html[data-cc] #mm-cookie-banner{display:none}' }} />

        {/* Facebook Pixel — χωρίς συγκατάθεση cookies μένει σε «revoke»: κρατά τα
            events και δεν στέλνει τίποτα μέχρι το «Αποδοχή όλων» (fbq consent grant).
            (2026-11-26) Το fbq ορίζεται αμέσως (τα events μπαίνουν σε ουρά), αλλά το fbevents.js
            (~100 KB) κατεβαίνει 1,5″ μετά το πλήρες φόρτωμα της σελίδας — αλλιώς στο κινητό
            «έτρωγε» εύρος από το κεντρικό banner (PageSpeed: LCP). */}
        <Script
          id="pixel-script"
          strategy='afterInteractive'
          dangerouslySetInnerHTML={{
            __html: `
              !function(f,b,e,v,n,t,s)
              {if(f.fbq)return;n=f.fbq=function(){n.callMethod ?
                n.callMethod.apply(n, arguments) : n.queue.push(arguments)};
              if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
              n.queue=[];(function(fn){var w=window;function go(){setTimeout(function(){(w.requestIdleCallback||function(c){setTimeout(c,1)})(fn,{timeout:3000})},1500)}if(document.readyState==='complete')go();else w.addEventListener('load',go,{once:true})})(function(){t=b.createElement(e);t.async=!0;
              t.src=v;s=b.getElementsByTagName(e)[0];
              s.parentNode.insertBefore(t,s)})}(window, document,'script',
              'https://connect.facebook.net/en_US/fbevents.js');
              if (!/(?:^|;\\s*)cookie_consent=true(?:;|$)/.test(document.cookie)) fbq('consent', 'revoke');
              fbq('init', '${process.env.FACEBOOK_PIXEL}');
              fbq('track', 'PageView');
            `,
          }}
        />

        {/* Noscript fallback for Facebook Pixel */}
        <noscript>
          {/* Pixel παρακολούθησης χωρίς JavaScript: πρέπει να είναι σκέτο <img> (το next/image θέλει JS) */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            height="1"
            width="1"
            style={{ display: 'none' }}
            src={`https://www.facebook.com/tr?id=${process.env.FACEBOOK_PIXEL}&ev=PageView&noscript=1`}
            alt=""
          />
        </noscript>
      </head>

      <body className={`${inter.className} h-full dark:bg-slate-800`}>
        {/* (2026-11-26) Χωρίς session από τον server: το layout δεν περιέχει κανένα προσωπικό στοιχείο, άρα
            οι σελίδες μπορούν να σερβίρονται από cache. Ο browser ζητά το session αμέσως μετά το φόρτωμα. */}
        <SessionProviders>
          <CheckoutProvider>
          <WishlistProvider>
            <Toaster
              toastOptions={{
                classNames: {
                  error: 'bg-red-400 p-4 rounded-lg',
                  success: 'bg-green-500 p-4 rounded-lg',
                  warning: 'text-yellow-400 p-4 rounded-lg',
                  info: 'bg-blue-300 text-black p-4 rounded-lg',
                },
              }}
              duration={2000}
            />

            {/* (2026-12-06) Αφαιρέθηκε το <PixelTracker /> (react-facebook-pixel): στον browser το
                process.env.FACEBOOK_PIXEL είναι κενό, οπότε έστελνε ΚΑΙ στο παλιό σταθερό pixel
                1151339979478836 — δεύτερο PageView, συμβάντα σε δύο pixel, και πιθανώς πριν από τη
                ρύθμιση συγκατάθεσης. Το pixel φορτώνεται πλέον μόνο από το script #pixel-script. */}

            <Αnnouncement />

            <MenuProvider>
              <Header menuData={menuData} />

              <main
                className='mx-2 sm:mx-4 md:mx-8 relative'
                id="main-content"
                role="main"
              >
                <ScrollTracker />
                {children}
              </main>

              <Footer />
              <BestPriceBadge />
              <CookieBannerWrapper />
              <MobileTabMenu menuData={menuData} />
              {/* «Προστέθηκε στο καλάθι» + «Συχνά αγοράζονται μαζί» */}
              <CrossSellDialog />
              {/* (2026-10-23) Μπάρα σύγκρισης προϊόντων (όταν έχουν επιλεγεί) */}
              <CompareBar />
            </MenuProvider>
          </WishlistProvider>
          </CheckoutProvider>
        </SessionProviders>

        {/* (2026-12-03) Το κλειδί διαβάζεται εδώ (server): μέσα στο client component το
            process.env.BESTPRICE_360_KEY (χωρίς NEXT_PUBLIC_) έβγαινε undefined στον browser */}
        <BestPriceScript apiKey={process.env.BESTPRICE_360_KEY ?? ''} />

        {/* GA μετά το consent mode. (2026-11-26) Το config μπαίνει αμέσως στο dataLayer (τίποτα δεν
            χάνεται), αλλά το gtag.js (~170 KB) κατεβαίνει 1,5″ μετά το πλήρες φόρτωμα της σελίδας,
            ώστε να μην ανταγωνίζεται το κεντρικό banner στο κινητό (PageSpeed: LCP). Αντικαθιστά
            το <GoogleAnalytics> του @next/third-parties, που το φόρτωνε αμέσως. */}
        <Script
          id="ga-deferred"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              window.dataLayer = window.dataLayer || [];
              window.gtag = window.gtag || function(){ dataLayer.push(arguments); };
              gtag('js', new Date());
              gtag('config', '${GA_MEASUREMENT_ID}');
              (function(fn){var w=window;function go(){setTimeout(function(){(w.requestIdleCallback||function(c){setTimeout(c,1)})(fn,{timeout:3000})},1500)}if(document.readyState==='complete')go();else w.addEventListener('load',go,{once:true})})(function(){
                var s = document.createElement('script');
                s.async = true;
                s.src = 'https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}';
                document.head.appendChild(s);
              });
            `,
          }}
        />

        {/* (2026-12-06) Microsoft Clarity: ΜΟΝΟ με συγκατάθεση cookies («Αποδοχή όλων» — η σελίδα
            ξαναφορτώνει μετά την αποδοχή, οπότε ξεκινά αμέσως). Όπως το GA, κατεβαίνει 1,5″ μετά το
            πλήρες φόρτωμα της σελίδας. Το consentv2 δηλώνει στο Clarity ότι υπάρχει συγκατάθεση
            (απαιτείται για επισκέπτες από ΕΕ). Τα πεδία φορμών κρύβονται από το ίδιο το Clarity. */}
        {CLARITY_ID ? (
          <Script
            id="clarity-deferred"
            strategy="afterInteractive"
            dangerouslySetInnerHTML={{
              __html: `
                if (/(?:^|;\\s*)cookie_consent=true(?:;|$)/.test(document.cookie)) {
                  (function(c,l,a,r,i,t,y){
                    c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
                    c[a]('consentv2', { ad_Storage: 'granted', analytics_Storage: 'granted' });
                    (function(fn){var w=window;function go(){setTimeout(function(){(w.requestIdleCallback||function(cb){setTimeout(cb,1)})(fn,{timeout:3000})},1500)}if(document.readyState==='complete')go();else w.addEventListener('load',go,{once:true})})(function(){
                      t=l.createElement(r);t.async=1;t.src='https://www.clarity.ms/tag/'+i;
                      y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
                    });
                  })(window, document, 'clarity', 'script', '${CLARITY_ID}');
                }
              `,
            }}
          />
        ) : null}
      </body>
    </html>
  )
}