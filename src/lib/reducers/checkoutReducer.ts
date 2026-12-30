// lib/reducers/checkoutReducer.ts (ή όπου έχετε τον reducer)

import { trackAddPaymentInfo, trackAddShippingInfo, trackCartEvent, trackPurchase, trackViewCart, isTransactionTracked, trackAddToCart, trackRemoveFromCart } from "../helpers/analytics";
import { saveCheckoutToLocalStorage } from "../helpers/storage-helper";
import { defaultInstallmentsFor } from "../helpers/checkout";
import { CheckoutAction, ICheckoutState } from "../interfaces/shipping";
import type { ICartService } from "../interfaces/cart";

/** (2026-12-30) Υπηρεσίες ανά τεμάχιο: όχι πάνω από την ποσότητα της γραμμής */
function clampServices(services: ICartService[] | undefined, quantity: number): ICartService[] | undefined {
    if (!services?.length) return services
    return services.map((s) => (s.pricing === 'per_item' ? { ...s, quantity: Math.min(Math.max(1, s.quantity), quantity) } : { ...s, quantity: 1 }))
}

/** (2026-12-30) Νέες υπηρεσίες πάνω στις υπάρχουσες (ίδια υπηρεσία → +ποσότητα) */
function mergeServices(current: ICartService[] | undefined, added: ICartService[] | undefined, quantity: number): ICartService[] | undefined {
    if (!added?.length) return current
    const map = new Map((current ?? []).map((s) => [s.documentId, { ...s }]))
    for (const s of added) {
        const prev = map.get(s.documentId)
        map.set(s.documentId, prev ? { ...prev, quantity: prev.quantity + s.quantity } : { ...s })
    }
    return clampServices([...map.values()], quantity)
}

export const initialCheckoutState = {
    cart: [],
    addresses: {
        different_shipping: false,
        deliveryNotes: '',
        isGift: false,
        giftMessage: '',
        billing: {
            isInvoice: false,
            email: '',
            firstname: '',
            lastname: '',
            street: '',
            city: '',
            state: '',
            zipCode: '',
            country: '',
            telephone: '',
            mobilePhone: '',
            afm: '',
            doy: '',
            companyName: '',
            businessActivity: '',
        },
        shipping: {
            firstname: '',
            lastname: '',
            street: '',
            city: '',
            state: '',
            zipCode: '',
            country: '',
            telephone: '',
            mobilePhone: '',
        }
    },
    shippingMethod: {
        id: null,
        shipping: null
    },
    paymentMethod: null,
    availableShippingMethods: { shippings: { data: [] } },
    availablePaymentMethods: { data: [] },
    appliedCoupon: null,
    installmentsArray: [],
    installments: 1,
    totals: {
        subtotal: 0,
        shipping: null,
        payment: 0,
        discount: 0,
        interestCost: 0,
        total: 0,
    }
};

export const checkoutReducer = (state: ICheckoutState, action: CheckoutAction): ICheckoutState => {
    let newState: ICheckoutState;

    if (!state) return initialCheckoutState;

    switch (action.type) {
        case "ADD_ITEM": {
            const newItem = action.payload;
            if (newItem.status === "OutOfStock" || newItem.status === "Discontinued") {
                newState = state
                break;
            }

            const existingItemIndex = state.cart.findIndex(
                item => item.id === newItem.id
            );

            if (existingItemIndex >= 0) {
                const updatedItems = [...state.cart];
                const existing = updatedItems[existingItemIndex];
                const quantity = existing.quantity + newItem.quantity;
                updatedItems[existingItemIndex] = {
                    ...existing,
                    // ο (νέος) σύνδεσμος προπαραγγελίας κρατιέται στη γραμμή
                    ...(newItem.preorderToken ? { preorderToken: newItem.preorderToken, preorderMax: newItem.preorderMax } : {}),
                    quantity,
                    // (2026-12-30) Υπηρεσίες: ανά τεμάχιο για τα νέα τεμάχια
                    services: mergeServices(existing.services, newItem.services, quantity),
                };

                newState = {
                    ...state,
                    cart: updatedItems,
                };
            } else {
                const updatedItems = [...state.cart, { ...newItem, services: clampServices(newItem.services, newItem.quantity) }];
                newState = { ...state, cart: updatedItems };
            }

            trackAddToCart(newItem);
            break;
        }

        case "REMOVE_ITEM": {
            if (!state) return initialCheckoutState;

            const filteredItems = state.cart.filter((item) => item.id !== action.payload.id);
            if (filteredItems.length === 0) {
                newState = { ...state, cart: [] };
            }
            else {
                newState = { ...state, cart: filteredItems };
                trackRemoveFromCart(action.payload);
            }
            break;
        }

        case "INCREASE_ITEM_QUANTITY": {
            if (!state) return initialCheckoutState;
            const updatedItems = state.cart.map((item) =>
                item.id === action.payload.item.id
                    // Προπαραγγελία με σύνδεσμο: όχι πάνω από το όριο του συνδέσμου
                    ? { ...item, quantity: item.preorderMax ? Math.min(item.preorderMax, item.quantity + 1) : item.quantity + 1 }
                    : item
            );

            newState = { ...state, cart: updatedItems };
            trackAddToCart(action.payload.item);
            break;
        }

        case "DECREASE_ITEM_QUANTITY": {
            if (!state) return initialCheckoutState;
            const updatedItems = state.cart.map((item) =>
                item.id === action.payload.item.id && item.quantity > 1
                    // (2026-12-30) οι υπηρεσίες ανά τεμάχιο ακολουθούν τη μείωση
                    ? { ...item, quantity: item.quantity - 1, services: clampServices(item.services, item.quantity - 1) }
                    : item
            );

            newState = { ...state, cart: updatedItems };
            trackRemoveFromCart(action.payload.item);
            break;
        }

        case "SET_ITEM_SERVICES": {
            const { id, services } = action.payload;
            newState = {
                ...state,
                cart: state.cart.map((item) =>
                    item.id === id ? { ...item, services: services.length ? clampServices(services, item.quantity) : undefined } : item
                ),
            };
            break;
        }

        case "CLEAR_CART": {
            newState = { ...state, cart: [], islandVatDeclared: false };
            break;
        }

        case "CLEAR_LOCALESTORAGE": {
            newState = initialCheckoutState;
            break;
        }

        case 'HYDRATE_CART': {
            // if (action.payload.cart.length > 0) {
            //     trackViewCart(action.payload.cart);
            // }
            return action.payload;
        }

        case 'SAVE_ADDRESS': {
            newState = { ...state, addresses: action.payload }
            break;
        }

        case 'SAVE_INSTALLMENTS': {
            newState = { ...state, installments: action.payload }
            break;
        }

        case 'SAVE_AVAILABLE_SHIPPINGS': {
            newState = { ...state, availableShippingMethods: action.payload }
            break;
        }

        case 'SAVE_AVAILABLE_PAYMENTS': {
            newState = { ...state, availablePaymentMethods: action.payload }
            break;
        }

        case 'SAVE_SHIPPING_METHOD': {
            newState = {
                ...state,
                shippingMethod: action.payload.shippingMethod,
                availablePaymentMethods: action.payload.availablePayments,
                paymentMethod: null,
                installments: 1,
                // (2026-12-17) Νέος τρόπος αποστολής → παράδοση στη διεύθυνση μέχρι να διαλέξει σημείο ACS
                acsPoint: null
            }

            // Track shipping με όνομα μεθόδου
            // payload.shippingMethod = { id: number, shipping: string }
            if (state.cart.length > 0 && action.payload.shippingMethod?.shipping) {
                trackAddShippingInfo(
                    state.cart,
                    action.payload.shippingMethod.shipping // ✅ Είναι ήδη string
                );
            }
            break;
        }

        case 'SAVE_PAYMENT_METHOD': {
            // (2026-12-04) tbi bank: προεπιλογή επιθυμητών δόσεων (π.χ. 12) — αλλιώς εφάπαξ
            newState = { ...state, paymentMethod: action.payload, installments: defaultInstallmentsFor(action.payload) }

            // Track payment με όνομα μεθόδου
            // payload = IPaymentMethod (με attributes.name)
            if (state.cart.length > 0 && action.payload) {
                trackAddPaymentInfo(
                    state.cart,
                    action.payload.attributes?.name || 'card'
                );
            }
            break;
        }

        case 'SAVE_INSTALLMENTS_ARRAY': {
            newState = { ...state, installmentsArray: action.payload }
            break;
        }

        case 'RECALCULATE_TOTALS': {
            newState = {
                ...state,
                totals: action.payload,
            };
            break;
        }

        case 'APPLY_COUPON': {
            newState = { ...state, appliedCoupon: action.payload }
            break;
        }

        case 'REMOVE_COUPON': {
            newState = { ...state, appliedCoupon: null }
            break;
        }

        case 'SET_ISLAND_VAT_DECLARED': {
            newState = { ...state, islandVatDeclared: action.payload }
            break;
        }

        case 'SET_ARTICLE_45': {
            newState = { ...state, article45: action.payload }
            break;
        }

        case 'SET_ACS_POINT': {
            // (2026-12-17) Locker: χωρίς αντικαταβολή → αν ήταν επιλεγμένη, ξαναδιαλέγει πληρωμή
            const dropCod = action.payload?.kind === 'locker' && state.paymentMethod?.attributes?.method === 'cash_on_delivery'
            newState = {
                ...state,
                acsPoint: action.payload,
                ...(dropCod ? { paymentMethod: null, installments: 1 } : {}),
            }
            break;
        }

        case 'PURCHASE_COMPLETE': {
            const { transactionId, shipping, tax, items, coupon } = action.payload;

            // ✅ Έλεγχος για duplicate tracking
            if (!isTransactionTracked(transactionId)) {
                trackPurchase(
                    items,
                    transactionId,
                    shipping,
                    tax,
                    coupon
                );
                console.log('[Reducer] ✅ Purchase tracked via PURCHASE_COMPLETE');
            } else {
                console.log('[Reducer] ⚠️ Transaction already tracked, skipping');
            }

            // Clear cart μετά το tracking — (2026-10-25) και κουπόνι / αποστολή / πληρωμή,
            // ώστε η επόμενη παραγγελία να μην ξεκινά με το κουπόνι της προηγούμενης
            newState = {
                ...state,
                cart: [],
                islandVatDeclared: false,
                article45: null,
                appliedCoupon: null,
                shippingMethod: null,
                paymentMethod: null,
                acsPoint: null,
                installments: 1
            };
            break;
        }

        default: {
            newState = state;
            break;
        }
    }

    // (2026-11-26) Τα στοιχεία ταυτότητας/κινητού του εκπροσώπου (άρθρο 45) ΔΕΝ γράφονται στο
    // localStorage — μένουν μόνο στη μνήμη όσο ο πελάτης είναι στο ταμείο
    saveCheckoutToLocalStorage(
        newState.article45
            ? { ...newState, article45: { requested: newState.article45.requested, afm: newState.article45.afm } }
            : newState
    );
    return newState;
}