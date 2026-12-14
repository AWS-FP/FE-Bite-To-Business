export type DeliveryLanguage = 'vi' | 'en';

export interface Page<T> {
    content: T[];
    page: number;
    size: number;
    totalElements: number;
    totalPages: number;
}

export interface ReadyOrder {
    orderId: string;
    orderNumber: string;
    customerName: string;
    packages: { id: string; number: string; name: string; deliveryDate: string; address: string }[];
}

export interface ClaimedPackage {
    packageId: string;
    packageNumber: string;
    packageName: string;
    orderId: string;
    orderNumber: string;
    deliveryDate: string;
    address: string;
    recipientName: string | null;
    recipientPhone: string | null;
    note: string | null;
    city: string | null;
    latitude: number | null;
    longitude: number | null;
    claimedAt: string;
    deliveredAt: string | null;
    cancelled: boolean;
    /** Tên người đặt đơn (orders.contact_name). */
    customerName?: string | null;
}

/** Đường đi xe máy từ VietMap; coordinates là [lng, lat]. */
export interface DeliveryRoute {
    distanceMetres: number;
    durationMs: number;
    coordinates: [number, number][];
}

export type CurrentPosition = { latitude: number; longitude: number };

export type PackageAction = { parcel: ClaimedPackage };

export type DeliveryState = 'waiting' | 'inDelivery' | 'overdue' | 'delivered' | 'cancelled';
