import { z } from 'zod';
import { CommonSchemas } from '@a2ui/web_core/v0_9';
import { createComponentImplementation } from '@a2ui/react/v0_9';
import { useTranslation } from 'react-i18next';
import { nutritionSource, productList, viewProduct } from './productTypes';

export const NutritionTableApi = {
    name: 'NutritionTable',
    schema: z.object({
        weight: z.number().optional(),
        accessibility: CommonSchemas.AccessibilityAttributes.optional(),
        items: CommonSchemas.DynamicValue,
        maxItems: z.number().int().min(1).max(6).optional(),
    }),
};

/**
 * Mỗi cột dùng nhãn đã đối chiếu nguồn nếu có, nếu không thì số liệu tham khảo USDA theo loại thực phẩm
 * (ghi rõ nguồn, mục tham chiếu và ghi chú). Không hiển thị số liệu nhãn chưa đối chiếu.
 */
export const NutritionTable = createComponentImplementation(
    NutritionTableApi,
    function NutritionTableView({ props, context }) {
        const { i18n } = useTranslation();
        const en = i18n.resolvedLanguage?.startsWith('en');
        const products = productList(props.items).slice(0, props.maxItems ?? 6);
        const columns = products.map((product) => ({
            product,
            source: nutritionSource(product.facts),
        }));
        const usesReference = columns.some((column) => column.source?.kind === 'reference');
        // Ghi chú về nhãn cũ chỉ cần khi có cột vẫn thiếu số liệu.
        const notes = columns.find((column) => !column.source && column.product.facts?.notes)
            ?.product.facts?.notes;
        const evidence = notes ? (
            <details className="rounded-xl bg-store-cream p-4 text-xs leading-6 text-store-muted">
                <summary className="cursor-pointer font-semibold">
                    {en ? 'Product label values — limitations' : 'Số liệu trên nhãn — giới hạn'}
                </summary>
                <p className="mt-2">{notes}</p>
            </details>
        ) : null;
        const nutrients = [
            ...new Set(
                columns.flatMap((column) => column.source?.rows.map((row) => row.nutrient) ?? []),
            ),
        ];
        if (!nutrients.length)
            return (
                <>
                    <p className="rounded-lg bg-store-cream p-4 text-sm text-store-muted">
                        {en
                            ? 'Verified nutrition is not available for these products. Existing unverified values cannot confirm nutritional requirements.'
                            : 'Các sản phẩm này chưa có số liệu dinh dưỡng đã đối chiếu nguồn. Dữ liệu chưa xác minh chưa đủ để xác nhận điều kiện dinh dưỡng.'}
                    </p>
                    {evidence}
                </>
            );
        return (
            <div className="space-y-3">
                {usesReference && (
                    <p className="rounded-lg bg-store-cream p-3 text-xs leading-relaxed text-store-muted">
                        {en
                            ? 'Reference values by food type from USDA FoodData Central (raw, per 100 g edible portion), not the label of these exact products. Actual values vary with breed, feeding and trimming.'
                            : 'Số liệu tham khảo theo loại thực phẩm từ USDA FoodData Central (thịt sống, trên 100 g phần ăn được), không phải nhãn của chính sản phẩm. Thực tế có thể khác theo giống, cách nuôi và độ lọc mỡ.'}
                    </p>
                )}
                {evidence}
                <div className="overflow-x-auto rounded-xl border border-store-line">
                    <table className="w-full min-w-[520px] border-collapse text-left text-sm">
                        <caption className="sr-only">
                            {en ? 'Nutrition comparison' : 'So sánh dinh dưỡng'}
                        </caption>
                        <thead className="bg-store-mint/50">
                            <tr>
                                <th scope="col" className="p-3 align-top">
                                    {en ? 'Nutrient' : 'Thành phần'}
                                </th>
                                {columns.map(({ product, source }) => (
                                    <th
                                        key={product.productId}
                                        scope="col"
                                        className="min-w-44 p-3 align-top"
                                    >
                                        <button
                                            type="button"
                                            className="text-left font-semibold text-store-green hover:underline"
                                            onClick={() => viewProduct(context, product)}
                                        >
                                            {product.name}
                                        </button>
                                        <span className="mt-1 block text-xs font-normal leading-5 text-store-muted">
                                            {source?.kind === 'reference' ? (
                                                <>
                                                    {en ? 'USDA reference' : 'Tham khảo USDA'} ·{' '}
                                                    {source.basis}:{' '}
                                                    <a
                                                        href={source.reference.url}
                                                        target="_blank"
                                                        rel="noreferrer"
                                                        className="underline decoration-dotted hover:text-store-green"
                                                    >
                                                        {source.reference.food}
                                                    </a>
                                                    {source.reference.note && (
                                                        <span className="mt-1 block italic">
                                                            {source.reference.note}
                                                        </span>
                                                    )}
                                                </>
                                            ) : source?.kind === 'label' ? (
                                                `${en ? 'Product label' : 'Nhãn sản phẩm'}${source.basis ? ` · ${source.basis}` : ''}`
                                            ) : en ? (
                                                'No verified values'
                                            ) : (
                                                'Chưa có số liệu đã đối chiếu'
                                            )}
                                        </span>
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {nutrients.map((nutrient) => (
                                <tr key={nutrient} className="border-t border-store-line">
                                    <th scope="row" className="p-3 font-medium">
                                        {nutrient}
                                    </th>
                                    {columns.map(({ product, source }) => (
                                        <td key={product.productId} className="p-3 tabular-nums">
                                            {source?.rows.find((row) => row.nutrient === nutrient)
                                                ?.amount ??
                                                (en ? 'Not provided' : 'Chưa có dữ liệu')}
                                        </td>
                                    ))}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        );
    },
);
