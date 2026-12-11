import { Check } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { landingSegments } from '@/constants/landing/landingSegments';
import EditorialPhoto from './EditorialPhoto';

const tabs = ['business', 'shop', 'restaurant', 'distribution', 'household'] as const;
const photos = ['market', 'vegetables', 'kitchen', 'warehouse', 'produce'] as const;

export default function LandingSegments() {
    const { t } = useTranslation('storefront');
    const [active, setActive] = useState(0);
    const segment = landingSegments[active];
    const photo = photos[active];

    return (
        <section id="segments" className="bg-store-cream py-12 text-store-ink sm:py-16">
            <div className="mx-auto max-w-[1320px] px-4 sm:px-6">
                <h2 className="font-subheading text-3xl font-extrabold">{t('landing.segments.title')}</h2>
                <div role="group" aria-label={t('landing.segments.eyebrow')} className="mt-5 flex flex-wrap gap-2 border-b border-store-line pb-4">
                    {tabs.map((tab, index) => (
                        <button
                            key={tab}
                            type="button"
                            aria-pressed={active === index}
                            onClick={() => setActive(index)}
                            className="cursor-pointer rounded-lg border border-store-line px-3 py-2 text-sm font-bold hover:bg-surface-green aria-pressed:border-store-green aria-pressed:bg-store-green aria-pressed:text-white"
                        >
                            {t(`landing.segments.${tab}Tab`)}
                        </button>
                    ))}
                </div>
                <div className="mt-6 grid items-center gap-8 md:has-[>img]:grid-cols-2">
                    <div className="max-w-2xl">
                        <p className="text-sm font-bold text-store-green">{t(segment.audience)}</p>
                        <h3 className="mt-2 font-subheading text-2xl font-bold">{t(segment.title)}</h3>
                        <p className="mt-3 text-sm leading-relaxed text-store-muted">{t(segment.desc)}</p>
                        <ul className="mt-4 list-none space-y-2 p-0">
                            {[segment.b1, segment.b2, segment.b3].map((key) => (
                                <li key={key} className="flex items-start gap-2 text-sm">
                                    <Check size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-store-green" />
                                    {t(key)}
                                </li>
                            ))}
                        </ul>
                    </div>
                    <EditorialPhoto photo={photo} alt={t('landing.segments.imageAlt', { title: t(segment.title) })} className="aspect-[5/3] w-full rounded-xl object-cover" />
                </div>
            </div>
        </section>
    );
}
