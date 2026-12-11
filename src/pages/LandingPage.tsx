import { ROUTES } from '@/router/routes';
import BTBInfoLayout from '@/components/landing/BTBInfoLayout';
import IntroHero from '@/components/landing/IntroHero';
import { IntroLink, IntroSection } from '@/components/landing/IntroSections';
import LandingPartners from '@/components/landing/LandingPartners';
import LandingCarousel from '@/components/landing/LandingCarousel';
import LandingImpact from '@/components/landing/LandingImpact';
import LandingSegments from '@/components/landing/LandingSegments';
import useIntroCopy from '@/components/landing/useIntroCopy';
import BTBAssistantSection from '@/components/landing/BTBAssistantSection';

export default function LandingPage() {
    const copy = useIntroCopy();
    const collections = [
        { name: copy('Danh mục thực phẩm', 'Food catalog'), text: copy('Tìm theo ngành hàng và xem quy cách từng sản phẩm.', 'Browse by category and see available pack sizes.'), to: `${ROUTES.HOME}#catalog-categories` },
        { name: copy('Combo nguyên liệu', 'Ingredient bundles'), text: copy('Xem thành phần, khẩu phần và giá từng combo.', 'See the ingredients, servings and prices in each bundle.'), to: `${ROUTES.HOME}#fb-combo-packages` },
        { name: copy('Ưu đãi đang diễn ra', 'Current offers'), text: copy('Xem chương trình và mức giá đang áp dụng.', 'See current promotions and offer prices.'), to: `${ROUTES.HOME}#early-market-deals` },
    ];
    const planningTools = [
        {
            name: copy('Tìm theo thương hiệu', 'Shop by brand'),
            text: copy('Đã quen dùng một loại bột, sốt hay nguyên liệu pha chế? Mở trang thương hiệu để xem các mặt hàng cùng hãng đang có trên BTB.', 'Already have a preferred flour, sauce or beverage ingredient? Open the brand page to find other items from the same maker.'),
            to: ROUTES.BRANDS,
            action: copy('Xem danh sách thương hiệu', 'Browse brands'),
        },
        {
            name: copy('Tìm nguyên liệu theo món', 'Find ingredients for a dish'),
            text: copy('Khi đã có thực đơn nhưng chưa biết nên mua gì, đăng nhập và hỏi trợ lý BTB để tìm nguyên liệu trong danh mục, rồi mở sản phẩm để kiểm tra quy cách.', 'If your menu is set and you still need a shopping list, sign in and ask the BTB assistant to find catalog ingredients. Open any result to check the pack size.'),
            to: ROUTES.AI_PAGE,
            action: copy('Mở trợ lý BTB', 'Open the BTB assistant'),
        },
    ];

    return (
        <BTBInfoLayout>
            <IntroHero
                eyebrow={copy('Giới thiệu Bite to Business', 'About Bite to Business')}
                title={copy('Nguồn thực phẩm cho nhịp bếp của bạn', 'Food supplies for the way you cook')}
                description={copy('Từ nguyên liệu tươi đến hàng khô và combo, BTB giúp bạn tìm đúng quy cách, chọn số lượng và lên kế hoạch mua hàng cùng một chỗ.', 'From fresh ingredients to pantry staples and bundles, BTB brings pack sizes, quantities and purchasing together.')}
                photo="landing-hero"
                actions={
                    <>
                        <IntroLink to={`${ROUTES.HOME}#catalog-categories`}>{copy('Khám phá danh mục', 'Explore the catalog')}</IntroLink>
                        <IntroLink to={ROUTES.BTB_MODEL} secondary>{copy('Xem cách đặt hàng', 'See how ordering works')}</IntroLink>
                    </>
                }
            />

            <IntroSection label={copy('Nguồn cung', 'Supply')} title={copy('Từ kho hàng đến nơi bạn cần', 'From the warehouse to your door')}
                description={copy('Khám phá cách BTB tổ chức danh mục, chuẩn bị và giao thực phẩm.', 'See how BTB organizes, prepares and delivers food supplies.')} dark>
                <LandingCarousel />
            </IntroSection>
            <LandingPartners />
            <IntroSection id="explore-catalog" label={copy('Bắt đầu mua sắm', 'Start shopping')} title={copy('Chọn nơi để bắt đầu', 'Choose where to start')}>
                <div className="intro-feature-grid">
                    {collections.map(({ name, text, to }) => (
                        <article className="intro-feature" key={to}>
                            <h3>{name}</h3>
                            <p>{text}</p>
                            <IntroLink to={to} secondary>{copy('Khám phá', 'Explore')}</IntroLink>
                        </article>
                    ))}
                </div>
            </IntroSection>
            <LandingImpact />
            <LandingSegments />
            <BTBAssistantSection context="about" />
            <IntroSection label={copy('Lên danh sách mua', 'Plan your shopping')} title={copy('Bắt đầu từ thương hiệu quen hoặc món bạn định nấu', 'Start with a favorite brand or a dish you want to cook')} dark>
                <div className="intro-feature-grid intro-feature-grid--two">
                    {planningTools.map(({ name, text, to, action }) => (
                        <article className="intro-feature" key={to}>
                            <h3>{name}</h3>
                            <p>{text}</p>
                            <IntroLink to={to} secondary>{action}</IntroLink>
                        </article>
                    ))}
                </div>
            </IntroSection>
        </BTBInfoLayout>
    );
}
