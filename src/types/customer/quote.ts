export interface QuoteItem {
    id: string;
    productId: string;
    nameVi: string;
    nameEn?: string | null;
    unitCode: string;
    quantity: number;
    quantityStep: number | null;
    /** Smallest quantity that can be ordered (MOQ); quantities go MOQ, MOQ + 1, ... */
    minOrderQuantity: number | null;
    listUnitPrice: number;
    volumeUnitPrice: number;
    saleUnitPrice: number;
    vatRate: number | null;
    /** VAT on this line after its product-coupon share; null when the product has no VAT rate yet. */
    productVatAmount: number | null;
}

export type CouponScope = 'PRODUCT' | 'SHIPPING';

export interface AvailableCoupon {
    id: string;
    code: string;
    appliesTo: CouponScope;
    productScope: 'ALL' | 'SELECTED';
    discountType: 'PERCENTAGE' | 'FIXED_AMOUNT';
    discountValue: number;
    minOrderAmount: number;
    maxDiscountAmount: number | null;
    endsAt: string;
    applicable: boolean;
    reason: 'MIN_ORDER_NOT_MET' | 'NO_ELIGIBLE_PRODUCT' | null;
    estimatedDiscount: number;
}

export interface Quote {
    id: string;
    /** DRAFT while editable; any other value means it was already turned into an order. */
    status: string;
    revision: number;
    contactName: string | null;
    itemsSubtotal: number;
    volumeDiscountAmount: number;
    saleDiscountAmount: number;
    couponDiscountAmount: number;
    shippingFee: number;
    shippingCouponDiscountAmount: number;
    productCouponId: string | null;
    shippingCouponId: string | null;
    /** Only codes already applied to this quote; never a list of published coupons. */
    productCouponCode: string | null;
    shippingCouponCode: string | null;
    /** Null until every product in the quote has a VAT rate. */
    vatAmount: number | null;
    /** VAT of the lines that do have a rate, available even when vatAmount is null. */
    productVatAmount: number;
    vatStatus: 'COMPLETE' | 'PRODUCT_RATES_MISSING';
    estimatedTotalAmount: number;
    items: QuoteItem[];
}

export interface QuotePackage {
    id: string;
    name: string;
    recipientName: string;
    recipientPhone: string;
    deliveryDate: string;
    address: string;
    note: string | null;
    city: 'HCM';
    latitude?: number | null;
    longitude?: number | null;
    shippingFee: number;
    distanceMetres: number;
    items: { quoteItemId: string; quantity: number }[];
}

export interface QuotePackageAmount {
    merchandise: number;
    productCoupon: number;
    vat: number;
    shippingFee: number;
    shippingCoupon: number;
    total: number;
}

/** Additional endpoints in BE features/customer/controller/CustomerQuoteController. */
export interface QuoteSummary {
    id: string;
    quoteNumber: string;
    status: string;
    revision: number;
    reviewNote: string | null;
    createdAt: string;
    submittedAt: string | null;
    updatedAt: string;
}

export interface CustomerQuotePage {
    content: QuoteSummary[];
    page: number;
    size: number;
    totalElements: number;
    totalPages: number;
}

export interface QuoteAvailability {
    available: boolean;
    items: {
        productId: string;
        sku: string;
        requestedQuantity: number;
        availableQuantity: number;
        available: boolean;
    }[];
}

export interface CreatedOrder {
    orderId: string;
    orderNumber: string;
    status: string;
    totalAmount: number;
    reservationExpiresAt: string | null;
}

export interface SavedCoupon {
    code: string;
    scope: CouponScope;
    nameVi: string | null;
    nameEn: string | null;
    discountType: 'PERCENTAGE' | 'FIXED_AMOUNT';
    discountValue: number;
    maxDiscountAmount: number | null;
    minOrderAmount: number;
    usageLimit: number | null;
    usageLimitPerUser: number | null;
    used: number;
    reserved: number;
    remaining: number | null;
    startsAt: string;
    endsAt: string;
    productScope: 'ALL' | 'SELECTED';
    products: { id: string; nameVi: string; nameEn: string }[];
    valid: boolean;
    reason: string | null;
}

export interface PackageDraft {
    name: string;
    recipientName: string;
    recipientPhone: string;
    deliveryDate: string;
    address: string;
    addressRefId?: string;
    /** Exact point chosen on the distribution page; used instead of geocoding the address text. */
    latitude?: number;
    longitude?: number;
    /** Filled from the delivery details the customer gave at registration. */
    fromProfile?: boolean;
    note: string;
    city: 'HCM';
}

export interface QuoteFormDraft {
    productCode: string;
    shippingCode: string;
    quantities: Record<string, string>;
    parcel: PackageDraft;
    /** The customer cleared the default package filled from their profile; do not fill it again. */
    profileDefaultDismissed?: boolean;
    /** Profile defaults are applied only once per checkout draft. */
    profilePrefillApplied?: boolean;
}
