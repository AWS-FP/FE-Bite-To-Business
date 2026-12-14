import { z } from 'zod';
import { CommonSchemas } from '@a2ui/web_core/v0_9';
import { createComponentImplementation } from '@a2ui/react/v0_9';
import { FileCheck2, Globe2, Info, Leaf, Ruler, Snowflake } from 'lucide-react';
import { Price, Stock, AddButton } from './productParts';
import {
    nutritionSource,
    productOf,
    viewProduct,
    type A2uiProduct,
    type A2uiProductFacts,
} from './productTypes';
import { useTranslation } from 'react-i18next';

/**
 * ProductFacts: hiện thông tin mô tả của một sản phẩm (bảo quản/sơ chế, xuất xứ, dinh dưỡng, thông số,
 * VSATTP, mô tả) khi khách hỏi "bảo quản thế nào", "xuất xứ đâu", "làm từ gì"…
 * Nội dung lấy nguyên văn từ DB qua data model (facts); AI chỉ chọn mục nào hiện, không viết lại nội dung.
 * Khớp component ProductFacts trong bite-to-business.catalog.json ở BE.
 */

type Section = 'storage' | 'origin' | 'nutrition' | 'technical' | 'compliance' | 'description';

const SECTION_LABEL_EN: Record<Section, string> = {
    storage: 'Storage and preparation',
    origin: 'Origin',
    nutrition: 'Nutrition',
    technical: 'Specifications',
    compliance: 'Documentation',
    description: 'Description',
};

const SECTION_LABEL: Record<Section, { label: string; icon: typeof Info }> = {
    storage: { label: 'Bảo quản & sơ chế', icon: Snowflake },
    origin: { label: 'Xuất xứ & nguồn gốc', icon: Globe2 },
    nutrition: { label: 'Thông tin dinh dưỡng', icon: Leaf },
    technical: { label: 'Cách nhận diện sản phẩm', icon: Ruler },
    compliance: { label: 'An toàn thực phẩm & hóa đơn', icon: FileCheck2 },
    description: { label: 'Mô tả', icon: Info },
};

/** Một dòng về hạn của lô đang bán; null khi không có hạn sử dụng hoặc không tính được. */
function expiryLine(expiry: A2uiProductFacts['expiry'], en: boolean) {
    if (!expiry) return null;
    if (expiry.status === 'OK')
        return en
            ? `Lot on sale: made ${expiry.manufacturedOn}, expires ${expiry.expiresOn} (${expiry.remaining} left)`
            : `Lô đang bán: sản xuất ${expiry.manufacturedOn}, hết hạn ${expiry.expiresOn} (còn ${expiry.remaining})`;
    if (expiry.status === 'EXPIRED')
        return en
            ? `The lot in stock expired on ${expiry.expiresOn}.`
            : `Lô trong kho đã hết hạn ngày ${expiry.expiresOn}.`;
    if (expiry.status === 'NO_MANUFACTURE_DATE')
        return en
            ? 'The manufacturing date of the stock has not been recorded yet.'
            : 'Kho chưa ghi ngày sản xuất của lô hàng nên chưa tính được hạn còn lại.';
    return null;
}

/** Nội dung của một mục; trả null khi DB chưa có dữ liệu để widget bỏ mục đó thay vì hiện ô trống. */
function sectionBody(product: A2uiProduct, section: Section, en: boolean) {
    const facts = product.facts ?? {};
    switch (section) {
        case 'storage': {
            const expiry = expiryLine(facts.expiry, en);
            if (!facts.storage && !expiry) return null;
            return (
                <div className="space-y-1">
                    {expiry && <p className="font-semibold text-[#14382c]">{expiry}</p>}
                    {facts.storage && <p className="whitespace-pre-line">{facts.storage}</p>}
                </div>
            );
        }
        case 'origin':
            if (!facts.origin && !facts.originDetail) return null;
            return (
                <div className="space-y-1">
                    {facts.origin && (
                        <p>
                            <strong>{en ? 'Origin:' : 'Xuất xứ:'}</strong> {facts.origin}
                            {facts.brand && ` · ${en ? 'Brand' : 'Thương hiệu'}: ${facts.brand}`}
                        </p>
                    )}
                    {facts.originDetail && (
                        <p className="whitespace-pre-line">{facts.originDetail}</p>
                    )}
                </div>
            );
        case 'nutrition': {
            const source = nutritionSource(facts);
            if (!source) return null;
            return (
                <div>
                    <p className="mb-1 text-store-muted">
                        {source.kind === 'reference'
                            ? `${en ? 'USDA reference per' : 'Tham khảo USDA trên'} ${source.basis}: ${source.reference.food}`
                            : source.basis &&
                              `${en ? 'Reference values per' : 'Giá trị tham khảo trên'} ${source.basis}`}
                    </p>
                    <table className="w-full">
                        <tbody>
                            {source.rows.map((row) => (
                                <tr key={row.nutrient} className="border-t border-store-line/70">
                                    <td className="py-1">{row.nutrient}</td>
                                    <td className="py-1 text-right font-semibold">{row.amount}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            );
        }
        case 'technical':
            if (!facts.technical && facts.netWeightKg == null) return null;
            return (
                <div className="space-y-1">
                    {facts.netWeightKg != null && (
                        <p>
                            {en ? 'Net weight:' : 'Khối lượng tịnh:'} {facts.netWeightKg} kg
                        </p>
                    )}
                    {facts.technical && <p className="whitespace-pre-line">{facts.technical}</p>}
                </div>
            );
        case 'compliance':
            return facts.compliance ? (
                <p className="whitespace-pre-line">{facts.compliance}</p>
            ) : null;
        case 'description':
            return facts.description ? (
                <p className="whitespace-pre-line">{facts.description}</p>
            ) : null;
    }
}

export const ProductFactsApi = {
    name: 'ProductFacts',
    schema: z.object({
        weight: z.number().optional(),
        accessibility: CommonSchemas.AccessibilityAttributes.optional(),
        product: CommonSchemas.DynamicValue,
        sections: z.array(
            z.enum(['storage', 'origin', 'nutrition', 'technical', 'compliance', 'description']),
        ),
        showProduct: z.boolean().optional(),
    }),
};

export const ProductFacts = createComponentImplementation(
    ProductFactsApi,
    function ProductFactsView({ props, context }) {
        const { i18n } = useTranslation();
        const en = i18n.resolvedLanguage?.startsWith('en');
        const product = productOf(props.product);
        if (!product) return null;
        const sections = (props.sections as Section[])
            .map((section) => ({ section, body: sectionBody(product, section, !!en) }))
            .filter((item) => item.body != null);
        const details =
            sections.length === 0 ? (
                <p className="m-0 text-sm text-store-muted">
                    {en
                        ? 'This product does not have verified details for the requested section yet.'
                        : 'Sản phẩm này chưa có thông tin cho mục bạn hỏi.'}
                </p>
            ) : (
                <div className="space-y-3">
                    {sections.map(({ section, body }) => {
                        const { label, icon: Icon } = SECTION_LABEL[section];
                        return (
                            <section key={section} className="rounded-2xl bg-store-cream/70 p-4">
                                <h3 className="m-0 mb-1.5 flex items-center gap-1.5 text-sm font-bold text-store-green">
                                    <Icon size={15} aria-hidden="true" />
                                    {en ? SECTION_LABEL_EN[section] : label}
                                </h3>
                                <div className="text-[13px] leading-relaxed text-store-ink">
                                    {body}
                                </div>
                            </section>
                        );
                    })}
                </div>
            );
        if (!(props.showProduct ?? true)) {
            return (
                <article className="rounded-2xl border border-store-line bg-white p-4 text-sm">
                    {details}
                </article>
            );
        }
        // Một sản phẩm: chia đôi — ảnh lớn bên trái, thông tin và nội dung khách hỏi bên phải (xếp dọc khi hẹp).
        return (
            <article className="@container min-w-0 overflow-hidden rounded-3xl border border-store-line bg-white">
                <div className="grid grid-cols-1 @2xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
                    <button
                        type="button"
                        onClick={() => viewProduct(context, product)}
                        aria-label={product.name}
                        className="flex aspect-[4/3] w-full items-center justify-center border-0 bg-[#fafaf6] p-6 @2xl:aspect-auto @2xl:min-h-80 @2xl:p-10"
                    >
                        {product.imageUrl && (
                            <img
                                src={product.imageUrl}
                                alt=""
                                className="max-h-72 w-full object-contain drop-shadow-[0_18px_18px_rgb(0_0_0/0.15)] transition-transform duration-500 hover:scale-105"
                            />
                        )}
                    </button>
                    <div className="min-w-0 space-y-4 p-5 @2xl:p-8">
                        <div className="space-y-2">
                            <button
                                type="button"
                                onClick={() => viewProduct(context, product)}
                                className="border-0 bg-transparent p-0 text-left font-heading text-xl font-bold leading-snug text-store-ink hover:underline @2xl:text-2xl"
                            >
                                {product.name}
                            </button>
                            {product.spec && (
                                <p className="m-0 text-xs text-store-muted">{product.spec}</p>
                            )}
                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                                <Price product={product} />
                                <Stock product={product} />
                            </div>
                            <div className="max-w-64 pt-1">
                                <AddButton context={context} product={product} />
                            </div>
                        </div>
                        {details}
                    </div>
                </div>
            </article>
        );
    },
);
