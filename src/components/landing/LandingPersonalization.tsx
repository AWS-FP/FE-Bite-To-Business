import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuthStore } from '@/store/admin/authStore';
import { getRoleHome, ROUTES } from '@/router/routes';
import { useLandingAudience } from '@/hooks/useLandingAudience';
import { useTranslation } from 'react-i18next';

export default function LandingPersonalization() {
    const { t } = useTranslation('storefront');
    const { audience, setAudience } = useLandingAudience();
    const session = useAuthStore((state) => state.session);
    const restoring = useAuthStore((state) => state.restoring);
    const customer = session?.user.role === 'CUSTOMER';
    const accountPath = customer ? ROUTES.PROFILE : session ? getRoleHome(session.user.role) : ROUTES.REGISTER;

    return (
        <section className="bg-surface-green py-10 text-store-ink" aria-labelledby="btb-personal-title">
            <div className="mx-auto grid max-w-[1320px] items-start gap-6 px-4 sm:px-6 md:grid-cols-2">
                <div>
                    <h2 id="btb-personal-title" className="font-subheading text-2xl font-extrabold">
                        {t('introPages.personal.title')} {t('introPages.personal.highlight')}
                    </h2>
                    <p className="mt-3 max-w-lg text-sm leading-relaxed text-store-muted">{t('introPages.personal.description')}</p>
                </div>
                <div>
                    <div role="group" aria-label={t('introPages.personal.label')} className="grid gap-2 sm:grid-cols-2">
                        {(['business', 'personal'] as const).map((option) => (
                            <button
                                key={option}
                                type="button"
                                aria-pressed={audience === option}
                                onClick={() => setAudience(option)}
                                className="cursor-pointer rounded-xl border border-store-line bg-store-cream p-3 text-left hover:border-store-green aria-pressed:border-store-green aria-pressed:bg-store-yellow"
                            >
                                <span className="block text-sm font-bold">{t(`introPages.personal.${option}`)}</span>
                                <span className="mt-1 block text-xs">{t(`introPages.personal.${option}Sub`)}</span>
                            </button>
                        ))}
                    </div>
                    {!restoring && (
                        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm">
                            <span>{t(customer ? 'introPages.personal.customer' : session ? 'landing.live.signedIn' : 'introPages.personal.guest')}</span>
                            <Link to={accountPath} className="inline-flex items-center gap-2 font-bold text-store-green underline underline-offset-4">
                                {t(customer ? 'introPages.personal.profile' : session ? 'introPages.personal.workspace' : 'introPages.personal.register')}
                                <ArrowUpRight size={15} aria-hidden="true" />
                            </Link>
                        </div>
                    )}
                </div>
            </div>
        </section>
    );
}
