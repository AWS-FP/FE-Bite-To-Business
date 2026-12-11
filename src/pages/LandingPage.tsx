import { ROUTES } from '@/router/routes';
import BTBInfoLayout from '@/components/landing/BTBInfoLayout';
import IntroHero from '@/components/landing/IntroHero';
import { IntroLink, IntroSection } from '@/components/landing/IntroSections';
import LandingPartners from '@/components/landing/LandingPartners';
import LandingCarousel from '@/components/landing/LandingCarousel';
import LandingImpact from '@/components/landing/LandingImpact';
import LandingSegments from '@/components/landing/LandingSegments';
import useIntroCopy from '@/components/landing/useIntroCopy';

export default function LandingPage() {
    const copy = useIntroCopy();
    const collections = [
        { name: copy('Danh mục thực phẩm', 'Food catalog'), text: copy('Tìm theo ngành hàng và xem quy cách từng sản phẩm.', 'Browse by category and see available pack sizes.'), to: `${ROUTES.HOME}#catalog-categories` },
        { name: copy('Combo nguyên liệu', 'Ingredient bundles'), text: copy('Xem thành phần, khẩu phần và giá từng combo.', 'See the ingredients, servings and prices in each bundle.'), to: `${ROUTES.HOME}#fb-combo-packages` },
        { name: copy('Ưu đãi đang diễn ra', 'Current offers'), text: copy('Xem chương trình và mức giá đang áp dụng.', 'See current promotions and offer prices.'), to: `${ROUTES.HOME}#early-market-deals` },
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
        </BTBInfoLayout>
    );
}
