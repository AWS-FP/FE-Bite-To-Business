import { useEffect, useState, useSyncExternalStore } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight, Sparkles } from 'lucide-react';
import { getUiProfile, type UiProfileStatus } from '@/a2ui/client/profileClient';
import { aiPagePath } from '@/a2ui/runtime/useA2uiActions';
import {
    personalizationEnabled,
    subscribePersonalization,
} from '@/a2ui/telemetry/interactionTracker';
import { GeneratedSurface } from '@/pages/customer/AiGeneratedPage';
import { useAuthStore } from '@/store/admin/authStore';

// Cùng câu với trang /ai mặc định để dùng chung cache: mở "Xem trang đầy đủ" không phải chờ AI lần nữa.
const HOME_PROMPT = 'Gợi ý trang mua sắm phù hợp với tôi';

/**
 * Khối "Dành riêng cho bạn" ở trang chủ — AI tự dựng giao diện từ thói quen, khách KHÔNG cần gõ prompt.
 *
 * <ul>
 *   <li>Chỉ hiện với Customer đã đăng nhập và đang bật cá nhân hóa.</li>
 *   <li>Hồ sơ đủ bằng chứng (BE: ≥ minEvents tương tác) → tự gọi AI chế độ page và nhúng surface vào đây
 *       (cache 30 phút theo phiên, nên không gọi lại mỗi lần về trang chủ).</li>
 *   <li>Chưa đủ → hiện tiến độ "AI đang học thói quen" để khách biết hệ thống đang ghi nhận.</li>
 *   <li>Luôn kèm gợi ý câu hỏi rút từ thói quen: bấm là mở trang AI ngay.</li>
 * </ul>
 */
export default function PersonalizedHomeSection() {
    const { i18n } = useTranslation();
    const locale = i18n.resolvedLanguage?.startsWith('en') ? 'en' : 'vi';
    const en = locale === 'en';
    const user = useAuthStore((state) => state.session?.user);
    const isCustomer = user?.role === 'CUSTOMER';
    const personalize = useSyncExternalStore(subscribePersonalization, personalizationEnabled);
    const [profile, setProfile] = useState<UiProfileStatus | null>(null);

    useEffect(() => {
        if (!isCustomer || !personalize) return;
        const abort = new AbortController();
        getUiProfile(locale, abort.signal)
            .then((status) => {
                if (!abort.signal.aborted) setProfile(status);
            })
            .catch(() => undefined);
        return () => abort.abort();
    }, [isCustomer, personalize, locale]);

    if (!isCustomer || !personalize || !profile) return null;
    const cacheKey = JSON.stringify([user?.id, personalize, HOME_PROMPT, '', false]);
    const progress = Math.min(100, Math.round((profile.evidenceEvents / profile.minEvents) * 100));

    return (
        <section
            id="for-you"
            aria-labelledby="for-you-title"
            className="mx-auto w-full max-w-[1320px] scroll-mt-32 px-4 pt-12 sm:px-6"
        >
            <div className="rounded-3xl border-2 border-store-ink bg-store-cream p-5 text-store-ink sm:p-8">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                        <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-store-green">
                            <Sparkles size={14} aria-hidden="true" />
                            {en ? 'Built by AI from your habits' : 'AI dựng từ thói quen của bạn'}
                        </span>
                        <h2
                            id="for-you-title"
                            className="m-0 mt-1 font-subheading text-3xl font-bold text-store-ink"
                        >
                            {en ? 'Just for you' : 'Dành riêng cho bạn'}
                        </h2>
                        <p className="m-0 mt-1 text-sm text-store-muted">
                            {profile.personalized
                                ? en
                                    ? `Arranged from ${profile.evidenceEvents} recent interactions: products you viewed, searched and added to cart.`
                                    : `Sắp xếp từ ${profile.evidenceEvents} tương tác gần đây: sản phẩm bạn xem, tìm và thêm giỏ.`
                                : en
                                  ? 'AI is still learning how you shop. Browse, search or add products to cart and this space will build itself.'
                                  : 'AI đang học cách bạn mua sắm. Xem, tìm hoặc thêm sản phẩm vào giỏ, khu vực này sẽ tự dựng giao diện cho bạn.'}
                        </p>
                    </div>
                    {profile.personalized && (
                        <Link
                            to="/ai"
                            className="inline-flex items-center gap-2 rounded-xl border-2 border-store-ink bg-white px-4 py-2.5 text-xs font-extrabold text-store-ink no-underline"
                        >
                            {en ? 'Open full page' : 'Xem trang đầy đủ'} <ArrowRight size={15} aria-hidden="true" />
                        </Link>
                    )}
                </div>

                {!profile.personalized && (
                    <div className="mt-5 max-w-xl">
                        <div
                            role="progressbar"
                            aria-valuemin={0}
                            aria-valuemax={profile.minEvents}
                            aria-valuenow={Math.min(profile.evidenceEvents, profile.minEvents)}
                            aria-label={en ? 'Personalisation progress' : 'Tiến độ cá nhân hóa'}
                            className="h-2.5 overflow-hidden rounded-full bg-store-ink/10"
                        >
                            <div className="h-full rounded-full bg-store-green" style={{ width: `${progress}%` }} />
                        </div>
                        <p className="m-0 mt-2 text-xs font-semibold text-store-muted">
                            {Math.min(profile.evidenceEvents, profile.minEvents)}/{profile.minEvents}{' '}
                            {en ? 'interactions' : 'tương tác'}
                        </p>
                    </div>
                )}

                {profile.suggestedPrompts.length > 0 && (
                    <ul className="m-0 mt-5 flex list-none flex-wrap gap-2 p-0" aria-label={en ? 'Suggested questions' : 'Gợi ý câu hỏi'}>
                        {profile.suggestedPrompts.map((prompt) => (
                            <li key={prompt}>
                                <Link
                                    to={aiPagePath(prompt)}
                                    className="inline-flex items-center gap-1.5 rounded-full border border-store-ink/30 bg-white px-3.5 py-1.5 text-xs font-bold text-store-ink no-underline hover:border-store-green hover:text-store-green"
                                >
                                    <Sparkles size={12} aria-hidden="true" /> {prompt}
                                </Link>
                            </li>
                        ))}
                    </ul>
                )}

                {profile.personalized && (
                    <div className="mt-6">
                        <GeneratedSurface
                            key={cacheKey}
                            cacheKey={cacheKey}
                            prompt={HOME_PROMPT}
                            locale={locale}
                            subject=""
                            comparison={false}
                            defaultPath="/"
                            compact
                        />
                    </div>
                )}
            </div>
        </section>
    );
}
