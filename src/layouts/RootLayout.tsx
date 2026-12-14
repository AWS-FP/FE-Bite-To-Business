import { Outlet, ScrollRestoration } from 'react-router-dom';
import { useInteractionTracking } from '@/a2ui/telemetry/useInteractionTracking';
import { useA2uiActions } from '@/a2ui/runtime/useA2uiActions';
import PersistentStoreHeader from './PersistentStoreHeader';
import { useLayoutEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { matchPath, useLocation } from 'react-router-dom';
import { ROUTES } from '@/router/routes';

const titles: Record<string, [string, string]> = {
    [ROUTES.HOME]: ['Trang chủ', 'Home'],
    [ROUTES.LANDING]: ['Giới thiệu', 'Welcome'],
    [ROUTES.WHY_BTB]: ['Vì sao chọn BTB', 'Why BTB'],
    [ROUTES.BTB_MODEL]: ['Mô hình BTB', 'BTB model'],
    [ROUTES.DISTRIBUTION_NETWORK]: ['Mạng lưới phân phối', 'Distribution network'],
    [ROUTES.CATALOG]: ['Sản phẩm', 'Products'],
    [ROUTES.AI_PAGE]: ['Trợ lý AI', 'AI assistant'],
    [ROUTES.CUSTOMER_COLLECTION]: ['Bộ sưu tập', 'Collection'],
    [ROUTES.CUSTOMER_PROMOTION]: ['Khuyến mãi', 'Promotion'],
    [ROUTES.PRODUCT_DETAIL]: ['Chi tiết sản phẩm', 'Product details'],
    [ROUTES.BRANDS]: ['Thương hiệu', 'Brands'],
    [ROUTES.BRAND_DETAIL]: ['Chi tiết thương hiệu', 'Brand details'],
    [ROUTES.BRAND_DETAIL_LEGACY]: ['Chi tiết thương hiệu', 'Brand details'],
    [ROUTES.QUOTES]: ['Báo giá', 'Quotes'],
    [ROUTES.QUOTE_DETAIL]: ['Chi tiết báo giá', 'Quote details'],
    [ROUTES.ORDERS]: ['Đơn hàng', 'Orders'],
    [ROUTES.ORDER_DETAIL]: ['Chi tiết đơn hàng', 'Order details'],
    [ROUTES.FAVORITES]: ['Yêu thích', 'Favorites'],
    [ROUTES.MY_PRODUCT_REQUESTS]: ['Yêu cầu sản phẩm', 'Product requests'],
    [ROUTES.PROFILE]: ['Tài khoản', 'Profile'],
    [ROUTES.LOGISTICS_INVENTORY]: ['Tồn kho', 'Inventory'],
    [ROUTES.LOGISTICS_CREATE_PRODUCT]: ['Tạo sản phẩm', 'Create product'],
    [ROUTES.LOGISTICS_RECEIVE]: ['Nhập kho trực tiếp', 'Receive stock'],
    [ROUTES.LOGISTICS_PRODUCT_REQUESTS]: ['Yêu cầu sản phẩm', 'Product requests'],
    [ROUTES.DELIVERY_TRIPS]: ['Chuyến giao hàng', 'Delivery trips'],
    [ROUTES.DELIVERY_HISTORY]: ['Lịch sử giao hàng', 'Delivery history'],
    [ROUTES.DELIVERY_TRIP_DETAIL]: ['Chi tiết chuyến giao', 'Trip details'],
    [ROUTES.ADMIN_REGISTRATION_DETAIL]: ['Chi tiết khách hàng', 'Customer details'],
};

/** Mở trang mới thì cuộn lên đầu; bấm Back thì quay lại đúng vị trí cũ. */
export default function RootLayout() {
    // Tín hiệu hành vi cho cá nhân hóa giao diện (tắt được ở khung trợ lý).
    const { pathname } = useLocation();
    const { i18n } = useTranslation();
    useLayoutEffect(() => {
        const path = Object.keys(titles).find((pattern) => matchPath(pattern, pathname));
        if (path)
            document.title =
                titles[path][i18n.resolvedLanguage?.startsWith('en') ? 1 : 0] +
                ' | Bite to Business';
    }, [pathname, i18n.resolvedLanguage]);
    useInteractionTracking();
    // Action từ giao diện AI (chat và trang) đi qua router/giỏ hàng thật.
    useA2uiActions();
    return (
        <>
            <PersistentStoreHeader />
            <Outlet />
            <ScrollRestoration />
        </>
    );
}
