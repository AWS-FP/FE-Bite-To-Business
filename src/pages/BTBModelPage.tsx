import { ROUTES } from '@/router/routes';
import BTBInfoLayout from '@/components/landing/BTBInfoLayout';
import IntroHero from '@/components/landing/IntroHero';
import { IntroLink } from '@/components/landing/IntroSections';
import BTBModelOverview from '@/components/landing/BTBModelOverview';
import useIntroCopy from '@/components/landing/useIntroCopy';
import BTBAssistantSection from '@/components/landing/BTBAssistantSection';

export default function BTBModelPage() {
    const copy = useIntroCopy();

    return (
        <BTBInfoLayout>
            <IntroHero
                eyebrow={copy('Mô hình kinh doanh B2B', 'B2B purchasing model')}
                title={copy('Một đơn mua, nhiều điểm nhận hàng', 'One order, multiple delivery addresses')}
                description={copy('Chia mặt hàng theo từng nơi nhận, xem giá và phí giao trước khi đặt, rồi theo dõi tiến độ của từng gói.', 'Split items by delivery address, review prices and shipping before placing your order, and track each package.')}
                photo="model-hero"
                detailPhotos={['model-hero-market', 'model-detail']}
                actions={
                    <>
                        <IntroLink to={ROUTES.QUOTES}>{copy('Mở giỏ hàng', 'Open cart')}</IntroLink>
                        <a href="#btb-purchase-flow" className="intro-link intro-link--secondary">{copy('Xem các bước', 'View the steps')}</a>
                    </>
                }
            />
            <BTBModelOverview />
            <BTBAssistantSection context="model" />
        </BTBInfoLayout>
    );
}
