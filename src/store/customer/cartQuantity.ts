import type { CartItem } from '@/types/customer/cart';
export const round = (value: number) => Number(value.toFixed(3));

// Số lượng có tối đa 3 chữ số thập phân. Đổi sang số nguyên trước khi chia
// để không làm tròn 2.999 / 3 lên thành một bước đầy đủ.
function stepsFromMinimum(quantity: number, min: number, step: number) {
    return (Math.round(quantity * 1000) - Math.round(min * 1000)) / Math.round(step * 1000);
}

export function cartRules(
    item: Pick<CartItem, 'minOrderQuantity' | 'quantityStep' | 'maxQuantity'>,
) {
    const min = Math.max(0.001, Number(item.minOrderQuantity) || 1);
    const step = Math.max(0.001, Number(item.quantityStep) || 1);
    const max = item.maxQuantity == null ? null : Math.max(0, Number(item.maxQuantity));
    /** Largest allowed quantity within stock; null when stock is unknown, below MOQ when it cannot be ordered. */
    const cap =
        max == null
            ? null
            : max < min
              ? 0
              : round(min + Math.floor(stepsFromMinimum(max, min, step)) * step);
    return { min, step, max, cap };
}

/** Nearest allowed quantity at or above `quantity` (MOQ, MOQ + step, ...), capped by stock. */
export function snap(quantity: number, rules: ReturnType<typeof cartRules>) {
    const { min, step, cap } = rules;
    const up =
        quantity <= min
            ? min
            : round(min + Math.ceil(stepsFromMinimum(quantity, min, step)) * step);
    // Not enough stock even for the MOQ: keep the MOQ so the cart can warn instead of hiding the line.
    if (cap == null || cap < min) return up;
    return Math.min(up, cap);
}

/** Allowed quantity one step away in `direction`; below MOQ returns 0, above stock stays put. */
export function stepFrom(quantity: number, rules: ReturnType<typeof cartRules>, direction: number) {
    const { min, step, cap } = rules;
    const position = stepsFromMinimum(quantity, min, step);
    const index = direction > 0 ? Math.floor(position) + 1 : Math.ceil(position) - 1;
    if (index < 0) return 0;
    const next = round(min + index * step);
    if (direction > 0 && cap != null && next > cap) return quantity;
    return next;
}
/**
 * Guest + account quantities of the same SKU, rounded down onto the MOQ/step grid (never above what was
 * added) and capped by stock, using the guest line's newer rules.
 */
export function combined(saved: CartItem, guest: CartItem) {
    const rules = cartRules({ ...guest, maxQuantity: guest.maxQuantity ?? saved.maxQuantity });
    const total = round(saved.quantity + guest.quantity);
    const steps = Math.max(0, Math.floor(stepsFromMinimum(total, rules.min, rules.step)));
    const down = round(rules.min + steps * rules.step);
    // Not enough stock even for the MOQ: keep the MOQ so the cart can warn instead of hiding the line.
    return rules.cap == null || rules.cap < rules.min ? down : Math.min(down, rules.cap);
}
