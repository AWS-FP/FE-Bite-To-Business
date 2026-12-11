import { useTranslation } from 'react-i18next';
import { Link, NavLink } from 'react-router-dom';
import { ROUTES } from '@/router/routes';
import LanguageSwitcher from '../common/LanguageSwitcher';
import StoreAccountActions from '@/components/layout/header/StoreAccountActions';
import { useAuthStore } from '@/store/admin/authStore';

const pages = [
    [ROUTES.LANDING, 'header.landingPage'],
    [ROUTES.WHY_BTB, 'header.whyBtbPage'],
    [ROUTES.BTB_MODEL, 'header.b2bModelPage'],
] as const;

export default function LandingHeader() {
    const { t } = useTranslation('storefront');
    const session = useAuthStore((state) => state.session);
    const restoring = useAuthStore((state) => state.restoring);

    return (
        <header className="fixed inset-x-0 top-0 z-40 h-[104px] border-b border-solid border-store-cream/15 bg-store-green font-body text-store-cream">
            <div className="mx-auto grid h-full max-w-[1240px] grid-cols-[minmax(0,1fr)_auto] grid-rows-[62px_1fr] items-center gap-x-3 px-3 lg:grid-cols-[auto_minmax(0,1fr)_auto] lg:grid-rows-1 lg:gap-x-6 lg:px-6">
                <Link
                    to={ROUTES.HOME}
                    className="flex w-fit min-w-0 items-center gap-2 rounded-md text-store-cream no-underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-store-yellow"
                    aria-label={t('home')}
                >
                    <img src="/images/storefront/brand-logo.png" width={100} height={67} alt="" className="block h-auto w-12 shrink-0 object-contain sm:w-20 lg:w-[100px]" />
                    <span className="brand-name hidden flex-col text-lg leading-[1.1] tracking-[-0.5px] sm:flex lg:text-[22px]">
                        <span>Bite to</span>
                        <span>Business</span>
                    </span>
                </Link>

                <nav className="col-span-2 row-start-2 min-w-0 overflow-x-auto lg:col-span-1 lg:col-start-2 lg:row-start-1" aria-label={t('header.introductionNavigation')}>
                    <ul className="m-0 flex min-w-full w-max list-none items-center justify-center gap-1.5 whitespace-nowrap px-1 py-1 text-xs font-bold md:text-sm">
                        {pages.map(([path, label]) => (
                            <li key={path}>
                                <NavLink end to={path} className="inline-block rounded-lg px-2.5 py-2 text-store-cream no-underline transition-colors hover:bg-white/10 hover:text-store-yellow focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-store-yellow aria-[current=page]:bg-store-yellow aria-[current=page]:text-store-ink">
                                    {t(label)}
                                </NavLink>
                            </li>
                        ))}
                    </ul>
                </nav>
                <div className="col-start-2 row-start-1 flex items-center gap-2 lg:col-start-3">
                    <LanguageSwitcher compact />
                    {session?.user ? <StoreAccountActions key={session.user.id} showCart={false} /> : !restoring && (
                    <div className="flex items-center gap-1.5">
                        <Link
                            className="store-sign-up flex min-h-[40px] items-center justify-center rounded-full border-2 border-solid border-store-ink bg-status-active px-3 text-[12px] font-bold whitespace-nowrap text-store-ink no-underline shadow-[2px_2px_0_var(--color-store-ink)] hover:bg-surface-green"
                            to={ROUTES.REGISTER}
                        >
                            {t('header.register')}
                        </Link>
                        <Link
                            className="store-sign-in flex min-h-[40px] items-center justify-center rounded-full border-2 border-solid border-store-ink bg-store-cream px-3 text-[12px] font-bold whitespace-nowrap text-store-ink no-underline shadow-[2px_2px_0_var(--color-store-ink)] hover:bg-white"
                            to={ROUTES.LOGIN}
                        >
                            {t('header.login')}
                        </Link>
                    </div>
                    )}
                </div>
            </div>
        </header>
    );
}
