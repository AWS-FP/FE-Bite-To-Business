import type { CSSProperties } from 'react';
import type { ComponentContext } from '@a2ui/web_core/v0_9';
import CustomerFavoriteButton from '@/components/customer/CustomerFavoriteButton';
import { AddButton, Price } from './productParts';
import { viewProduct, type A2uiProduct } from './productTypes';
import { TONES, type Tone } from './showcaseTones';

/** Mảnh giao diện của widget trưng bày (showcaseComponents). Tách file để React Fast Refresh hoạt động. */

/** Hình khối trôi nhẹ phía sau nội dung: tròn, vòng và hình "viên kẹo". */
export function FloatingShapes({ tone }: { tone: Tone }) {
    const [solid, ring, blob] = TONES[tone].shapes;
    return (
        <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
        >
            <span
                className={`btb-float absolute -right-10 -top-12 size-40 rounded-full opacity-90 ${solid}`}
                style={{ '--btb-float-duration': '11s' } as CSSProperties}
            />
            <span
                className={`btb-float absolute -bottom-16 left-[38%] size-44 rounded-full border-[14px] opacity-80 ${ring}`}
                style={{ '--btb-float-duration': '13s', '--btb-delay': '-4s' } as CSSProperties}
            />
            <span
                className={`btb-float absolute left-6 top-10 h-10 w-24 -rotate-12 rounded-full opacity-70 ${blob}`}
                style={{ '--btb-float-duration': '8s', '--btb-delay': '-2s' } as CSSProperties}
            />
            <span className="absolute bottom-6 right-[18%] size-3 rounded-full bg-white/80" />
            <span className="absolute right-[42%] top-8 size-2 rounded-full bg-white/70" />
        </div>
    );
}

const BENTO_ACCENTS = [
    'bg-store-mint',
    'bg-surface-yellow',
    'bg-surface-pink',
    'bg-surface-blue',
    'bg-surface-green',
];

export function BentoTile({
    product,
    index,
    big,
    showAdd,
    context,
}: {
    product: A2uiProduct;
    index: number;
    big: boolean;
    showAdd: boolean;
    context: ComponentContext;
}) {
    return (
        <article
            className={`btb-rise btb-tilt relative isolate flex min-w-0 flex-col overflow-hidden rounded-3xl border-2 border-store-ink ${BENTO_ACCENTS[index % BENTO_ACCENTS.length]} ${big ? 'col-span-2 @3xl:row-span-2' : ''}`}
            style={{ '--i': index } as CSSProperties}
        >
            {big && (
                <span
                    aria-hidden="true"
                    className="btb-float pointer-events-none absolute -right-8 -top-8 -z-10 size-32 rounded-full bg-store-yellow/80"
                />
            )}
            <button
                type="button"
                onClick={() => viewProduct(context, product)}
                aria-label={product.name}
                className={`block w-full min-w-0 flex-1 border-0 bg-transparent p-4 ${big ? 'min-h-44 @3xl:min-h-0' : 'min-h-28'}`}
            >
                {product.imageUrl && (
                    <img
                        src={product.imageUrl}
                        alt=""
                        loading="lazy"
                        className={`mx-auto size-full object-contain drop-shadow-[0_14px_14px_rgb(0_0_0/0.18)] ${big ? 'max-h-60' : 'max-h-28'}`}
                    />
                )}
            </button>
            {product.productId && <CustomerFavoriteButton productId={product.productId} />}
            <div className="flex flex-col gap-1.5 border-t-2 border-store-ink bg-white/90 p-3">
                {/* Tên luôn chiếm 2 dòng để nút thêm giỏ của các ô cùng hàng thẳng nhau. */}
                <button
                    type="button"
                    onClick={() => viewProduct(context, product)}
                    className={`line-clamp-2 min-h-10 w-full border-0 bg-transparent p-0 text-left font-bold leading-5 text-store-ink hover:underline ${big ? 'text-base' : 'text-xs'}`}
                >
                    {product.name}
                </button>
                <Price product={product} />
                {showAdd && (
                    <div className="pt-1">
                        <AddButton context={context} product={product} />
                    </div>
                )}
            </div>
        </article>
    );
}

export function MarqueeChip({
    product,
    context,
    hidden,
}: {
    product: A2uiProduct;
    context: ComponentContext;
    hidden: boolean;
}) {
    return (
        <button
            type="button"
            tabIndex={hidden ? -1 : undefined}
            onClick={() => viewProduct(context, product)}
            className="flex w-60 shrink-0 items-center gap-3 rounded-2xl border-2 border-store-ink bg-white p-2.5 text-left text-store-ink shadow-[3px_3px_0_0_var(--color-store-ink)] transition-transform hover:-translate-y-0.5"
        >
            <span className="block size-14 shrink-0 overflow-hidden rounded-xl bg-[#fafaf6] p-1">
                {product.imageUrl && (
                    <img
                        src={product.imageUrl}
                        alt=""
                        loading="lazy"
                        className="size-full object-contain"
                    />
                )}
            </span>
            <span className="min-w-0 space-y-1">
                <span className="line-clamp-2 text-xs font-bold leading-4">{product.name}</span>
                <Price product={product} wrap />
            </span>
        </button>
    );
}
