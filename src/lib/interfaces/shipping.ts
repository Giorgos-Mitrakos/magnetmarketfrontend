import { getInstallmentsArray } from "../helpers/checkout";
import { IAddresses } from "./addresses";
import { ICartItem, ICartService } from "./cart";
import { ICoupon } from "./coupon"

export type ICheckoutState = {
    cart: ICartItem[];
    addresses: IAddresses;
    shippingMethod: ShippingMethodSelected | null;
    paymentMethod: IPaymentMethod | null;
    appliedCoupon: ICoupon | null;
    availableShippingMethods: { shippings: { data: IShippingMethod[] } };
    availablePaymentMethods: IPaymentMethods;
    installmentsArray: IInstallmentsArray[],
    installments: number;
    totals: Totals;
    /** Δήλωση για τον μειωμένο ΦΠΑ νησιών (προορισμός/εγκατάσταση στο νησί) */
    islandVatDeclared?: boolean;
    /** (2026-11-26) Απαλλαγή ΦΠΑ άρθρου 45 (πρώην 39α) — ο τελικός έλεγχος γίνεται ΠΑΝΤΑ στο Strapi (ΑΑΔΕ) */
    article45?: Article45State | null;
    /** (2026-12-17) Παραλαβή από σημείο ACS (null = στη διεύθυνση) */
    acsPoint?: AcsPointChoice | null;
};

/** (2026-12-17) Σημείο ACS: κατάστημα (REC, του Τ.Κ. παράδοσης) ή Smartpoint locker */
export type AcsPointChoice = {
    kind: 'store' | 'locker';
    /** «ΣΤΑΘΜΟΣ-ΚΛΑΔΟΣ» — για locker υποχρεωτικό (null = δεν επιλέχθηκε ακόμα) */
    id: string | null;
    name?: string;
    address?: string;
    zip?: string;
    city?: string;
};

/** (2026-12-17) Σημείο ACS όπως το επιστρέφει το Strapi */
export type AcsPoint = {
    id: string;
    kind: 'store' | 'locker';
    stationId: string;
    branchId: number;
    name: string;
    address: string;
    zip: string;
    city: string;
    area: string;
    hours: string;
    hoursSaturday: string;
    lat: number | null;
    lng: number | null;
};

/** (2026-11-26) Επιλογή του πελάτη για το άρθρο 45. Τα στοιχεία εκπροσώπου είναι προαιρετικά. */
export type Article45State = {
    requested: boolean;
    /** Το ΑΦΜ για το οποίο έγινε ο έλεγχος — αν αλλάξει, η επιλογή ακυρώνεται */
    afm: string;
    reprIdentityType?: number | null;
    /** 5 τελευταίοι χαρακτήρες ταυτότητας/διαβατηρίου */
    reprIdentityNo?: string;
    reprMobile?: string;
    /** Κωδικός μιας χρήσης (6 ψηφία) που εκδίδει η επιχείρηση-αγοραστής στην εφαρμογή 39α της ΑΑΔΕ */
    otpId?: string;
};

export type Totals = {
    subtotal: number;
    shipping: number | null;
    payment: number;
    discount: number;
    interestCost: number;
    total: number;
    /** Το εφαρμοσμένο κουπόνι δεν ισχύει πια (π.χ. άλλαξε το καλάθι) */
    couponError?: string | null;
    /** Προειδοποιήσεις του Strapi (διαθεσιμότητα, κόστος αποστολής κ.λπ.) */
    warnings?: string[];
    /** Μειωμένος ΦΠΑ νησιών — applied ή μόνο ενημερωτικό μήνυμα */
    islandVat?: IslandVatInfo | null;
    /** (2026-10-23) Μέρος του discount από πακέτα «Αγοράστε τα μαζί» */
    bundleDiscount?: number;
    bundles?: AppliedBundle[];
    /** (2026-11-27) Σύνολα ανά προϊόν από το Strapi (άρθρο 45 / ΦΠΑ νησιών) */
    lines?: QuoteLine[];
    /** (2026-12-30) Σύνολο υπηρεσιών με τις τιμές του site (μέσα στο subtotal) */
    servicesTotal?: number;
}

/** (2026-11-27) Σύνολο γραμμής όπως το υπολόγισε το Strapi (πριν από κουπόνι/πακέτα) */
export type QuoteLine = {
    documentId: string;
    quantity: number;
    totalPrice: number;
    vatRate: number;
    /** Χωρίς ΦΠΑ — άρθρο 45 */
    taxExempt: boolean;
}

/** (2026-10-23) Πακέτο «Αγοράστε τα μαζί» που εφαρμόστηκε στο καλάθι */
export type AppliedBundle = {
    documentId: string;
    name: string;
    percent: number;
    sets: number;
    amount: number;
}

export type IslandVatInfo = {
    applied: boolean;
    rate: number | null;
    area: string | null;
    check: string | null;
    message: string | null;
    /** Πόσο λιγότερο κοστίζουν τα προϊόντα σε σχέση με τις τιμές του site (24%) */
    productsSaving?: number;
    /** Μπορεί να εφαρμοστεί με τη δήλωση του πελάτη */
    eligible?: boolean;
    needsDeclaration?: boolean;
    /** Το κείμενο της δήλωσης */
    declaration?: string | null;
    /** Θα ζητηθεί βεβαίωση έναρξης / υποκαταστήματος πριν το τιμολόγιο */
    reviewRequired?: boolean;
}


export interface IShippingMethods {
    shippings: {
        data: IShippingMethod[]
    }
}

export interface IShippingMethod {
    /** documentId του Strapi v3 */
    id: string
    attributes: {
        name: string
        is_free_shipping?: boolean
        /** Δωρεάν μεταφορικά από αυτό το ποσό (αξία προϊόντων) — null = χωρίς όριο */
        free_shipping_over?: number | null
        /** (2026-12-17) Επιλογή παραλαβής από κατάστημα ACS / Smartpoint locker */
        acs_points?: boolean
        /** (2026-12-17) Ποια είδη εμφανίζονται (ACS_CHECKOUT_POINTS στο Strapi) */
        acs_point_kinds?: ('store' | 'locker')[]
        payments: IPaymentMethods
    }
}

export type ShippingMethodSelected = {
    id: string | null,
    shipping: string | null
}

export interface IPaymentMethods {
    data: IPaymentMethod[]
}

export enum PaymentMethodEnum {
    CREDIT_CARD = "credit_card",
    DEBIT_CARD = "debit_card",
    CASH = "cash",
    CASH_ON_DELIVERY = "cash_on_delivery",
    BANK_TRANSFER = "bank_transfer",
    IRIS_PAYMENT = 'iris_payment',
    /** (2026-12-04) Χρηματοδότηση tbi bank (αίτηση από το διαχειριστικό της tbi) */
    TBI_FINANCING = 'tbi_financing'
}

export interface IPaymentMethod {
    /** documentId του Strapi v3 */
    id: string
    attributes: {
        name: string
        description: string
        price: number
        method: PaymentMethodEnum
        range: {
            minimum: number
            maximum: number | null
        } | null
        isActive: boolean
        installments: {
            max_installments: number
            free_rate_months: number
            annual_rate: number
            /** (2026-12-04) Όρια δόσεων */
            min_installments?: number
            min_amount?: number
            max_amount?: number | null
        } | null
    }
}

export type InstallmentType = {
    mothlyInstallment: number,
    installments: number,
    totalCost: number
}

export interface IInstallmentsArray {
    monthlyInstallment: string,
    installments: number,
    totalCost: number
    /** (2026-12-04) Άτοκη επιλογή (κάρτα) */
    interestFree?: boolean
    /** (2026-12-04) Επιθυμητές δόσεις tbi bank — χωρίς ποσό (τον τόκο τον ορίζει η tbi) */
    financing?: boolean
}

type CartAction =
    | { type: "ADD_ITEM"; payload: ICartItem }
    | { type: "REMOVE_ITEM"; payload: ICartItem } // itemId
    | { type: "INCREASE_ITEM_QUANTITY"; payload: { item: ICartItem; quantity: number } }
    | { type: "DECREASE_ITEM_QUANTITY"; payload: { item: ICartItem; quantity: number } }
    | { type: 'HYDRATE_CART'; payload: ICheckoutState }
    | { type: "CLEAR_CART" }
    | { type: "RECALCULATE_TOTALS", payload: Totals }
    // (2026-12-30) Υπηρεσίες μιας γραμμής (αντικαθιστά τη λίστα)
    | { type: "SET_ITEM_SERVICES"; payload: { id: number; services: ICartService[] } }

type AddressAction = { type: "SAVE_ADDRESS"; payload: IAddresses }

type ShippingAction = { type: "SAVE_SHIPPING_METHOD"; payload: { shippingMethod: ShippingMethodSelected, availablePayments: IPaymentMethods } }
    | { type: "SAVE_PAYMENT_METHOD"; payload: IPaymentMethod }
    | { type: "SAVE_AVAILABLE_SHIPPINGS"; payload: IShippingMethods }
    | { type: "SAVE_AVAILABLE_PAYMENTS"; payload: IPaymentMethods }

type PaymentAction = { type: "SAVE_INSTALLMENTS"; payload: number }
    | { type: "SAVE_INSTALLMENTS_ARRAY"; payload: IInstallmentsArray[] }

type CouponAction = { type: "APPLY_COUPON"; payload: ICoupon }
    | { type: "REMOVE_COUPON" }
    | { type: "SET_ISLAND_VAT_DECLARED"; payload: boolean }
    | { type: "SET_ARTICLE_45"; payload: Article45State | null }
    | { type: "SET_ACS_POINT"; payload: AcsPointChoice | null }

type LocalStorageAction = { type: "CLEAR_LOCALESTORAGE" }

type PurchaseCompleteAction = {
    type: "PURCHASE_COMPLETE"; payload: {
        transactionId: string;
        shipping: number;
        tax: number;
        items: ICartItem[];
        coupon?: string;
    }
}

// Actions for useReducer
export type CheckoutAction = CartAction | AddressAction | ShippingAction | PaymentAction | CouponAction | LocalStorageAction | PurchaseCompleteAction;
