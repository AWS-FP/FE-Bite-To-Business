import { ArrowRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useLandingAudience } from '@/hooks/useLandingAudience';

export default function LandingHero() {
    const { t } = useTranslation('storefront');
    const { audience } = useLandingAudience();
    const key = audience === 'business' ? 'business' : 'personal';

    return (
        <section id="top-hero" className="mx-auto max-w-[1320px] px-4 pb-3 pt-10 sm:px-6 sm:pt-16">
            <p className="text-xs font-extrabold uppercase tracking-wider text-store-yellow">
                {t('introPages.hero.eyebrow')}
            </p>
            <h1 className="mt-3 max-w-4xl font-heading text-[clamp(2.25rem,5vw,4.5rem)] leading-[1.13]">
                {t(`landing.hero.${key}Title`)}{' '}
                <span className="text-store-yellow">{t(`landing.hero.${key}Highlight`)}</span>
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-store-cream/85">
                {t(`landing.hero.${key}Description`)}
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
                <a href="#categories" className="inline-flex items-center gap-2 rounded-xl bg-store-yellow px-5 py-3 text-sm font-bold text-store-ink hover:bg-surface-yellow">
                    {t('introPages.hero.start')} <ArrowRight size={17} aria-hidden="true" />
                </a>
                <a href="#catalog-preview" className="py-3 text-sm font-bold text-store-cream underline underline-offset-4 hover:text-store-yellow">
                    {t('introPages.hero.catalog')}
                </a>
            </div>
        </section>
    );
}
