export type TierInput = { min: string; max: string; price: string; unlimited: boolean };
type SavedPricing = {
    minOrder: number;
    tiers: { min: number; max: number | null; price: number }[];
};

// Giữ nguyên bậc giá của bản nháp cũ khi chỉ sửa tên, ảnh hoặc mô tả.
export function formTiers(
    product: SavedPricing | undefined,
    edits: TierInput[] | null,
    moq: string,
): TierInput[] {
    const rows =
        edits ??
        product?.tiers.map((t) => ({
            min: String(t.min),
            max: t.max == null ? '' : String(t.max),
            price: String(t.price),
            unlimited: t.max == null,
        })) ??
        [];
    if (product && edits === null && product.minOrder === Number(moq)) return rows;
    return rows.map((row, index) => (index === 0 ? { ...row, min: moq } : row));
}

const quantityPattern = /^\d{1,9}(?:\.\d{1,3})?$/;

export function validTiers(rows: TierInput[], moq: number, listPrice: number) {
    const sorted = [...rows].sort((a, b) => Number(a.min) - Number(b.min));
    let previousMax = 0;
    for (const row of sorted) {
        const min = Number(row.min);
        const price = Number(row.price);
        if (!quantityPattern.test(row.min) || min < moq || min <= previousMax) return false;
        if (!row.price.trim() || !Number.isInteger(price) || price < 0 || price > listPrice)
            return false;
        if (row.unlimited) {
            previousMax = Infinity;
        } else {
            if (!quantityPattern.test(row.max) || Number(row.max) < min) return false;
            previousMax = Number(row.max);
        }
    }
    return true;
}
