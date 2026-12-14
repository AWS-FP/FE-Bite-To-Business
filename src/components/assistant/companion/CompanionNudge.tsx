import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { matchPath, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { MessageCircleQuestion, Scale, Sparkles, X } from 'lucide-react';
import { useAssistantStore } from '@/a2ui/runtime/assistantStore';
import { aiPagePath } from '@/a2ui/runtime/useA2uiActions';
import {
    personalizationEnabled,
    subscribePersonalization,
} from '@/a2ui/telemetry/interactionTracker';
import { ROUTES } from '@/router/routes';
import { useAuthStore } from '@/store/admin/authStore';
import { useCompanionSignals } from './companionSignals';
import { pickNudge, type Nudge } from './pickNudge';

/** Thẻ tự ẩn sau chừng này nếu khách không rê chuột/focus vào. */
const VISIBLE_MS = 15_000;
/** Trang đang làm việc chính (báo giá, trang AI, đăng nhập): không chen gợi ý. */
const QUIET_PATHS = [ROUTES.QUOTES, ROUTES.AI_PAGE, '/login', '/register', '/checkout', '/payment'];

/**
 * Popup gợi ý nhỏ ở góc trái dưới khi Customer đang lướt: so sánh vài món cùng loại vừa xem, hỏi nhanh về món đang
 * đọc lâu, gợi ý món dùng kèm sau khi thêm vào giỏ. Nội dung là câu cố định (hiện ngay, không tốn lượt AI); bấm
 * nút mới mở trang so sánh AI hoặc gửi câu hỏi vào trợ lý. Đóng là không hiện lại loại đó trong phiên.
 */
export default function CompanionNudge() {
    const { i18n } = useTranslation();
    const locale = i18n.resolvedLanguage?.startsWith('en') ? 'en' : 'vi';
    const en = locale === 'en';
    const navigate = useNavigate();
    const { pathname } = useLocation();
    const role = useAuthStore((state) => state.session?.user.role);
    const personalize = useSyncExternalStore(subscribePersonalization, personalizationEnabled);
    const assistantOpen = useAssistantStore((state) => state.open);
    const signals = useCompanionSignals();
    const productId = matchPath(ROUTES.PRODUCT_DETAIL, pathname)?.params.productId ?? null;
    const quiet = QUIET_PATHS.some((path) => pathname.startsWith(path));
    const enabled = role === 'CUSTOMER' && personalize && !quiet && !signals.off;

    const [nudge, setNudge] = useState<Nudge | null>(null);
    const [now, setNow] = useState(() => Date.now());
    const dwell = useRef({ productId: null as string | null, ms: 0 });
    const hovering = useRef(false);

    // Nhịp 1 giây: cộng thời gian đọc trang sản phẩm (chỉ khi tab đang hiển thị) và xét lại gợi ý.
    useEffect(() => {
        if (!enabled) return;
        const timer = window.setInterval(() => {
            if (document.visibilityState === 'visible') {
                if (dwell.current.productId !== productId) dwell.current = { productId, ms: 0 };
                else if (productId) dwell.current.ms += 1000;
            }
            setNow(Date.now());
        }, 1000);
        return () => window.clearInterval(timer);
    }, [enabled, productId]);

    // Đang hiện thì không chọn gợi ý khác; trợ lý đang mở thì chờ.
    useEffect(() => {
        if (!enabled || nudge || assistantOpen) return;
        const state = useCompanionSignals.getState();
        const next = pickNudge({
            now,
            productId,
            dwellMs: dwell.current.productId === productId ? dwell.current.ms : 0,
            views: state.views,
            adds: state.adds,
            shown: state.shown,
            snoozed: state.snoozed,
            lastShownAt: state.lastShownAt,
            off: state.off,
        });
        if (!next) return;
        state.markShown(next.key);
        setNudge(next);
    }, [enabled, nudge, assistantOpen, now, productId]);

    // Tự ẩn sau VISIBLE_MS (dừng đếm khi khách đang rê chuột/focus vào thẻ).
    const [shownFor, setShownFor] = useState(0);
    useEffect(() => {
        if (!nudge) return;
        const timer = window.setInterval(() => {
            if (!hovering.current && document.visibilityState === 'visible')
                setShownFor((value) => value + 1000);
        }, 1000);
        return () => window.clearInterval(timer);
    }, [nudge]);
    const hide = () => {
        setNudge(null);
        setShownFor(0);
    };
    if (nudge && shownFor >= VISIBLE_MS) hide();
    // Rời sang trang yên tĩnh hoặc mở trợ lý: cất thẻ đi.
    if (nudge && (!enabled || assistantOpen)) hide();

    useEffect(() => {
        if (!nudge) return;
        const onKey = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                useCompanionSignals.getState().snooze(nudge.kind);
                setNudge(null);
                setShownFor(0);
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [nudge]);

    if (!nudge || !enabled) return null;

    const name = (names: { vi: string; en: string }) => (en ? names.en : names.vi);
    const ask = (question: string) => {
        hide();
        const assistant = useAssistantStore.getState();
        assistant.setOpen(true);
        void assistant.send(question, locale);
    };
    const dismiss = () => {
        useCompanionSignals.getState().snooze(nudge.kind);
        hide();
    };

    let icon = <Sparkles size={16} aria-hidden="true" />;
    let title: string;
    let line: string;
    let actions: { label: string; run: () => void }[];
    if (nudge.kind === 'compare') {
        const names = nudge.products.map(name);
        const list = names.length === 2 ? names.join(en ? ' and ' : ' và ') : names.join(', ');
        icon = <Scale size={16} aria-hidden="true" />;
        title = en ? 'Torn between a few items?' : 'Đang phân vân vài món?';
        line = en
            ? `Put ${list} side by side in one table.`
            : `Đặt ${list} cạnh nhau trong một bảng.`;
        actions = [
            {
                label: en ? 'Compare now' : 'So sánh ngay',
                run: () => {
                    hide();
                    const viNames = nudge.products.map((product) => product.vi);
                    navigate(
                        aiPagePath(`so sánh ${viNames.join(' và ')}`, viNames.join(', '), 'table'),
                    );
                },
            },
        ];
    } else if (nudge.kind === 'added') {
        const product = name(nudge.product);
        title = en ? `Added ${product}` : `Đã thêm ${product}`;
        line = en ? 'Want ideas for what goes well with it?' : 'Cần gợi ý món hay dùng kèm không?';
        actions = [
            {
                label: en ? 'Suggest pairings' : 'Gợi ý món dùng kèm',
                run: () =>
                    ask(
                        en
                            ? `What products go well with ${product}?`
                            : `Món nào thường dùng kèm với ${product}?`,
                    ),
            },
        ];
    } else {
        const product = name(nudge.product);
        icon = <MessageCircleQuestion size={16} aria-hidden="true" />;
        title = en ? 'Want to know more?' : 'Cần biết thêm về món này?';
        line = en ? `Quick answers about ${product}.` : `Hỏi nhanh về ${product}.`;
        actions = (
            en
                ? [
                      ['How to store it?', `How should I store ${product}?`],
                      ['Similar options?', `Are there products similar to ${product}?`],
                      ['What dishes is it for?', `What dishes is ${product} good for?`],
                  ]
                : [
                      ['Bảo quản thế nào?', `Bảo quản ${product} thế nào?`],
                      ['Có món tương tự?', `Có sản phẩm nào tương tự ${product} không?`],
                      ['Hợp làm món gì?', `${product} hợp làm món gì?`],
                  ]
        ).map(([label, question]) => ({ label, run: () => ask(question) }));
    }

    return (
        <aside
            role="status"
            aria-live="polite"
            aria-label={en ? 'Suggestion' : 'Gợi ý'}
            onMouseEnter={() => (hovering.current = true)}
            onMouseLeave={() => (hovering.current = false)}
            onFocus={() => (hovering.current = true)}
            onBlur={() => (hovering.current = false)}
            className="btb-rise fixed inset-x-3 bottom-20 z-40 rounded-2xl border-2 border-store-ink bg-store-cream p-4 text-store-ink shadow-[5px_5px_0_0_var(--color-store-ink)] sm:inset-x-auto sm:bottom-5 sm:left-5 sm:w-[360px]"
        >
            <button
                type="button"
                onClick={dismiss}
                aria-label={en ? 'Close suggestion' : 'Đóng gợi ý'}
                className="absolute right-2 top-2 grid size-8 cursor-pointer place-items-center rounded-full border-0 bg-transparent text-store-muted hover:bg-white hover:text-store-ink"
            >
                <X size={16} aria-hidden="true" />
            </button>
            <div className="flex items-start gap-3 pr-7">
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-store-yellow">
                    {icon}
                </span>
                <div className="min-w-0">
                    <p className="m-0 break-words font-bold leading-snug">{title}</p>
                    <p className="m-0 mt-1 break-words text-sm text-store-muted">{line}</p>
                </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
                {actions.map((action, index) => (
                    <button
                        key={action.label}
                        type="button"
                        onClick={action.run}
                        className={`cursor-pointer rounded-full border-2 border-store-ink px-3 py-1.5 text-xs font-bold ${index === 0 ? 'bg-store-green text-white' : 'bg-white text-store-ink hover:bg-store-yellow/40'}`}
                    >
                        {action.label}
                    </button>
                ))}
            </div>
            <button
                type="button"
                onClick={() => {
                    useCompanionSignals.getState().turnOff();
                    hide();
                }}
                className="mt-2 cursor-pointer border-0 bg-transparent p-0 text-xs text-store-muted underline underline-offset-2 hover:text-store-ink"
            >
                {en ? 'Stop suggestions for now' : 'Tạm tắt gợi ý'}
            </button>
            {/* Thanh đếm lùi mảnh: khách thấy thẻ sẽ tự ẩn. */}
            <span
                aria-hidden="true"
                className="absolute inset-x-4 bottom-1.5 h-0.5 origin-left rounded-full bg-store-ink/15"
                style={{
                    transform: `scaleX(${1 - shownFor / VISIBLE_MS})`,
                    transition: 'transform 1s linear',
                }}
            />
        </aside>
    );
}
