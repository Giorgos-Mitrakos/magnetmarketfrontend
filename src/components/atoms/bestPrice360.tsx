'use client'
import Script from "next/script";

/**
 * BestPrice 360 (tracking).
 * (2026-12-03) Το κλειδί έρχεται ως prop από το layout (server). Πριν διαβαζόταν από το
 * process.env.BESTPRICE_360_KEY μέσα σε client component — χωρίς πρόθεμα NEXT_PUBLIC_
 * το Next δεν το περνά στον browser, άρα το connect γινόταν με «undefined».
 */
const BestPriceScript = ({ apiKey }: { apiKey: string }) => {
    if (!apiKey) return null;
    return (
        <Script
            id="bestprice-init"
            strategy="lazyOnload"
            dangerouslySetInnerHTML={{
                __html: `
            (function (a, b, c, d, s) {
              a.__bp360 = c;
              a[c] = a[c] || function () {
                (a[c].q = a[c].q || []).push(arguments);
              };
              s = b.createElement('script');
              s.async = true;
              s.src = '//360.bestprice.gr/360.js';
              s.charset = 'utf-8';
              (b.body || b.head).appendChild(s);
            })(window, document, 'bp');
            window.bp && window.bp('connect', ${JSON.stringify(apiKey)});
          `,
            }}
        />
    );
};

export default BestPriceScript
