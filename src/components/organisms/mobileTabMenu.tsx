"use client"
import { FaOpencart } from 'react-icons/fa'
import Link from "next/link";
import { AiOutlineHome, AiOutlineMenu, AiOutlineSearch, AiOutlineUser } from 'react-icons/ai';
import { useSession } from 'next-auth/react';
import { useContext, useEffect, useRef, useState } from 'react';
// import {  useCart } from '@/context/cart';
import MobileDrawer from './mobileDrawer';
import { MenuContext } from '@/context/menu';
import dynamic from 'next/dynamic';
import { ToggleMobileMenu } from '../atoms/toggleMobileMenu';
import { useCheckout } from '@/context/checkout';
import { MenuData } from './mainMenu';
import { trackCartIconClick } from '@/lib/helpers/advanced-analytics';
import WishlistHeaderLink from '@/components/atoms/WishlistHeaderLink';

const SearchInput = dynamic(() => import('@/components/molecules/searchInput'), {
    ssr: false,
    loading: () => <p>Loading...</p>
})

export default function MobileTabMenu({ menuData }: { menuData: MenuData[] }) {
    const { data: session, status } = useSession()

    // const { cart } = useCart()
    const { checkout } = useCheckout()
    const { isMenuOpen, isSearchOpen, toggleSearchDrawer, toggleMenuDrawer, closeMenu } = useContext(MenuContext)

    // (2026-12-06) Η αναζήτηση στο κινητό κλείνει μόνη της αν ο πελάτης δεν την αγγίξει μέσα σε
    // SEARCH_IDLE_MS. Μόλις πατήσει / γράψει μέσα της, μένει ανοιχτή μέχρι να την κλείσει ο ίδιος.
    const SEARCH_IDLE_MS = 6000
    const searchBoxRef = useRef<HTMLDivElement>(null)
    // Ref: το effect εξαρτάται μόνο από το άνοιγμα (όχι από κάθε νέα συνάρτηση του context)
    const toggleSearchRef = useRef(toggleSearchDrawer)
    toggleSearchRef.current = toggleSearchDrawer
    useEffect(() => {
        if (!isSearchOpen) return
        const box = searchBoxRef.current
        const timer = setTimeout(() => toggleSearchRef.current(), SEARCH_IDLE_MS)
        const used = () => clearTimeout(timer)
        const events = ['pointerdown', 'focusin', 'input', 'keydown'] as const
        events.forEach(e => box?.addEventListener(e, used))
        return () => {
            clearTimeout(timer)
            events.forEach(e => box?.removeEventListener(e, used))
        }
    }, [isSearchOpen])

    return (
        <div className='h-full'>
            <div className={`fixed lg:hidden bottom-0 left-0 z-20 h-full w-full shadow-lg bg-blue-100 dark:bg-slate-600
            transition-transform transform ${isMenuOpen ? "translate-x-0" :
                    "-translate-x-full"} duration-500`}>
                <MobileDrawer menuData={menuData} />
            </div>
            <div ref={searchBoxRef} className={`fixed lg:hidden rounded w-full z-50 top-0 bg-white shadow-lg flex justify-center py-4 px-8 
                transition-transform transform ${isSearchOpen ? "translate-y-0" :
                    "-translate-y-full"} duration-500 dark:bg-slate-700`}>
                <SearchInput />
            </div>
            <div className='flex lg:hidden px-2 xs:px-4 text-2xl justify-between z-30 fixed bottom-0 w-full left-0 bg-siteColors-lightblue text-white shadow-topShadow'>
                <Link href="/" className='py-4 xs:px-4' onClick={() => closeMenu()}
                    aria-label="Σύνδεσμος ανακατεύθυνσης στην αρχική σελίδα">
                    <AiOutlineHome aria-label="Κουμπί επιστροφής στην αρχική σελίδα" />
                </Link>
                <button className='py-4 xs:px-4' onClick={toggleSearchDrawer}>
                    <AiOutlineSearch aria-label="Κουμπί εμφάνισης της αναζήτησης" />
                </button>
                <ToggleMobileMenu location="bottom-nav" />
                <WishlistHeaderLink className='py-4 xs:px-4' badgeClassName='top-2 -right-1 xs:right-1' onClick={() => closeMenu()} />
                <Link href="/account" className='py-4 xs:px-4' onClick={() => closeMenu()}
                    aria-label="Σύνδεσμος ανακατεύθυνσης στο λογαριασμό σας">
                    <AiOutlineUser aria-label="Κουμπί ανακατεύθυνσης στο λογαριασμό σας" />
                </Link>
                <Link
                    href="/shopping-cart/"
                    className='py-4 xs:px-4'
                    onClick={() => {
                        trackCartIconClick('mobile-bottom-nav')
                        closeMenu()
                    }}
                    aria-label="Σύνδεσμος ανακατεύθυνσης στο καλάθι σας"
                >
                    <FaOpencart aria-label="Κουμπί ανακατεύθυνσης στο καλάθι σας" />
                </Link>
            </div>
        </div>
    )
}