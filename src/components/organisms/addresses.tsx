"use client"
// (2026-10-24) Στοιχεία παράδοσης (βήμα 1 του ταμείου):
//  - κινητό / τηλέφωνο / Τ.Κ. / Α.Φ.Μ. με σωστό έλεγχο (κενά, +30, ψηφίο ελέγχου Α.Φ.Μ.)
//    και καθαρισμό πριν αποθηκευτούν
//  - τα πεδία της «άλλης διεύθυνσης» ελέγχονται μόνο όταν είναι ανοιχτή
//  - αυτόματη συμπλήρωση του browser και αριθμητικό πληκτρολόγιο στο κινητό
//  - μόνο Ελλάδα: η χώρα συμπληρώνεται μόνη της
//  - σε λάθος, μεταφορά στο πρώτο πεδίο με πρόβλημα
import { useFormik } from "formik"
import PostalSuggestions from '@/components/atoms/PostalSuggestions'
import GeoCombobox from '@/components/atoms/GeoCombobox'
import * as Yup from 'yup'
import Radio from "../atoms/radio"
import CustomInput from "../atoms/input"
import { forwardRef, useImperativeHandle, useCallback, useEffect, useState } from "react"
import { useGeo } from "@/hooks/useGeo"
import { useCheckout } from "@/context/checkout"
import { ICountries, ICustomerInfo, IRegionPostals, IRegions, IStates } from "@/lib/interfaces/addresses"
import { IProfile } from "./checkout/CustomerInfoClient"
import { rememberCartEmail } from "@/lib/helpers/cartSnapshot";
import AadeLookupButton, { AadeBusiness } from "@/components/molecules/checkout/AadeLookupButton"
import Article45Section from "@/components/molecules/checkout/Article45Section"

export type FormInputRef = {
    /** Έλεγχος + αποθήκευση· true όταν τα στοιχεία είναι σωστά και αποθηκεύτηκαν */
    submitForm: () => Promise<boolean>;
    isSubmitting: boolean
};

const DEFAULT_COUNTRY = 'Ελλάδα'

/** Χωρίς κενά / παύλες / τελείες / παρενθέσεις */
const compact = (v?: string | null) => String(v ?? '').replace(/[\s\-.()/]/g, '')

/** Τηλέφωνο: χωρίς κενά και χωρίς πρόθεμα χώρας (+30 / 0030) */
export function normalizePhone(v?: string | null) {
    let d = compact(v)
    if (d.startsWith('+30')) d = d.slice(3)
    else if (d.startsWith('0030')) d = d.slice(4)
    return d
}

/** Ελληνικό Α.Φ.Μ.: 9 ψηφία με σωστό ψηφίο ελέγχου (προαιρετικό πρόθεμα EL) */
export function normalizeAfm(v?: string | null) {
    return compact(v).toUpperCase().replace(/^(EL|GR)/, '')
}
export function isValidAfm(v?: string | null) {
    const afm = normalizeAfm(v)
    if (!/^\d{9}$/.test(afm) || afm === '000000000') return false
    let sum = 0
    for (let i = 0; i < 8; i++) sum += Number(afm[i]) * 2 ** (8 - i)
    return (sum % 11) % 10 === Number(afm[8])
}

const MOBILE_MSG = 'Το κινητό έχει 10 ψηφία'
const PHONE_MSG = 'Το τηλέφωνο έχει 10 ψηφία'
const ZIP_MSG = 'Ο Τ.Κ. έχει 5 ψηφία'
const isMobile = (v?: string) => /^\d{10}$/.test(normalizePhone(v))
const isPhone = (v?: string) => /^\d{10}$/.test(normalizePhone(v))
const isZip = (v?: string) => /^\d{5}$/.test(compact(v))

/** Σειρά των πεδίων στη φόρμα — για τη μετάβαση στο πρώτο λάθος */
// (2026-12-15) Προσυμπληρωμένα Νομός / Πόλη (αποθηκευμένη διεύθυνση λογαριασμού ή
// προηγούμενη παραγγελία) ελέγχονται με τις σημερινές λίστες: ίδιο όνομα με άλλη γραφή
// (τόνοι, κεφαλαία, μορφή Unicode) → διορθώνεται στο όνομα της λίστας· άγνωστο → αδειάζει
// για να το ξαναδιαλέξει ο πελάτης. Αλλιώς ο τρόπος αποστολής «δεν είναι διαθέσιμος».
const normGeo = (v: unknown) => String(v ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/ς/g, 'σ')
    .replace(/\s+/g, ' ')
    .trim()

function useGeoCanonical(
    value: string | undefined,
    options: string[] | undefined,
    loading: boolean,
    onFix: (canonical: string | null) => void,
) {
    const optionsKey = options?.join('|') ?? ''
    useEffect(() => {
        if (!value || loading || !options || options.length === 0) return
        if (options.includes(value)) return
        const wanted = normGeo(value).replace(/\s/g, '')
        const match = options.find((o) => normGeo(o).replace(/\s/g, '') === wanted)
        onFix(match ?? null)
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [value, loading, optionsKey])
}

const FIELD_ORDER = [
    'email', 'afm', 'companyName', 'businessActivity', 'doy', 'firstname', 'lastname', 'street',
    'country', 'state', 'city', 'zipCode', 'telephone', 'mobilePhone',
    'ship_firstname', 'ship_lastname', 'ship_street', 'ship_country', 'ship_state', 'ship_city',
    'ship_zipCode', 'ship_telephone', 'ship_mobilePhone',
]

function focusFirstError(errors: Record<string, unknown>) {
    const first = FIELD_ORDER.find((k) => errors[k])
    const el = first ? document.getElementById(first) : null
    if (!el) return
    el.scrollIntoView({ behavior: 'smooth', block: 'center' })
    ;(el as HTMLElement).focus({ preventScroll: true })
}

const Addresses = forwardRef<FormInputRef, IProfile>((props, ref) => {
    const { checkout, dispatch } = useCheckout()
    const { data: countriesData, loading, error } = useGeo('countries')

    const countries = countriesData as ICountries

    // (2026-12-14) + aadeStatus: μόνο για τον έλεγχο της φόρμας, δεν αποθηκεύεται
    const initialValues: ICustomerInfo & { aadeStatus: string } = {
        id: props.user?.info.id || "",
        email: props.user?.info.email || checkout.addresses.billing.email,
        firstname: props.user?.billing_address?.firstname || checkout.addresses.billing.firstname,
        lastname: props.user?.billing_address?.lastname || checkout.addresses.billing.lastname,
        street: props.user?.billing_address?.street || checkout.addresses.billing.street,
        city: props.user?.billing_address?.city || checkout.addresses.billing.city,
        state: props.user?.billing_address?.state || checkout.addresses.billing.state,
        zipCode: props.user?.billing_address?.zipCode || checkout.addresses.billing.zipCode,
        country: props.user?.billing_address?.country || checkout.addresses.billing.country || DEFAULT_COUNTRY,
        telephone: props.user?.billing_address?.telephone || checkout.addresses.billing.telephone,
        mobilePhone: props.user?.billing_address?.mobilePhone || checkout.addresses.billing.mobilePhone,
        afm: props.user?.billing_address?.afm || checkout.addresses.billing.afm,
        doy: props.user?.billing_address?.doy || checkout.addresses.billing.doy,
        companyName: props.user?.billing_address?.companyName || checkout.addresses.billing.companyName,
        businessActivity: props.user?.billing_address?.businessActivity || checkout.addresses.billing.businessActivity,
        isInvoice: checkout.addresses.billing.isInvoice || false,
        // (2026-12-14) Κατάσταση ελέγχου του Α.Φ.Μ. στην ΑΑΔΕ (μόνο για τον έλεγχο της φόρμας)
        aadeStatus: '',
        deliveryNotes: checkout.addresses.deliveryNotes,
        // (2026-12-30) Δώρο
        isGift: checkout.addresses.isGift || false,
        giftMessage: checkout.addresses.giftMessage || '',
        different_shipping: checkout.addresses.different_shipping || false,
        ship_firstname: props.user?.shipping_address?.firstname || checkout.addresses.shipping.firstname,
        ship_lastname: props.user?.shipping_address?.lastname || checkout.addresses.shipping.lastname,
        ship_street: props.user?.shipping_address?.street || checkout.addresses.shipping.street,
        ship_city: props.user?.shipping_address?.city || checkout.addresses.shipping.city,
        ship_state: props.user?.shipping_address?.state || checkout.addresses.shipping.state,
        ship_zipCode: props.user?.shipping_address?.zipCode || checkout.addresses.shipping.zipCode,
        ship_country: props.user?.shipping_address?.country || checkout.addresses.shipping.country || DEFAULT_COUNTRY,
        ship_telephone: props.user?.shipping_address?.telephone || checkout.addresses.shipping.telephone,
        ship_mobilePhone: props.user?.shipping_address?.mobilePhone || checkout.addresses.shipping.mobilePhone,
    }

    const formik = useFormik({
        initialValues,
        validationSchema: Yup.object({
            isInvoice: Yup.boolean(),
            email: Yup.string().email('*Παρακαλώ ελέγξε το email!').required('*Yποχρεωτικό πεδίο!'),
            country: Yup.string().required('*Yποχρεωτικό πεδίο!'),
            street: Yup.string().required('*Yποχρεωτικό πεδίο!'),
            city: Yup.string().required('*Yποχρεωτικό πεδίο!'),
            state: Yup.string().required('*Yποχρεωτικό πεδίο!'),
            zipCode: Yup.string().required('*Yποχρεωτικό πεδίο!').test('zip', ZIP_MSG, (v) => !v || isZip(v)),
            telephone: Yup.string().notRequired().test('phone', PHONE_MSG, (v) => !v || isPhone(v)),
            mobilePhone: Yup.string().required('*Yποχρεωτικό πεδίο!').test('mobile', MOBILE_MSG, (v) => !v || isMobile(v)),
            // (2026-12-14) Και στο τιμολόγιο (υπεύθυνος επικοινωνίας / παραλήπτης) — το Strapi τα ζητά πάντα
            firstname: Yup.string().required('*Τό Όνομα είναι υποχρεωτικό πεδίο!'),
            lastname: Yup.string().required('*Τό Επίθετο είναι υποχρεωτικό πεδίο!'),
            companyName: Yup.string().when("isInvoice", {
                is: true,
                then: (schema) => schema.required('*Η επωνυμία της εταιρίας είναι υποχρεωτικό πεδίο!')
            }),
            businessActivity: Yup.string().when("isInvoice", {
                is: true,
                then: (schema) => schema.required('*Η δραστηριότητα της εταιρίας είναι υποχρεωτικό πεδίο!')
            }),
            afm: Yup.string().when("isInvoice", {
                is: true,
                then: (schema) => schema
                    .required('*Τό Α.Φ.Μ. της εταιρίας είναι υποχρεωτικό πεδίο!')
                    .test('afm', 'Μη έγκυρο Α.Φ.Μ. — ελέγξτε τα 9 ψηφία', (v) => !v || isValidAfm(v))
                    // (2026-12-14) Έλεγχος στην ΑΑΔΕ: σε εξέλιξη / ανενεργό Α.Φ.Μ. → όχι συνέχεια
                    .test('aade', '', function () {
                        const st = (this.parent as { aadeStatus?: string }).aadeStatus
                        if (st === 'loading') return this.createError({ message: 'Περιμένετε να ολοκληρωθεί ο έλεγχος του Α.Φ.Μ. στην ΑΑΔΕ…' })
                        if (st === 'inactive') return this.createError({ message: 'Το Α.Φ.Μ. είναι ανενεργό στην ΑΑΔΕ — δεν μπορεί να εκδοθεί τιμολόγιο' })
                        return true
                    })
            }),
            doy: Yup.string().when("isInvoice", {
                is: true,
                then: (schema) => schema.required('*Η Δ.Ο.Υ. της εταιρίας είναι υποχρεωτικό πεδίο!')
            }),
            deliveryNotes: Yup.string(),
            isGift: Yup.boolean(),
            giftMessage: Yup.string().max(250, 'Έως 250 χαρακτήρες'),
            ship_firstname: Yup.string().when("different_shipping", {
                is: true,
                then: (schema) => schema.required('*Τό Όνομα είναι υποχρεωτικό πεδίο!')
            }),
            ship_lastname: Yup.string().when("different_shipping", {
                is: true,
                then: (schema) => schema.required('*Τό Επίθετο είναι υποχρεωτικό πεδίο!')
            }),
            ship_street: Yup.string().when("different_shipping", {
                is: true,
                then: (schema) => schema.required('*Yποχρεωτικό πεδίο!')
            }),
            ship_city: Yup.string().when("different_shipping", {
                is: true,
                then: (schema) => schema.required('*Yποχρεωτικό πεδίο!')
            }),
            ship_state: Yup.string().when("different_shipping", {
                is: true,
                then: (schema) => schema.required('*Yποχρεωτικό πεδίο!')
            }),
            ship_zipCode: Yup.string().when("different_shipping", {
                is: true,
                then: (schema) => schema.required('*Yποχρεωτικό πεδίο!').test('zip', ZIP_MSG, (v) => !v || isZip(v))
            }),
            ship_country: Yup.string().when("different_shipping", {
                is: true,
                then: (schema) => schema.required('*Yποχρεωτικό πεδίο!')
            }),
            // Τα πεδία της άλλης διεύθυνσης ελέγχονται ΜΟΝΟ όταν είναι ανοιχτή
            ship_telephone: Yup.string().when("different_shipping", {
                is: true,
                then: (schema) => schema.notRequired().test('phone', PHONE_MSG, (v) => !v || isPhone(v))
            }),
            ship_mobilePhone: Yup.string().when("different_shipping", {
                is: true,
                then: (schema) => schema.required('*Yποχρεωτικό πεδίο!').test('mobile', MOBILE_MSG, (v) => !v || isMobile(v))
            }),
        }),
        onSubmit: (values) => {
            const addresses = {
                different_shipping: values.different_shipping,
                deliveryNotes: values.deliveryNotes,
                isGift: !!values.isGift,
                giftMessage: values.isGift ? String(values.giftMessage ?? '').trim() : '',
                billing: {
                    isInvoice: values.isInvoice,
                    email: String(values.email ?? '').trim(),
                    firstname: values.firstname,
                    lastname: values.lastname,
                    street: values.street,
                    city: values.city,
                    state: values.state,
                    zipCode: compact(values.zipCode),
                    country: values.country,
                    telephone: normalizePhone(values.telephone),
                    mobilePhone: normalizePhone(values.mobilePhone),
                    afm: values.isInvoice ? normalizeAfm(values.afm) : values.afm,
                    doy: values.doy,
                    companyName: values.companyName,
                    businessActivity: values.businessActivity,
                },
                shipping: {
                    firstname: values.ship_firstname,
                    lastname: values.ship_lastname,
                    street: values.ship_street,
                    city: values.ship_city,
                    state: values.ship_state,
                    zipCode: compact(values.ship_zipCode),
                    country: values.ship_country,
                    telephone: normalizePhone(values.ship_telephone),
                    mobilePhone: normalizePhone(values.ship_mobilePhone),
                }
            }
            dispatch({ type: "SAVE_ADDRESS", payload: addresses })
        }
    });

    useImperativeHandle(ref, () => ({
        submitForm: async () => {
            const errors = await formik.validateForm()
            if (Object.keys(errors).length) {
                // Όλα «touched» ώστε να φανούν τα μηνύματα, και μετάβαση στο πρώτο λάθος
                formik.setTouched(Object.fromEntries(Object.keys(formik.values).map((k) => [k, true])), false)
                focusFirstError(errors as Record<string, unknown>)
                return false
            }
            await formik.submitForm()
            return true
        },
        resetForm: () => {
            formik.resetForm();
        },
        isSubmitting: formik.isSubmitting
    }));

    const { data: stateData, loading: loadingState } = useGeo('states', { country: formik.values.country })
    const { data: regionData, loading: loadingRegions } = useGeo('regions', { state: formik.values.state })
    const { data: postalData, loading: loadingPostals } = useGeo('postals', { region: formik.values.city, state: formik.values.state })

    const { data: shipStateData, loading: loadingShipState } = useGeo('states', { country: formik.values.ship_country })
    const { data: shipRegionData, loading: loadingShipRegions } = useGeo('regions', { state: formik.values.ship_state })
    const { data: shipPostalData, loading: loadingShipPostals } = useGeo('postals', { region: formik.values.ship_city, state: formik.values.ship_state })

    // Μόνο μία χώρα (Ελλάδα): χωρίς επιλογή — συμπληρώνεται μόνη της
    const singleCountry = (countries?.countries?.data?.length ?? 0) <= 1
    const states = stateData as IStates
    const regions = regionData as IRegions
    const postals = postalData as IRegionPostals
    const shipStates = shipStateData as IStates
    const shipRegions = shipRegionData as IRegions
    const shipPostals = shipPostalData as IRegionPostals

    // FIXED: Remove dispatch calls from onChange handlers to prevent focus loss
    // Σταθερές συναρτήσεις του formik (όχι ολόκληρο το formik στα deps)
    const { handleChange, setFieldValue } = formik

    const handleCountryChange = useCallback((e: React.ChangeEvent<HTMLSelectElement>, isShipping: boolean = false) => {
        handleChange(e)
        setFieldValue(isShipping ? 'ship_state' : 'state', "")
    }, [handleChange, setFieldValue])

    // (2026-11-24) Νομός/Πόλη με πληκτρολόγηση (GeoCombobox): νέα τιμή → καθαρίζουν τα εξαρτώμενα πεδία
    const selectState = useCallback((v: string, isShipping: boolean = false) => {
        setFieldValue(isShipping ? 'ship_state' : 'state', v)
        setFieldValue(isShipping ? 'ship_city' : 'city', "")
        setFieldValue(isShipping ? 'ship_zipCode' : 'zipCode', "")
    }, [setFieldValue])

    const selectCity = useCallback((v: string, isShipping: boolean = false) => {
        setFieldValue(isShipping ? 'ship_city' : 'city', v)
        setFieldValue(isShipping ? 'ship_zipCode' : 'zipCode', "")
    }, [setFieldValue])

    // (2026-12-15) Έλεγχος προσυμπληρωμένων Νομού / Πόλης με τις λίστες (από αυτά βγαίνουν τα μεταφορικά) (βλ. useGeoCanonical)
    const stateOptions = states?.countries?.data?.[0]?.attributes?.states?.data?.map((x) => x.attributes.name)
    const regionOptions = regions?.states?.data?.[0]?.attributes?.regions?.data?.map((x) => x.attributes.name)
    const shipStateOptions = shipStates?.countries?.data?.[0]?.attributes?.states?.data?.map((x) => x.attributes.name)
    const shipRegionOptions = shipRegions?.states?.data?.[0]?.attributes?.regions?.data?.map((x) => x.attributes.name)

    useGeoCanonical(formik.values.state, stateOptions, !!loadingState,
        (v) => (v ? setFieldValue('state', v) : selectState('', false)))
    useGeoCanonical(formik.values.city, regionOptions, !!loadingRegions,
        (v) => (v ? setFieldValue('city', v) : selectCity('', false)))
    useGeoCanonical(formik.values.ship_state, shipStateOptions, !!loadingShipState,
        (v) => (v ? setFieldValue('ship_state', v) : selectState('', true)))
    useGeoCanonical(formik.values.ship_city, shipRegionOptions, !!loadingShipRegions,
        (v) => (v ? setFieldValue('ship_city', v) : selectCity('', true)))

    const isInvoiceValue = formik.values.isInvoice
    const onCheckNoteChange = useCallback(() => {
        setFieldValue('isInvoice', !isInvoiceValue)
    }, [isInvoiceValue, setFieldValue])

    // (2026-11-26) Επιστροφή σε απόδειξη → ακυρώνεται η απαλλαγή άρθρου 45
    const hasArticle45 = !!checkout.article45
    useEffect(() => {
        if (!isInvoiceValue && hasArticle45) dispatch({ type: 'SET_ARTICLE_45', payload: null })
    }, [isInvoiceValue, hasArticle45, dispatch])

    // (2026-12-14) Στοιχεία τιμολογίου ΜΟΝΟ από την ΑΑΔΕ: επωνυμία / Δ.Ο.Υ. / δραστηριότητα / οδός
    // και Νομός / Πόλη / Τ.Κ. (αντιστοιχισμένα στις λίστες μας) αντικαθιστούν ό,τι υπήρχε και
    // κλειδώνουν. Αν η ΑΑΔΕ δεν απαντά / δεν βρει το Α.Φ.Μ. → χειροκίνητη συμπλήρωση.
    const [aade, setAade] = useState<AadeBusiness | null>(null)
    const onAadeResult = useCallback((b: AadeBusiness) => {
        setAade(b)
        setFieldValue('aadeStatus', b.status)
        if (b.status !== 'ok') return
        if (b.name) setFieldValue('companyName', b.name)
        if (b.doy) setFieldValue('doy', b.doy)
        if (b.businessActivity) setFieldValue('businessActivity', b.businessActivity)
        if (b.street) setFieldValue('street', b.street)
        if (b.address) {
            setFieldValue('state', b.address.state)
            setFieldValue('city', b.address.city)
            setFieldValue('zipCode', b.address.zipCode)
        }
    }, [setFieldValue])

    const afmValid = isValidAfm(formik.values.afm)
    const afmNormalized = normalizeAfm(formik.values.afm)

    // Άλλαξε το Α.Φ.Μ. μετά από επιτυχή άντληση → φεύγουν τα στοιχεία της προηγούμενης επιχείρησης
    useEffect(() => {
        if (!aade || aade.afm === afmNormalized) return
        if (aade.status === 'ok') {
            if (aade.name) setFieldValue('companyName', '')
            if (aade.doy) setFieldValue('doy', '')
            if (aade.businessActivity) setFieldValue('businessActivity', '')
            if (aade.street) setFieldValue('street', '')
            if (aade.address) {
                setFieldValue('state', '')
                setFieldValue('city', '')
                setFieldValue('zipCode', '')
            }
        }
        setAade(null)
        setFieldValue('aadeStatus', '')
    }, [aade, afmNormalized, setFieldValue])

    const isInvoice = !!formik.values.isInvoice
    const aadeOk = isInvoice && aade?.status === 'ok' && aade.afm === afmNormalized
    const locked = {
        companyName: aadeOk && !!aade?.name,
        doy: aadeOk && !!aade?.doy,
        businessActivity: aadeOk && !!aade?.businessActivity,
        street: aadeOk && !!aade?.street,
        address: aadeOk && !!aade?.address,
    }
    // Επωνυμία / Δ.Ο.Υ. / δραστηριότητα εμφανίζονται μετά τον έλεγχο (κλειδωμένα ή για χειροκίνητη συμπλήρωση)
    const showCompanyFields = isInvoice && !!aade && aade.afm === afmNormalized
        && ['ok', 'not_found', 'unavailable', 'limited'].includes(aade.status)
    const LOCK_HINT = 'Από την ΑΑΔΕ'

    const differentShippingValue = formik.values.different_shipping
    const onDifferentAddressChange = useCallback(() => {
        setFieldValue('different_shipping', !differentShippingValue)
    }, [differentShippingValue, setFieldValue])

    return (
        <section>
            <form onSubmit={formik.handleSubmit} className="space-y-8">
                {/* Contact Information */}
                <div className="space-y-4">
                    <h3 className='text-lg font-semibold text-gray-900 dark:text-slate-200 pb-2 border-b border-gray-200 dark:border-slate-700'>
                        Στοιχεία επικοινωνίας
                    </h3>
                    <div className="relative">
                        <CustomInput
                            aria_label="Φόρμα εισαγωγής Email"
                            type="email"
                            id='email'
                            name='email'
                            autoComplete="email"
                            inputMode="email"
                            hint="Εδώ θα λάβετε την επιβεβαίωση και την ενημέρωση για την αποστολή. Αν δεν ολοκληρώσετε την παραγγελία, μπορεί να σας στείλουμε μια υπενθύμιση για το καλάθι σας."
                            onChange={(e) => { formik.handleChange(e); rememberCartEmail(e.target.value) }}
                            onBlur={(e) => { formik.handleBlur(e); rememberCartEmail((e.target as HTMLInputElement).value) }}
                            value={formik.values.email}
                            label='Email*'
                            error={formik.touched.email ? formik.errors.email : undefined}
                        />
                    </div>
                </div>

                {/* Document Type */}
                <div className="space-y-4">
                    <h3 className='text-lg font-semibold text-gray-900 dark:text-slate-200 pb-2 border-b border-gray-200 dark:border-slate-700'>
                        Τύπος παραστατικού
                    </h3>
                    <div className="flex flex-col sm:flex-row gap-4">
                        <Radio 
                            name="checkNote" 
                            id="receipt" 
                            value="Απόδειξη"
                            checked={!formik.values.isInvoice} 
                            onChange={onCheckNoteChange}
                        />
                        <Radio 
                            name="checkNote" 
                            id="invoice" 
                            value="Τιμολόγιο"
                            checked={formik.values.isInvoice} 
                            onChange={onCheckNoteChange}
                        />
                    </div>
                </div>

                {/* Billing Address */}
                <div className="space-y-6">
                    <h3 className='text-lg font-semibold text-gray-900 dark:text-slate-200 pb-2 border-b border-gray-200 dark:border-slate-700'>
                        Διεύθυνση
                    </h3>
                    {(locked.street || locked.address) && (
                        <p className="-mt-2 text-sm text-slate-600 dark:text-slate-300">
                            Στο τιμολόγιο η διεύθυνση είναι η έδρα της επιχείρησης όπως τη δίνει η ΑΑΔΕ. Για παράδοση
                            σε άλλο σημείο, επιλέξτε παρακάτω «Θέλω να παραλάβω σε άλλη διεύθυνση».
                        </p>
                    )}
                    
                    {formik.values.isInvoice ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                                <CustomInput
                                    aria_label="Φόρμα εισαγωγής Α.Φ.Μ."
                                    type="text"
                                    id='afm'
                                    name='afm'
                                    autoComplete="off"
                                    inputMode="numeric"
                                    maxLength={12}
                                    onChange={formik.handleChange}
                                    onBlur={formik.handleBlur}
                                    value={formik.values.afm}
                                    label='Α.Φ.Μ.*'
                                    error={formik.touched.afm ? formik.errors.afm : undefined}
                                />
                            </div>
                            <div className="md:col-span-2 -mt-3">
                                <AadeLookupButton afm={afmNormalized} valid={afmValid} onResult={onAadeResult} />
                            </div>
                            {showCompanyFields && (
                                <>
                                    <div className="md:col-span-2">
                                        <CustomInput
                                            aria_label="Φόρμα εισαγωγής Όνοματος Εταιρίας"
                                            type="text"
                                            id='companyName'
                                            name='companyName'
                                            autoComplete="organization"
                                            onChange={formik.handleChange}
                                            onBlur={formik.handleBlur}
                                            value={formik.values.companyName}
                                            label='Επωνυμία*'
                                            readOnly={locked.companyName}
                                            hint={locked.companyName ? LOCK_HINT : undefined}
                                            error={formik.touched.companyName ? formik.errors.companyName : undefined}
                                        />
                                    </div>
                                    <div className="md:col-span-2">
                                        <CustomInput
                                            aria_label="Φόρμα εισαγωγής Δραστηριότητας Εταιρίας"
                                            type="text"
                                            id='businessActivity'
                                            name='businessActivity'
                                            autoComplete="off"
                                            onChange={formik.handleChange}
                                            onBlur={formik.handleBlur}
                                            value={formik.values.businessActivity}
                                            label='Δραστηριότητα*'
                                            readOnly={locked.businessActivity}
                                            hint={locked.businessActivity ? LOCK_HINT : undefined}
                                            error={formik.touched.businessActivity ? formik.errors.businessActivity : undefined}
                                        />
                                    </div>
                                    <div>
                                        <CustomInput
                                            aria_label="Φόρμα εισαγωγής Δ.Ο.Υ."
                                            type="text"
                                            id='doy'
                                            name='doy'
                                            autoComplete="off"
                                            onChange={formik.handleChange}
                                            onBlur={formik.handleBlur}
                                            value={formik.values.doy}
                                            label='Δ.Ο.Υ.*'
                                            readOnly={locked.doy}
                                            hint={locked.doy ? LOCK_HINT : undefined}
                                            error={formik.touched.doy ? formik.errors.doy : undefined}
                                        />
                                    </div>
                                </>
                            )}
                            <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div>
                                    <CustomInput
                                        aria_label="Φόρμα εισαγωγής ονόματος υπευθύνου"
                                        type="text"
                                        id='firstname'
                                        name='firstname'
                                        autoComplete="given-name"
                                        onChange={formik.handleChange}
                                        onBlur={formik.handleBlur}
                                        value={formik.values.firstname}
                                        label='Όνομα υπευθύνου*'
                                        error={formik.touched.firstname ? formik.errors.firstname : undefined}
                                    />
                                </div>
                                <div>
                                    <CustomInput
                                        aria_label="Φόρμα εισαγωγής επιθέτου υπευθύνου"
                                        type="text"
                                        id='lastname'
                                        name='lastname'
                                        autoComplete="family-name"
                                        onChange={formik.handleChange}
                                        onBlur={formik.handleBlur}
                                        value={formik.values.lastname}
                                        label='Επώνυμο υπευθύνου*'
                                        error={formik.touched.lastname ? formik.errors.lastname : undefined}
                                    />
                                </div>
                            </div>
                            {afmValid && aade?.status !== 'inactive' && <Article45Section afm={afmNormalized} />}
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                                <CustomInput
                                    aria_label="Φόρμα εισαγωγής ονόματος"
                                    type="text"
                                    id='firstname'
                                    name='firstname'
                                    autoComplete="given-name"
                                    onChange={formik.handleChange}
                                    onBlur={formik.handleBlur}
                                    value={formik.values.firstname}
                                    label='Όνομα*'
                                    error={formik.touched.firstname ? formik.errors.firstname : undefined}
                                />
                            </div>
                            <div>
                                <CustomInput
                                    aria_label="Φόρμα εισαγωγής επιθέτου"
                                    type="text"
                                    id='lastname'
                                    name='lastname'
                                    autoComplete="family-name"
                                    onChange={formik.handleChange}
                                    onBlur={formik.handleBlur}
                                    value={formik.values.lastname}
                                    label='Επίθετο*'
                                    error={formik.touched.lastname ? formik.errors.lastname : undefined}
                                />
                            </div>
                        </div>
                    )}

                    {/* Address Fields */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="md:col-span-2">
                            <CustomInput
                                aria_label="Φόρμα εισαγωγής Οδού"
                                type="text"
                                id='street'
                                name='street'
                                autoComplete="address-line1"
                                onChange={formik.handleChange}
                                onBlur={formik.handleBlur}
                                value={formik.values.street}
                                label='Οδός*'
                                readOnly={isInvoice && locked.street}
                                hint={isInvoice && locked.street ? `${LOCK_HINT} (έδρα επιχείρησης)` : undefined}
                                error={formik.touched.street ? formik.errors.street : undefined}
                            />
                        </div>

                        <div>
                            <label htmlFor="country" className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
                                Χώρα*
                            </label>
                            {singleCountry ? (
                                <p id='country' tabIndex={-1} className="w-full p-3 rounded-lg border border-gray-200 bg-gray-50 text-gray-700 dark:bg-slate-700 dark:border-slate-600 dark:text-slate-200">{formik.values.country || DEFAULT_COUNTRY}</p>
                            ) : (
                                <select
                                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-slate-700 dark:border-slate-600 dark:text-white transition-colors"
                                    id='country'
                                    name='country'
                                    onChange={(e) => handleCountryChange(e, false)}
                                    onBlur={formik.handleBlur}
                                    value={formik.values.country}>
                                    <option value="">--Επέλεξε Χώρα--</option>
                                    {countries?.countries?.data.map(x => (
                                        <option key={x.id} value={x.attributes.name}>{x.attributes.name}</option>
                                    ))}
                                </select>
                            )}
                            {formik.errors.country && formik.touched.country && (
                                <small className="text-sm text-red-500 mt-1 block dark:text-red-400">{formik.errors.country}</small>
                            )}
                        </div>

                        <div>
                            <label htmlFor="state" className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
                                Νομός*
                            </label>
                            <GeoCombobox
                                id='state'
                                name='state'
                                value={formik.values.state}
                                options={states?.countries?.data[0]?.attributes.states.data.map(x => x.attributes.name) ?? []}
                                placeholder='Γράψτε ή επιλέξτε νομό'
                                loading={loadingState}
                                onSelect={(v) => selectState(v, false)}
                                onBlur={formik.handleBlur}
                                disabled={locked.address}
                                invalid={!!(formik.errors.state && formik.touched.state)}
                                inputClassName="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-slate-700 dark:border-slate-600 dark:text-white transition-colors"
                            />
                            {formik.errors.state && formik.touched.state && (
                                <small className="text-sm text-red-500 mt-1 block dark:text-red-400">{formik.errors.state}</small>
                            )}
                        </div>

                        <div>
                            <label htmlFor="city" className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
                                Πόλη*
                            </label>
                            <GeoCombobox
                                id='city'
                                name='city'
                                value={formik.values.city}
                                options={regions?.states?.data[0]?.attributes.regions.data.map(x => x.attributes.name) ?? []}
                                placeholder='Γράψτε ή επιλέξτε πόλη'
                                loading={loadingRegions}
                                onSelect={(v) => selectCity(v, false)}
                                onBlur={formik.handleBlur}
                                disabled={locked.address}
                                invalid={!!(formik.errors.city && formik.touched.city)}
                                inputClassName="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-slate-700 dark:border-slate-600 dark:text-white transition-colors"
                            />
                            {formik.errors.city && formik.touched.city && (
                                <small className="text-sm text-red-500 mt-1 block dark:text-red-400">{formik.errors.city}</small>
                            )}
                        </div>

                        <div className="relative">
                            <label htmlFor="zipCode" className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
                                Τ.Κ*
                            </label>
                            <input
                                onChange={formik.handleChange}
                                onBlur={formik.handleBlur}
                                value={formik.values.zipCode}
                                id='zipCode'
                                name="zipCode"
                                autoComplete="postal-code"
                                inputMode="numeric"
                                maxLength={6}
                                readOnly={locked.address}
                                aria-invalid={!!(formik.errors.zipCode && formik.touched.zipCode) || undefined}
                                className={`w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-slate-700 dark:border-slate-600 dark:text-white transition-colors ${locked.address ? 'bg-gray-100 opacity-60 cursor-default' : ''}`}
                                placeholder="Εισάγετε Τ.Κ."
                            />
                            {!locked.address && <PostalSuggestions
                                inputId="zipCode"
                                codes={postals?.regions?.data[0]?.attributes.postal_codes.data.map(p => p.attributes.postal.toString()) ?? []}
                                value={formik.values.zipCode}
                                onPick={(c) => formik.setFieldValue('zipCode', c)}
                            />}
                            {formik.errors.zipCode && formik.touched.zipCode && (
                                <small className="text-sm text-red-500 mt-1 block dark:text-red-400">{formik.errors.zipCode}</small>
                            )}
                        </div>

                        <div>
                            <CustomInput
                                aria_label="Φόρμα εισαγωγής τηλεφώνου"
                                type="tel"
                                id='telephone'
                                name='telephone'
                                autoComplete="tel-national"
                                inputMode="tel"
                                onChange={formik.handleChange}
                                onBlur={formik.handleBlur}
                                value={formik.values.telephone}
                                label='Τηλέφωνο'
                                error={formik.touched.telephone ? formik.errors.telephone : undefined}
                            />
                        </div>

                        <div>
                            <CustomInput
                                aria_label="Φόρμα εισαγωγής κινητό"
                                type="tel"
                                id='mobilePhone'
                                name='mobilePhone'
                                autoComplete="tel-national"
                                inputMode="tel"
                                onChange={formik.handleChange}
                                onBlur={formik.handleBlur}
                                value={formik.values.mobilePhone}
                                label='Κινητό*'
                                error={formik.touched.mobilePhone ? formik.errors.mobilePhone : undefined}
                            />
                        </div>
                    </div>
                </div>

                {/* Delivery Notes */}
                <div className="space-y-4">
                    <label htmlFor="deliveryNotes" className="block text-sm font-medium text-gray-700 dark:text-slate-300">
                        Σχόλια
                    </label>
                    <textarea
                        className="w-full p-4 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-slate-700 dark:border-slate-600 dark:text-white transition-colors"
                        id="deliveryNotes"
                        name="deliveryNotes"
                        onChange={formik.handleChange}
                        onBlur={formik.handleBlur}
                        value={formik.values.deliveryNotes}
                        rows={4}
                        maxLength={200}
                        placeholder="Προσθέστε σχόλια για την παράδοση..."
                    />
                </div>

                {/* (2026-12-30) Δώρο: κάρτα με μήνυμα, χωρίς τιμές στο δέμα */}
                <div className="space-y-3">
                    <div className='flex items-start p-4 bg-gray-50 dark:bg-slate-700 rounded-lg'>
                        <input
                            type='checkbox'
                            id='isGift'
                            name='isGift'
                            checked={!!formik.values.isGift}
                            onChange={formik.handleChange}
                            className="mt-0.5 w-5 h-5 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500 dark:focus:ring-blue-600 dark:ring-offset-gray-800 focus:ring-2 dark:bg-gray-700 dark:border-gray-600"
                        />
                        <label htmlFor='isGift' className="ml-3 cursor-pointer">
                            <span className="block text-sm font-medium text-gray-700 dark:text-slate-300">Είναι δώρο</span>
                            <span className="block text-xs text-gray-500 dark:text-slate-400">
                                Βάζουμε μια κάρτα με το μήνυμά σας και δεν βάζουμε τιμές μέσα στο δέμα. Το παραστατικό σας το στέλνουμε με email.
                            </span>
                        </label>
                    </div>
                    {formik.values.isGift && (
                        <div>
                            <label htmlFor="giftMessage" className="block text-sm font-medium text-gray-700 dark:text-slate-300">
                                Μήνυμα για την κάρτα (προαιρετικό)
                            </label>
                            <textarea
                                className="mt-1 w-full p-4 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-slate-700 dark:border-slate-600 dark:text-white transition-colors"
                                id="giftMessage"
                                name="giftMessage"
                                onChange={formik.handleChange}
                                onBlur={formik.handleBlur}
                                value={formik.values.giftMessage}
                                rows={3}
                                maxLength={250}
                                placeholder="π.χ. Χρόνια πολλά! Με αγάπη, Μαρία"
                            />
                            <p className="text-right text-xs text-gray-500 dark:text-slate-400">{String(formik.values.giftMessage ?? '').length}/250</p>
                        </div>
                    )}
                </div>

                {/* Different Shipping Address */}
                <div className="space-y-4">
                    <div className='flex items-center p-4 bg-gray-50 dark:bg-slate-700 rounded-lg'>
                        <input 
                            type='checkbox' 
                            id='different_shipping' 
                            name='different_shipping' 
                            checked={formik.values.different_shipping} 
                            onChange={onDifferentAddressChange}
                            className="w-5 h-5 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500 dark:focus:ring-blue-600 dark:ring-offset-gray-800 focus:ring-2 dark:bg-gray-700 dark:border-gray-600"
                        />
                        <label htmlFor='different_shipping' className="ml-3 text-sm font-medium text-gray-700 dark:text-slate-300 cursor-pointer">
                            Θέλω να παραλάβω σε άλλη διεύθυνση
                        </label>
                    </div>

                    {formik.values.different_shipping && (
                        <div className="space-y-6 pt-4 border-t border-gray-200 dark:border-slate-700">
                            <h3 className='text-lg font-semibold text-gray-900 dark:text-slate-200'>
                                Διεύθυνση Αποστολής
                            </h3>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div>
                                    <CustomInput
                                        aria_label="Φόρμα εισαγωγής ονόματος"
                                        type="text"
                                        id='ship_firstname'
                                        name='ship_firstname'
                                        autoComplete="shipping given-name"
                                        onChange={formik.handleChange}
                                        onBlur={formik.handleBlur}
                                        value={formik.values.ship_firstname}
                                        label='Όνομα*'
                                        error={formik.touched.ship_firstname ? formik.errors.ship_firstname : undefined}
                                    />
                                </div>
                                <div>
                                    <CustomInput
                                        aria_label="Φόρμα εισαγωγής επιθέτου"
                                        type="text"
                                        id='ship_lastname'
                                        name='ship_lastname'
                                        autoComplete="shipping family-name"
                                        onChange={formik.handleChange}
                                        onBlur={formik.handleBlur}
                                        value={formik.values.ship_lastname}
                                        label='Επίθετο*'
                                        error={formik.touched.ship_lastname ? formik.errors.ship_lastname : undefined}
                                    />
                                </div>

                                <div className="md:col-span-2">
                                    <CustomInput
                                        aria_label="Φόρμα εισαγωγής Οδού"
                                        type="text"
                                        id='ship_street'
                                        name='ship_street'
                                        autoComplete="shipping address-line1"
                                        onChange={formik.handleChange}
                                        onBlur={formik.handleBlur}
                                        value={formik.values.ship_street}
                                        label='Οδός*'
                                        error={formik.touched.ship_street ? formik.errors.ship_street : undefined}
                                    />
                                </div>

                                <div>
                                    <label htmlFor="ship_country" className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
                                        Χώρα*
                                    </label>
                                    {singleCountry ? (
                                        <p id='ship_country' tabIndex={-1} className="w-full p-3 rounded-lg border border-gray-200 bg-gray-50 text-gray-700 dark:bg-slate-700 dark:border-slate-600 dark:text-slate-200">{formik.values.ship_country || DEFAULT_COUNTRY}</p>
                                    ) : (
                                        <select
                                            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-slate-700 dark:border-slate-600 dark:text-white transition-colors"
                                            id='ship_country'
                                            name='ship_country'
                                            onChange={(e) => handleCountryChange(e, true)}
                                            onBlur={formik.handleBlur}
                                            value={formik.values.ship_country}>
                                            <option value="">--Επέλεξε Χώρα--</option>
                                            {countries?.countries?.data.map(x => (
                                                <option key={x.id} value={x.attributes.name}>{x.attributes.name}</option>
                                            ))}
                                        </select>
                                    )}
                                    {formik.errors.ship_country && formik.touched.ship_country && (
                                        <small className="text-sm text-red-500 mt-1 block dark:text-red-400">{formik.errors.ship_country}</small>
                                    )}
                                </div>

                                <div>
                                    <label htmlFor="ship_state" className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
                                        Νομός*
                                    </label>
                                    <GeoCombobox
                                        id='ship_state'
                                        name='ship_state'
                                        value={formik.values.ship_state}
                                        options={shipStates?.countries?.data[0]?.attributes.states.data.map(x => x.attributes.name) ?? []}
                                        placeholder='Γράψτε ή επιλέξτε νομό'
                                        loading={loadingShipState}
                                        onSelect={(v) => selectState(v, true)}
                                        onBlur={formik.handleBlur}
                                        invalid={!!(formik.errors.ship_state && formik.touched.ship_state)}
                                        inputClassName="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-slate-700 dark:border-slate-600 dark:text-white transition-colors"
                                    />
                                    {formik.errors.ship_state && formik.touched.ship_state && (
                                        <small className="text-sm text-red-500 mt-1 block dark:text-red-400">{formik.errors.ship_state}</small>
                                    )}
                                </div>

                                <div>
                                    <label htmlFor="ship_city" className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
                                        Πόλη*
                                    </label>
                                    <GeoCombobox
                                        id='ship_city'
                                        name='ship_city'
                                        value={formik.values.ship_city}
                                        options={shipRegions?.states?.data[0]?.attributes.regions.data.map(x => x.attributes.name) ?? []}
                                        placeholder='Γράψτε ή επιλέξτε πόλη'
                                        loading={loadingShipRegions}
                                        onSelect={(v) => selectCity(v, true)}
                                        onBlur={formik.handleBlur}
                                        invalid={!!(formik.errors.ship_city && formik.touched.ship_city)}
                                        inputClassName="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-slate-700 dark:border-slate-600 dark:text-white transition-colors"
                                    />
                                    {formik.errors.ship_city && formik.touched.ship_city && (
                                        <small className="text-sm text-red-500 mt-1 block dark:text-red-400">{formik.errors.ship_city}</small>
                                    )}
                                </div>

                                <div className="relative">
                                    <label htmlFor="ship_zipCode" className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
                                        Τ.Κ*
                                    </label>
                                    <input
                                        onChange={formik.handleChange}
                                        onBlur={formik.handleBlur}
                                        value={formik.values.ship_zipCode}
                                        id='ship_zipCode'
                                        name="ship_zipCode"
                                        autoComplete="shipping postal-code"
                                        inputMode="numeric"
                                        maxLength={6}
                                        aria-invalid={!!(formik.errors.ship_zipCode && formik.touched.ship_zipCode) || undefined}
                                        className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-slate-700 dark:border-slate-600 dark:text-white transition-colors"
                                        placeholder="Εισάγετε Τ.Κ."
                                    />
                                    <PostalSuggestions
                                        inputId="ship_zipCode"
                                        codes={shipPostals?.regions?.data[0]?.attributes.postal_codes.data.map(p => p.attributes.postal.toString()) ?? []}
                                        value={formik.values.ship_zipCode}
                                        onPick={(c) => formik.setFieldValue('ship_zipCode', c)}
                                    />
                                    {formik.errors.ship_zipCode && formik.touched.ship_zipCode && (
                                        <small className="text-sm text-red-500 mt-1 block dark:text-red-400">{formik.errors.ship_zipCode}</small>
                                    )}
                                </div>

                                <div>
                                    <CustomInput
                                        aria_label="Φόρμα εισαγωγής τηλεφώνου"
                                        type="tel"
                                        id='ship_telephone'
                                        name='ship_telephone'
                                        autoComplete="off"
                                        inputMode="tel"
                                        onChange={formik.handleChange}
                                        onBlur={formik.handleBlur}
                                        value={formik.values.ship_telephone}
                                        label='Τηλέφωνο'
                                        error={formik.touched.ship_telephone ? formik.errors.ship_telephone : undefined}
                                    />
                                </div>

                                <div>
                                    <CustomInput
                                        aria_label="Φόρμα εισαγωγής κινητό"
                                        type="tel"
                                        id='ship_mobilePhone'
                                        name='ship_mobilePhone'
                                        autoComplete="off"
                                        inputMode="tel"
                                        onChange={formik.handleChange}
                                        onBlur={formik.handleBlur}
                                        value={formik.values.ship_mobilePhone}
                                        label='Κινητό*'
                                        error={formik.touched.ship_mobilePhone ? formik.errors.ship_mobilePhone : undefined}
                                    />
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </form>
        </section>
    )
})

Addresses.displayName = 'Addresses'

export default Addresses
