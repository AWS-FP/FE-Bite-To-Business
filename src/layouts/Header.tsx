import { useLayoutEffect } from 'react';
import { useStorefrontHeaderStore } from '@/store/storefrontHeaderStore';

/**
 * Chỗ giữ header trong trang. Thanh header thật (PersistentStoreHeader) nằm ở RootLayout và không bị
 * mount lại khi chuyển trang; component này chỉ báo "trang này cần header" và giữ khoảng trống bằng
 * chiều cao header (header là position: fixed).
 */
export default function Header() {
    const height = useStorefrontHeaderStore((state) => state.height);
    const addSlot = useStorefrontHeaderStore((state) => state.addSlot);
    const removeSlot = useStorefrontHeaderStore((state) => state.removeSlot);

    useLayoutEffect(() => {
        addSlot();
        return removeSlot;
    }, [addSlot, removeSlot]);

    // main-content thuộc trang mới nên phải gán lại mỗi lần trang mount hoặc header đổi chiều cao.
    useLayoutEffect(() => {
        if (!height) return;
        const main = document.getElementById('main-content');
        main?.style.setProperty('scroll-margin-top', `${height}px`);
        main?.style.setProperty('--store-header-height', `${height}px`);
    }, [height]);

    return <div className="shrink-0" style={{ height }} aria-hidden="true" />;
}
