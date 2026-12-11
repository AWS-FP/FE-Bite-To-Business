import { useTranslation } from 'react-i18next';
import EditorialPhoto from './EditorialPhoto';
import { IntroSection } from './IntroSections';
import useIntroCopy from './useIntroCopy';

const benefits = ['time', 'cost', 'delivery', 'finance'] as const;

export default function LandingImpact() {
    const { t } = useTranslation('storefront');
    const copy = useIntroCopy();

    return (
        <IntroSection label={copy('Giá trị mỗi ngày', 'Everyday benefits')} title={t('introPages.impact.title')} dark>
            <div className="intro-feature-grid intro-feature-grid--four">
                {benefits.map((benefit) => (
                    <article key={benefit} className="intro-feature intro-feature--media">
                        <EditorialPhoto photo={`impact-${benefit}`} className="intro-photo intro-impact-photo" />
                        <div className="intro-feature__body">
                            <h3>{t(`introPages.impact.${benefit}Heading`)}</h3>
                            <p>{t(`introPages.impact.${benefit}`)}</p>
                        </div>
                    </article>
                ))}
            </div>
        </IntroSection>
    );
}
