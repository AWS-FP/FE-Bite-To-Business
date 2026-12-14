import { create } from 'zustand';
import { useCartStore } from '@/store/customer/cartStore';

/**
 * Trí nhớ ngắn trong phiên cho popup gợi ý khi khách đang lướt (CompanionNudge): sản phẩm vừa xem, món vừa thêm
 * vào giỏ, gợi ý đã hiện. Chỉ nằm trong sessionStorage của trình duyệt, không gửi đi đâu; đóng tab là mất.
 */

export type Names = { vi: string; en: string };
export type ViewedProduct = { id: string; name: Names; categoryId: string | null; at: number };
export type AddedProduct = { id: string; name: Names; at: number };

type SignalsState = {
    views: ViewedProduct[];
    adds: AddedProduct[];
    /** Khóa gợi ý (loại + sản phẩm) → lúc đã hiện; mỗi khóa chỉ hiện một lần trong phiên. */
    shown: Record<string, number>;
    /** Loại gợi ý khách đã bấm đóng: không hiện lại loại đó trong phiên. */
    snoozed: string[];
    lastShownAt: number;
    off: boolean;
    recordView: (product: Omit<ViewedProduct, 'at'>) => void;
    markShown: (key: string) => void;
    snooze: (kind: string) => void;
    turnOff: () => void;
};

let owner = useCartStore.persist.getOptions().name;
const storageKey = () => 'btb.companion.' + owner;
const MAX_VIEWS = 20;

type Saved = Pick<SignalsState, 'views' | 'adds' | 'shown' | 'snoozed' | 'lastShownAt' | 'off'>;

function load(): Saved {
    try {
        const saved = JSON.parse(sessionStorage.getItem(storageKey()) ?? 'null') as Saved | null;
        if (saved) return saved;
    } catch {
        /* storage bị chặn: bắt đầu trống */
    }
    return { views: [], adds: [], shown: {}, snoozed: [], lastShownAt: 0, off: false };
}

export const useCompanionSignals = create<SignalsState>((set) => ({
    ...load(),
    recordView: (product) =>
        set((state) => ({
            views: [
                { ...product, at: Date.now() },
                ...state.views.filter((view) => view.id !== product.id),
            ].slice(0, MAX_VIEWS),
        })),
    markShown: (key) =>
        set((state) => ({ shown: { ...state.shown, [key]: Date.now() }, lastShownAt: Date.now() })),
    snooze: (kind) =>
        set((state) => ({
            snoozed: state.snoozed.includes(kind) ? state.snoozed : [...state.snoozed, kind],
        })),
    turnOff: () => set({ off: true }),
}));

useCompanionSignals.subscribe((state) => {
    try {
        const { views, adds, shown, snoozed, lastShownAt, off } = state;
        sessionStorage.setItem(
            storageKey(),
            JSON.stringify({ views, adds, shown, snoozed, lastShownAt, off }),
        );
    } catch {
        /* storage đầy/bị chặn: chỉ mất trí nhớ khi tải lại trang */
    }
});

// Món mới vào giỏ: đúng một id mới trong một lần đổi (đổi chủ giỏ khi đăng nhập/gộp giỏ thì bỏ qua).
let known = new Set(useCartStore.getState().items.map((item) => item.id));
let ownerChangedAt = 0;
useCartStore.subscribe((state) => {
    const ids = new Set(state.items.map((item) => item.id));
    const fresh = state.items.filter((item) => !known.has(item.id));
    known = ids;
    const currentOwner = useCartStore.persist.getOptions().name;
    if (currentOwner !== owner) {
        owner = currentOwner;
        useCompanionSignals.setState(load());
        ownerChangedAt = Date.now();
        return;
    }
    // Gộp giỏ khách ngay sau khi đăng nhập cũng không phải khách vừa bấm thêm.
    if (fresh.length !== 1 || Date.now() - ownerChangedAt < 2000) return;
    const item = fresh[0];
    const name = {
        vi: item.nameVi || item.nameEn || item.name,
        en: item.nameEn || item.nameVi || item.name,
    };
    useCompanionSignals.setState((signals) => ({
        adds: [
            { id: item.id, name, at: Date.now() },
            ...signals.adds.filter((add) => add.id !== item.id),
        ].slice(0, MAX_VIEWS),
    }));
});
