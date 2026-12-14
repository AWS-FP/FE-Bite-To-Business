import { useTranslation } from 'react-i18next';

export default function DistributionHero() {
    const { t } = useTranslation('storefront');
    return (
        <header>
            <h1 className="font-heading text-[clamp(2.25rem,5vw,4rem)] leading-[1.13] text-store-cream">
                {t('distribution.title')} <span className="text-store-yellow">BTB</span>
            </h1>
        </header>
    );
}
