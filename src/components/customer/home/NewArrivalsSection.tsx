import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Sparkles } from 'lucide-react';
import CatalogShowcaseCard from '@/components/customer/CatalogShowcaseCard';
import { getCatalogProducts } from '@/services/customer/catalogReadService';
import type { CatalogProduct } from '@/types/customer/catalog';

const LIMIT = 8;

/**
 * "Hàng mới về" ở cuối trang chủ (ngay trên footer): sản phẩm vừa được thêm vào catalog, mới nhất trước.
 * Có bao nhiêu hiện bấy nhiêu (tối đa 8); chưa có sản phẩm nào hoặc lỗi tải thì không hiện section.
 * Dùng cùng thẻ sản phẩm với trang danh mục nên giá/tồn/thêm giỏ hoạt động như mọi nơi khác.
 */
export default function NewArrivalsSection() {
    const { t } = useTranslation('storefront');
    const [products, setProducts] = useState<CatalogProduct[]>([]);

    useEffect(() => {
        const abort = new AbortController();
        getCatalogProducts({ page: 0, size: LIMIT, sort: 'newest', signal: abort.signal })
            .then((page) => {
                if (!abort.signal.aborted) setProducts(page.items);
            })
            .catch(() => undefined);
        return () => abort.abort();
    }, []);

    if (!products.length) return null;
    return (
        <section
            id="new-arrivals"
            aria-labelledby="new-arrivals-title"
            className="mx-auto w-full min-w-0 max-w-[1320px] scroll-mt-32 px-4 pb-14 pt-8 sm:px-6"
        >
            <div className="rounded-[24px] bg-store-cream px-4 py-6 text-store-ink shadow-lg sm:px-6">
                <div className="flex flex-wrap items-end justify-between gap-2">
                    <div>
                        <h2
                            id="new-arrivals-title"
                            className="m-0 inline-flex items-center gap-2 font-subheading text-xl font-extrabold sm:text-2xl"
                        >
                            <Sparkles className="text-store-green" aria-hidden="true" />
                            {t('homePage.newArrivalsTitle')}
                        </h2>
                        <p className="m-0 mt-1 text-sm text-store-muted">
                            {t('homePage.newArrivalsHint')}
                        </p>
                    </div>
                </div>
                <div className="mt-5 grid min-w-0 grid-cols-1 items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {products.map((product) => (
                        <CatalogShowcaseCard key={product.id} product={product} />
                    ))}
                </div>
            </div>
        </section>
    );
}
