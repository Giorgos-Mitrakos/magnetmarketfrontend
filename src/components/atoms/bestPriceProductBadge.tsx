'use client';

import Script from 'next/script';

const BestPriceProductBadge = ({ productId }: { productId: number }) => {
    return (
        <>
            <Script
                id="bestprice-product-badge"
                src="https://scripts.bestprice.gr/pbadge.js"
                // (2026-12-03) lazyOnload (πριν: afterInteractive): το pbadge.js (~110 KB) κατέβαινε
                // αμέσως και ανταγωνιζόταν την κύρια εικόνα του προϊόντος (PageSpeed: LCP)
                strategy="lazyOnload"
                data-mid={productId}
            />
            <noscript>
                <a href="https://www.bestprice.gr">BestPrice.gr</a>
            </noscript>
        </>
    );
};

export default BestPriceProductBadge;