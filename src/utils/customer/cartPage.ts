import axios from 'axios';
// Hằng số giao diện và hàm đọc lỗi dùng cho trang giỏ hàng (CartPage).

export const primary =
    'inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border-0 bg-store-green px-5 py-3 font-bold text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50';
export const secondary =
    'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-store-ink/25 bg-white px-4 py-2 font-bold text-store-ink hover:bg-store-cream';

export const checkoutErrors: Record<string, string> = {
    QUOTE_PRODUCT_VAT_MISSING: 'errors.vatMissing',
    QUOTE_STOCK_UNAVAILABLE: 'errors.stockUnavailable',
    QUOTE_REVISION_CONFLICT: 'errors.revisionConflict',
    QUOTE_INCOMPLETE: 'errors.quoteIncomplete',
    QUOTE_DUPLICATE_DELIVERY_ADDRESS: 'validation.duplicatePackages',
};

export function errorCode(error: unknown) {
    if (!axios.isAxiosError(error)) return undefined;
    return (error.response?.data as { code?: string } | undefined)?.code;
}

export interface StockShortage {
    productId: string;
    available: number;
    requested: number;
}

// QUOTE_STOCK_UNAVAILABLE carries one errors[] row per short product:
// field = productId, code = INSUFFICIENT_STOCK, message = "available=3;requested=8".
export function stockShortages(error: unknown): StockShortage[] {
    if (!axios.isAxiosError(error)) return [];
    const rows = (error.response?.data as { errors?: { field?: string; code?: string; message?: string }[] } | undefined)?.errors;
    if (!Array.isArray(rows)) return [];
    return rows
        .filter((row) => row.code === 'INSUFFICIENT_STOCK' && row.field)
        .map((row) => {
            const values = Object.fromEntries(
                (row.message ?? '').split(';').map((part) => part.split('=') as [string, string]),
            );
            return {
                productId: row.field as string,
                available: Number(values.available) || 0,
                requested: Number(values.requested) || 0,
            };
        });
}

export function errorMessage(error: unknown, fallback: string) {
    if (axios.isAxiosError(error)) {
        const data = error.response?.data as { message?: string; code?: string } | undefined;
        const message = data?.message || fallback;
        const code = data?.code || error.response?.status;
        if (code) {
            return `${message} (${code})`;
        }
        return message;
    }
    if (error instanceof Error) {
        return error.message;
    }
    return fallback;
}
