import { Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { ROUTES } from '@/router/routes';

const topics = ['quick', 'stock', 'route', 'pricing'] as const;

export default function LandingBusinessSolution() {
    const { t } = useTranslation('storefront');

    return (
        <section id="b2b-solution" className="scroll-mt-32 bg-store-cream py-12 text-store-ink sm:py-16">
            <div className="mx-auto grid max-w-[1320px] gap-8 px-4 sm:px-6 lg:grid-cols-[2fr_3fr] lg:gap-14">
                <div>
                    <h2 className="font-subheading text-3xl font-extrabold">
                        {t('landing.solution.titleStart')}{' '}
                        <span className="text-store-green">{t('landing.solution.titleHighlight')}</span>{' '}
                        {t('landing.solution.titleEnd')}
                    </h2>
                    <p className="mt-3 text-sm leading-relaxed text-store-muted">{t('landing.solution.description')}</p>
                    <Link to={ROUTES.CATALOG} className="mt-5 inline-flex rounded-xl bg-store-green px-4 py-2.5 text-sm font-bold text-white hover:bg-store-dark">
                        {t('landing.live.browseCatalog')}
                    </Link>
                </div>
                <div className="divide-y divide-store-line border-y border-store-line">
                    {topics.map((topic) => (
                        <details key={topic} className="group">
                            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 py-4 font-bold text-store-green [&::-webkit-details-marker]:hidden">
                                {t(`landing.solution.${topic}Title`)}
                                <Plus size={17} aria-hidden="true" className="shrink-0 transition-transform group-open:rotate-45" />
                            </summary>
                            <p className="pb-4 text-sm leading-relaxed text-store-muted">{t(`landing.solution.${topic}Description`)}</p>
                        </details>
                    ))}
                </div>
            </div>
        </section>
    );
}
