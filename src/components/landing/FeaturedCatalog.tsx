import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useHomeModelContext } from '@/components/customer/home/HomeModel';
import ProductCarousel from '@/components/customer/home/ProductCarousel';
import { ROUTES } from '@/router/routes';

export default function FeaturedCatalog() {
    const { t, standardProducts, loadingProducts, productError } = useHomeModelContext();
    const title = t('homePage.standardSupplyTitle');

    return (
        <section className="mx-auto max-w-[1320px] px-4 py-8 sm:px-6">
            <div className="rounded-2xl bg-store-cream px-4 py-6 text-store-ink sm:px-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="font-subheading text-xl font-extrabold sm:text-2xl">{title}</h2>
                    <Link to={ROUTES.CATALOG} className="inline-flex items-center gap-2 text-sm font-bold text-store-green hover:underline">
                        {t('customerUI.viewAll')} <ArrowRight size={16} aria-hidden="true" />
                    </Link>
                </div>
                {loadingProducts || standardProducts.length > 0 ? (
                    <ProductCarousel products={standardProducts.slice(0, 12)} label={title} loading={loadingProducts} />
                ) : (
                    <p className="mt-4 text-sm text-store-muted" role={productError ? 'alert' : undefined}>
                        {t(productError ? 'homePage.productsError' : 'homePage.productsEmpty')}
                    </p>
                )}
            </div>
        </section>
    );
}
