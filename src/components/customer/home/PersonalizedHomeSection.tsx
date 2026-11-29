import {
    useEffect,
    useState,
    useSyncExternalStore,
    type CSSProperties,
    type ReactNode,
} from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight } from 'lucide-react';
import { getUiProfile, type UiProfileStatus } from '@/a2ui/client/profileClient';
import { aiPagePath } from '@/a2ui/runtime/useA2uiActions';
import {
    personalizationEnabled,
    subscribePersonalization,
} from '@/a2ui/telemetry/interactionTracker';
import { GeneratedSurface } from '@/pages/customer/AiGeneratedPage';
import { useAuthStore } from '@/store/admin/authStore';

const HOME_PROMPT = 'Gợi ý trang mua sắm phù hợp với tôi';

/**
 * Khối "Dành riêng cho bạn" ở trang chủ — AI tự dựng giao diện từ thói quen, khách KHÔNG cần gõ prompt.
 *
 * Chỉ hiện với Customer đã đăng nhập, đang bật cá nhân hóa và hồ sơ đủ bằng chứng (BE: ≥ minEvents tương tác);
 * chưa đủ thì ẩn hẳn. Surface page cache 30 phút theo phiên. Không có dòng chữ nào nhắc AI/hệ thống/thói quen.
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
        let retry: ReturnType<typeof setTimeout> | undefined;
        // Lỗi mạng/BE đang khởi động: thử lại vài lần thay vì ẩn khối luôn (trước đây là nguyên nhân lúc hiện lúc không).
        const load = (attempt: number) =>
            getUiProfile(locale, abort.signal)
                .then((status) => {
                    if (abort.signal.aborted) return;
                    setProfile(status);
                    rememberShown(status.personalized);
                })
                .catch(() => {
                    if (!abort.signal.aborted && attempt < 3)
                        retry = setTimeout(() => load(attempt + 1), 2000 * attempt);
                });
        void load(1);
        return () => {
            abort.abort();
            if (retry) clearTimeout(retry);
        };
    }, [isCustomer, personalize, locale]);

    if (!isCustomer || !personalize) return null;
    // Chưa biết kết quả: chỉ giữ chỗ nếu lần trước khối có hiện, để khách chưa đủ dữ liệu không thấy khung trống.
    if (!profile) return wasShown() ? <FloatingShell loading /> : null;
    // Chưa đủ dữ liệu thì không hiện gì: khách không cần biết hệ thống đang ghi nhận.
    if (!profile.personalized) return null;
    // Khác cache của /ai: khối trang chủ chỉ dùng danh sách riêng của khách nên nội dung khác trang /ai.
    const cacheKey = JSON.stringify([user?.id, personalize, HOME_PROMPT, 'home']);

    return (
        <FloatingShell>
            <div className="flex flex-wrap items-center justify-between gap-4">
                <h2
                    id="for-you-title"
                    className="m-0 font-subheading text-3xl font-bold text-store-ink"
                >
                    {en ? 'Just for you' : 'Dành riêng cho bạn'}
                </h2>
                <Link
                    to="/ai"
                    className="inline-flex items-center gap-2 rounded-xl border-2 border-store-ink bg-white px-4 py-2.5 text-xs font-extrabold text-store-ink no-underline"
                >
                    {en ? 'See more' : 'Xem thêm'} <ArrowRight size={15} aria-hidden="true" />
                </Link>
            </div>

            {profile.suggestedPrompts.length > 0 && (
                <ul
                    className="m-0 mt-5 flex list-none flex-wrap gap-2 p-0"
                    aria-label={en ? 'Quick picks' : 'Gợi ý nhanh'}
                >
                    {profile.suggestedPrompts.map((prompt) => (
                        <li key={prompt}>
                            <Link
                                to={aiPagePath(prompt)}
                                className="inline-flex items-center rounded-full border border-store-ink/30 bg-white px-3.5 py-1.5 text-xs font-bold text-store-ink no-underline hover:border-store-green hover:text-store-green"
                            >
                                {prompt}
                            </Link>
                        </li>
                    ))}
                </ul>
            )}

            <div className="mt-6">
                <GeneratedSurface
                    key={`${cacheKey}:${locale}`}
                    cacheKey={cacheKey}
                    prompt={HOME_PROMPT}
                    locale={locale}
                    subject=""
                    comparison={false}
                    defaultPath="/"
                    compact
                />
            </div>
        </FloatingShell>
    );
}

const SHOWN_KEY = 'btb.forYou.shown';
function wasShown() {
    try {
        return sessionStorage.getItem(SHOWN_KEY) === '1';
    } catch {
        return false;
    }
}
function rememberShown(shown: boolean) {
    try {
        sessionStorage.setItem(SHOWN_KEY, shown ? '1' : '0');
    } catch {
        /* storage bị chặn: chỉ mất phần giữ chỗ khi tải */
    }
}

/**
 * Khung "nổi" của khối cá nhân hóa: nằm trong vùng riêng (không đè lên dải đối tác hay section khác), hai lớp
 * giấy vàng/cam phía sau tạo độ dày, bóng đổ nhiều tầng và hình khối trôi nhẹ. pb chừa đủ chỗ cho lớp giấy thò
 * xuống để không chạm section kế tiếp. Chỉ dùng transform/opacity; giảm chuyển động thì đứng yên.
 */
function FloatingShell({ children, loading = false }: { children?: ReactNode; loading?: boolean }) {
    return (
        <section
            id="for-you"
            aria-labelledby={loading ? undefined : 'for-you-title'}
            aria-busy={loading || undefined}
            className="relative mx-auto w-full max-w-[1320px] scroll-mt-32 px-4 pb-8 pt-12 sm:px-6"
        >
            <div className="btb-stack">
                <span aria-hidden="true" className="btb-stack-layer btb-stack-layer--2" />
                <span aria-hidden="true" className="btb-stack-layer btb-stack-layer--1" />
                <div className="btb-floating-panel isolate overflow-hidden rounded-3xl border-2 border-store-ink bg-store-cream p-5 text-store-ink sm:p-8">
                    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
                        <span
                            className="btb-float absolute -right-12 -top-14 size-44 rounded-full bg-store-mint/60"
                            style={{ '--btb-float-duration': '12s' } as CSSProperties}
                        />
                        <span
                            className="btb-float absolute -bottom-20 -left-10 size-48 rounded-full border-[16px] border-store-yellow/70"
                            style={
                                {
                                    '--btb-float-duration': '14s',
                                    '--btb-delay': '-5s',
                                } as CSSProperties
                            }
                        />
                        <span
                            className="btb-float absolute right-[30%] top-6 h-3 w-16 rotate-12 rounded-full bg-store-coral/50"
                            style={
                                {
                                    '--btb-float-duration': '7s',
                                    '--btb-delay': '-3s',
                                } as CSSProperties
                            }
                        />
                    </div>
                    {loading ? (
                        <div className="animate-pulse space-y-4" role="status">
                            <span className="sr-only">Đang tải gợi ý dành cho bạn</span>
                            <div className="h-8 w-56 rounded-lg bg-store-ink/10" />
                            <div className="h-4 w-80 max-w-full rounded bg-store-ink/10" />
                            <div className="h-40 rounded-2xl bg-store-ink/5" />
                        </div>
                    ) : (
                        children
                    )}
                </div>
            </div>
        </section>
    );
}
