import { useTranslation } from 'react-i18next';

const steps = ['select', 'quote', 'review', 'confirm', 'prepare', 'pay', 'deliver'] as const;
const services = ['ecommerce', 'logistics', 'delivery'] as const;

export default function BTBModelOverview() {
    const { t } = useTranslation('storefront');
    const prefix = 'introPages.aboutV2.model';

    return (
        <>
            <section id="btb-purchase-flow" className="scroll-mt-32 bg-store-cream py-12 text-store-ink sm:py-16">
                <div className="mx-auto grid max-w-[1320px] gap-8 px-4 sm:px-6 lg:grid-cols-[2fr_3fr] lg:gap-14">
                    <div>
                        <p className="text-xs font-extrabold uppercase tracking-wider text-store-green">{t(`${prefix}.flowEyebrow`)}</p>
                        <h2 className="mt-3 font-subheading text-3xl font-extrabold">{t(`${prefix}.flowTitle`)}</h2>
                        <p className="mt-3 text-sm leading-relaxed text-store-muted">{t(`${prefix}.flowIntro`)}</p>
                        <div className="mt-7 border-l-4 border-store-yellow pl-4">
                            <h3 className="font-subheading text-lg font-bold text-store-green">{t(`${prefix}.stockTitle`)}</h3>
                            <p className="mt-2 text-sm leading-relaxed text-store-muted">{t(`${prefix}.stockText`)}</p>
                        </div>
                    </div>
                    <ol className="m-0 list-none divide-y divide-store-line border-y border-store-line p-0">
                        {steps.map((step, index) => (
                            <li key={step} className="grid grid-cols-[2.5rem_1fr] gap-3 py-4">
                                <span className="font-price text-xl font-bold tabular-nums text-store-green">{String(index + 1).padStart(2, '0')}</span>
                                <div>
                                    <p className="text-xs font-bold text-store-muted">{t(`${prefix}.steps.${step}.actor`)}</p>
                                    <h3 className="mt-1 font-subheading text-lg font-bold">{t(`${prefix}.steps.${step}.title`)}</h3>
                                    <p className="mt-1 text-sm leading-relaxed text-store-muted">{t(`${prefix}.steps.${step}.text`)}</p>
                                </div>
                            </li>
                        ))}
                    </ol>
                </div>
            </section>
            <section className="mx-auto max-w-[1320px] px-4 py-12 sm:px-6 sm:py-16">
                <h2 className="font-subheading text-3xl font-extrabold">{t(`${prefix}.rolesTitle`)}</h2>
                <p className="mt-3 max-w-2xl text-store-cream/85">{t(`${prefix}.rolesIntro`)}</p>
                <div className="mt-7 grid gap-x-8 md:grid-cols-3">
                    {services.map((id) => (
                        <article key={id} className="border-t border-white/20 py-5">
                            <h3 className="font-subheading text-xl font-bold text-store-yellow">{t(`${prefix}.roles.${id}.title`)}</h3>
                            <p className="mt-2 text-sm leading-relaxed text-store-cream/85">{t(`${prefix}.roles.${id}.text`)}</p>
                        </article>
                    ))}
                </div>
            </section>
        </>
    );
}
