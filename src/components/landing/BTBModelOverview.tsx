import { useId } from 'react';
import { ROUTES } from '@/router/routes';
import EditorialPhoto from './EditorialPhoto';
import { IntroLink, IntroSection } from './IntroSections';
import useIntroCopy from './useIntroCopy';

export default function BTBModelOverview() {
    const copy = useIntroCopy();
    const pathId = useId();
    const steps = [
        [copy('Chọn mặt hàng', 'Choose products'), copy('Thêm sản phẩm cần mua vào giỏ và chọn số lượng theo quy cách bán.', 'Add the products you need and select quantities in their selling units.')],
        [copy('Kiểm tra giá và thông tin', 'Check prices and details'), copy('Tạo báo giá từ giỏ hàng, kiểm tra đơn giá theo số lượng và bổ sung thông tin liên hệ.', 'Create a quote from the cart, check volume prices and add your contact details.')],
        [copy('Chia gói giao hàng', 'Group items for delivery'), copy('Phân bổ đủ số lượng của từng mặt hàng vào các gói. Chọn địa chỉ và ngày nhận dự kiến cho mỗi gói.', 'Allocate every item to a package and select its address and requested delivery date.')],
        [copy('Xem lại tổng tiền', 'Review the total'), copy('Kiểm tra tiền hàng, VAT, phí giao và mã ưu đãi nếu có trước khi xác nhận.', 'Check merchandise, VAT, shipping and any applicable coupons before confirming.')],
        [copy('Đặt đơn và giữ hàng', 'Place the order and reserve stock'), copy('Hệ thống kiểm tra lại giá và tồn kho. Khi đủ hàng, đơn được tạo và lượng hàng được giữ trong thời hạn thanh toán.', 'The system rechecks prices and stock. When stock is available, the order is placed and items are reserved for the payment window.')],
        [copy('Thanh toán theo thông tin đơn', 'Pay using the order details'), copy('Mở chi tiết đơn để chuyển khoản theo mã QR và xem trạng thái xác nhận thanh toán.', 'Open the order details to pay via the bank transfer QR code and check payment confirmation.')],
        [copy('Theo dõi từng gói đến khi nhận', 'Track each package until delivery'), copy('Vào Đơn hàng để xem tiến độ chuẩn bị và giao nhận ở từng địa chỉ.', 'Open Orders to see preparation and delivery progress for each address.')],
    ];
    const questions = [
        {
            question: copy('Có thể xem phí giao trước khi đặt không?', 'Can I see the delivery fee before ordering?'),
            answer: copy('Bạn có thể ước tính ở trang Mạng lưới phân phối sau khi đăng nhập. Khi tạo đơn, kiểm tra phí giao trong báo giá sau khi đã chọn địa chỉ và phân bổ mặt hàng vào từng gói.', 'Sign in to get an estimate on the Distribution Network page. When ordering, check the delivery fee in your quote after choosing addresses and assigning items to each package.'),
        },
        {
            question: copy('Hàng được giữ trong bao lâu sau khi đặt?', 'How long is stock reserved after I place an order?'),
            answer: copy('Hệ thống giữ hàng trong 6 giờ để bạn thanh toán. Sau khi tạo đơn, mở chi tiết đơn để xem mã QR chuyển khoản và trạng thái thanh toán.', 'Stock is held for six hours while you pay. Once the order is placed, open its details to find the bank transfer QR code and payment status.'),
        },
        {
            question: copy('Mua lại cho tuần sau thì bắt đầu ở đâu?', 'Where do I start if I want to reorder for next week?'),
            answer: copy('Trong lịch sử đơn hàng, chọn mua lại từ đơn đã hoàn tất. Kiểm tra lại mặt hàng, số lượng và giá hiện tại trước khi xác nhận đơn mới.', 'Open your order history and reorder from a completed order. Review the items, quantities and current prices before confirming the new order.'),
        },
    ];

    return (
        <>
            <IntroSection id="btb-purchase-flow" label={copy('Hành trình mua hàng', 'Purchasing journey')} title={copy('Từ giỏ hàng đến lúc nhận hàng', 'From your cart to delivery')}
                description={copy('Đi theo từng chặng để biết bạn cần làm gì và theo dõi đơn ở đâu.', 'Follow each stop to see what to do and where to track your order.')}>
                <div className="intro-route">
                    <svg className="intro-route__map" viewBox="0 0 1200 116" preserveAspectRatio="none" aria-hidden="true">
                        <path id={pathId} d="M0 84 H86 C139 84 178 30 257 30 S352 84 429 84 S524 30 600 30 S695 84 771 84 S866 30 943 30 S1048 84 1114 84 H1200" />
                        <circle className="intro-route__runner" r="5"><animateMotion dur="9s" repeatCount="indefinite"><mpath href={`#${pathId}`} /></animateMotion></circle>
                    </svg>
                    <ol className="intro-route__steps">
                        {steps.map(([title, text], index) => (
                            <li className="intro-route__step" key={title}>
                                <span className="intro-route__stop">{String(index + 1).padStart(2, '0')}</span>
                                <div><h3>{title}</h3><p>{text}</p></div>
                            </li>
                        ))}
                    </ol>
                </div>
            </IntroSection>
            <IntroSection label={copy('Chuẩn bị và giao hàng', 'Picking and delivery')} title={copy('Theo dõi theo từng nơi nhận', 'Track each delivery address')} dark>
                <div className="intro-split intro-split--wide">
                    <div className="intro-split__image"><EditorialPhoto photo="model-warehouse" className="intro-photo" /></div>
                    <div className="intro-split__copy">
                        <p>{copy('Với đơn chia nhiều gói, tiến độ giao nằm ở từng gói. Bạn có thể xem địa chỉ, mặt hàng và trạng thái của từng nơi nhận trong chi tiết đơn.', 'For orders split into packages, each package has its own delivery status. Open the order to see its address, items and progress.')}</p>
                        <div className="intro-actions">
                            <IntroLink to={ROUTES.ORDERS}>{copy('Theo dõi đơn hàng', 'Track orders')}</IntroLink>
                            <IntroLink to={ROUTES.DISTRIBUTION_NETWORK} secondary>{copy('Ước tính phí giao', 'Estimate delivery costs')}</IntroLink>
                        </div>
                    </div>
                </div>
            </IntroSection>
            <IntroSection label={copy('Câu hỏi thường gặp', 'Frequently asked questions')} title={copy('Phí giao, thời hạn thanh toán và mua lại', 'Delivery fees, payment deadlines and reordering')}>
                <div className="intro-faq">
                    {questions.map(({ question, answer }) => (
                        <details key={question}>
                            <summary>{question}</summary>
                            <p>{answer}</p>
                        </details>
                    ))}
                </div>
            </IntroSection>
        </>
    );
}
