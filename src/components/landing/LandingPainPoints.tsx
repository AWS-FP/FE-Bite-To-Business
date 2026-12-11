import { ArrowRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const topics = ['suppliers', 'delivery', 'documents'] as const;

export default function LandingPainPoints() {
    const { t } = useTranslation('storefront');

    return (
        <section id="why-b2b" className="mx-auto max-w-[1320px] scroll-mt-32 px-4 py-12 sm:px-6 sm:py-16">
            <h2 className="font-subheading text-3xl font-extrabold">{t('landing.painPoints.title')}</h2>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-store-cream/85">{t('landing.painPoints.description')}</p>
            <div className="mt-7 grid gap-x-8 md:grid-cols-3">
                {topics.map((topic) => (
                    <article key={topic} className="border-t border-white/20 py-5">
                        <p className="text-xs font-bold text-store-yellow">{t(`landing.painPoints.${topic}Label`)}</p>
                        <h3 className="mt-2 font-subheading text-xl font-bold">{t(`landing.painPoints.${topic}Title`)}</h3>
                        <ul className="mt-3 list-disc space-y-1.5 pl-4 text-sm leading-relaxed text-store-cream/85">
                            {[1, 2].map((index) => <li key={index}>{t(`landing.painPoints.${topic}Problem${index}`)}</li>)}
                        </ul>
                    </article>
                ))}
            </div>
            <a href="#b2b-solution" className="mt-2 inline-flex items-center gap-2 py-2 text-sm font-bold text-store-yellow hover:underline">
                {t('landing.painPoints.action')} <ArrowRight size={16} aria-hidden="true" />
            </a>
        </section>
    );
}
