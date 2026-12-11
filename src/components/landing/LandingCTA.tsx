import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuthStore } from '@/store/admin/authStore';
import { getRoleHome, ROUTES } from '@/router/routes';

export default function LandingCTA() {
    const { t } = useTranslation('storefront');
    const session = useAuthStore((state) => state.session);
    const restoring = useAuthStore((state) => state.restoring);
    const guest = !session && !restoring;
    const staff = Boolean(session && session.user.role !== 'CUSTOMER');
    const shoppingPath = session && staff ? getRoleHome(session.user.role) : ROUTES.CATALOG;
    const steps = guest ? [1, 2, 3].map((number) => ({
        title: `introPages.cta.step${number}`,
        text: `introPages.cta.step${number}Text`,
    })) : [1, 2, 3].map((number) => ({
        title: `landing.live.shoppingStep${number}`,
        text: `landing.live.shoppingStep${number}Text`,
    }));
    const primaryClass = 'inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-store-yellow px-5 py-3 text-sm font-bold text-store-ink no-underline hover:bg-surface-yellow';
    const secondaryClass = 'inline-flex min-h-12 items-center text-sm font-bold text-store-cream underline underline-offset-4 hover:text-store-yellow';

    return (
        <section id="onboarding-cta" className="scroll-mt-32 bg-store-green py-12 text-store-cream sm:py-16">
            <div className="mx-auto grid max-w-[1320px] items-center gap-8 px-4 sm:px-6 lg:grid-cols-[5fr_7fr] lg:gap-14">
                <div>
                    <span className="font-body text-xs font-semibold uppercase tracking-wider text-store-yellow">{t('introPages.cta.eyebrow')}</span>
                    <h2 className="mt-3 font-subheading text-[clamp(2rem,4vw,3rem)] font-bold leading-tight text-white">
                        {t('introPages.cta.title')}{' '}
                        <span className="text-store-yellow">{t('introPages.cta.highlight')}</span>{' '}{t('introPages.cta.suffix')}
                    </h2>
                    <p className="mt-4 text-sm leading-relaxed text-surface-green">{t('introPages.cta.description')}</p>
                    <div className="mt-7 flex flex-wrap gap-3">
                        {guest ? (
                            <>
                                <Link to={ROUTES.REGISTER} className={primaryClass}>{t('header.register')}<ArrowRight size={16} aria-hidden="true" /></Link>
                                <Link to={ROUTES.LOGIN} className={secondaryClass}>{t('header.login')}</Link>
                            </>
                        ) : (
                            <>
                                <Link to={shoppingPath} className={primaryClass}>{t(staff ? 'introPages.personal.workspace' : 'landing.live.browseCatalog')}<ArrowRight size={16} aria-hidden="true" /></Link>
                                {session?.user.role === 'CUSTOMER' && <Link to={ROUTES.ORDERS} className={secondaryClass}>{t('landing.live.myOrders')}</Link>}
                            </>
                        )}
                    </div>
                </div>
                <ol className="m-0 list-none divide-y divide-white/20 border-y border-white/20 p-0">
                    {steps.map((step, index) => (
                        <li key={step.title} className="flex items-start gap-4 py-4">
                            <span aria-hidden="true" className="font-price text-xl font-bold text-store-yellow">{index + 1}</span>
                            <div>
                                <h3 className="font-subheading text-lg font-bold">{t(step.title)}</h3>
                                <p className="mt-1 text-sm leading-relaxed text-store-cream/85">{t(step.text)}</p>
                            </div>
                        </li>
                    ))}
                </ol>
            </div>
        </section>
    );
}
