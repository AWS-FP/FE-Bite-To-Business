import type { AddedProduct, Names, ViewedProduct } from './companionSignals';

/**
 * Chọn MỘT gợi ý nên hiện lúc này (hoặc null) từ hành vi trong phiên. Hàm thuần, không gọi mạng: nội dung popup là
 * câu cố định ghép tên sản phẩm; AI chỉ chạy khi khách bấm (trang so sánh hoặc câu hỏi gửi vào trợ lý).
 *
 * Thứ tự ưu tiên: vừa thêm vào giỏ → đang xem nhiều món cùng loại → đọc lâu một món.
 * Giới hạn: cách nhau ít nhất GAP_MS, tối đa MAX_PER_SESSION lần, mỗi khóa (loại + sản phẩm) một lần, loại đã bị
 * đóng thì thôi hẳn trong phiên.
 */

export type NudgeKind = 'added' | 'compare' | 'dwell';
export type Nudge =
    | { kind: 'added'; key: string; product: Names }
    | { kind: 'compare'; key: string; products: Names[] }
    | { kind: 'dwell'; key: string; product: Names };

export const GAP_MS = 90_000;
export const MAX_PER_SESSION = 4;
export const DWELL_MS = 25_000;
const ADDED_FRESH_MS = 45_000;
const COMPARE_WINDOW_MS = 20 * 60_000;

export type NudgeContext = {
    now: number;
    /** Sản phẩm đang mở ở trang chi tiết (null nếu không ở trang sản phẩm). */
    productId: string | null;
    /** Thời gian khách đã ở trang sản phẩm hiện tại khi tab đang hiển thị. */
    dwellMs: number;
    views: ViewedProduct[];
    adds: AddedProduct[];
    shown: Record<string, number>;
    snoozed: string[];
    lastShownAt: number;
    off: boolean;
};

export function pickNudge(context: NudgeContext): Nudge | null {
    const { now, productId, views, adds, shown, snoozed } = context;
    if (context.off) return null;
    if (now - context.lastShownAt < GAP_MS) return null;
    if (Object.keys(shown).length >= MAX_PER_SESSION) return null;
    const open = (kind: NudgeKind, key: string) => !snoozed.includes(kind) && !(key in shown);

    const added = adds[0];
    if (added && now - added.at < ADDED_FRESH_MS && open('added', `added:${added.id}`)) {
        return { kind: 'added', key: `added:${added.id}`, product: added.name };
    }

    const current = productId ? views.find((view) => view.id === productId) : undefined;
    if (current?.categoryId) {
        const others = views
            .filter(
                (view) =>
                    view.id !== current.id &&
                    view.categoryId === current.categoryId &&
                    now - view.at < COMPARE_WINDOW_MS,
            )
            .slice(0, 2);
        if (others.length) {
            const ids = [current, ...others].map((view) => view.id).sort();
            const key = `compare:${ids.join('+')}`;
            if (open('compare', key)) {
                return {
                    kind: 'compare',
                    key,
                    products: [current, ...others].map((view) => view.name),
                };
            }
        }
    }

    if (current && context.dwellMs >= DWELL_MS && !adds.some((add) => add.id === current.id)) {
        const key = `dwell:${current.id}`;
        if (open('dwell', key)) return { kind: 'dwell', key, product: current.name };
    }
    return null;
}
