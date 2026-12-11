import { useTranslation } from 'react-i18next';

const areas = ['time', 'cost', 'delivery', 'finance'] as const;

export default function LandingImpact() {
    const { t } = useTranslation('storefront');

    return (
        <section className="mx-auto max-w-[1320px] px-4 py-12 sm:px-6 sm:py-16">
            <h2 className="font-subheading text-3xl font-extrabold">{t('introPages.impact.title')}</h2>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-store-cream/85">{t('introPages.impact.description')}</p>
            <dl className="mt-7 grid gap-x-7 sm:grid-cols-2 lg:grid-cols-4">
                {areas.map((area) => (
                    <div key={area} className="border-t border-white/20 py-5">
                        <dt className="font-subheading text-xl font-bold text-store-yellow">{t(`introPages.impact.${area}Heading`)}</dt>
                        <dd className="mt-2 text-sm leading-relaxed text-store-cream/85">{t(`introPages.impact.${area}`)}</dd>
                    </div>
                ))}
            </dl>
        </section>
    );
}
