import { NavLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ROUTES } from '@/router/routes';

export default function IntroNavigation() {
    const { t } = useTranslation('storefront');
    const links = [
        [ROUTES.LANDING, 'header.landingPage'],
        [ROUTES.WHY_BTB, 'header.whyBtbPage'],
        [ROUTES.BTB_MODEL, 'header.b2bModelPage'],
    ];

    return (
        <nav aria-label={t('header.introductionNavigation')} className="border-b border-white/15">
            <div className="mx-auto flex max-w-[1320px] flex-wrap gap-x-6 px-4 sm:px-6">
                {links.map(([path, label]) => (
                    <NavLink
                        end
                        key={path}
                        to={path}
                        className="border-b-2 border-transparent py-3 text-sm font-bold text-store-cream no-underline hover:text-store-yellow aria-[current=page]:border-store-yellow aria-[current=page]:text-store-yellow"
                    >
                        {t(label)}
                    </NavLink>
                ))}
            </div>
        </nav>
    );
}
