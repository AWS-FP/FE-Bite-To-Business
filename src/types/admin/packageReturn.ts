export type PackageReturnStatus = 'REQUESTED' | 'ACCEPTED' | 'REJECTED';

/** RETURN: khách trả package đã giao. OVERDUE: hệ thống tạo khi package quá hạn giao (hoàn đủ tiền). */
export type PackageReturnKind = 'RETURN' | 'OVERDUE';

/** Yêu cầu trả hàng / hoàn tiền của một package. */
export interface PackageReturn {
    id: string;
    kind: PackageReturnKind;
    status: PackageReturnStatus;
    reason: string;
    /** Kiện quá hạn giao: null cho tới khi khách nhập tài khoản nhận tiền. */
    recipientBank: string | null;
    recipientAccount: string | null;
    recipientName: string | null;
    reviewNote: string | null;
    reviewedAt: string | null;
    createdAt: string;
    packageId: string;
    packageName: string;
    deliveryDate: string;
    deliveryAddress: string;
    packageRecipient: string | null;
    recipientPhone: string | null;
    deliveredAt: string | null;
    orderId: string;
    customerId: string;
    contactName: string;
    contactPhone: string;
    contactEmail: string;
    companyName: string | null;
    paymentNumber: string | null;
    packageAmount: number | null;
    returnFee: number | null;
    refundAmount: number | null;
    refundedAt: string | null;
    refundedBy: string | null;
    transferReference: string | null;
}
