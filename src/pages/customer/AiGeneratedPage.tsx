import { useEffect, useState, useSyncExternalStore } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import WidgetTree from '@/a2ui/devtools/WidgetTree';
import { A2uiSurface } from '@a2ui/react/v0_9';
import { ArrowLeft } from 'lucide-react';
import StorefrontLayout from '@/layouts/StorefrontLayout';
import { getCatalogSearchPath } from '@/constants/catalogNavigation';
import { AgentHttpError, runAgent, type AgentEvent } from '@/a2ui/client/agentClient';
import { applyA2ui, getSurface } from '@/a2ui/runtime/a2uiRuntime';
import { createStablePage } from '@/a2ui/runtime/stablePage';
import {
    personalizationEnabled,
    subscribePersonalization,
    trackEvent,
} from '@/a2ui/telemetry/interactionTracker';
import { useAuthStore } from '@/store/admin/authStore';

const DEFAULT_PROMPT = 'Gợi ý trang mua sắm phù hợp với tôi';
const CACHE_PREFIX = 'btb.aiPage:catalog11:';
const CACHE_MS = 30 * 60 * 1000;

type View = {
    status: 'loading' | 'ready' | 'answer' | 'error';
    surfaceId?: string;
    error?: string;
    text?: string;
};

/** Lời báo lỗi cho khách: không nhắc AI/hệ thống, chỉ nói nội dung chưa tải được. */
function friendlyError(locale: 'vi' | 'en') {
    return locale === 'en'
        ? 'This content could not be loaded right now.'
        : 'Chưa tải được nội dung lúc này.';
}

type Locale = 'vi' | 'en';
/** Bản ngôn ngữ khác của trang (BE gửi qua a2ui_locales): câu chữ theo "componentId.field" và data model. */
type PageLocale = { texts?: Record<string, string>; dataModel?: unknown };
type CachedPage = {
    at: number;
    locale: Locale;
    messages: unknown[];
    locales?: Partial<Record<Locale, PageLocale>>;
};
function readCache(key: string): CachedPage | null {
    try {
        const raw = sessionStorage.getItem(CACHE_PREFIX + key);
        if (!raw) return null;
        const cached = JSON.parse(raw) as CachedPage;
        return Date.now() - cached.at < CACHE_MS ? cached : null;
    } catch {
        return null;
    }
}

function writeCache(key: string, page: Omit<CachedPage, 'at'>) {
    try {
        sessionStorage.setItem(CACHE_PREFIX + key, JSON.stringify({ ...page, at: Date.now() }));
    } catch {
        /* storage đầy hoặc bị chặn: vẫn hiển thị trang, chỉ không giữ lại khi Back */
    }
}

function surfaceIdOf(messages: unknown[]): string | undefined {
    for (const message of messages) {
        const id = (message as { createSurface?: { surfaceId?: string } })?.createSurface
            ?.surfaceId;
        if (id) return id;
    }
    return undefined;
}

/**
 * Trang đã lưu ở ngôn ngữ cần hiển thị, không gọi BE: cùng bố cục, chỉ thay câu chữ và data model (tên sản phẩm…)
 * theo bản dịch BE gửi kèm. Surface mới có id riêng theo ngôn ngữ nên đổi qua lại không phải dựng lại.
 * Trả null nếu chưa có bản ngôn ngữ đó (FE sẽ nhờ BE dịch như trước).
 */
function messagesFor(cached: CachedPage, locale: Locale): unknown[] | null {
    if (cached.locale === locale) return cached.messages;
    const alt = cached.locales?.[locale];
    const baseId = surfaceIdOf(cached.messages);
    if (!alt?.texts || !baseId) return null;
    const surfaceId = `${baseId}-${locale}`;
    const messages = JSON.parse(JSON.stringify(cached.messages)) as Record<
        string,
        Record<string, unknown>
    >[];
    for (const message of messages) {
        if (message.createSurface) message.createSurface.surfaceId = surfaceId;
        if (message.updateDataModel) {
            message.updateDataModel.surfaceId = surfaceId;
            if (
                alt.dataModel &&
                (!message.updateDataModel.path || message.updateDataModel.path === '/')
            )
                message.updateDataModel.value = alt.dataModel;
        }
        if (message.updateComponents) {
            message.updateComponents.surfaceId = surfaceId;
            const components = message.updateComponents.components as
                Record<string, unknown>[] | undefined;
            for (const component of components ?? []) {
                for (const [key, text] of Object.entries(alt.texts)) {
                    const dot = key.lastIndexOf('.');
                    if (
                        key.slice(0, dot) === component.id &&
                        typeof component[key.slice(dot + 1)] === 'string'
                    )
                        component[key.slice(dot + 1)] = text;
                }
            }
        }
    }
    return messages;
}

/**
 * Trang do AI dựng (chế độ Page): BE ghép widget A2UI theo mục đích người dùng, FE render bằng thư viện
 * widget. Trang mặc định vẫn luôn mở được; lỗi AI thì hiện lối về trang mặc định.
 */
export default function AiGeneratedPage() {
    const [params] = useSearchParams();
    const query = params.get('q')?.trim() ?? '';
    const prompt = query || DEFAULT_PROMPT;
    const subject = params.get('subject')?.slice(0, 100) ?? '';
    const comparison = params.get('view') === 'table';
    const { i18n } = useTranslation();
    const locale = i18n.resolvedLanguage?.startsWith('en') ? 'en' : 'vi';
    const owner = useAuthStore((state) => state.session?.user.id);
    const personalized = useSyncExternalStore(subscribePersonalization, personalizationEnabled);
    const cacheKey = JSON.stringify([owner, personalized, prompt, subject, comparison]);
    const defaultPath = query ? getCatalogSearchPath(query) : '/';

    return (
        <StorefrontLayout rootClassName="min-h-screen bg-store-cream text-store-ink">
            {/* Đổi ngôn ngữ dựng lại từ bản đã lưu (cùng bố cục, cùng sản phẩm), không chờ BE. */}
            <GeneratedSurface
                key={`${cacheKey}:${locale}`}
                cacheKey={cacheKey}
                prompt={prompt}
                locale={locale}
                subject={subject}
                comparison={comparison}
                defaultPath={defaultPath}
            />
        </StorefrontLayout>
    );
}

/**
 * Một surface do AI dựng ở chế độ page. Dùng cho trang /ai và (compact) khối "Dành riêng cho bạn" ở trang chủ:
 * compact bỏ link "Về trang chủ" và khoảng đệm trang, lỗi chỉ hiện một dòng.
 */
export function GeneratedSurface({
    prompt,
    locale,
    cacheKey,
    subject,
    comparison,
    defaultPath,
    compact = false,
}: {
    prompt: string;
    locale: 'vi' | 'en';
    subject: string;
    comparison: boolean;
    cacheKey: string;
    defaultPath: string;
    compact?: boolean;
}) {
    const [view, setView] = useState<View>(() => {
        const cached = readCache(cacheKey);
        // Có bản đúng ngôn ngữ thì hiện ngay; chưa có thì tạm hiện bản cũ trong lúc BE dịch.
        const messages = cached ? (messagesFor(cached, locale) ?? cached.messages) : undefined;
        const surfaceId = messages ? applyA2ui(messages) : undefined;
        return surfaceId ? { status: 'ready', surfaceId } : { status: 'loading' };
    });
    useEffect(() => {
        const cached = readCache(cacheKey);
        if (cached && messagesFor(cached, locale)) return;
        const abort = new AbortController();
        const started = performance.now();
        let errorText = '';
        let answerText = '';
        let receivedSurface = false;
        const onEvent = (event: AgentEvent) => {
            if (abort.signal.aborted) return;
            if (event.type === 'CUSTOM' && event.name === 'a2ui' && Array.isArray(event.value)) {
                const surfaceId = applyA2ui(event.value);
                if (surfaceId) {
                    receivedSurface = true;
                    writeCache(cacheKey, { messages: event.value, locale });
                    setView({ status: 'ready', surfaceId });
                    trackEvent('a2ui_render', {
                        surfaceId,
                        value: { ms: Math.round(performance.now() - started), mode: 'page' },
                    });
                }
            } else if (event.type === 'CUSTOM' && event.name === 'a2ui_locales') {
                // Bản hai ngôn ngữ đến sau trang: lưu kèm để lần đổi ngôn ngữ sau hiện ngay.
                const value = event.value as {
                    surfaceId?: string;
                    locales?: Partial<Record<Locale, PageLocale>>;
                };
                const saved = readCache(cacheKey);
                if (saved && value?.locales && surfaceIdOf(saved.messages) === value.surfaceId)
                    writeCache(cacheKey, { ...saved, locales: value.locales });
            } else if (event.type === 'TEXT_MESSAGE_CONTENT') {
                answerText += event.delta;
            } else if (event.type === 'RUN_ERROR') {
                errorText = event.message;
            }
        };
        runAgent(
            {
                threadId: crypto.randomUUID(),
                runId: crypto.randomUUID(),
                messages: [{ role: 'user', content: prompt }],
                state: {
                    locale,
                    ...(comparison
                        ? { view: 'table' as const, lastQuery: subject || undefined }
                        : {}),
                    ...(compact ? { placement: 'home' as const } : {}),
                },
                mode: 'page',
                stablePage: cached ? createStablePage(cached.messages, cached.locale) : undefined,
            },
            onEvent,
            abort.signal,
        )
            .then(() => {
                if (abort.signal.aborted) return;
                // Đã có trang từ cache (đổi ngôn ngữ thất bại) thì giữ nguyên, không báo gì thêm.
                setView((current) =>
                    receivedSurface || (cached && current.status === 'ready')
                        ? current
                        : answerText && !errorText
                          ? { status: 'answer', text: answerText }
                          : { status: 'error', error: friendlyError(locale) },
                );
            })
            .catch((err) => {
                if (abort.signal.aborted || cached) return;
                const status = err instanceof AgentHttpError ? err.status : 0;
                setView({
                    status: 'error',
                    error:
                        status === 429
                            ? locale === 'en'
                                ? 'You are going a bit fast. Please try again in a few minutes.'
                                : 'Bạn thao tác hơi nhanh, vui lòng thử lại sau ít phút.'
                            : friendlyError(locale),
                });
            });
        return () => abort.abort();
    }, [cacheKey, prompt, locale, subject, comparison, compact]);

    const surface = view.status === 'ready' ? getSurface(view.surfaceId) : undefined;

    return (
        <div
            className={compact ? 'space-y-6' : 'mx-auto max-w-[1280px] space-y-6 px-4 py-6 sm:px-6'}
        >
            {!compact && (
                <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
                    <Link
                        to="/"
                        className="inline-flex items-center gap-1 font-semibold !text-store-green visited:!text-store-green hover:!text-store-ink underline underline-offset-4"
                    >
                        <ArrowLeft size={16} aria-hidden="true" />{' '}
                        {locale === 'en' ? 'Back to home' : 'Về trang chủ'}
                    </Link>
                </div>
            )}

            {view.status === 'loading' && (
                <div
                    className="space-y-6 animate-pulse"
                    role="status"
                    aria-label={locale === 'en' ? 'Loading' : 'Đang tải'}
                >
                    <span className="sr-only">{locale === 'en' ? 'Loading' : 'Đang tải'}</span>
                    <div className="h-10 w-2/3 max-w-lg rounded-lg bg-stone-300/60" />
                    <div className="h-4 w-4/5 max-w-2xl rounded bg-stone-300/40" />
                    <div className="rounded-2xl border border-stone-200 bg-white/70 p-6 space-y-5">
                        <div className="h-7 w-40 rounded bg-stone-300/60" />
                        {[0, 1, 2].map((row) => (
                            <div key={row} className="flex items-center gap-4">
                                <div className="h-16 w-16 shrink-0 rounded-xl bg-stone-300/50" />
                                <div className="flex-1 space-y-3">
                                    <div className="h-4 w-2/3 rounded bg-stone-300/50" />
                                    <div className="h-3 w-1/3 rounded bg-stone-300/40" />
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Khối nhúng ở trang chủ: không có trang thì ẩn, không hiện câu trả lời chữ hay lỗi. */}
            {view.status === 'answer' && !compact && (
                <div
                    role="status"
                    className="whitespace-pre-line rounded-xl border border-store-line bg-white p-5 text-sm text-store-ink"
                >
                    {view.text}
                </div>
            )}

            {view.status === 'error' && !compact && (
                <div className="rounded-xl border border-amber-300 bg-amber-50 p-5 text-sm">
                    <p className="font-bold">{view.error}</p>
                    <p className="mt-1">
                        <Link to={defaultPath} className="font-semibold underline">
                            {locale === 'en' ? 'Browse products' : 'Xem sản phẩm'}
                        </Link>
                    </p>
                </div>
            )}

            {surface && (
                <div className="a2ui-page text-store-ink [--a2ui-color-on-background:var(--color-store-ink)] [--a2ui-color-on-surface:var(--color-store-ink)] [--a2ui-text-caption-color:var(--color-store-ink)] [--a2ui-text-color-text:var(--color-store-ink)]">
                    {import.meta.env.DEV && view.status === 'ready' && view.surfaceId && (
                        <WidgetTree surfaceId={view.surfaceId} />
                    )}
                    <A2uiSurface surface={surface} />
                </div>
            )}
        </div>
    );
}
