import { useTranslation } from 'react-i18next';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ROUTES } from '../router/routes';
import LanguageSwitcher from '../components/common/LanguageSwitcher';
import StoreSearch from '../components/layout/header/StoreSearch';
import StoreAccountActions from '../components/layout/header/StoreAccountActions';
import StoreNavigation from '../components/layout/header/StoreNavigation';
import { useCartRuleBackfill } from '../hooks/useCartRuleBackfill';
import { useStorefrontHeaderStore } from '@/store/storefrontHeaderStore';

/**
 * Header storefront render một lần ở RootLayout. Khi chuyển trang, slot của trang cũ gỡ rồi slot trang mới
 * gắn lại trong cùng một lần commit nên header vẫn giữ nguyên (không mount lại thanh tìm kiếm);
 * chỉ gỡ hẳn khi không còn trang nào cần header (ví dụ vào trang quản trị).
 */
export default function PersistentStoreHeader() {
    const slots = useStorefrontHeaderStore((state) => state.slots);
    const [mounted, setMounted] = useState(slots > 0);
    if (slots > 0 && !mounted) setMounted(true);

    useEffect(() => {
        if (slots > 0 || !mounted) return;
        const timer = window.setTimeout(() => setMounted(false), 0);
        return () => window.clearTimeout(timer);
    }, [slots, mounted]);

    if (!mounted) return null;
    return (
        <div hidden={slots === 0}>
            <StoreHeaderBar />
        </div>
    );
}

function StoreHeaderBar() {
    const { t } = useTranslation('storefront');
    useCartRuleBackfill();
    const headerRef = useRef<HTMLElement>(null);
    const setHeight = useStorefrontHeaderStore((state) => state.setHeight);

    useLayoutEffect(() => {
        function updateHeaderHeight() {
            if (headerRef.current?.offsetHeight) setHeight(headerRef.current.offsetHeight);
        }

        updateHeaderHeight();
        const observer = new ResizeObserver(updateHeaderHeight);
        if (headerRef.current) observer.observe(headerRef.current);
        return () => observer.disconnect();
    }, [setHeight]);

    return (
        <header
            ref={headerRef}
            className="fixed inset-x-0 top-0 z-30 border-0 border-b-2 border-solid border-role-logistics bg-store-green font-body text-store-cream"
        >
            <a
                className="sr-only rounded bg-store-yellow p-3 text-store-ink focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50"
                href="#main-content"
            >
                {t('skipToContent')}
            </a>
            <div className="mx-auto flex min-h-[100px] max-w-[1440px] items-center gap-4 px-5 py-3">
                <Link
                    className="flex w-fit shrink-0 items-center gap-2 !border-0 text-white no-underline focus:!border-0 focus:!outline-none focus:!shadow-none focus-visible:!outline-2 focus-visible:!outline-offset-2 focus-visible:!outline-store-yellow"
                    to={ROUTES.HOME}
                    aria-label={t('home')}
                >
                    <img
                        className="block h-auto w-[100px] shrink-0 object-contain"
                        src="/images/storefront/brand-logo.png"
                        alt=""
                        width={100}
                        height={67}
                    />
                    <span className="brand-name flex flex-col text-[22px] leading-[1.1] tracking-[-0.5px]">
                        <span>Bite to</span>
                        <span>Business</span>
                    </span>
                </Link>
                <StoreSearch />
                <div className="flex flex-[1_0_auto] items-center gap-4">
                    <StoreAccountActions />
                    <LanguageSwitcher />
                </div>
            </div>
            <StoreNavigation />
        </header>
    );
}
