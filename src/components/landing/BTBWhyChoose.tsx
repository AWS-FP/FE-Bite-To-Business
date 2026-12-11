import { useTranslation } from 'react-i18next';
import EditorialPhoto from './EditorialPhoto';

const benefits = ['catalog', 'pricing', 'stock', 'delivery', 'history', 'direct'] as const;
const audiences = [
    { id: 'business', photo: 'kitchen' },
    { id: 'personal', photo: 'vegetables' },
] as const;

export default function BTBWhyChoose() {
    const { t } = useTranslation('storefront');
    const prefix = 'introPages.aboutV2.why';

    return (
        <>
            <section className="bg-store-cream px-4 py-12 text-store-ink sm:px-6 sm:py-16">
                <div className="mx-auto max-w-[1272px]">
                    <h2 className="font-subheading text-3xl font-extrabold">{t(`${prefix}.benefitsTitle`)}</h2>
                    <p className="mt-3 max-w-2xl text-store-muted">{t(`${prefix}.benefitsIntro`)}</p>
                    <dl className="mt-7 grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
                        {benefits.map((id) => (
                            <div key={id} className="border-t border-store-line py-5">
                                <dt className="font-subheading text-xl font-bold text-store-green">{t(`${prefix}.benefits.${id}.title`)}</dt>
                                <dd className="mt-2 text-sm leading-relaxed text-store-muted">{t(`${prefix}.benefits.${id}.text`)}</dd>
                            </div>
                        ))}
                    </dl>
                </div>
            </section>
            <section className="mx-auto max-w-[1320px] px-4 py-12 sm:px-6 sm:py-16">
                <h2 className="font-subheading text-3xl font-extrabold">{t(`${prefix}.audiencesTitle`)}</h2>
                <p className="mt-3 max-w-2xl text-store-cream/85">{t(`${prefix}.audiencesIntro`)}</p>
                <div className="mt-8 grid gap-4 md:grid-cols-2">
                    {audiences.map(({ id, photo }) => (
                        <article key={id} className="overflow-hidden rounded-xl bg-store-cream text-store-ink">
                            <EditorialPhoto photo={photo} alt={t(`${prefix}.audiences.${id}.imageAlt`)} className="aspect-[5/2] w-full object-cover" />
                            <div className="p-5 sm:p-6">
                                <h3 className="font-subheading text-xl font-bold text-store-green">{t(`${prefix}.audiences.${id}.title`)}</h3>
                                <p className="mt-3 text-sm leading-relaxed text-store-muted">{t(`${prefix}.audiences.${id}.text`)}</p>
                            </div>
                        </article>
                    ))}
                </div>
            </section>
        </>
    );
}
