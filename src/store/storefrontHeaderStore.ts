import { create } from 'zustand';

/**
 * Header storefront dùng chung cho mọi trang: trang nào cần header chỉ đặt một chỗ giữ (slot),
 * còn thanh header thật được render một lần ở RootLayout. Nhờ vậy chuyển trang (kể cả khi tìm kiếm)
 * không mount lại header và không mất chữ đang gõ trong thanh tìm kiếm.
 */
type StorefrontHeaderState = {
    /** Số slot đang mount; > 0 thì hiện header. */
    slots: number;
    /** Chiều cao thật của header (px) để slot giữ chỗ đúng bằng header. */
    height: number;
    addSlot: () => void;
    removeSlot: () => void;
    setHeight: (height: number) => void;
};

export const useStorefrontHeaderStore = create<StorefrontHeaderState>((set) => ({
    slots: 0,
    height: 0,
    addSlot: () => set((state) => ({ slots: state.slots + 1 })),
    removeSlot: () => set((state) => ({ slots: Math.max(0, state.slots - 1) })),
    setHeight: (height) => set((state) => (state.height === height ? state : { height })),
}));
