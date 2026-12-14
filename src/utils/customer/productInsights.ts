import type { CustomerProductDetail, CustomerProductPricing } from '@/types/customer/productDetail';

// Thông tin mua hàng tính từ dữ liệu thật của sản phẩm, dùng cho thẻ "Thông tin mua hàng" ở trang chi tiết.
// Cách tính giống ProductInsights.java ở BE (AI đọc cùng các số này khi trả lời).

export interface BulkTierSaving {
    fromQuantity: number;
    unitPrice: number;
    savedPerUnit: number;
    savedPercent: number;
}

export interface ProductInsights {
    unitPrice: number | null;
    bulkTiers: BulkTierSaving[];
    pricePerKg: number | null;
    availableQuantity: number | null;
    minimumOrdersInStock: number | null;
    shelfLife: string | null;
}

/** Giá khách trả cho 1 đơn vị: giá khuyến mãi khi đang áp dụng, không thì giá niêm yết. */
function effectivePrice(pricing: CustomerProductPricing | null): number | null {
    if (!pricing?.priceAvailable || pricing.listPrice == null) return null;
    // Giống thẻ mua hàng: chỉ dùng giá khuyến mãi khi nó thấp hơn giá niêm yết.
    const sale =
        pricing.saleActive && pricing.salePrice != null && pricing.salePrice < pricing.listPrice
            ? pricing.salePrice
            : null;
    const price = sale ?? pricing.listPrice;
    return price > 0 ? price : null;
}

/** Dòng cuối của nội dung bảo quản do kho nhập: "Hạn sử dụng: 12 tháng kể từ ngày sản xuất". */
function shelfLifeFrom(storage: string | null | undefined): string | null {
    const last = storage?.trim().split(/\r?\n/).pop()?.trim() ?? '';
    for (const label of ['Hạn sử dụng:', 'Shelf life:']) {
        if (last.startsWith(label)) return last.slice(label.length).trim() || null;
    }
    return null;
}

export function productInsights(
    product: CustomerProductDetail,
    pricing: CustomerProductPricing | null,
    english: boolean,
): ProductInsights {
    const unitPrice = effectivePrice(pricing);
    const bulkTiers = unitPrice
        ? (pricing?.priceTiers ?? [])
              .filter((tier) => tier.unitPrice < unitPrice)
              .map((tier) => ({
                  fromQuantity: tier.minQuantity,
                  unitPrice: tier.unitPrice,
                  savedPerUnit: Math.round(unitPrice - tier.unitPrice),
                  savedPercent: Math.round(((unitPrice - tier.unitPrice) * 100) / unitPrice),
              }))
        : [];
    const netWeight = product.details?.netWeightKg;
    const available = pricing?.inventoryAvailable ? pricing.availableQuantity : null;
    const moq = pricing?.minOrderQuantity ?? product.minOrderQuantity;
    const storage = english
        ? product.details?.kitchenStorageContentEn || product.details?.kitchenStorageContentVi
        : product.details?.kitchenStorageContentVi || product.details?.kitchenStorageContentEn;
    return {
        unitPrice,
        bulkTiers,
        // Bán theo KG thì giá đã là giá/kg; khối lượng tịnh lúc đó chỉ là quy cách gói, không dùng để chia.
        pricePerKg:
            unitPrice && netWeight && netWeight > 0 && product.unitCode !== 'KG'
                ? Math.round(unitPrice / netWeight)
                : null,
        availableQuantity: available,
        minimumOrdersInStock:
            available != null && moq && moq > 0 ? Math.floor(available / moq) : null,
        shelfLife: shelfLifeFrom(storage),
    };
}
