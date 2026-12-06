import ProductFilter from '../molecules/productFilter';
import PriceRangeFilter from '../molecules/PriceRangeFilter';
import { FilterProps } from '@/lib/interfaces/filters';

/** (2026-12-06) Πόσα φίλτρα είναι ανοιχτά από την αρχή — τα υπόλοιπα κλειστά (accordion) */
const OPEN_FILTERS = 3

export interface CategoryFiltersProps {
    category1: string,
    category2: string | null | undefined,
    category3: string | null | undefined,
    searchParams: { [key: string]: string | string[] | undefined }
}

const CategoryFilters = ({
    availableFilters,
    priceRange = null,
    idPrefix = '',
}: {
    availableFilters: FilterProps[]
    /** Εύρος τιμών για το «από / έως» (2026-10-18) */
    priceRange?: { min: number, max: number } | null
    /** Μοναδικά ids όταν τα φίλτρα εμφανίζονται δύο φορές (υπολογιστής + κινητό) */
    idPrefix?: string
}) => {

    return (
        <div className="mt-6 space-y-2">

            {!availableFilters ? (
                <div className="flex items-center justify-center py-4">
                    <div className="animate-pulse flex space-x-2">
                        <div className="h-2 w-2 bg-gray-300 rounded-full"></div>
                        <div className="h-2 w-2 bg-gray-300 rounded-full"></div>
                        <div className="h-2 w-2 bg-gray-300 rounded-full"></div>
                    </div>
                </div>
            ) : (
                <>
                    <PriceRangeFilter range={priceRange} idPrefix={idPrefix} />
                    {/* (2026-12-06) Accordion: ανοιχτά μόνο τα πρώτα OPEN_FILTERS (και όσα έχουν επιλογή) */}
                    {availableFilters.map((filter, i) => (
                        <ProductFilter
                            key={filter.title}
                            defaultOpen={i < OPEN_FILTERS}
                            title={filter.title}
                            filterBy={filter.filterBy}
                            filters={filter.filterValues}
                            idPrefix={idPrefix}
                        />
                    ))}
                </>
            )}
        </div>
    )
}

export default CategoryFilters
