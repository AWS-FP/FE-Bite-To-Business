import { createContext, useContext, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useCatalogQuery } from '@/hooks/customer/useCatalogQuery';
import { getHomeProducts, getHomeCategories } from '@/services/customer/homeService';
import type { HomeProduct } from '@/types/customer/home';
import type { HomeProductCardItem } from '@/types/customer/homeData';
import { toCard } from '@/utils/customer/homeProductMapper';

const toCards = (items?: HomeProduct[]) =>
    (items ?? []).map(toCard).filter((item): item is HomeProductCardItem => item !== null);

function useHomePageState() {
    const { t } = useTranslation('storefront');
    const homepage = useCatalogQuery({
        queryKey: ['homepage'],
        queryFn: ({ signal }) => getHomeProducts(signal),
    });
    const categoryQuery = useCatalogQuery({
        queryKey: ['catalogCategories'],
        queryFn: ({ signal }) => getHomeCategories(signal),
    });
    const data = homepage.data;
    const flashProducts = useMemo(() => toCards(data?.flashSaleProducts), [data]);
    const standardProducts = useMemo(() => toCards(data?.featuredProducts), [data]);
    const bestSellingProducts = useMemo(() => toCards(data?.bestSellingProducts), [data]);
    const deepDiscountProducts = useMemo(() => toCards(data?.deepDiscountProducts), [data]);
    const topRatedProducts = useMemo(() => toCards(data?.topRatedProducts), [data]);
    const [flashPage, setFlashPage] = useState(1);
    const [standardPage, setStandardPage] = useState(1);
    const flashPageSize = 3;
    const standardPageSize = 6;

    return {
        t,
        flashPage,
        setFlashPage,
        standardPage,
        setStandardPage,
        flashPageSize,
        standardPageSize,
        totalFlashPages: Math.ceil(flashProducts.length / flashPageSize),
        totalStandardPages: Math.ceil(standardProducts.length / standardPageSize),
        visibleFlashProducts: flashProducts.slice((flashPage - 1) * flashPageSize, flashPage * flashPageSize),
        visibleStandardProducts: standardProducts.slice((standardPage - 1) * standardPageSize, standardPage * standardPageSize),
        flashProducts,
        standardProducts,
        flashProductCount: flashProducts.length,
        standardProductCount: standardProducts.length,
        bestSellingProducts,
        deepDiscountProducts,
        topRatedProducts,
        categories: categoryQuery.data ?? [],
        banners: data?.banners ?? [],
        combos: data?.combos ?? [],
        loadingProducts: homepage.isPending,
        loadingCategories: categoryQuery.isPending,
        categoryError: categoryQuery.isError && !categoryQuery.data,
        productError: homepage.isError && !data,
    };
}

type HomeModel = ReturnType<typeof useHomePageState>;
const HomeContext = createContext<HomeModel | null>(null);
export function HomeModelProvider({ children }: { children: ReactNode }) {
    const model = useHomePageState();
    return <HomeContext.Provider value={model}>{children}</HomeContext.Provider>;
}
// eslint-disable-next-line react-refresh/only-export-components
export function useHomeModelContext() {
    const context = useContext(HomeContext);
    if (!context) throw new Error('Home components require HomeModelProvider');
    return context;
}
