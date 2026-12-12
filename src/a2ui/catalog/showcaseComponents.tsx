import type { CSSProperties } from 'react';
import { z } from 'zod';
import { CommonSchemas } from '@a2ui/web_core/v0_9';
import { createComponentImplementation } from '@a2ui/react/v0_9';
import { ArrowRight, Sparkles } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import CustomerFavoriteButton from '@/components/customer/CustomerFavoriteButton';
import { AddButton, Price } from './productParts';
import { BentoTile, FloatingShapes, MarqueeChip } from './showcaseParts';
import { TONES } from './showcaseTones';
import { productList, viewProduct } from './productTypes';

/**
 * Widget "trưng bày" cho chế độ Page: hình khối trang trí, chuyển động và chiều sâu 3D để trang AI hấp dẫn hơn.
 * Mọi số liệu (giá, tồn) vẫn lấy từ data model; hình khối chỉ là trang trí (aria-hidden, không nhận chuột).
 * Không đổi kích thước theo animation (chỉ transform/opacity) và dùng @container để không vỡ bố cục khi hẹp.
 */

const common = {
    weight: z.number().optional(),
    accessibility: CommonSchemas.AccessibilityAttributes.optional(),
};

export const ProductShowcaseApi = {
    name: 'ProductShowcase',
    schema: z.object({
        ...common,
        items: CommonSchemas.DynamicValue,
        title: CommonSchemas.DynamicString,
        subtitle: CommonSchemas.DynamicString.optional(),
        eyebrow: CommonSchemas.DynamicString.optional(),
        tone: z.enum(['forest', 'sunrise', 'mint']).optional(),
        maxItems: z.number().int().min(1).max(5).optional(),
    }),
};

/** Vị trí xếp quạt 3D cho tối đa 5 thẻ (giữa nổi nhất, hai bên lùi sâu và nghiêng). */
const FAN = [
    { x: '0px', y: '0px', z: '60px', ry: '0deg', rz: '0deg' },
    { x: '-58%', y: '14px', z: '0px', ry: '18deg', rz: '-6deg' },
    { x: '58%', y: '14px', z: '0px', ry: '-18deg', rz: '6deg' },
    { x: '-96%', y: '34px', z: '-60px', ry: '26deg', rz: '-10deg' },
    { x: '96%', y: '34px', z: '-60px', ry: '-26deg', rz: '10deg' },
];

export const ProductShowcase = createComponentImplementation(
    ProductShowcaseApi,
    ({ props, context }) => {
        const { i18n } = useTranslation();
        const en = i18n.resolvedLanguage?.startsWith('en');
        const items = productList(props.items).slice(0, props.maxItems ?? 5);
        const tone = props.tone ?? 'forest';
        const palette = TONES[tone];
        if (!items.length) return null;
        const lead = items[0];
        return (
            <div
                className={`@container relative isolate overflow-hidden rounded-3xl border-2 border-store-ink ${palette.panel} ${palette.text}`}
            >
                <FloatingShapes tone={tone} />
                <div className="grid grid-cols-1 items-center gap-6 p-6 @2xl:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] @2xl:p-10">
                    <div className="btb-rise min-w-0 space-y-4">
                        {props.eyebrow && (
                            <p className="m-0 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-extrabold uppercase tracking-[0.14em]">
                                <Sparkles size={12} aria-hidden="true" /> {props.eyebrow}
                            </p>
                        )}
                        <h2 className="m-0 text-balance font-heading text-3xl font-black leading-tight @2xl:text-4xl">
                            {props.title}
                        </h2>
                        {props.subtitle && (
                            <p className="m-0 max-w-md text-sm leading-6 opacity-85">
                                {props.subtitle}
                            </p>
                        )}
                        <button
                            type="button"
                            onClick={() => viewProduct(context, lead)}
                            className="inline-flex min-h-11 max-w-full items-center gap-2 rounded-xl border-2 border-store-ink bg-store-yellow px-5 py-2.5 text-sm font-extrabold text-store-ink shadow-[4px_4px_0_0_var(--color-store-ink)] transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                        >
                            <span className="truncate">
                                {en ? 'View' : 'Xem'} {lead.name}
                            </span>
                            <ArrowRight size={16} aria-hidden="true" className="shrink-0" />
                        </button>
                    </div>
                    {/* Sân khấu 3D có chiều cao cố định: thẻ xoay/nổi trong khung, không đẩy nội dung khác. */}
                    <div className="btb-fan relative mx-auto h-64 w-full max-w-md [perspective:1100px] @2xl:h-72">
                        <div className="absolute inset-0 flex items-center justify-center [transform-style:preserve-3d]">
                            {items.map((product, index) => {
                                const spot = FAN[index];
                                // Thẻ chứa các nút riêng (xem, yêu thích, thêm giỏ), không lồng nút trong nút.
                                return (
                                    <article
                                        key={product.productId}
                                        className={`btb-fan-card absolute ${index >= 3 ? 'hidden @2xl:flex' : 'flex'} w-[38%] max-w-40 flex-col overflow-hidden rounded-2xl border-2 border-store-ink bg-white p-0 text-left text-store-ink shadow-[0_18px_40px_-18px_rgb(0_0_0/0.6)]`}
                                        style={
                                            {
                                                '--x': spot.x,
                                                '--y': spot.y,
                                                '--z': spot.z,
                                                '--ry': spot.ry,
                                                '--rz': spot.rz,
                                                zIndex: 5 - index,
                                            } as CSSProperties
                                        }
                                    >
                                        {product.productId && (
                                            <CustomerFavoriteButton
                                                productId={product.productId}
                                                className="absolute right-1.5 top-1.5 z-10"
                                            />
                                        )}
                                        <button
                                            type="button"
                                            onClick={() => viewProduct(context, product)}
                                            aria-label={product.name}
                                            className="block aspect-square w-full border-0 bg-[#fafaf6] p-2"
                                        >
                                            {product.imageUrl && (
                                                <img
                                                    src={product.imageUrl}
                                                    alt=""
                                                    loading="lazy"
                                                    className="size-full object-contain"
                                                />
                                            )}
                                        </button>
                                        <span className="block space-y-1 p-2.5">
                                            <button
                                                type="button"
                                                onClick={() => viewProduct(context, product)}
                                                className="line-clamp-2 w-full border-0 bg-transparent p-0 text-left text-xs font-bold leading-4 text-store-ink hover:underline"
                                            >
                                                {product.name}
                                            </button>
                                            <span className="flex items-end justify-between gap-1.5">
                                                <span className="min-w-0">
                                                    <Price product={product} wrap />
                                                </span>
                                                <AddButton
                                                    context={context}
                                                    product={product}
                                                    iconOnly
                                                />
                                            </span>
                                        </span>
                                    </article>
                                );
                            })}
                        </div>
                    </div>
                </div>
            </div>
        );
    },
);

export const BentoGridApi = {
    name: 'BentoGrid',
    schema: z.object({
        ...common,
        items: CommonSchemas.DynamicValue,
        maxItems: z.number().int().min(3).max(7).optional(),
        showAddToCart: z.boolean().optional(),
    }),
};

export const BentoGrid = createComponentImplementation(BentoGridApi, ({ props, context }) => {
    const items = productList(props.items).slice(0, props.maxItems ?? 5);
    if (!items.length) return null;
    return (
        <div className="@container min-w-0">
            <div className="grid grid-cols-2 gap-3 @3xl:grid-cols-4 @3xl:gap-4">
                {items.map((product, index) => (
                    <BentoTile
                        key={product.productId}
                        product={product}
                        index={index}
                        big={index === 0}
                        showAdd={props.showAddToCart ?? true}
                        context={context}
                    />
                ))}
            </div>
        </div>
    );
});

export const ProductMarqueeApi = {
    name: 'ProductMarquee',
    schema: z.object({
        ...common,
        items: CommonSchemas.DynamicValue,
        maxItems: z.number().int().min(3).max(12).optional(),
        speed: z.enum(['slow', 'normal']).optional(),
    }),
};

/** Dải sản phẩm tự chạy ngang (dừng khi rê chuột/focus); bản sao thứ hai chỉ để nối vòng, bị ẩn khỏi trình đọc. */
export const ProductMarquee = createComponentImplementation(
    ProductMarqueeApi,
    ({ props, context }) => {
        const items = productList(props.items).slice(0, props.maxItems ?? 10);
        if (items.length < 3) return null;
        const duration = `${items.length * (props.speed === 'slow' ? 7 : 4.5)}s`;
        return (
            <div className="btb-marquee -mx-1 overflow-hidden px-1 py-2 [mask-image:linear-gradient(90deg,transparent,#000_6%,#000_94%,transparent)]">
                <div
                    className="btb-marquee-track flex w-max gap-3"
                    style={{ '--btb-marquee-duration': duration } as CSSProperties}
                >
                    {[false, true].map((copy) => (
                        <div
                            key={String(copy)}
                            className="flex gap-3 pr-3"
                            aria-hidden={copy || undefined}
                            {...(copy ? { 'data-marquee-copy': '' } : {})}
                        >
                            {items.map((product) => (
                                <MarqueeChip
                                    key={product.productId}
                                    product={product}
                                    context={context}
                                    hidden={copy}
                                />
                            ))}
                        </div>
                    ))}
                </div>
            </div>
        );
    },
);
