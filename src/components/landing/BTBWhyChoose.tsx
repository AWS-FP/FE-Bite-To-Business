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
    const productDetails = [
        {
            title: copy('So giá theo khối lượng', 'Compare prices by weight'),
            text: copy('Hai gói có thể khác khối lượng dù nhìn tương tự. Khi trang sản phẩm có giá quy đổi theo kg, dùng mức đó để so sánh chi phí giữa các quy cách.', 'Two similar packs can contain different amounts. When the product page shows a price per kilogram, use it to compare pack sizes.'),
        },
        {
            title: copy('Kiểm tra tồn kho trước khi lên thực đơn', 'Check stock before planning a menu'),
            text: copy('Xem số lượng còn bán và đơn vị bán để ước tính nguyên liệu cho cả ca bếp hoặc đợt nhập hàng.', 'Use the available quantity and selling unit to plan supplies for a kitchen shift or a restock.'),
        },
        {
            title: copy('Xem hướng dẫn bảo quản', 'Check storage instructions'),
            text: copy('Đọc thông tin bảo quản và hạn sử dụng khi sản phẩm có công bố. Bạn có thể dựa vào đó để quyết định nên mua dùng ngay hay chia thành nhiều lần nhập.', 'Check storage and shelf-life information when it is available. Use it to decide whether to buy for immediate use or spread purchases across several orders.'),
        },
    ];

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
            <IntroSection label={copy('Chi tiết sản phẩm', 'Product details')} title={copy('Những gì nên xem trước khi thêm vào giỏ', 'What to check before adding to your cart')}>
                <dl className="intro-reading-list">
                    {productDetails.map(({ title, text }) => (
                        <div key={title}>
                            <dt>{title}</dt>
                            <dd>{text}</dd>
                        </div>
                    ))}
                </dl>
                <IntroLink to={ROUTES.CATALOG} secondary>{copy('Xem thông tin sản phẩm', 'View product details')}</IntroLink>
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
