import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import CustomerBrandTile from '@/components/brand/CustomerBrandTile';
import { getBrandDirectory, getPopularSearches } from '@/services/customer/brandService';
import type { CustomerBrand } from '@/types/customer/brand';
import { ROUTES } from '@/router/routes';

export default function ProductDiscovery({
    categoryId,
    brandId,
    english,
}: {
    categoryId: string;
    brandId: string | null;
    english: boolean;
}) {
    const anchor = useRef<HTMLDivElement>(null);
    const [brands, setBrands] = useState<CustomerBrand[]>([]);
    const [terms, setTerms] = useState<string[]>([]);
    useEffect(() => {
        const controller = new AbortController();
        const observer = new IntersectionObserver(
            (entries) => {
                if (!entries.some((entry) => entry.isIntersecting)) return;
                observer.disconnect();
                void getBrandDirectory(controller.signal)
                    .then(setBrands)
                    .catch(() => {});
                void getPopularSearches(controller.signal)
                    .then(setTerms)
                    .catch(() => {});
            },
            { rootMargin: '500px' },
        );
        if (anchor.current) observer.observe(anchor.current);
        return () => {
            observer.disconnect();
            controller.abort();
        };
    }, []);
    const featured = brands
        .filter((b) => b.id !== brandId && b.productCount)
        .sort(
            (a, b) =>
                Number(b.categoryIds.includes(categoryId)) -
                    Number(a.categoryIds.includes(categoryId)) ||
                (b.productCount ?? 0) - (a.productCount ?? 0),
        )
        .slice(0, 3);
    const searches = terms.length ? terms : featured.map((b) => b.name);
    return (
        <div ref={anchor} className="space-y-9">
            {featured.length > 0 && (
                <section className="mt-10 border-t border-white/20 pt-8">
                    <div className="mb-5 flex items-center justify-between gap-3">
                        <h2 className="font-heading text-2xl font-bold">
                            {english ? 'Featured brands' : 'Thương hiệu nổi bật'}
                        </h2>
                        <Link
                            className="text-sm text-store-yellow hover:underline"
                            to={ROUTES.BRANDS}
                        >
                            {english ? 'All brands' : 'Tất cả thương hiệu'} →
                        </Link>
                    </div>
                    <div className="grid gap-4 lg:grid-cols-3">
                        {featured.map((brand) => (
                            <CustomerBrandTile key={brand.id} brand={brand} brands={brands} />
                        ))}
                    </div>
                </section>
            )}
            {searches.length > 0 && (
                <section className="mt-8">
                    <h2 className="mb-4 font-heading text-2xl font-bold">
                        {terms.length
                            ? english
                                ? 'Popular searches'
                                : 'Tìm kiếm phổ biến'
                            : english
                              ? 'Suggested searches'
                              : 'Gợi ý tìm kiếm'}
                    </h2>
                    <div className="flex flex-wrap gap-2">
                        {searches.map((term) => (
                            <Link
                                key={term}
                                className="rounded-full border border-white/40 px-4 py-2 text-sm hover:bg-store-cream hover:text-store-green"
                                to={ROUTES.CATALOG + '?q=' + encodeURIComponent(term)}
                            >
                                {term} ↗
                            </Link>
                        ))}
                    </div>
                </section>
            )}
        </div>
    );
}
