import { useState } from 'react';
import { ROUTES } from '@/router/routes';
import EditorialPhoto, { type EditorialPhotoKey } from './EditorialPhoto';
import { IntroLink, IntroSection } from './IntroSections';
import useIntroCopy from './useIntroCopy';

export default function LandingSegments() {
    const copy = useIntroCopy();
    const [active, setActive] = useState(0);
    const segments: { name: string; photo: EditorialPhotoKey; text: string; to: string }[] = [
        { name: copy('Doanh nghiệp / HTX', 'Businesses / cooperatives'), photo: 'landing-business', text: copy('Mua định kỳ cho nhiều chi nhánh? Gom hàng vào một đơn rồi chia gói theo từng nơi nhận.', 'Buying for several locations? Use one order and split it by delivery address.'), to: ROUTES.BTB_MODEL },
        { name: copy('Cửa hàng', 'Shops'), photo: 'vegetables', text: copy('Khi bổ sung hàng lên kệ, tìm theo thương hiệu hoặc mã hàng để chọn đúng quy cách bán.', 'When restocking shelves, search by brand or SKU to find the right pack size.'), to: ROUTES.BRANDS },
        { name: copy('Nhà hàng / Bếp ăn', 'Restaurants / kitchens'), photo: 'kitchen', text: copy('Chuẩn bị nguyên liệu theo số suất. Xem thành phần và khẩu phần trước khi chọn combo.', 'Plan ingredients by servings. Check the contents and serving count before choosing a bundle.'), to: `${ROUTES.HOME}#fb-combo-packages` },
        { name: copy('Nhà phân phối', 'Distributors'), photo: 'landing-distribution', text: copy('Tra mã hàng, mức đặt tối thiểu và các bậc giá theo số lượng để lên kế hoạch nhập hàng.', 'Check SKUs, minimum quantities and volume tiers to plan your replenishment.'), to: ROUTES.CATALOG },
        { name: copy('Cá nhân / Gia đình', 'Households'), photo: 'produce', text: copy('Tìm thực phẩm theo nhóm và xem quy cách để chọn lượng phù hợp cho bữa ăn.', 'Browse by food category and check pack sizes to buy what your household needs.'), to: `${ROUTES.HOME}#catalog-categories` },
    ];
    const current = segments[active];

    return (
        <IntroSection label={copy('Dành cho mọi gian bếp', 'For every kitchen')} title={copy('Chọn cách mua phù hợp với bạn', 'Find the right way to shop')}>
            <div role="group" aria-label={copy('Nhóm khách hàng', 'Customer groups')} className="intro-tabs">
                {segments.map((segment, index) => (
                    <button key={segment.photo} type="button" aria-pressed={index === active} onClick={() => setActive(index)}>{segment.name}</button>
                ))}
            </div>
            <div className="intro-split intro-split--segments">
                <div className="intro-split__image"><EditorialPhoto photo={current.photo} alt="" className="intro-photo" /></div>
                <div className="intro-segment-panels" aria-live="polite">
                    {segments.map((segment, index) => (
                        <div key={segment.photo} className="intro-split__copy" inert={index !== active}>
                            <h3>{segment.name}</h3>
                            <p>{segment.text}</p>
                            <IntroLink to={segment.to}>{copy('Khám phá thêm', 'Explore more')}</IntroLink>
                        </div>
                    ))}
                </div>
            </div>
        </IntroSection>
    );
}
