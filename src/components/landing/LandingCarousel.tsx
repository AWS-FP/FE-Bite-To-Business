import { useState } from 'react';
import EditorialPhoto, { type EditorialPhotoKey } from './EditorialPhoto';
import useIntroCopy from './useIntroCopy';

export default function LandingCarousel() {
    const copy = useIntroCopy();
    const [active, setActive] = useState(0);
    const slides: { photo: EditorialPhotoKey; label: string; text: string }[] = [
        { photo: 'warehouse', label: copy('Kho hàng', 'Warehouse'), text: copy('Hàng hóa được tổ chức theo từng mặt hàng để chuẩn bị đơn theo đúng quy cách và số lượng.', 'Items are organized so orders can be prepared in the right pack sizes and quantities.') },
        { photo: 'seafood', label: copy('Kho lạnh', 'Cold storage'), text: copy('Kiểm tra hướng dẫn bảo quản trên trang sản phẩm để chọn thực phẩm tươi, hàng mát hoặc hàng đông lạnh.', 'Check storage information when choosing fresh, chilled or frozen products.') },
        { photo: 'market', label: copy('Nguyên liệu', 'Ingredients'), text: copy('Khám phá thực phẩm tươi, hàng khô, gia vị và nguyên liệu pha chế trong danh mục BTB.', 'Explore fresh food, pantry staples, seasonings and beverage ingredients in the BTB catalog.') },
        { photo: 'landing-delivery', label: copy('Giao hàng', 'Delivery'), text: copy('Chọn nơi nhận khi đặt hàng. Nếu đơn có nhiều gói, bạn có thể theo dõi từng gói trong chi tiết đơn.', 'Choose your delivery addresses at checkout, then follow each package from the order details.') },
    ];
    const current = slides[active];

    return (
        <div className="intro-gallery">
            <div role="group" aria-label={copy('Chọn nội dung nguồn cung', 'Choose a supply topic')} className="intro-tabs">
                {slides.map((slide, index) => (
                    <button key={slide.photo} type="button" aria-pressed={index === active} onClick={() => setActive(index)}>{slide.label}</button>
                ))}
            </div>
            <div className="intro-gallery__stage" key={current.photo}>
                <EditorialPhoto photo={current.photo} alt={current.label} className={`intro-photo intro-gallery__image intro-gallery__image--${current.photo}`} />
                <div className="intro-gallery__caption" aria-live="polite">
                    <h3>{current.label}</h3>
                    <p>{current.text}</p>
                </div>
            </div>
        </div>
    );
}
