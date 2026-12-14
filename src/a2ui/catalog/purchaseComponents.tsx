import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { CommonSchemas } from '@a2ui/web_core/v0_9';
import { createComponentImplementation } from '@a2ui/react/v0_9';
import { formatCurrencyVnd } from '@/constants/customer/homeData';
import { productList, unitLabel, viewProduct } from './productTypes';
import { planPurchase, stockLimits } from './purchasePlan';
import { Tiers } from './productParts';

const schema = z.object({
    items: CommonSchemas.DynamicValue,
    weight: z.number().optional(),
    accessibility: CommonSchemas.AccessibilityAttributes.optional(),
});

function useLabels() {
    const { i18n } = useTranslation();
    const en = i18n.resolvedLanguage?.startsWith('en');
    const locale = en ? 'en' : 'vi';
    const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 8 });
    return {
        locale,
        number,
        label: (english: string, vietnamese: string) => (en ? english : vietnamese),
    };
}

export const PurchasePlanner = createComponentImplementation(
    { name: 'PurchasePlanner', schema },
    function PlannerView({ props, context }) {
        const products = productList(props.items);
        const { locale, number, label } = useLabels();
        const [selected, setSelected] = useState('');
        const [input, setInput] = useState<string | null>(null);
        const product = products.find((item) => item.productId === selected) ?? products[0];
        if (!product) return <p>{label('No items available.', 'Chưa có sản phẩm.')}</p>;
        const limits = stockLimits(product);
        const unit = unitLabel(product.unitCode, locale);
        const quantity = input ?? String(product.previewQuantity ?? product.minOrderQuantity);
        const result = planPurchase(product, Number(quantity.replace(',', '.')));
        const errors = {
            unknown: label('Stock is unconfirmed.', 'Chưa xác nhận được tồn kho.'),
            short: label(
                'Insufficient stock for the minimum.',
                'Tồn kho chưa đủ mức đặt tối thiểu.',
            ),
            minimum: label('Enter at least the minimum.', 'Nhập từ mức tối thiểu.'),
            maximum: label('Above the available limit.', 'Vượt số lượng có thể đặt.'),
            increment: label(
                'Use the indicated increment from the minimum.',
                'Tăng từ mức tối thiểu theo đúng bước.',
            ),
            price: label('Price unavailable.', 'Chưa có giá.'),
        };
        return (
            <section className="min-w-0 space-y-3 rounded-xl border border-store-line bg-white p-3 text-sm">
                <h3 className="font-bold">
                    {label('Quantity & cost preview', 'Tính thử chi phí')}
                </h3>
                <select
                    className="w-full truncate rounded-lg border border-store-line p-2"
                    aria-label={label('Product', 'Sản phẩm')}
                    value={product.productId}
                    onChange={(event) => {
                        setSelected(event.target.value);
                        setInput(null);
                    }}
                >
                    {products.map((item) => (
                        <option key={item.productId} value={item.productId}>
                            {item.name} · {item.spec || unitLabel(item.unitCode, locale)}
                        </option>
                    ))}
                </select>
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="flex items-center gap-2 font-semibold">
                        {label('Quantity', 'Số lượng')}
                        <input
                            type="number"
                            inputMode="decimal"
                            className="w-24 rounded-lg border border-store-line p-2"
                            min={limits?.min}
                            max={limits?.max}
                            step={limits?.step}
                            value={quantity}
                            onChange={(event) => setInput(event.target.value)}
                        />
                        {unit}
                    </label>
                    <button
                        type="button"
                        className="font-semibold text-store-green underline"
                        onClick={() => viewProduct(context, product)}
                    >
                        {label('Details', 'Chi tiết')}
                    </button>
                </div>
                {limits && (
                    <p className="text-xs text-store-muted">
                        {label('Min', 'Tối thiểu')} {number.format(limits.min)} ·{' '}
                        {label('Step', 'Bước')} {number.format(limits.step)} ·{' '}
                        {label('Max', 'Tối đa')} {number.format(limits.max)} {unit}
                    </p>
                )}
                <div aria-live="polite" className="rounded-lg bg-store-mint/50 p-3">
                    {result.error ? (
                        <p className="text-amber-900">{errors[result.error]}</p>
                    ) : (
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <span>
                                {result.sale && label('Sale · ', 'Khuyến mãi · ')}
                                {formatCurrencyVnd(result.price)} / {unit}
                            </span>
                            <strong className="text-lg text-store-green">
                                {formatCurrencyVnd(result.subtotal)}
                            </strong>
                        </div>
                    )}
                </div>
                <Tiers product={product} />
                <p className="text-xs text-store-muted">
                    {label(
                        'Estimate before VAT, coupons and delivery. Your quote confirms the final price.',
                        'Tạm tính trước VAT, mã giảm giá và phí giao. Xem giá cuối trong báo giá.',
                    )}
                </p>
            </section>
        );
    },
);

export const StockCoverage = createComponentImplementation(
    { name: 'StockCoverage', schema },
    function StockView({ props, context }) {
        const { locale, number, label } = useLabels();
        const products = productList(props.items);
        return (
            <section className="min-w-0 rounded-xl border border-store-line bg-white p-3 text-sm">
                <h3 className="font-bold">
                    {label('How much can I order?', 'Có thể đặt bao nhiêu?')}
                </h3>
                <p className="mt-1 text-xs text-store-muted">
                    {label(
                        'Maximums respect stock, minimums and quantity steps.',
                        'Mức tối đa tính theo tồn kho, mức tối thiểu và bước số lượng.',
                    )}
                </p>
                <ul className="mt-2 max-h-80 divide-y divide-store-line overflow-y-auto">
                    {products.map((item) => {
                        const limits = stockLimits(item);
                        const unit = unitLabel(item.unitCode, locale);
                        return (
                            <li key={item.productId} className="py-2">
                                <button
                                    type="button"
                                    onClick={() => viewProduct(context, item)}
                                    className="text-left font-semibold hover:underline"
                                >
                                    {item.name}
                                </button>
                                <div className="flex flex-wrap justify-between gap-1 text-xs">
                                    <span>
                                        {label('Minimum', 'Tối thiểu')}{' '}
                                        {number.format(item.minOrderQuantity)} {unit}
                                    </span>
                                    {!limits ? (
                                        <span>{label('Unknown', 'Chưa rõ tồn')}</span>
                                    ) : limits.max === 0 ? (
                                        <span className="text-amber-900">
                                            {label('Below minimum', 'Không đủ hàng')}
                                        </span>
                                    ) : (
                                        <strong className="text-store-green">
                                            {label('Up to', 'Tối đa')} {number.format(limits.max)}{' '}
                                            {unit}
                                        </strong>
                                    )}
                                </div>
                            </li>
                        );
                    })}
                </ul>
            </section>
        );
    },
);
