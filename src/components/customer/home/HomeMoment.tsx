import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { A2uiSurface } from '@a2ui/react/v0_9';
import { ArrowRight, Sparkles, X } from 'lucide-react';
import { getSurface } from '@/a2ui/runtime/a2uiRuntime';
import {
    personalizationEnabled,
    subscribePersonalization,
} from '@/a2ui/telemetry/interactionTracker';
import { useAuthStore } from '@/store/admin/authStore';
import { expectedSlot, useHomeMoments, type Caption, type MomentSlot } from './homeMomentsStore';

/**
 * Một khối nhỏ "đồng hành" trên trang chủ (mua lại, dành cho bạn, vừa xem, yêu thích), đặt xen giữa các section.
 *
 * Theo cuộn:
 * - Khách cuộn XUỐNG tới cách khối khoảng một màn hình thì mới bắt đầu tải (một lượt cho mọi khối). Kéo lên thì
 *   khối phía dưới chưa tải sẽ đứng chờ; kéo xuống lại thì tải tiếp.
 * - Có dữ liệu thì khối chỉ hiện khi khách tới gần, trượt nhẹ vào.
 * - Lời dẫn được "gõ" dần chỉ khi khối đang trong màn hình; cuộn đi thì dừng gõ, quay lại thì gõ tiếp.
 * Chỉ Customer đã bật cá nhân hóa; không có dữ liệu thì không chiếm chỗ. Không có chữ nào nhắc AI/hệ thống.
 */
export default function HomeMoment({
    slot,
    showMore = false,
}: {
    slot: MomentSlot;
    showMore?: boolean;
}) {
    const { i18n } = useTranslation();
    const locale = i18n.resolvedLanguage?.startsWith('en') ? 'en' : 'vi';
    const user = useAuthStore((state) => state.session?.user);
    const personalize = useSyncExternalStore(subscribePersonalization, personalizationEnabled);
    const enabled = user?.role === 'CUSTOMER' && personalize;
    const key = JSON.stringify([user?.id, locale]);

    const anchor = useRef<HTMLDivElement>(null);
    const near = useInView(anchor, '0px 0px 100% 0px', enabled);
    const visible = useInView(anchor, '0px', enabled);
    const direction = useScrollDirection();

    const ensure = useHomeMoments((state) => state.ensure);
    const status = useHomeMoments((state) => (state.key === key ? state.status : 'idle'));
    const moment = useHomeMoments((state) => (state.key === key ? state.moments[slot] : undefined));
    const caption = useHomeMoments((state) =>
        state.key === key ? state.captions[slot] : undefined,
    );
    const dismissed = useHomeMoments((state) => state.dismissed[slot] === true);
    const dismiss = useHomeMoments((state) => state.dismiss);

    // Chỉ khởi động khi đang cuộn xuống tới gần, hoặc khối đã thật sự trong màn hình (khách kéo lên tới nó).
    useEffect(() => {
        if (enabled && ((near && direction === 'down') || visible)) ensure(key, locale);
    }, [enabled, near, visible, direction, ensure, key, locale]);

    // Đã hiện một lần thì giữ nguyên, kể cả khi khách cuộn qua.
    const [revealed, setRevealed] = useState(false);
    if (!revealed && moment && (near || visible)) setRevealed(true);

    const surface = moment ? getSurface(moment.surfaceId) : undefined;
    const finished = status === 'done' || status === 'error';
    const text: Caption | undefined = caption ?? (finished ? moment?.fallback : undefined);
    const waiting = !moment && (status === 'loading' || status === 'idle') && expectedSlot(slot);

    if (!enabled || dismissed || (finished && !moment))
        return <div ref={anchor} aria-hidden="true" />;

    return (
        <div ref={anchor} className="mx-auto w-full max-w-[1320px] px-4 sm:px-6">
            {revealed && surface ? (
                <section
                    aria-labelledby={`moment-${slot}-title`}
                    className="btb-rise relative my-6 rounded-3xl border-2 border-store-ink bg-store-cream p-5 text-store-ink shadow-[6px_6px_0_0_var(--color-store-ink)] sm:p-7"
                >
                    <button
                        type="button"
                        onClick={() => dismiss(slot)}
                        aria-label={locale === 'en' ? 'Hide this suggestion' : 'Ẩn gợi ý này'}
                        className="absolute right-3 top-3 grid size-8 cursor-pointer place-items-center rounded-full border-0 bg-transparent text-store-muted hover:bg-white hover:text-store-ink"
                    >
                        <X size={16} aria-hidden="true" />
                    </button>
                    <header className="mb-5 flex flex-wrap items-end justify-between gap-3 pr-8">
                        <div className="min-w-0">
                            <span className="inline-flex size-8 items-center justify-center rounded-full bg-store-yellow text-store-ink">
                                <Sparkles size={16} aria-hidden="true" />
                            </span>
                            <h2
                                id={`moment-${slot}-title`}
                                className="m-0 mt-2 min-h-9 font-subheading text-2xl font-bold leading-tight sm:min-h-10 sm:text-3xl"
                            >
                                {text ? (
                                    <TypedText
                                        key={text.title}
                                        text={text.title}
                                        active={visible}
                                    />
                                ) : (
                                    <WritingDots />
                                )}
                            </h2>
                            <p className="mb-0 mt-1 min-h-6 text-sm text-store-muted sm:text-base">
                                {text && (
                                    <TypedText
                                        key={text.line}
                                        text={text.line}
                                        active={visible}
                                        delay={text.title.length}
                                    />
                                )}
                            </p>
                        </div>
                        {showMore && (
                            <Link
                                to="/ai"
                                className="inline-flex items-center gap-2 rounded-xl border-2 border-store-ink bg-white px-4 py-2.5 text-xs font-extrabold text-store-ink no-underline"
                            >
                                {locale === 'en' ? 'See more' : 'Xem thêm'}{' '}
                                <ArrowRight size={15} aria-hidden="true" />
                            </Link>
                        )}
                    </header>
                    <div className="a2ui-page text-store-ink [--a2ui-color-on-background:var(--color-store-ink)] [--a2ui-color-on-surface:var(--color-store-ink)] [--a2ui-text-caption-color:var(--color-store-ink)] [--a2ui-text-color-text:var(--color-store-ink)]">
                        <A2uiSurface surface={surface} />
                    </div>
                </section>
            ) : waiting && visible ? (
                <div
                    role="status"
                    className="my-6 animate-pulse rounded-3xl border-2 border-store-ink/20 bg-store-cream/70 p-6"
                >
                    <span className="sr-only">
                        {locale === 'en' ? 'Loading suggestions' : 'Đang tải gợi ý'}
                    </span>
                    <div className="h-7 w-56 rounded-lg bg-store-ink/10" />
                    <div className="mt-3 h-4 w-80 max-w-full rounded bg-store-ink/10" />
                    <div className="mt-5 h-36 rounded-2xl bg-store-ink/5" />
                </div>
            ) : null}
        </div>
    );
}

/** Ba chấm nhấp nháy khi lời dẫn đang được viết. */
function WritingDots() {
    return (
        <span className="inline-flex h-9 items-center gap-1.5" aria-hidden="true">
            {[0, 1, 2].map((dot) => (
                <span
                    key={dot}
                    className="size-2.5 animate-bounce rounded-full bg-store-ink/40"
                    style={{ animationDelay: `${dot * 140}ms` }}
                />
            ))}
        </span>
    );
}

const reducedMotion = () =>
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * Chữ hiện dần từng ký tự khi `active` (khối trong màn hình); không active thì dừng ở chỗ đang gõ.
 * Trình đọc màn hình nhận cả câu ngay; giảm chuyển động thì hiện đủ luôn.
 */
function TypedText({ text, active, delay = 0 }: { text: string; active: boolean; delay?: number }) {
    const [shown, setShown] = useState(() => (reducedMotion() ? text.length : -delay));
    useEffect(() => {
        if (!active || shown >= text.length) return;
        const timer = window.setTimeout(() => setShown((value) => value + 1), 22);
        return () => window.clearTimeout(timer);
    }, [active, shown, text.length]);
    const count = Math.max(0, shown);
    return (
        <>
            <span className="sr-only">{text}</span>
            <span aria-hidden="true">
                {text.slice(0, count)}
                {count < text.length && count > 0 && (
                    <span className="ml-0.5 inline-block h-[1em] w-0.5 translate-y-0.5 animate-pulse bg-current" />
                )}
            </span>
        </>
    );
}

/** Phần tử có nằm trong (hoặc gần, theo rootMargin) màn hình không. */
function useInView(ref: React.RefObject<HTMLElement | null>, rootMargin: string, enabled: boolean) {
    const [inView, setInView] = useState(false);
    useEffect(() => {
        const node = ref.current;
        if (!enabled || !node || typeof IntersectionObserver === 'undefined') return;
        const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), {
            rootMargin,
        });
        observer.observe(node);
        return () => observer.disconnect();
    }, [ref, rootMargin, enabled]);
    return inView;
}

/** Hướng cuộn gần nhất của trang (dùng chung một listener cho mọi khối). Chưa cuộn thì coi như đang đi xuống. */
let lastY = typeof window === 'undefined' ? 0 : window.scrollY;
let direction: 'up' | 'down' = 'down';
const listeners = new Set<() => void>();
function onScroll() {
    const y = window.scrollY;
    // Bỏ qua rung nhỏ (cuộn quán tính, thanh địa chỉ mobile) để hướng không đổi liên tục.
    if (Math.abs(y - lastY) < 8) return;
    const next = y > lastY ? 'down' : 'up';
    lastY = y;
    if (next !== direction) {
        direction = next;
        listeners.forEach((listener) => listener());
    }
}
function subscribeDirection(listener: () => void) {
    if (listeners.size === 0) {
        lastY = window.scrollY;
        window.addEventListener('scroll', onScroll, { passive: true });
    }
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
        if (listeners.size === 0) window.removeEventListener('scroll', onScroll);
    };
}
function useScrollDirection() {
    return useSyncExternalStore(
        subscribeDirection,
        () => direction,
        () => 'down' as const,
    );
}
