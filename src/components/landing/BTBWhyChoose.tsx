import { ROUTES } from '@/router/routes';
import EditorialPhoto from './EditorialPhoto';
import { IntroLink, IntroSection } from './IntroSections';
import useIntroCopy from './useIntroCopy';

export default function BTBWhyChoose() {
    const copy = useIntroCopy();
    const benefits = [
        { photo: 'why-business', title: copy('Tính chi phí theo lượng mua', 'Plan costs by quantity'), text: copy('Xem quy cách, đơn vị bán, số lượng tối thiểu và các bậc giá sỉ ngay trên trang sản phẩm. Sau đó chọn lượng mua phù hợp với kế hoạch.', 'Check pack sizes, selling units, minimum quantities and available price tiers on the product page.'), to: ROUTES.CATALOG, action: copy('Tra cứu sản phẩm', 'Find products') },
        { photo: 'why-personal', title: copy('Lưu món hay mua, đặt lại khi cần', 'Save favorites and reorder'), text: copy('Khi đăng nhập, bạn có thể lưu sản phẩm yêu thích và dùng đơn cũ để tạo lượt đặt mới. Giá và tồn kho sẽ được kiểm tra lại khi đặt.', 'Sign in to save favorites and start a new purchase from a past order. Prices and stock are checked again during checkout.'), to: ROUTES.ORDERS, action: copy('Xem đơn hàng của tôi', 'View my orders') },
    ] as const;

    return (
        <>
            <IntroSection label={copy('Lợi ích khi mua hàng', 'Purchasing benefits')} title={copy('Từ khoản chi hôm nay đến lần đặt tiếp theo', 'From today’s costs to your next order')}>
                <div className="intro-feature-grid intro-feature-grid--two">
                    {benefits.map((item) => (
                        <article className="intro-feature intro-feature--media" key={item.photo}>
                            <EditorialPhoto photo={item.photo} className="intro-photo" />
                            <div className="intro-feature__body">
                                <h3>{item.title}</h3>
                                <p>{item.text}</p>
                                <IntroLink to={item.to} secondary>{item.action}</IntroLink>
                            </div>
                        </article>
                    ))}
                </div>
            </IntroSection>
            <IntroSection label={copy('Công cụ mua hàng', 'Shopping tools')} title={copy('Tìm nhanh món cần mua', 'Find the ingredients you need')} dark>
                <div className="intro-feature-grid">
                    <article className="intro-feature">
                        <h3>{copy('Tìm theo tên hoặc mã hàng', 'Search by name or SKU')}</h3>
                        <p>{copy('Tìm theo từ khóa, rồi lọc theo danh mục hoặc thương hiệu.', 'Search by keyword, then filter by category or brand.')}</p>
                        <IntroLink to={ROUTES.CATALOG} secondary>{copy('Mở danh mục', 'Open the catalog')}</IntroLink>
                    </article>
                    <article className="intro-feature">
                        <h3>{copy('Lưu sản phẩm yêu thích', 'Save your favorites')}</h3>
                        <p>{copy('Giữ các mặt hàng cần xem lại trong một danh sách riêng.', 'Keep items you want to revisit in one list.')}</p>
                        <IntroLink to={ROUTES.FAVORITES} secondary>{copy('Xem yêu thích', 'View favorites')}</IntroLink>
                    </article>
                    <article className="intro-feature">
                        <h3>{copy('Gửi yêu cầu mặt hàng', 'Request a product')}</h3>
                        <p>{copy('Nếu chưa thấy mặt hàng cần mua, dùng mục Yêu cầu sản phẩm trên thanh điều hướng trang chủ.', 'If an item is missing, use Request a product in the home page navigation.')}</p>
                        <IntroLink to={ROUTES.HOME} secondary>{copy('Về trang chủ', 'Go to home page')}</IntroLink>
                    </article>
                </div>
            </IntroSection>
        </>
    );
}
