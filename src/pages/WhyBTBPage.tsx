import { ROUTES } from '@/router/routes';
import BTBInfoLayout from '@/components/landing/BTBInfoLayout';
import IntroHero from '@/components/landing/IntroHero';
import { IntroLink } from '@/components/landing/IntroSections';
import BTBWhyChoose from '@/components/landing/BTBWhyChoose';
import useIntroCopy from '@/components/landing/useIntroCopy';
import BTBAssistantSection from '@/components/landing/BTBAssistantSection';

export default function WhyBTBPage() {
    const copy = useIntroCopy();

    return (
        <BTBInfoLayout>
            <IntroHero
                eyebrow={copy('Vì sao chọn BTB', 'Why BTB')}
                title={copy('Biết rõ mình mua gì trước khi đặt', 'Know what you’re buying before you order')}
                description={copy('Xem quy cách, mức đặt tối thiểu và giá theo số lượng. Khi cần mua lại, bạn có thể xem đơn cũ để chuẩn bị lần đặt tiếp theo.', 'See pack sizes, minimum order quantities and volume prices. When you need to buy again, use a past order to prepare your next one.')}
                photo="why-hero"
                detailPhotos={['why-hero-market', 'chef']}
                actions={
                    <>
                        <IntroLink to={ROUTES.CATALOG}>{copy('Xem sản phẩm', 'Browse products')}</IntroLink>
                        <IntroLink to={ROUTES.BTB_MODEL} secondary>{copy('Xem quy trình mua hàng', 'See the purchasing process')}</IntroLink>
                    </>
                }
            />
            <BTBWhyChoose />
            <BTBAssistantSection context="why" />
        </BTBInfoLayout>
    );
}
