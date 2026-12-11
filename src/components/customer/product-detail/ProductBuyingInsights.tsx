import { BadgePercent, CalendarClock, ChefHat, Coins, Scale, Warehouse } from 'lucide-react';
import type { ReactNode } from 'react';
import { useAssistantStore } from '@/a2ui/runtime/assistantStore';
import { useAuthStore } from '@/store/admin/authStore';
import type { CustomerProductDetail, CustomerProductPricing } from '@/types/customer/productDetail';
import { productInsights } from '@/utils/customer/productInsights';

const money = (value: number) => `${value.toLocaleString('vi-VN')} đ`;

/** Thẻ "Thông tin mua hàng": giá sỉ tiết kiệm bao nhiêu, giá theo kg, tồn kho, hạn dùng, hỏi trợ lý cách dùng. */
export default function ProductBuyingInsights({
    product,
    pricing,
    name,
    english,
}: {
    product: CustomerProductDetail;
    pricing: CustomerProductPricing | null;
    name: string;
    english: boolean;
}) {
    const role = useAuthStore((state) => state.session?.user.role);
    const insights = productInsights(product, pricing, english);
    const unit = product.unitCode;
    const t = (vi: string, en: string) => (english ? en : vi);

    const rows: { icon: typeof Coins; label: string; value: ReactNode }[] = [];
    if (insights.unitPrice) {
        rows.push({
            icon: Coins,
            label: t('Giá đang áp dụng', 'Current price'),
            value: `${money(insights.unitPrice)} / ${unit}`,
        });
    }
    if (insights.pricePerKg) {
        rows.push({
            icon: Scale,
            label: t('Giá theo kg', 'Price per kg'),
            value: `${money(insights.pricePerKg)} / kg`,
        });
    }
    if (insights.unitPrice) {
        rows.push({
            icon: BadgePercent,
            label: t('Mua sỉ', 'Bulk pricing'),
            value: insights.bulkTiers.length ? (
                <ul className="m-0 list-none space-y-1 p-0">
                    {insights.bulkTiers.map((tier) => (
                        <li key={tier.fromQuantity}>
                            {t('Từ', 'From')} {tier.fromQuantity} {unit}:{' '}
                            <strong>{money(tier.unitPrice)}</strong>
                            {' / '}
                            {unit}
                            <span className="ml-1 rounded-full bg-[#ffe26b] px-2 py-0.5 text-xs font-bold text-[#173d2b]">
                                {t('tiết kiệm', 'save')} {money(tier.savedPerUnit)} (
                                {tier.savedPercent}%)
                            </span>
                        </li>
                    ))}
                </ul>
            ) : pricing?.saleActive && pricing.priceTiers.length ? (
                // Giỏ hàng không cộng dồn khuyến mãi với giá sỉ: đang khuyến mãi thì giá này áp dụng cho mọi số lượng.
                t(
                    'Đang khuyến mãi: giá trên áp dụng cho mọi số lượng, thấp hơn giá sỉ',
                    'On sale: the price above applies to any quantity and beats bulk pricing',
                )
            ) : (
                t('Chưa có giá giảm theo số lượng', 'No quantity discount yet')
            ),
        });
    }
    if (insights.availableQuantity != null) {
        rows.push({
            icon: Warehouse,
            label: t('Tồn kho', 'In stock'),
            value:
                `${insights.availableQuantity.toLocaleString('vi-VN')} ${unit}` +
                (insights.minimumOrdersInStock != null
                    ? t(
                          ` · đủ cho ${insights.minimumOrdersInStock} lần đặt tối thiểu`,
                          ` · enough for ${insights.minimumOrdersInStock} minimum orders`,
                      )
                    : ''),
        });
    }
    if (insights.shelfLife) {
        rows.push({
            icon: CalendarClock,
            label: t('Hạn sử dụng', 'Shelf life'),
            value: insights.shelfLife,
        });
    }
    if (!rows.length) return null;

    const askAssistant = () => {
        const store = useAssistantStore.getState();
        store.setOpen(true);
        void store.send(
            t(`Gợi ý món nấu và cách dùng ${name}`, `Suggest dishes and how to use ${name}`),
            english ? 'en' : 'vi',
        );
    };

    return (
        <section className="mt-5 overflow-hidden rounded-[20px] border border-[#dfebdc] bg-[#fffdf7] text-[#14382c] shadow-[0_14px_34px_rgba(4,32,22,0.12)]">
            <div className="p-5 sm:p-6">
                <h2 className="m-0 text-lg font-bold">
                    {t('Thông tin mua hàng', 'Buying information')}
                </h2>
                <dl className="m-0 mt-4 divide-y divide-[#e1ebe0]">
                    {rows.map(({ icon: Icon, label, value }) => (
                        <div
                            key={label}
                            className="grid gap-1 py-3 text-sm sm:grid-cols-[180px_1fr] sm:gap-4"
                        >
                            <dt className="flex items-center gap-2 font-semibold text-[#476858]">
                                <Icon size={16} aria-hidden="true" />
                                {label}
                            </dt>
                            <dd className="m-0 text-[#173d2b]">{value}</dd>
                        </div>
                    ))}
                </dl>
                {role === 'CUSTOMER' && (
                    <button
                        type="button"
                        onClick={askAssistant}
                        className="mt-4 inline-flex items-center gap-2 rounded-full border border-[#245e45] bg-white px-4 py-2 text-sm font-semibold text-[#245e45] hover:bg-[#edf5ed]"
                    >
                        <ChefHat size={16} aria-hidden="true" />
                        {t(
                            'Hỏi trợ lý nấu món gì với sản phẩm này',
                            'Ask the assistant what to cook with this',
                        )}
                    </button>
                )}
            </div>
        </section>
    );
}
